'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
const app=fs.readFileSync('app.js','utf8');
const rows=JSON.parse(app.match(/const LOOK_EXAMPLES=(\[[^\n]*\]);/)[1]);
const bands=app.match(/const REFERENCE_BANDS=(\{[^\n]*\});/)[0];
const helpers=app.slice(app.indexOf('function referenceMeta('),app.indexOf('function referenceCurrentWeather('));
const api=new Function(bands+'\n'+helpers+'\nreturn {referenceRank,referenceMeta,referenceMatchesWeather}')();
test('reference seed catalog: unique IDs, women, nine weather categories',()=>{
 assert.ok(rows.length>=79);assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 assert.ok(rows.every(r=>r.gender==='Ж'&&r.weather&&r.url&&r.image_uri));
 assert.equal(new Set(rows.map(r=>r.weather)).size,9);
});
test('extreme cold outranks rain and other inspiration, including with precipitation',()=>{
 const context={feels_like_c:-30,raining:true,snowing:true};
 const best=api.referenceRank({weather:'extreme'},context,{});
 for(const r of rows.filter(r=>r.weather!=='extreme'))assert.ok(best>api.referenceRank(r,context,{}),r.title);
 assert.equal(api.referenceMatchesWeather({weather:'cold'},'extreme'),false);
});
test('unknown user references stay unclassified; manual categories are estimates',()=>{
 assert.equal(api.referenceMeta({}).status,'unclassified');
 assert.equal(api.referenceMeta({weather:'mild'}).status,'estimated');
 assert.ok(api.referenceMeta({weather:'mild'}).seasons.includes('Осень'));
 assert.ok(api.referenceMeta({weather:'mild'}).seasons.includes('Весна'));
 assert.equal(api.referenceMatchesWeather({},''),true);
});
