'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
const read=p=>fs.readFileSync(p,'utf8');
const {weatherPassport,weatherPreflight}=new Function(read('weather-policy.js')+'\n'+read('comfort.js')+'\nreturn {weatherPassport,weatherPreflight}')();
const make=(id,name,category,extra={})=>({id,name,availability:'available',profile:{subtype:name,category,...extra}});
const raw=read('raw-uploads.js'),catalog=JSON.parse(raw.match(/const ACCEPTED_CATALOG_23=(\[[^\n]*\]);/)[1]).map(g=>make('catalog-raw-'+g.key,g.name,g.category,{subtype:g.subtype}));
test('all catalog garments have explicit weather evidence and application',()=>{
 assert.equal(catalog.length,37);for(const g of catalog){const p=weatherPassport(g);assert.notEqual(p.source,'unknown',g.name);assert.ok(p.application.length);assert.ok(p.seasons.length);assert.notEqual(p.rain,'yes');}
});
test('layered outfit, missing evidence, and exact weather checks',()=>{
 const gs=[make('tee','Футболка','Верх',{temperature_confirmed:true,temperature_range:{min_c:18,max_c:35}}),make('sw','Свитер','Верх'),make('coat','Пуховик','Верхняя одежда'),make('shoe','Зимние сапоги','Обувь'),make('j','Джинсы','Низ'),make('h','Шапка','Аксессуары')],ids=gs.map(g=>g.id);
 assert.deepEqual(weatherPreflight(ids,gs,{temperature_c:3},{}),[]);
 assert.ok(weatherPreflight(ids,gs,{temperature_c:3,raining:true},{}).includes('unknown_precipitation:coat'));
 assert.ok(weatherPreflight(ids,gs,{temperature_c:3,wind_kph:40},{}).includes('unknown_wind:coat'));
 gs[3]=make('shoe','Сапоги','Обувь');assert.ok(!weatherPreflight(ids,gs,{temperature_c:0},{}).includes('estimated_temperature:shoe'));
});
test('every release registry photo assessed for 56 conditions without mutating registry',()=>{
 const rows=JSON.parse(read('model-looks/verified/manifest.json')),before=JSON.stringify(rows);let checks=0,passed=0;
 for(const row of rows){const ids=JSON.parse(row.outfit_key);for(let t=-30;t<=35;t+=5)for(const condition of [{},{raining:true},{snowing:true},{wind_kph:40}]){const result=weatherPreflight(ids,catalog,{temperature_c:t,...condition},{});if(t<=-15||condition.raining||condition.snowing)assert.ok(result.length);if(!result.length)passed++;checks++;}}
 assert.equal(checks,rows.length*56);assert.equal(JSON.stringify(rows),before);assert.ok(passed>0);console.log('Registry:',rows.length,'photographs,',checks,'weather checks,',passed,'compatible');
 const winter=rows.filter(x=>x.scene==='outdoor'&&x.title.startsWith('Зимний'));assert.ok(winter.length>=2);for(const row of winter){const ids=JSON.parse(row.outfit_key);assert.deepEqual(weatherPreflight(ids,catalog,{temperature_c:3},{}),[]);assert.deepEqual(weatherPreflight(ids,catalog,{temperature_c:0},{}),[]);}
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

test('fallback style worker ignores stale weather and garment results',async()=>{
 const store=read('store.js'),day=read('day.js');
 const input=store.slice(store.indexOf('function styleInput('),store.indexOf('function styleRefresh('));
 const search=day.slice(day.indexOf('let homeFreshJob=null'),day.indexOf('function recommendationDraft('));
 const code=input+'\n'+search+`
 const state={garments:[{id:'coat',name:'Пальто',availability:'available',profile:{weather_confirmed:false}}],preferences:{},profile:{appearance:{}}};
 const catalogUsable=()=>true,document={hidden:false},planPrompt=()=> 'Прогулка',section='today',jobs=[],renders=[];
 const render=()=>renders.push(homeFreshJob.rows);
 const queueStyle=(input,key)=>new Promise(resolve=>jobs.push({input,key,resolve}));
 return {state,jobs,renders,call:w=>homeFreshCandidates({},w,'outdoor')};
 `;
 const x=new Function(code)(),warm={temperature_c:10},cold={temperature_c:-5};
 assert.deepEqual(x.call(warm),[]);assert.deepEqual(x.call(warm),[]);assert.equal(x.jobs.length,1);
 x.call(cold);assert.equal(x.jobs.length,2);
 x.jobs[0].resolve([{garment_ids:['wrong-warm']}]);await Promise.resolve();assert.equal(x.renders.length,0);
 x.jobs[1].resolve([{garment_ids:['cold']}]);await Promise.resolve();assert.deepEqual(x.call(cold),[{garment_ids:['cold']}]);
 x.state.garments[0].profile.weather_confirmed=true;x.call(cold);assert.equal(x.jobs.length,3);assert.notEqual(x.jobs[1].key,x.jobs[2].key);
 x.state.garments[0].availability='laundry';x.call(cold);assert.equal(x.jobs.length,4);assert.deepEqual(x.jobs[3].input.garments,[]);
});

test('main and background style engine load identical versioned weather scripts',()=>{
 const html=read('index.html'),worker=read('style-worker.js'),store=read('store.js');
 const revision='comfort-v2-8';
 for(const file of ['weather-policy.js','comfort.js','style-expert.js']){
   assert.ok(html.includes(file+'?v='+revision),file);
   assert.ok(worker.includes(file+'?v='+revision),file);
 }
 assert.ok(html.includes('store.js?v='+revision));
 assert.ok(store.includes('style-worker.js?v='+revision));
});
test('outdoor style engine cannot mark an outfit complete if weather engine is absent',()=>{
 const engine=new Function(read('style-expert.js')+';return expertPlans')();
 const gs=[make('t','Футболка','Верх'),make('j','Джинсы','Низ'),make('s','Кеды','Обувь')];
 const rows=engine(gs,{},'На улице',{temperature_c:25},()=>true,{exact_ids:['t','j','s']});
 assert.equal(rows.length,1);assert.equal(rows[0].complete,false);assert.equal(rows[0].quality_passed,false);
});

test('closed estimated boots can use conditional socks at a small cold-side gap, never at severe cold or confirmed limits',()=>{
 const gs=[make('t','Водолазка','Верх'),make('j','Джинсы','Низ'),make('o','Пуховик','Верхняя одежда'),make('s','Сапоги','Обувь'),make('h','Шапка','Аксессуар'),make('n','Шарф','Аксессуар'),make('g','Варежки','Аксессуар')],ids=gs.map(g=>g.id);
 const source=read('weather-policy.js')+'\n'+read('comfort.js');
 const {assessComfort,weatherPreflight}=new Function(source+'\nreturn {assessComfort,weatherPreflight}')();
 const w={temperature_c:-2};assert.deepEqual(weatherPreflight(ids,gs,w,{}),[]);
 const advice=assessComfort(ids,gs,w,{});assert.equal(advice.status,'adaptation_required');assert.ok(advice.requirements.some(x=>x.kind==='socks'&&x.conditional&&x.hidden&&x.status==='missing'));assert.equal(advice.missing.length,0);
 const owned=[...gs,make('warm','Термоноски','Аксессуар')];assert.ok(assessComfort(ids,owned,w,{}).additions.some(x=>x.garment_id==='warm'&&x.hidden));
 assert.ok(weatherPreflight(ids,gs,{temperature_c:-5},{}).includes('estimated_temperature:s'));
 assert.ok(weatherPreflight(ids,gs,{...w,raining:true},{}).includes('unknown_precipitation:s'));
 gs[3]=make('s','Сапоги','Обувь',{temperature_confirmed:true,temperature_range:{min_c:1,max_c:22}});assert.ok(weatherPreflight(ids,gs,w,{}).includes('confirmed_temperature:s'));
 gs[3]=make('s','Кеды','Обувь');assert.ok(weatherPreflight(ids,gs,w,{}).includes('estimated_temperature:s'));
});

test('conditional rain recommendations require an available umbrella and preserve strict generation gates',()=>{
 const {homeWeatherAssessment,weatherPreflight,weatherEnvelope}=new Function(read('weather-policy.js')+'\n'+read('comfort.js')+'\nreturn {homeWeatherAssessment,weatherPreflight,weatherEnvelope}')();
 const items=[make('t','Водолазка','Верх'),make('j','Джинсы','Низ'),make('o','Пуховик','Верхняя одежда'),make('s','Сапоги','Обувь'),make('h','Шапка','Аксессуар'),make('n','Шарф','Аксессуар'),make('g','Варежки','Аксессуар')],ids=items.map(g=>g.id),umbrella=make('u','Зонт','Аксессуар'),gs=[...items,umbrella],w={temperature_c:2,feels_like_c:-2,raining:true,wind_kph:10};
 assert.equal(homeWeatherAssessment(ids,gs,w).status,'conditional');assert.equal(homeWeatherAssessment(ids,gs,w).umbrella_id,'u');assert.ok(weatherPreflight(ids,gs,w).includes('unknown_precipitation:s'));
 assert.equal(homeWeatherAssessment(ids,items,w).status,'blocked');
 for(const extra of [{snowing:true},{temperature_c:0},{feels_like_c:-5},{wind_kph:30},{weather_code:65},{rain_adaptation_safe:false}])assert.equal(homeWeatherAssessment(ids,gs,{...w,...extra}).status,'blocked');
 assert.equal(homeWeatherAssessment(ids.filter(x=>x!=='h'),gs,w).status,'blocked');
 assert.equal(homeWeatherAssessment(ids,gs,weatherEnvelope([w,{...w,weather_code:65}])).status,'blocked');
 gs[3]=make('s','Сапоги','Обувь',{weather_confirmed:true,rain_suitable:false});assert.equal(homeWeatherAssessment(ids,gs,w).status,'blocked');
});

test('current and hourly providers preserve precipitation intensity and invalidate stale weather scripts',()=>{
 const app=read('app.js'),day=read('day.js'),html=read('index.html');
 assert.ok(app.includes('wind_speed_10m,weather_code'));
 assert.ok(app.includes('weather_code:c.weather_code,rain_adaptation_safe:Number.isFinite(c.weather_code)'));
 assert.ok(day.includes('weather_code:code,rain_adaptation_safe:Number.isFinite(code)'));
 assert.ok(day.includes('h.weather_code[i]'));
 assert.ok(html.includes('app.js?v=comfort-v2-8'));
 assert.ok(html.includes('outfit-library.js?v=comfort-v2-8'));
});

test('winter-ready layered outfits may be conditional down to minus 15 without inventing garment ratings',()=>{
 const {homeWeatherAssessment,weatherPreflight,weatherPassport}=new Function(read('weather-policy.js')+'\n'+read('comfort.js')+'\nreturn {homeWeatherAssessment,weatherPreflight,weatherPassport}')();
 const gs=[make('t','Свитер','Верх'),make('j','Джинсы','Низ'),make('o','Пуховик','Верхняя одежда'),make('s','Зимние дутики','Обувь'),make('h','Шапка','Аксессуар'),make('n','Шарф','Аксессуар'),make('g','Варежки','Аксессуар')],ids=gs.map(g=>g.id),w={temperature_c:-15};
 const q=homeWeatherAssessment(ids,gs,w);assert.equal(q.status,'conditional');assert.equal(q.cold_adaptation,true);assert.ok(q.issues.includes('missing_legs')&&q.issues.includes('missing_socks'));assert.equal(weatherPassport(gs[2]).min,-12);assert.ok(weatherPreflight(ids,gs,w).length);
 for(const extra of [{temperature_c:-16},{temperature_c:-20},{snowing:true},{raining:true},{wind_kph:25}])assert.equal(homeWeatherAssessment(ids,gs,{...w,...extra}).status,'blocked');
 assert.equal(homeWeatherAssessment(ids.filter(x=>x!=='h'),gs,w).status,'blocked');
 gs[3]=make('s','Сапоги','Обувь');assert.equal(homeWeatherAssessment(ids,gs,w).status,'blocked');
 gs[3]=make('s','Зимние дутики','Обувь');gs[2]=make('o','Пуховик','Верхняя одежда',{temperature_confirmed:true,temperature_range:{min_c:-12,max_c:15}});assert.equal(homeWeatherAssessment(ids,gs,w).status,'blocked');
});
