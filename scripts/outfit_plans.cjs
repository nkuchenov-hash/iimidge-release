'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const store=fs.readFileSync('store.js','utf8'),raw=fs.readFileSync('raw-uploads.js','utf8'),expert=fs.readFileSync('style-expert.js','utf8');
const accepted=JSON.parse(raw.match(/const ACCEPTED_CATALOG_23=(\[.*?\]);\nfunction applyAcceptedCatalog23/s)[1]);
const rules=new Function(expert+'\n'+store.slice(store.indexOf('function catalogReconstructed'),store.indexOf('function catalogDemo'))+'\nreturn {expertPlans,catalogVerified,wardrobeCoverage,editorialSignals,policy:STYLE_POLICY};')();
const gs=accepted.map(x=>({id:'catalog-raw-'+x.key,name:x.name,availability:'available',asset:{background_removed:true,processed_uri:'catalog/studio/'+x.file,asset_blob_sha:x.asset_sha,review:x.review},profile:{category:x.category,subtype:x.subtype,primary_color:x.color,style_tags:['Повседневный']}}));
const eligible=rules.catalogVerified,limit=Math.min(60,Math.max(1,Number(process.env.IIMIDGE_PLAN_LIMIT)||24));
const plans=rules.expertPlans(gs,{},'',null,eligible,{limit}).filter(p=>p.complete);
for(const p of plans){if(p.garment_ids.length<2||p.garment_ids.length>8)throw Error('invalid outfit')}
const result=plans.map(p=>{const ids=[...p.garment_ids].sort(),items=p.garment_ids.map(id=>gs.find(g=>g.id===id));for(const g of items){const b=fs.readFileSync(g.asset.processed_uri);const hash=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(hash!==g.asset.asset_blob_sha)throw Error('Asset hash mismatch: '+g.name)}return {title:p.title,note:p.note,score:p.score,score_breakdown:p.score_breakdown,trend_ids:p.trend_ids,policy_version:p.policy_version,ids,source_key:JSON.stringify(ids.map(id=>[id,gs.find(g=>g.id===id).asset.asset_blob_sha])),items:items.map(g=>({id:g.id,name:g.name,path:g.asset.processed_uri,sha:g.asset.asset_blob_sha}))}});
if(process.argv.includes('--test')){
 const assert=require('node:assert/strict');
 assert.ok(plans.length>=20);assert.equal(new Set(result.map(x=>x.source_key)).size,result.length);
 assert.equal(rules.expertPlans(gs,{},'black tie',null,eligible,{limit}).length,0);
 assert.equal(rules.expertPlans(gs.filter(g=>g.profile.category!=='Обувь'),{},'',null,eligible,{limit}).length,0);
 assert.equal(rules.expertPlans(gs.map(g=>({...g,availability:'laundry'})),{},'',null,eligible,{limit}).length,0);
 const locked=gs.find(g=>g.profile.category==='Верх').id;
 const lp=rules.expertPlans(gs,{},'',null,eligible,{limit,locked_ids:[locked]});assert.ok(lp.length&&lp.every(p=>p.garment_ids.includes(locked)));
 const rejected=JSON.stringify(result[0].ids);assert.ok(rules.expertPlans(gs,{},'',null,eligible,{limit,rejected_keys:[rejected]}).every(p=>JSON.stringify([...p.garment_ids].sort())!==rejected));
 const snapshot={articles:[{title:'Layering',source:'Vogue',published_at:'2026-12-01T12:00:00Z',url:'https://www.vogue.com/'}]};
 assert.equal(rules.editorialSignals(snapshot,Date.parse('2026-12-02T00:00:00Z'))[0].weight,0);
 assert.equal(rules.editorialSignals(snapshot,Date.parse('2027-02-02T00:00:00Z')).length,0);
 console.log('PASS: catalog SHA, 20+ unique complete plans, excluded unavailable, strict dress code, required shoes, locked IDs, feedback, signal expiry'); 
}else process.stdout.write(JSON.stringify(result));
