'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
test('fictional storage covers the exact demo catalog without duplicates and preserves later edits',()=>{
 const src=fs.readFileSync('raw-uploads.js','utf8'),start=src.indexOf('const ACCEPTED_CATALOG_23=')+'const ACCEPTED_CATALOG_23='.length,items=JSON.parse(src.slice(start,src.indexOf('];',start)+1)),helper=src.slice(src.indexOf('const DEMO_STORAGE_LAYOUT='));
 const run=new Function('items',helper+`const garments=items.map(x=>({id:'catalog-raw-'+x.key,source_upload_id:'raw-'+x.key})),s={garments,closets:[],looks:[{id:'saved'}]};const first=seedDemoStorage(s);const ids=s.closets.flatMap(c=>c.zones.flatMap(z=>z.garment_ids));garments[0].storage_zone_id=null;return {first,assigned:ids.length,unique:new Set(ids).size,expected:items.length,repeat:seedDemoStorage(s),preserved:garments[0].storage_zone_id===null,looks:s.looks.length}`)(items);
 assert.equal(run.first,true);assert.equal(run.assigned,run.expected);assert.equal(run.unique,run.expected);assert.equal(run.repeat,false);assert.equal(run.preserved,true);assert.equal(run.looks,1);
});
