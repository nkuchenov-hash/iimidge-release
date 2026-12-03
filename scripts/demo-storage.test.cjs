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
