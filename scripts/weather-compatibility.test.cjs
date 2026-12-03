'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
const read=p=>fs.readFileSync(p,'utf8');
const {weatherPassport,weatherPreflight}=new Function(read('weather-policy.js')+'\n'+read('comfort.js')+'\nreturn {weatherPassport,weatherPreflight}')();
const make=(id,name,category,extra={})=>({id,name,availability:'available',profile:{subtype:name,category,...extra}});
const raw=read('raw-uploads.js'),catalog=JSON.parse(raw.match(/const ACCEPTED_CATALOG_23=(\[[^\n]*\]);/)[1]).map(g=>make('catalog-raw-'+g.key,g.name,g.category,{subtype:g.subtype}));
test('all catalog garments have explicit weather evidence and application',()=>{
 assert.equal(catalog.length,31);for(const g of catalog){const p=weatherPassport(g);assert.notEqual(p.source,'unknown',g.name);assert.ok(p.application.length);assert.ok(p.seasons.length);assert.notEqual(p.rain,'yes');}
});
test('layered outfit, missing evidence, and exact weather checks',()=>{
 const gs=[make('tee','Футболка','Верх',{temperature_confirmed:true,temperature_range:{min_c:18,max_c:35}}),make('sw','Свитер','Верх'),make('coat','Пуховик','Верхняя одежда'),make('shoe','Зимние сапоги','Обувь'),make('j','Джинсы','Низ'),make('h','Шапка','Аксессуары')],ids=gs.map(g=>g.id);
 assert.deepEqual(weatherPreflight(ids,gs,{temperature_c:3},{}),[]);
 assert.ok(weatherPreflight(ids,gs,{temperature_c:3,raining:true},{}).includes('unknown_precipitation:coat'));
 assert.ok(weatherPreflight(ids,gs,{temperature_c:3,wind_kph:40},{}).includes('unknown_wind:coat'));
 gs[3]=make('shoe','Сапоги','Обувь');assert.ok(weatherPreflight(ids,gs,{temperature_c:0},{}).includes('estimated_temperature:shoe'));
});
test('every release registry photo assessed for 56 conditions without mutating registry',()=>{
 const rows=JSON.parse(read('model-looks/verified/manifest.json')),before=JSON.stringify(rows);let checks=0,passed=0;
 for(const row of rows){const ids=JSON.parse(row.outfit_key);for(let t=-30;t<=35;t+=5)for(const condition of [{},{raining:true},{snowing:true},{wind_kph:40}]){const result=weatherPreflight(ids,catalog,{temperature_c:t,...condition},{});if(t<=-15||condition.raining||condition.snowing)assert.ok(result.length);if(!result.length)passed++;checks++;}}
 assert.equal(checks,rows.length*56);assert.equal(JSON.stringify(rows),before);assert.ok(passed>0);console.log('Registry:',rows.length,'photographs,',checks,'weather checks,',passed,'compatible');
 const winter=rows.filter(x=>x.scene==='outdoor'&&x.title.startsWith('Зимний'));assert.ok(winter.length>=2);for(const row of winter){const ids=JSON.parse(row.outfit_key);assert.deepEqual(weatherPreflight(ids,catalog,{temperature_c:3},{}),[]);assert.ok(weatherPreflight(ids,catalog,{temperature_c:0},{}).some(x=>x.startsWith('estimated_temperature:')));}
});

test('warm rain and maximum apparent temperature cannot bypass the full outfit check',()=>{
 const gs=[make('t','Футболка','Верх'),make('j','Джинсы','Низ'),make('s','Кеды','Обувь',{weather_confirmed:true,rain_suitable:true})],ids=gs.map(g=>g.id);
 assert.ok(weatherPreflight(ids,gs,{temperature_c:25,raining:true},{}).includes('missing_rain_protection'));
 const all=[...gs,make('u','Зонт','Аксессуар')];
 assert.deepEqual(weatherPreflight(all.map(g=>g.id),all,{temperature_c:25,raining:true},{}),[]);
 assert.ok(weatherPreflight(ids,gs,{temperature_c:20,max_feels_like_c:35},{}).includes('estimated_temperature:s'));
 gs[2].availability='laundry';assert.deepEqual(weatherPreflight(ids,gs,{temperature_c:20},{}),['missing_garment']);
});
test('forecast selects every hour through planned event, not only endpoints',()=>{
 const code=read('day.js').split('\n').filter(l=>l.startsWith('function weatherAt(')||l.startsWith('function todayComfortWeather(')).join('\n');
 const env=new Function(read('weather-policy.js')+'\n'+read('comfort.js')+'\nreturn weatherEnvelope')();
 const now={temperature_c:12,feels_like_c:10};
 const forecast={current_time:'2026-12-03T10:15',hours:[{time:'2026-12-03T11:00',weather:{temperature_c:14,feels_like_c:13,raining:true}},{time:'2026-12-03T12:00',weather:{temperature_c:2,feels_like_c:0}},{time:'2026-12-03T13:00',weather:{temperature_c:8,feels_like_c:5}}]};
 const evaluate=new Function('fc','now','weatherEnvelope','plan','const dayTestWeather=null,state={preferences:{use_weather:true}},demo=false,dayForecast=fc,freshDayWeather=()=>now,currentForecast=()=>fc;'+code+';return {at:weatherAt(plan),envelope:todayComfortWeather(plan)}');
 const r=evaluate(forecast,now,env,{time:'13:00'});assert.equal(r.at.temperature_c,8);assert.equal(r.envelope.feels_like_c,0);assert.equal(r.envelope.max_feels_like_c,13);assert.equal(r.envelope.raining,true);assert.equal(evaluate(forecast,now,env,{time:'17:00'}).envelope,null);
});
