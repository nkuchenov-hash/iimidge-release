'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
function buildCheck(tr,st,raw,md,registered=[]){const catalog=JSON.parse(raw.match(/const ACCEPTED_CATALOG_23=(\[.*?\]);\nfunction applyAcceptedCatalog23/s)[1]);const gs=catalog.map(x=>({id:'catalog-raw-'+x.key,name:x.name,availability:'available',asset:{background_removed:true,processed_uri:'catalog/studio/'+x.file,asset_blob_sha:x.asset_sha,review:x.review},profile:{category:x.category}}));return new Function("const gs="+JSON.stringify(gs)+";const PREBUILT_RENDERS="+JSON.stringify(registered)+";const local=true,demo=true,state={profile:{model_reference_uri:'profile-assets/demo-blonde.webp',selected_model_photo_id:'demo-blonde-20261202',model_reference_revision:'demo-blonde-20261202'}};const getBy=(k,id)=>gs.find(g=>g.id===id);"+st.slice(st.indexOf("function catalogReconstructed"),st.indexOf("function catalogLabel"))+tr.split("\n").filter(l=>['function outfitKey(','function outfitSourceKey(','function renderEligible('].some(x=>l.startsWith(x))).join("\n")+"\n"+md.split("\n").find(l=>l.startsWith("const OWNER_APPROVED_DEMO="))+"\n"+tr.slice(tr.indexOf("const OUTFIT_RULE_VERSION"),tr.indexOf("function readyOutfitCard"))+"\nreturn {readyRender,renderEligible,outfitQualityPassed};")()}
test('every published registry photo passes actual gallery admission checks against the current catalog',()=>{
const m=JSON.parse(fs.readFileSync('model-looks/verified/manifest.json','utf8'));
const get=buildCheck(...['tryon.js','store.js','raw-uploads.js','model-demo.js'].map(x=>fs.readFileSync(x,'utf8')),m);
assert.ok(m.length>=8);assert.equal(new Set(m.map(x=>x.source_key)).size,m.length);
for(const r of m){assert.ok(fs.existsSync(r.image_uri),r.title+' asset missing');assert.ok(get.renderEligible(r.garment_ids),r.title+' catalog mismatch');assert.ok(get.readyRender(r.garment_ids,r),r.title+' hidden by gallery gate');if(r.review.method!=='owner_approval')assert.ok(get.outfitQualityPassed(r),r.title+' quality gate missing');}
});

test('real asynchronous registry loader admits every published asset into gallery options',async()=>{
 const vm=require('node:vm');
 const m=JSON.parse(fs.readFileSync('model-looks/verified/manifest.json','utf8'));
 const md=fs.readFileSync('model-demo.js','utf8'),tr=fs.readFileSync('tryon.js','utf8'),st=fs.readFileSync('store.js','utf8'),raw=fs.readFileSync('raw-uploads.js','utf8'),lib=fs.readFileSync('outfit-library.js','utf8'),app=fs.readFileSync('app.js','utf8');
 let gate=buildCheck(tr,st,raw,md,[]);
 const key=ids=>JSON.stringify([...new Set(ids)].sort());
 let renders=0;
 const ctx=vm.createContext({local:true,demo:true,console,AbortSignal,state:{settings:{onboarding_completed:true},outfit_renders:[],looks:[]},section:'looks',render:()=>{renders++},fetch:async()=>({ok:true,json:async()=>m}),outfitRenders:new Map(),currentPlans:()=>[],outfitKey:key,renderEligible:(ids)=>gate.renderEligible(ids),readyRender:(ids,r)=>gate.readyRender(ids,r),matchingRender:(ids,r)=>gate.readyRender(ids,r)?r:null,deriveLookMeta:()=>({})});
 vm.runInContext(md,ctx);
 vm.runInContext('PREBUILT_RENDERS=[]',ctx);
 const fn=lib.split('\n').find(l=>l.startsWith('function existingModelRenders('));
 vm.runInContext(fn,ctx);
 vm.runInContext(tr.slice(tr.indexOf('function groupPublishedPairs('),tr.indexOf('function allStyleOptions()')),ctx);
 vm.runInContext(app.slice(app.indexOf('function collectionRows(){'),app.indexOf('function draftLookRows(){')),ctx);
 await vm.runInContext('loadPublishedRenders()',ctx);
 gate=buildCheck(tr,st,raw,md,vm.runInContext('PREBUILT_RENDERS',ctx));
 const rows=vm.runInContext('collectionRows()',ctx);
 const visible=rows.flatMap(r=>r.paired_renders?Object.values(r.paired_renders):[r.rendered]);
 assert.equal(visible.length,m.length,'every registry photo must be present in a standalone or paired collection entry');
 assert.deepEqual([...new Set(visible.map(r=>r.image_uri))].sort(),m.map(r=>r.image_uri).sort());
 const pairIds=[...new Set(m.filter(r=>r.review?.pair_id&&r.review?.pair?.passed===true).map(r=>r.review.pair_id))];
 for(const id of pairIds){
  const pair=m.filter(r=>r.review?.pair_id===id);
  if(pair.length!==2||!pair.some(r=>r.scene==='indoor')||!pair.some(r=>r.scene==='outdoor'))continue;
  const grouped=rows.filter(r=>r.pair_id===id);
  assert.equal(grouped.length,1,'verified pair must be one collection entry');
  assert.equal(grouped[0].paired_renders.indoor.image_uri,pair.find(r=>r.scene==='indoor').image_uri);
  assert.equal(grouped[0].paired_renders.outdoor.image_uri,pair.find(r=>r.scene==='outdoor').image_uri);
 }
 assert.equal(rows.length,visible.length-rows.filter(r=>r.paired_renders).length,'paired variants must not duplicate gallery entries');
 assert.ok(renders>0,'gallery refreshed after fetch');
 const bad=vm.runInContext('filterPublishedRenderRows([{verified:true,source_key:"x",outfit_key:"x",image_uri:"model-looks/verified/../../secret.webp"}])',ctx);assert.equal(bad.length,0);
});

test('atmosphere photos are supplementary and bound to the exact approved look revision',()=>{
 const app=fs.readFileSync('app.js','utf8'),m=JSON.parse(fs.readFileSync('model-looks/verified/manifest.json','utf8'));
 const source=app.slice(app.indexOf('function lookAtmosphereSection('),app.indexOf('function compactSavedForm('));
 const render=new Function('const matchingRender=(ids,r)=>r;const existingModelRenders=()=>'+JSON.stringify(m)+';const esc=x=>String(x);'+source+'return lookAtmosphereSection;')();
 let count=0;for(const r of m){const html=render(r.garment_ids,r);for(const p of r.atmosphere||[]){assert.equal(p.source_key,r.source_key);assert.equal(p.outfit_key,r.outfit_key);assert.ok(fs.existsSync(p.image_uri));assert.ok(html.includes(p.image_uri));assert.notEqual(p.image_uri,r.image_uri);count++}if(!r.atmosphere?.length)assert.equal(html,'');}
 assert.ok(count>=3);
 const r=m.find(r=>r.atmosphere?.length);assert.equal(render(r.garment_ids,{...r,source_key:'changed'}),'');
 assert.ok(app.includes('lookAtmosphereSection(l.garment_ids,r)'));assert.ok(app.includes('lookAtmosphereSection(l.garment_ids,l.rendered)'));
});
