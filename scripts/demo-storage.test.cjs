'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
test('fictional storage covers the exact demo catalog without duplicates and preserves later edits',()=>{
 const src=fs.readFileSync('raw-uploads.js','utf8'),start=src.indexOf('const ACCEPTED_CATALOG_23=')+'const ACCEPTED_CATALOG_23='.length,items=JSON.parse(src.slice(start,src.indexOf('];',start)+1)),helper=src.slice(src.indexOf('const DEMO_STORAGE_LAYOUT='));
 const run=new Function('items',helper+`const garments=items.map(x=>({id:'catalog-raw-'+x.key,source_upload_id:'raw-'+x.key})),s={garments,closets:[],looks:[{id:'saved'}]};const first=seedDemoStorage(s);const ids=s.closets.flatMap(c=>c.zones.flatMap(z=>z.garment_ids));garments[0].storage_zone_id=null;return {first,assigned:ids.length,unique:new Set(ids).size,expected:items.length,repeat:seedDemoStorage(s),preserved:garments[0].storage_zone_id===null,looks:s.looks.length}`)(items);
 assert.equal(run.first,true);assert.equal(run.assigned,run.expected);assert.equal(run.unique,run.expected);assert.equal(run.repeat,false);assert.equal(run.preserved,true);assert.equal(run.looks,1);
});

test('winter source batch is added once without altering user records or admitting garments',()=>{
 const src=fs.readFileSync('raw-uploads.js','utf8'),helper=src.slice(src.indexOf('const RAW_DEMO='),src.indexOf('function rawDemoState'));
 const {rows,seed}=new Function('document',helper+';return {rows:RAW_DEMO,seed:seedWinterUploads}')({baseURI:'https://example.test/'});
 const manifest=JSON.parse(fs.readFileSync('raw-uploads/manifest.json','utf8'));assert.deepEqual(rows,manifest);assert.equal(new Set(rows.map(x=>x.id)).size,rows.length);
 const newRows=rows.filter(x=>/^raw-3[2-7]-/.test(x.id));assert.equal(newRows.length,6);
 for(const row of newRows){const bytes=fs.readFileSync('raw-uploads/'+row.filename);assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');}
 const old={id:'old',status:'verified'},g={id:'saved'},s={uploads:[old],garments:[g]};assert.equal(seed(s),true);assert.equal(s.uploads.length,7);assert.equal(s.uploads[6],old);assert.equal(s.garments[0],g);assert.ok(s.uploads.slice(0,6).every(u=>u.status==='pending'&&u.source==='synthetic-fixture'));assert.equal(seed(s),false);s.uploads.shift();assert.equal(seed(s),false);assert.equal(s.uploads.length,6);
 const fresh={uploads:rows.map(x=>({id:x.id})),garments:[]};seed(fresh);assert.equal(fresh.uploads.length,rows.length);
});

test('all six winter cards are linked and pass the same catalog admission; prior garments stay unchanged',()=>{
 const raw=fs.readFileSync('raw-uploads.js','utf8'),store=fs.readFileSync('store.js','utf8'),helper=raw.slice(raw.indexOf('const RAW_DEMO='),raw.indexOf('function rawDemoState')),review=store.slice(store.indexOf('function catalogReconstructed'),store.indexOf('function catalogDemo')),accepted=raw.slice(raw.indexOf('const ACCEPTED_CATALOG_23='),raw.indexOf('// One-time fictional storage arrangement'));
 const api=new Function('document',helper+review+'const baseProfile=()=>({});const enforceCatalogAdmission=()=>{throw Error("Unexpected legacy revocation")};'+accepted+';return {seed:seedWinterUploads,apply:applyAcceptedCatalog23,items:ACCEPTED_CATALOG_23,verified:catalogVerified}')({baseURI:'https://example.test/'});
 const s={accepted_catalog_revision:50,uploads:[],garments:[{id:'prior',name:'unchanged'}],closets:[]};assert.equal(api.seed(s),true);api.apply(s);assert.equal(s.accepted_catalog_revision,51);assert.equal(s.garments.length,7);assert.equal(s.garments[0].name,'unchanged');assert.ok(s.uploads.every(u=>u.status==='verified'&&s.garments.some(g=>g.id===u.garment_id&&api.verified(g))));assert.equal(s.garments.filter(g=>g.asset&&g.asset.source==='source-pixel-cutout-manual-review-v51').length,6);api.apply(s);assert.equal(s.garments.length,7);
 for(const row of api.items.filter(x=>/^3[2-7]-/.test(x.key))){const f='catalog/studio/'+row.file,b=fs.readFileSync(f);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(require('node:crypto').createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex'),row.asset_sha);}
});
