'use strict';
let daySelection=null,dayLooks=[],dayKey='',dayForecast=null,dayBusy=false;
const planKinds=['Работа','Семинар','Прогулка','Встреча','Ресторан','Спорт','Другое'];
const demoPlans=()=>[{id:'demo-seminar',date:date(),time:'11:00',title:'Семинар',kind:'Семинар',place:'В помещении'},{id:'demo-walk',date:date(),time:'17:00',title:'Прогулка',kind:'Прогулка',place:'На улице'}];
function plansToday(){return (state.day_plans||[]).filter(p=>p.date===date()).sort((a,b)=>a.time.localeCompare(b.time))}
function selectedPlan(){const a=plansToday();return a.find(x=>x.id===daySelection)||a[0]||null}
let dayTestWeather=null;
const DAY_WEATHER_TTL=30*60*1000,DAY_WEATHER_REFRESH=15*60*1000;
let dayWeatherObservedAt=0,dayWeatherValue=null,dayWeatherMode='city',dayWeatherRefreshing=false,dayWeatherTimer=null;
function dayWeatherCity(){return String(state.profile?.home_city||'').trim()||(demo?'Санкт-Петербург':'')}
function noteDayWeather(value,observedAt=Date.now(),mode='city'){dayWeatherValue=value;dayWeatherObservedAt=observedAt;dayWeatherMode=mode}
function syncDayWeather(){if(weather&&weather!==dayWeatherValue){dayForecast=null;noteDayWeather(weather,Date.now(),'geo')}}
function freshDayWeather(){syncDayWeather();return dayWeatherObservedAt>0&&Date.now()-dayWeatherObservedAt<DAY_WEATHER_TTL?weather:null}
function currentForecast(){return freshDayWeather()?dayForecast:null}
function weatherAt(plan){if(dayTestWeather)return dayTestWeather;if(!state.preferences.use_weather&&!demo)return null;const current=freshDayWeather(),fc=dayForecast;if(!current||!plan?.time)return current;if(!fc?.current_time)return null;const hour=fc.current_time.slice(0,13)+':00',target=fc.current_time.slice(0,10)+'T'+plan.time.slice(0,2)+':00';if(target<=hour)return current;return (fc.hours||[]).find(x=>x.time===target)?.weather||null}
function todayComfortWeather(plan){if(dayTestWeather)return dayTestWeather;const current=weatherAt(null);if(!current)return null;if(!plan?.time)return current;const fc=currentForecast();if(!fc?.current_time)return null;const hour=fc.current_time.slice(0,13)+':00',target=fc.current_time.slice(0,10)+'T'+plan.time.slice(0,2)+':00';if(target<=hour)return current;const selected=(fc.hours||[]).filter(x=>x.time>hour&&x.time<=target).map(x=>x.weather);if(!selected.length||!(fc.hours||[]).some(x=>x.time===target))return null;return weatherEnvelope([current,...selected]);}
async function refreshWeatherIfNeeded(){if(document.hidden||section!=='today'||dayWeatherRefreshing||(!demo&&!state.preferences.use_weather))return;syncDayWeather();if(dayWeatherObservedAt&&Date.now()-dayWeatherObservedAt<DAY_WEATHER_REFRESH)return;dayWeatherRefreshing=true;try{if(dayWeatherMode==='geo')await getWeather();else if(dayWeatherCity())await fetchDayWeather(dayWeatherCity(),true)}catch{/* Do not recommend outdoor looks from expired data. */}finally{dayWeatherRefreshing=false;if(!freshDayWeather()&&section==='today'){dayKey='';render()}}}
function startDayWeatherRefresh(){if(dayWeatherTimer!==null)return;dayWeatherTimer=setInterval(()=>void refreshWeatherIfNeeded(),30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){void refreshWeatherIfNeeded();if(section==='today'&&homeFreshJob?.rows!==null&&homeFreshJob)render()}});window.addEventListener('focus',()=>void refreshWeatherIfNeeded())}
function planPrompt(plan){return plan?[plan.title,plan.kind,plan.place,plan.time].filter(Boolean).join(' · '):'На каждый день'}
function readyLook(p){return p&&p.garment_ids?.length&&p.garment_ids.every(id=>getBy('garments',id)?.availability==='available'&&catalogUsable(getBy('garments',id)))}
function daySignature(){return JSON.stringify([selectedPlan(),weatherAt(selectedPlan()),state.garments.map(g=>[g.id,g.availability,g.favorite,g.profile]),state.preferences.preferred_styles])}
function localDayLooks(){
 const plan=selectedPlan(),sig=daySignature();if(sig===dayKey)return;
 dayKey=sig;dayLooks=rankRegistry(expandedReadyRegistry(publishedLookOptions()),recommendationContext(plan)).slice(0,3);
}
async function refreshDayLooks(){dayKey='';if(!local)await refreshOutfitLibrary();localDayLooks();render()}
function thumbnailLook(p){const r=matchingRender(p.garment_ids,p.rendered);return r?'<img class="look-photo" src="'+esc(r.image_uri)+'" alt="Визуализация образа">':''}
function dayHome(){
 const plan=selectedPlan();if(!dayBusy)localDayLooks();
 const w=weatherAt(plan),fc=dayTestWeather?null:currentForecast(),current=dayTestWeather||freshDayWeather(),city=dayTestWeather?'Тест':fc?.city||dayWeatherCity()||'Указать город';
 const dateLabel=new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',weekday:'long'}).format(new Date());
 const upper=todayOutfitSection();
 return '<div class="day-top"><div class="day-date">'+esc(dateLabel)+'</div>'+weatherCompact(current,city,fc)+'</div>'+upper+dayPlansSection();
}

function planDialog(id){
 const p=id==='new'?null:(state.day_plans||[]).find(x=>x.id===id);
 modal(p?'Изменить план':'Планы на день','<form id="day-plan-form" data-id="'+esc(p?.id||'')+'"><label>Название</label><input name="title" required maxlength="100" value="'+esc(p?.title||'')+'" placeholder="Семинар, встреча…"><label>Повод</label><select name="kind">'+planKinds.map(k=>'<option '+(p?.kind===k?'selected':'')+'>'+k+'</option>').join('')+'</select><label>Время</label><input type="time" name="time" required value="'+esc(p?.time||'12:00')+'"><label>Где</label><select name="place">'+['В помещении','На улице','В помещении и на улице'].map(x=>'<option '+(p?.place===x?'selected':'')+'>'+x+'</option>').join('')+'</select><button type="submit" class="primary">Сохранить</button>'+(p?button('Удалить план','day-delete:'+p.id,'quiet danger'):'')+'</form>');
}
async function storePlan(p){if(local){state.day_plans=state.day_plans||[];const i=state.day_plans.findIndex(x=>x.id===p.id);if(i<0)state.day_plans.push(p);else state.day_plans[i]=p;await persist()}else{await api('/day-plans','POST',p);state.day_plans=await api('/day-plans')}}
async function removePlan(id){if(local){state.day_plans=state.day_plans.filter(p=>p.id!==id);await persist()}else{await api('/day-plans/'+id,'DELETE');state.day_plans=await api('/day-plans')}}
function weatherCondition(w){
 const c=w?.weather_code;
 if(!w)return ['Нет данных','M12 8v4m0 4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'];
 if(c>=95)return ['Гроза','M13 2 4 14h7l-1 8 10-12h-7z'];
 if(w.snowing||[71,73,75,77,85,86].includes(c))return ['Снег','M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3'];
 if(w.raining||[51,53,55,56,57,61,63,65,66,67,80,81,82].includes(c))return ['Дождь','M5 15a4 4 0 1 1 1-7.9A6 6 0 0 1 17.5 9 3 3 0 0 1 19 15M8 17l-2 4m7-4-2 4m7-4-2 4'];
 if([45,48].includes(c))return ['Туман','M3 8h18M5 12h14M3 16h18'];
 if(c===0)return ['Ясно','M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0'];
 if(c===1||c===2)return ['Переменная облачность','M8 3v2M2 9h2m1-5 1 1M13 6l1-1M8 6a4 4 0 0 1 4 4M6 19a4 4 0 0 1 1-7.9A6 6 0 0 1 18 13a3 3 0 0 1 0 6Z'];
 if(c===3)return ['Пасмурно','M6 19a5 5 0 0 1 0-10 7 7 0 0 1 13 3 4 4 0 0 1 0 8H6z'];
 return ['Погода','M12 8v4m0 4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'];
}
function weatherDegrees(v){return Number.isFinite(v)?Math.round(v)+'°':'—'}
function weatherRain(fc,w){const values=(fc?.hours||[]).filter(h=>!fc?.current_time||h.time>=fc.current_time.slice(0,13)+':00').map(h=>h.weather?.precipitation_probability).filter(Number.isFinite);if(Number.isFinite(w?.precipitation_probability))values.push(w.precipitation_probability);return values.length?Math.max(...values):null}
function weatherCompact(w,city,fc){const [label,path]=weatherCondition(w),rain=weatherRain(fc,w);return '<button class="day-weather" data-action="day-weather" aria-label="'+esc(city+', '+label+', '+weatherDegrees(w?.temperature_c)+', ощущается '+weatherDegrees(w?.feels_like_c)+(rain!==null?', осадки до '+rain+'%':''))+'">'+icon(path)+'<span class="weather-city">'+esc(city)+'</span><strong>'+esc(weatherDegrees(w?.temperature_c))+'</strong>'+ (Number.isFinite(w?.feels_like_c)?'<small class="weather-feels">ощущается '+esc(weatherDegrees(w.feels_like_c))+'</small>':'')+(rain!==null?'<span class="weather-rain" title="Максимальная вероятность осадков до конца дня">'+icon('M12 3C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-12Z')+rain+'%</span>':'')+'</button>'}
function weatherDialog(){
 const fc=dayTestWeather?null:currentForecast(),w=dayTestWeather||freshDayWeather(),city=dayTestWeather?'Тестовый прогноз':fc?.city||dayWeatherCity()||'Указать город',rain=weatherRain(fc,w),[label,path]=weatherCondition(w);
 const form='<details class="weather-settings" '+(!w?'open':'')+'><summary>Изменить город</summary><form id="day-weather-form"><label>Город</label><input name="city" required value="'+esc(dayWeatherCity())+'" placeholder="Санкт-Петербург"><button type="submit" class="primary">Получить прогноз</button></form>'+button('Моё местоположение','weather','quiet')+'</details>';
 const metric=(name,value)=>'<div><span>'+esc(name)+'</span><strong>'+esc(value)+'</strong></div>';
 const hours=(fc?.hours||[]).filter(h=>!fc?.current_time||h.time>=fc.current_time.slice(0,13)+':00');
 const hourly=hours.length?'<h3>По часам</h3><div class="weather-hourly">'+hours.map(h=>{const x=h.weather,[desc,p]=weatherCondition(x);return '<div><span>'+esc(h.time.slice(11,16))+'</span>'+icon(p)+'<strong>'+esc(weatherDegrees(x.temperature_c))+'</strong><span>'+esc(Number.isFinite(x.precipitation_probability)?x.precipitation_probability+'%':'—')+'</span><span class="sr-only">'+esc(desc)+'</span></div>'}).join('')+'</div>':'';
 modal('Погода', (w?'<div class="weather-detail-head"><div><span>'+esc(city)+'</span><strong>'+esc(weatherDegrees(w.temperature_c))+'</strong><p>'+esc(label)+'</p></div>'+icon(path)+'</div><div class="weather-metrics">'+metric('Ощущается',weatherDegrees(w.feels_like_c))+metric('Осадки до конца дня',rain===null?'—':rain+'%')+metric('Ветер',Number.isFinite(w.wind_kph)?Math.round(w.wind_kph)+' км/ч':'—')+metric('Влажность',Number.isFinite(w.humidity)?w.humidity+'%':'—')+metric('Мин. / макс.',fc?weatherDegrees(fc.min)+' / '+weatherDegrees(fc.max):'—')+'</div>'+hourly:'<p>Прогноз пока недоступен.</p>')+form+(demo?dayWeatherTestForm(w):''));
}
function dayWeatherTestForm(w){return '<details class="weather-settings" '+(dayTestWeather?'open':'')+'><summary>Тестирование погоды</summary><form id="day-test-weather-form"><label>Температура, °C</label><input name="temp" type="number" min="-40" max="45" required value="'+esc(dayTestWeather?.temperature_c??w?.temperature_c??2)+'"><label>Ощущается, °C</label><input name="feel" type="number" min="-60" max="55" placeholder="Как температура" value="'+esc(dayTestWeather?.feels_like_c??'')+'"><label>Условия</label><select name="condition">'+[['0','Ясно'],['3','Пасмурно'],['63','Дождь'],['73','Снег']].map(([v,n])=>'<option value="'+v+'" '+(String(dayTestWeather?.weather_code??3)===v?'selected':'')+'>'+n+'</option>').join('')+'</select><label>Ветер, км/ч</label><input name="wind" type="number" min="0" max="120" value="'+esc(dayTestWeather?.wind_kph??10)+'"><button class="primary" type="submit">Применить тестовую погоду</button></form>'+button('Вернуть реальную погоду','day-weather-reset','quiet')+'</details>'}
function applyDayTestWeather(f){const t=Number(f.get('temp')),feel=f.get('feel'),c=Number(f.get('condition'));dayTestWeather={temperature_c:t,feels_like_c:feel===''?t:Number(feel),weather_code:c,raining:c===63,snowing:c===73,wind_kph:Number(f.get('wind')),precipitation_probability:c===63||c===73?100:0};daySelectedPairKey=null;dayKey='';close();render()}
async function fetchDayWeather(city,automatic=false){
 let f;
 if(!local){f=await api('/weather/day','POST',{city,date:date()})}
 else {let loc;if(demo&&city==='Санкт-Петербург')loc={name:city,latitude:59.9343,longitude:30.3351};else{const g=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(city)+'&count=1&language=ru',{signal:AbortSignal.timeout(12000)});if(!g.ok)throw Error('Не удалось найти город');loc=(await g.json()).results?.[0];if(!loc)throw Error('Город не найден');}
 const q=new URLSearchParams({latitude:loc.latitude,longitude:loc.longitude,timezone:'auto',forecast_days:'2',current:'temperature_2m,apparent_temperature,rain,snowfall,wind_speed_10m,weather_code,relative_humidity_2m',hourly:'temperature_2m,apparent_temperature,rain,snowfall,wind_speed_10m,weather_code,relative_humidity_2m,precipitation_probability',daily:'temperature_2m_min,temperature_2m_max'});
 const r=await fetch('https://api.open-meteo.com/v1/forecast?'+q,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Прогноз недоступен');const v=await r.json(),h=v.hourly,c=v.current;const toWeather=(temp,feel,rain,snow,wind,code,humidity,probability)=>({temperature_c:temp,feels_like_c:feel,raining:rain>0,snowing:snow>0,wind_kph:wind,weather_code:code,rain_adaptation_safe:Number.isFinite(code),humidity,precipitation_probability:probability});f={city:loc.name,date:v.daily.time[0],source:'Open-Meteo',current_time:c.time,min:v.daily.temperature_2m_min[0],max:v.daily.temperature_2m_max[0],current:toWeather(c.temperature_2m,c.apparent_temperature,c.rain,c.snowfall,c.wind_speed_10m,c.weather_code,c.relative_humidity_2m),hours:h.time.map((t,i)=>({time:t,weather:toWeather(h.temperature_2m[i],h.apparent_temperature[i],h.rain[i],h.snowfall[i],h.wind_speed_10m[i],h.weather_code[i],h.relative_humidity_2m[i],h.precipitation_probability[i])})).filter(x=>x.time.startsWith(v.daily.time[0]))}}
 if(!Number.isFinite(f?.current?.temperature_c)||!Number.isFinite(f?.current?.feels_like_c))throw Error('Прогноз недоступен');
 dayForecast=f;weather=f.current;noteDayWeather(weather);state.weather_cache={city,forecast:f,savedAt:Date.now()};if(automatic){if(local)try{localStorage.setItem(STORAGE+'-weather',JSON.stringify(state.weather_cache))}catch{}dayKey='';if(section==='today')render();return}await putState('profile',{...state.profile,home_city:city});await putState('preferences',{...state.preferences,use_weather:true});dayKey='';close();render();weatherDialog();
}
function integrationsView(){const caps=state.integration_status||{};const services=[['Стилист и рекомендации','GigaChat / YandexGPT / совместимый API','text'],['Анализ фото','Мультимодальный провайдер','vision'],['Каталожные фото','Графический провайдер','catalog'],['Виртуальная примерка','Графический провайдер','tryon'],['Погода','Open-Meteo / Яндекс Погода','weather']];modal('Интеграции','<div class="integration-list">'+services.map(([title,desc,key])=>'<div><strong>'+title+'</strong><small>'+desc+'</small><span>'+esc(caps[key]?.configured?'Настроено · '+caps[key].provider:key==='weather'&&local?'Open-Meteo · тестовый режим':'Не подключено')+'</span></div>').join('')+'</div><p class="note">Ключи хранятся на сервере. Настройка провайдера не означает подтверждённое качество. Платные запросы не выполняются автоматически.</p>')}
async function initDay(){startDayWeatherRefresh();if(local){state.day_plans=state.day_plans||[]}else{state.day_plans=await api('/day-plans');state.integration_status=await api('/integrations/status')}}

async function restoreDayWeather(){const city=dayWeatherCity();if(!city||(!demo&&!state.preferences.use_weather))return;let cached=state.weather_cache;if(local)try{const small=JSON.parse(localStorage.getItem(STORAGE+'-weather')||'null');if(small&&(!cached||small.savedAt>cached.savedAt))cached=small}catch{}if(cached?.city===city&&Date.now()-cached.savedAt<30*60*1000&&cached.forecast?.date===date()&&Number.isFinite(cached.forecast?.current?.weather_code)&&cached.forecast?.hours?.some(h=>Number.isFinite(h.weather?.precipitation_probability))){dayForecast=cached.forecast;weather=dayForecast.current;noteDayWeather(weather,cached.savedAt);dayKey='';render();return}try{await fetchDayWeather(city,true)}catch{/* No fabricated weather, no blocking startup. */}}

function dayRenderCards(){dayLooks.forEach(p=>requestOutfitRender(p));const shown=new Set(publishedLookOptions().map(p=>outfitKey(p.garment_ids)));const ready=dayLooks.map((p,i)=>shown.has(outfitKey(p.garment_ids))?'':readyOutfitCard(p,'day-open:'+i)).filter(Boolean),drafts=dayLooks.map((p,i)=>matchingRender(p.garment_ids,p.rendered)?'':draftOutfitRow(p,'day-open:'+i)).filter(Boolean);return (ready.length?'<div class="ready-look-grid">'+ready.join('')+'</div>':'<p class="note">'+(shown.size?'Готовые образы выше. Отдельная визуализация под планы и погоду пока недоступна.':'Нет проверенных визуализаций для сегодняшних планов.')+'</p>')+(drafts.length?'<details class="style-drafts"><summary>Черновики · '+drafts.length+'</summary>'+drafts.join('')+'</details>':'')}

let dayScene=null,dayVisibleLooks=[];
let dayPairs=[],daySelectedPairKey=null;
function dayPairVerified(pair){const inside=pair.indoor,outside=pair.outdoor;if(!inside||!outside||!pairedCompatible(inside.garment_ids,outside.garment_ids))return false;const a=matchingRender(inside.garment_ids,inside.rendered),b=matchingRender(outside.garment_ids,outside.rendered);if(!a||!b)return false;if(outfitKey(inside.garment_ids)===outfitKey(outside.garment_ids))return a.source_key===b.source_key;if(ownerApprovedDemo(inside.garment_ids,a)&&ownerApprovedDemo(outside.garment_ids,b))return a.review.approval_id===b.review.approval_id&&a.review.pair_key===b.review.pair_key&&a.review.pair_scene==='indoor'&&b.review.pair_scene==='outdoor';return b.review?.pair?.passed===true&&b.review?.pair_scene==='outdoor'&&Array.isArray(b.review?.pair_base_ids)&&outfitKey(b.review.pair_base_ids)===outfitKey(inside.garment_ids)}
function dayOutfitPairs(){const plan=selectedPlan(),w=weatherAt(plan);return buildPairedOutfits(publishedLookOptions(),w,state.garments)}
// Browsing existing paired images is independent of the weather recommendation gate.
function availablePublishedPairs(rows){const groups=new Map();for(const p of rows){const key=pairedKey(p.garment_ids);let g=groups.get(key);if(!g){g={key,base:pairedBase(p.garment_ids),indoor:null,outdoors:[]};groups.set(key,g)}if(outfitKey(p.garment_ids)===key)g.indoor=p;else g.outdoors.push(p)}const result=[];for(const g of groups.values()){if(!g.indoor)continue;for(const outside of g.outdoors){const pair={key:g.key,base:g.base,indoor:g.indoor,outdoor:outside};if(dayPairVerified(pair)){result.push(pair);break}}}return result}
function selectTodayPairs(rows,w,wardrobe,plan=selectedPlan(),scene=dayScene||'outdoor'){
 const ctx=recommendationContext(plan),t=w?.feels_like_c??w?.temperature_c,known=Number.isFinite(t);
 const ranked=rankRegistry(expandedReadyRegistry(rows),ctx),groups=new Map();
 for(const p of ranked){if(!matchingRender(p.garment_ids,p.rendered))continue;const key=pairedKey(p.garment_ids),base=pairedBase(p.garment_ids),g=groups.get(key)||{key,base,indoor:null,outdoors:[]};if(outfitKey(p.garment_ids)===key){if(!g.indoor)g.indoor=p}else g.outdoors.push(p);groups.set(key,g)}
 const recommended=[],other=[];
 for(const g of groups.values()){
 const inside=g.indoor;const compatible=g.outdoors.filter(o=>!inside||dayPairVerified({indoor:inside,outdoor:o}));
 const candidates=compatible.map(o=>({...o,weather_assessment:homeWeatherAssessment(o.garment_ids,wardrobe.filter(g=>catalogUsable(g)),w,state.preferences)})).filter(o=>known&&o.weather_assessment.status!=='blocked');
 const good=candidates.find(o=>o.weather_assessment.status==='ready')||candidates[0];
 const same=inside&&known&&inside.rendered?.scene!=='indoor'&&inside.rendered?.review?.pair_scene!=='indoor'&&outfitWeatherReady(inside.garment_ids,w)?inside:null;
 const outside=good||(same?{...same,weather_assessment:homeWeatherAssessment(same.garment_ids,wardrobe.filter(g=>catalogUsable(g)),w,state.preferences)}:null);
 const pair={key:g.key,base:g.base,indoor:inside,outdoor:outside?{...outside,weather_additions:comfortForLook(outside.garment_ids,w).additions.filter(x=>x.hidden)}:null,contextMatched:true};
 if(scene==='indoor'&&inside||scene==='outdoor'&&outside){recommended.push(pair)}
 // No weather-qualified recommendations until a forecast is available.
 }
 const value=p=>p[scene]?.recommendation?.score??-Infinity;
 recommended.sort((a,b)=>(scene==='outdoor'?Number(a.outdoor?.weather_assessment?.status==='conditional')-Number(b.outdoor?.weather_assessment?.status==='conditional'):0)||value(b)-value(a));other.sort((a,b)=>value(b)-value(a));
 return {pairs:recommended,heading:recommended.length?'Что наденем сегодня?':scene==='outdoor'&&!known?'Уточняем погоду':'Нет подходящих готовых образов'};
}

const daySceneChoices=new Map();
function homeIndoorPlan(plan){return !!plan&&String(plan.place||'').trim()==='В помещении'}
function selectHomePairs(rows,w,wardrobe,plan){
 return selectTodayPairs(rows,w,wardrobe,plan,homeIndoorPlan(plan)?'indoor':'outdoor').pairs;
}
function homeSceneForPair(pair){const preferred=daySceneChoices.get(pair.key);return preferred&&pair[preferred]?preferred:homeIndoorPlan(selectedPlan())&&pair.indoor?'indoor':pair.outdoor?'outdoor':'indoor'}
function homeVisiblePair(pair){const scene=homeSceneForPair(pair),p=pair[scene];return {...p,pairKey:pair.key,pair_base_ids:pair.base,pair_scene:scene,contextMatched:true,title:pair.indoor?.title||pair.outdoor?.title||'Образ',garment_ids:p.garment_ids,unavailable:false}}
function homeSceneSwitch(pair,scene){
 const paths={outdoor:'M12 3L6 11h3l-5 7h7v4h2v-4h7l-5-7h3L12 3z',indoor:'M3 11l9-8 9 8M5 10v11h14V10M9 21v-7h6v7'};
 return '<div class="home-scene-switch" role="group" aria-label="Версия образа">'+[['outdoor','На улице'],['indoor','В помещении']].map(([key,label])=>'<button type="button" class="'+(scene===key?'active':'')+'" aria-label="'+label+'" aria-pressed="'+(scene===key)+'" title="'+(pair[key]?label:'Нет подходящей версии')+'" '+(!pair[key]?'disabled':'data-action="day-pair-scene:'+esc(encodeURIComponent(pair.key))+':'+key+'"')+'>'+icon(paths[key])+'</button>').join('')+'</div>';
}
function homeCardCounter(i){
 if(dayPairs.length<=1)return '';
 return '<div class="day-carousel-controls" aria-label="Переключение образов"><button type="button" data-day-step="-1" aria-label="Предыдущий образ" '+(i===0?'disabled':'')+'>'+icon('M15 18l-6-6 6-6')+'</button><span>'+(i+1)+' / '+dayPairs.length+'</span><button type="button" data-day-step="1" aria-label="Следующий образ" '+(i===dayPairs.length-1?'disabled':'')+'>'+icon('M9 18l6-6-6-6')+'</button></div>';
}
function homeSetPairScene(value){
 const split=value.lastIndexOf(':'),key=decodeURIComponent(value.slice(0,split)),scene=value.slice(split+1),index=dayPairs.findIndex(p=>p.key===key);
 if(key.startsWith('fallback:')){homeSetFallbackScene(key,scene);return;}
 if(index<0||!['indoor','outdoor'].includes(scene)||!dayPairs[index][scene])return;
 daySceneChoices.set(key,scene);daySelectedPairKey=key;dayVisibleLooks[index]=homeVisiblePair(dayPairs[index]);
 const track=document.getElementById('day-carousel'),card=track?.children[index];
 if(card){const left=track.scrollLeft;card.outerHTML=dayOutfitCard(dayVisibleLooks[index],index);track.scrollLeft=left;const detail=document.getElementById('day-outfit-details');if(detail){detail.dataset.index=String(index);detail.innerHTML=dayOutfitDescription(dayVisibleLooks[index],index)}dayUpdateAdvice(index);const counter=document.getElementById('day-carousel-count');if(counter)counter.textContent=(index+1)+' / '+dayPairs.length;}
}
function todayOutfitSection(){
 const plan=selectedPlan(),w=todayComfortWeather(plan),rows=publishedLookOptions();dayPairs=selectHomePairs(rows,w,state.garments,plan);
 const scene=homeIndoorPlan(plan)?'indoor':'outdoor',ready=dayPairs.some(p=>p[scene]);
 const shortage=Math.max(0,HOME_READY_TARGET-dayPairs.filter(p=>p[scene]&&(scene!=='outdoor'||p.outdoor?.weather_assessment?.issues?.length===0)).length);
 if(shortage&&!local&&state.preferences?.outfit_generation_mode==='auto'&&autoRenderAvailable()&&budgetRoom()>0)queueHomeCandidates(homeGenerationCandidates(plan,w,scene,shortage));
 const fallback=!ready?recommendationDraft(plan,w,scene):null,missing=!ready&&!fallback&&scene==='outdoor'?incompleteWeatherLook(plan,w):null;
 if(fallback){homeCoverageQueue(fallback);const i=dayPairs.findIndex(p=>p.key===pairedKey(fallback.garment_ids));if(i>0)dayPairs.unshift(...dayPairs.splice(i,1));}
 if(!dayPairs.some(p=>p.key===daySelectedPairKey))daySelectedPairKey=dayPairs[0]?.key||null;
 dayVisibleLooks=dayPairs.map(homeVisiblePair);
 const cards=dayVisibleLooks.length?'<div id="day-carousel" class="ready-look-grid" data-count="'+dayVisibleLooks.length+'" aria-label="Галерея образов">'+dayVisibleLooks.map((p,i)=>dayOutfitCard(p,i)).join('')+'</div>':homeCoverageMarkup(plan,w,scene,fallback,missing);
 const current=homeDisplayedLook();
 return '<section class="day-section home-published"><div class="section-title"><h1>Что наденем сегодня?</h1>'+button('Все луки','look:library','quiet')+'</div>'+cards+'<div class="day-outfit-details" id="day-outfit-details" data-index="'+dayCurrentIndex()+'">'+dayOutfitDescription(current,dayCurrentIndex())+'</div>'+'<div id="day-wardrobe-gaps">'+(current?homeCoverageMarkup(plan,w,'outdoor',null,current,false):'')+'</div></section>';
}
/* Home coverage: verified photo -> wearable composition -> explicit wardrobe gaps. */
function homeWeatherKnown(w){return Number.isFinite(w?.feels_like_c??w?.temperature_c)}
function homeCandidateRows(plan,w,scene){
 const ctx=recommendationContext(plan),rows=[...currentPlans().filter(p=>planQualityCurrent(p)),...expandedReadyRegistry(publishedLookOptions())];
 const ranked=rankRegistry(rows,ctx),seen=new Set();
 const unique=ranked.filter(p=>{const k=outfitKey(p.garment_ids);if(seen.has(k)||!renderEligible(p.garment_ids))return false;seen.add(k);return true});
 return unique;
}
// Fill multiple distinct weather-ready bases; footwear belongs to both scenes.
const HOME_READY_TARGET=6;
function homeDraftsFromRows(rows,plan,w,scene,limit=HOME_READY_TARGET){
 const found=[],seen=new Set(),baseSeen=new Set(),coreCounts=new Map(),ctx=recommendationContext(plan),wardrobe=state.garments.filter(g=>g.availability==='available'&&catalogUsable(g));
 if(scene==='outdoor'&&!homeWeatherKnown(w))return found;
 for(const p of rows){
  const base=pairedBase(p.garment_ids),shoe=base.find(id=>getBy('garments',id)?.profile?.category==='Обувь');
  const bases=[base];
  if(scene==='outdoor'&&shoe){
   const t=w.feels_like_c??w.temperature_c;
   for(const g of wardrobe.filter(g=>g.profile?.category==='Обувь'&&g.id!==shoe)){
    const pass=weatherPassport(g);
    if(pass.min!==null&&pass.max!==null&&t>=pass.min&&(w.max_feels_like_c??t)<=pass.max)bases.push(base.map(id=>id===shoe?g.id:id));
   }
  }
  for(const candidateBase of bases){
   const baseKey=outfitKey(candidateBase);if(baseSeen.has(baseKey))continue;
   const core=outfitKey(candidateBase.filter(id=>!['Обувь','Сумка'].includes(getBy('garments',id)?.profile?.category)));
   if((coreCounts.get(core)||0)>=2)continue;
   const variants=scene==='indoor'?[candidateBase]:[...(baseKey===outfitKey(base)?[p.garment_ids]:[]),...pairedLayerOptions(candidateBase,w,wardrobe).map(x=>x.ids)];
   for(const initial of variants){
    const q=scene==='outdoor'?comfortForLook(initial,w):{missing:[],additions:[]};
    if(q.missing.length)continue;
    const ids=[...new Set([...initial,...q.additions.filter(x=>!x.hidden).map(x=>x.garment_id)])],key=outfitSourceKey(ids);
    if(seen.has(key)||!renderEligible(ids)||matchingRender(ids,null)||scene==='outdoor'&&!outfitWeatherReady(ids,w))continue;
    seen.add(key);
    const checked=rankRegistry([{...p,garment_ids:ids,rendered:null}],ctx)[0],assessment=checked?.recommendation?.exact;
    if(!assessment?.quality_passed)continue;
    const actualBase=pairedBase(ids);
    if(scene==='outdoor'&&(!renderEligible(actualBase)||!pairedCompatible(actualBase,ids)))continue;
    if(scene==='outdoor'&&!rankRegistry([{garment_ids:actualBase,rendered:null}],ctx)[0]?.recommendation?.exact?.quality_passed)continue;
    found.push({...p,...assessment,garment_ids:ids,rendered:null,complete:true,quality_passed:true,pair_base_ids:actualBase,pair_scene:scene,weather_context:scene==='outdoor'?w:null,weather_additions:q.additions.filter(x=>x.hidden),source_key:key,note:'Подходящий состав из вашего гардероба. Фото пока не готово.'});
    baseSeen.add(baseKey);coreCounts.set(core,(coreCounts.get(core)||0)+1);break;
   }
   if(found.length>=limit)return found;
  }
 }
 return found;
}
function homeDraftFromRows(rows,plan,w,scene){return homeDraftsFromRows(rows,plan,w,scene,1)[0]||null;}
// Keep fallback composition search off the rendering thread.
let homeFreshJob=null;
function homeFreshCandidates(plan,w,scene){
 const prompt=planPrompt(plan)+' · '+(scene==='indoor'?'В помещении':'На улице');
 const {input,key}=styleInput(prompt,scene==='outdoor'?w:null,{limit:24,appearance:{},liked_keys:[],rejected_keys:[]});
 if(homeFreshJob?.key===key)return homeFreshJob.rows||[];
 if(document.hidden)return [];
 const job={key,rows:null};homeFreshJob=job;
 queueStyle(input,key).then(rows=>{
  if(homeFreshJob!==job)return;
  job.rows=Array.isArray(rows)?rows:[];
  if(section==='today'&&!document.hidden)render();
 }).catch(()=>{if(homeFreshJob===job)job.rows=[]});
 return [];
}
function homeGenerationCandidates(plan,w,scene,limit=HOME_READY_TARGET){
 if(scene==='outdoor'&&!homeWeatherKnown(w))return [];
 const rows=homeCandidateRows(plan,w,scene),fresh=homeFreshCandidates(plan,w,scene);
 const combined=[...rows,...rankRegistry(fresh.filter(p=>p.complete&&p.quality_passed),recommendationContext(plan))];
 return homeDraftsFromRows(combined,plan,w,scene,limit);
}
function recommendationDraft(plan,w,scene){return homeGenerationCandidates(plan,w,scene,1)[0]||null;}

function homeGapAdvice(plan,w,scene,partial){
 const wardrobe=state.garments.filter(g=>catalogUsable(g)&&g.availability!=='archived'),available=wardrobe.filter(g=>g.availability==='available'),gaps=new Map();
 const add=(key,title,reason,predicate)=>{const owned=wardrobe.filter(predicate);if(available.some(predicate))return;gaps.set(key,{key,title,reason,owned:owned.length>0})};
 const type=(g,re)=>re.test(comfortKind(g));const category=c=>g=>g.profile?.category===c;
 const hasDress=available.some(category('Платье / комбинезон'));
 if(!hasDress){add('top','Верх','Для базовых сочетаний.',category('Верх'));add('bottom','Низ','Для базовых сочетаний.',category('Низ'))}
 add('shoe','Обувь','Чтобы собрать законченный образ.',category('Обувь'));
 if(scene==='outdoor'&&homeWeatherKnown(w)){
  const t=w.feels_like_c??w.temperature_c,wet=w.raining||w.snowing,wind=Number(w.wind_kph)||0;
  if(t<15)add('outer',t<=0?'Утеплённая верхняя одежда':'Верхняя одежда по сезону','Для прогулок в такую погоду.',g=>pairedOuter(g)&&(t>=10||type(g,t<=0?/пуховик|парка|дубл[её]н|зимн|утепл/i:/пуховик|парка|пальто|дубл[её]н|зимн|утепл/i)));
  if(t<=5)add('middle','Тёплый свитер или водолазка','Для дополнительного тепла.',g=>type(g,/свитер|водолаз|свитшот|худи|кардиган|джемпер/i));
  if(t<=0)add('wintershoe','Закрытые зимние ботинки или сапоги','Для холодной погоды.',g=>{const p=weatherPassport(g);return p.role==='shoe'&&p.min!==null&&(p.min<=t||sockCompensates(g,p,t))&&t<=p.max});
  if(partial?.garment_ids?.length)for(const code of weatherPreflight(partial.garment_ids,available,w,state.preferences)){const [kind,id]=code.split(':');if(id){const g=available.find(x=>x.id===id);if(g)gaps.set(code,{key:code,title:g.name,reason:weatherFailureText(code,available),garment_id:id,owned:true,detail:true})}else if(!kind.startsWith('missing_')&&!gaps.has(kind)){gaps.set(kind,{key:kind,title:'Погодная совместимость',reason:weatherFailureText(code,available),detail:true,owned:true})}}
  const q=assessComfort(partial?.garment_ids||[],available,w,state.preferences);
  for(const x of q.requirements.filter(x=>x.status==='missing'))add(x.kind,x.title,'Поможет дополнить образ в текущую погоду.',g=>comfortMatches(g,x.kind));
  for(const x of q.requirements.filter(x=>x.conditional&&x.status==='available'))gaps.set('socks-adaptation',{key:'socks-adaptation',title:x.title,reason:'Наденьте тёплые носки с этими сапогами.',detail:true,owned:true});
  if(w.raining&&wind<35)add('umbrella','Зонт','Пригодится в дождливые дни.',g=>type(g,/зонт/i));
  if(w.raining&&wind>=35)add('raincoat','Водостойкая куртка или плащ','В сильный ветер удобнее зонта.',g=>pairedOuter(g)&&(g.profile?.rain_suitable===true&&g.profile?.weather_confirmed===true||type(g,/дождевик|непромокаем/i)));
  if(t<=-15){const verified=g=>g.profile?.temperature_confirmed===true&&Number.isFinite((g.profile.temperature_range||g.profile.style_attributes?.temperature_range)?.min_c)&&(g.profile.temperature_range||g.profile.style_attributes?.temperature_range).min_c<=t;
   add('deepouter','Верхняя одежда для сильного мороза','Нужно подтвердить температурный диапазон.',g=>pairedOuter(g)&&verified(g));
   add('deepshoe','Обувь для сильного мороза','Нужно подтвердить температурный диапазон.',g=>category('Обувь')(g)&&verified(g))}
 }
 return [...gaps.values()];
}
function incompleteWeatherLook(plan,w){
 if(!homeWeatherKnown(w))return null;
 const rows=homeCandidateRows(plan,w,'outdoor');return rows.find(p=>pairedWeatherOK(p.garment_ids,w))||rows[0]||homePartialPieces(plan,w);
}
function homeCoverageQueue(p){return queueHomeCandidates(p?[p]:[]);}
function queueHomeCandidates(candidates){
 if(local||state.preferences?.outfit_generation_mode!=='auto'||!autoRenderAvailable())return 0;
 const budget=state.outfit_budget,failed=new Set(budget?.failed_source_keys||[]),pending=[...outfitJobs.values()].filter(j=>j.status==='queued').length;
 let room=Math.min(HOME_READY_TARGET,Math.max(0,budgetRoom()-pending)),count=0;
 for(const p of [...candidates].sort((a,b)=>Number(!!matchingRender(b.pair_base_ids||b.garment_ids,null))-Number(!!matchingRender(a.pair_base_ids||a.garment_ids,null)))){
  if(room<=0||!p?.quality_passed||!renderEligible(p.garment_ids))continue;
  const base=p.pair_base_ids||pairedBase(p.garment_ids);
  let job=p;
  if(p.pair_scene==='outdoor'&&!matchingRender(base,null)){
   const a=rankRegistry([{garment_ids:base,rendered:null}],recommendationContext(selectedPlan()))[0]?.recommendation?.exact;
   if(!a?.quality_passed)continue;
   job={...a,title:p.title,garment_ids:base,rendered:null,pair_base_ids:base,pair_scene:'indoor',weather_context:null,complete:true,quality_passed:true};
  }
  const key=outfitSourceKey(job.garment_ids);
  if(failed.has(key)||outfitJobs.has(key)||matchingRender(job.garment_ids,null))continue;
  if(requestOutfitRender({...job,home_priority:true},true)){count++;room--;}
 }
 return count;
}

const HOME_GAP_COPY={
 head:['Шапка','Добавить шапку','Аксессуар','Шапка'],
 neck:['Шарф','Добавить шарф','Аксессуар','Шарф'],
 hands:['Перчатки','Добавить перчатки','Аксессуар','Перчатки'],
 legs:['Термобельё','Добавить термобельё','Низ','Термобельё'],
 tights:['Колготки','Добавить колготки','Аксессуар','Колготки'],
 socks:['Носки','Добавить носки','Аксессуар','Носки'],
 umbrella:['Зонт','Добавить зонт','Аксессуар','Зонт'],
 raincoat:['Дождевик','Добавить дождевик','Верхняя одежда','Дождевик'],
 outer:['Верхняя одежда','Добавить куртку','Верхняя одежда',''],
 middle:['Свитер','Добавить свитер','Верх','Свитер'],
 wintershoe:['Ботинки','Добавить ботинки','Обувь','Ботинки'],
 deepouter:['Зимняя одежда','Добавить зимнюю куртку','Верхняя одежда',''],
 deepshoe:['Зимняя обувь','Добавить зимнюю обувь','Обувь',''],
 shoe:['Обувь','Добавить обувь','Обувь',''],
 top:['Верх','Добавить верх','Верх',''],
 bottom:['Низ','Добавить низ','Низ','']
};
function homeGapCopy(g){return HOME_GAP_COPY[g.key]||[g.reason,'Добавить вещь','','']}
function homeGapButton(g){if(g.garment_id)return '<button type="button" class="home-gap-add quiet" data-action="home-weather-edit:'+esc(g.garment_id)+'">Уточнить характеристики</button>';if(g.owned||g.detail)return '';return '<button type="button" class="home-gap-add quiet" data-action="home-add:'+esc(g.key)+'">'+esc(homeGapCopy(g)[1])+'</button>'}

const HOME_GAP_TIPS={
 umbrella:'Сегодня дождь, а в гардеробе пока нет зонта. Не помешало бы добавить, правда?',
 raincoat:'Сегодня дождливо и ветрено. Может, добавим дождевик или непромокаемую куртку?',
 head:'На улице холодно, а шапки в гардеробе пока нет. Есть любимая?',
 neck:'В такую погоду шарф очень пригодится. Добавим?',
 hands:'Сегодня прохладно. А перчатки у вас есть?',
 legs:'На улице мороз. Термобельё под брюками сегодня не помешает.',
 tights:'В такую погоду под юбку пригодятся тёплые колготки. Есть такие?',
 socks:'В такую погоду пригодятся тёплые носки. Добавим?',
 outer:'На улице прохладно. Есть ещё куртка или пальто по сезону?',
 middle:'Сегодня хочется чего-нибудь потеплее. Может, у вас есть ещё свитер?',
 wintershoe:'В такую погоду лучше в тёплых ботинках или сапогах. Есть такие?',
 deepouter:'Сегодня сильный мороз. Есть верхняя одежда, рассчитанная на такую температуру?',
 deepshoe:'Сегодня сильный мороз. Есть обувь, в которой не замёрзнут ноги?',
 shoe:'Обуви в гардеробе пока не хватает. Покажите, в чём любите ходить.',
 top:'Может, добавим ещё что-нибудь из любимых вещей для верха?',
 bottom:'Есть ещё любимые брюки или юбки?'
};
let homeFallbackGaps=[];
function homeGapTip(g){if(g.detail)return g.reason;if(g.owned)return homeGapCopy(g)[0]+' уже есть в гардеробе, но сейчас недоступно.';return HOME_GAP_TIPS[g.key]||('В гардеробе пока не хватает: '+g.title.toLowerCase()+'. '+g.reason)}
function homeGapHelp(gaps,index){
 if(!gaps.length)return '';
 return '<button type="button" class="home-gap-help" data-action="home-gaps:'+esc(String(index))+'" aria-label="Советы по гардеробу" title="Советы по гардеробу"><span aria-hidden="true">!</span></button>';
}
function homeCardGaps(p,pair){const outside=pair?.outdoor;const w=todayComfortWeather(selectedPlan()),gaps=homeGapAdvice(selectedPlan(),w,outside?'outdoor':p?.pair_scene||'indoor',outside||p);if(outside?.weather_assessment?.cold_adaptation)gaps.push({key:'cold-adaptation',title:'Условно подходит',detail:true,owned:true,reason:'Перед выходом наденьте термобельё и тёплые носки; убедитесь, что пуховик и зимняя обувь подходят для этой температуры. Пока характеристики не подтверждены — только короткий выход.'});if(outside?.weather_assessment?.umbrella_id)gaps.push({key:'rain-adaptation',title:'Условно подходит',detail:true,owned:true,reason:'Только с зонтом, после проверки влагозащиты обуви и для короткого выхода. Избегайте луж; при сильном дожде выберите защищённую обувь и одежду.'});return gaps}

function homeAdviceGroups(gaps,wardrobe){
 const items=new Map(),add=[],other=[];
 for(const gap of gaps){
  if(gap.garment_id){
   if(!items.has(gap.garment_id))items.set(gap.garment_id,{...gap,issues:[]});
   items.get(gap.garment_id).issues.push(gap);continue;
  }
  if(gap.detail||gap.owned)other.push(gap);else add.push(gap);
 }
 const checks=[...items.values()].map(g=>({...g,garment:wardrobe.find(x=>x.id===g.garment_id)}));
 const uncertainTypes=new Set();
 for(const g of checks){
  const kinds=g.issues.map(x=>x.key.split(':')[0]),role=g.garment?weatherPassport(g.garment).role:null;
  // Don't suggest replacing an existing item merely because its characteristics are unconfirmed.
  const unresolved=kinds.some(k=>k.startsWith('unknown_')||k==='estimated_temperature'||k==='unverified_extreme_cold');
  const contradicted=kinds.some(k=>['confirmed_temperature','precipitation','wind'].includes(k));
  if(unresolved&&!contradicted&&role)uncertainTypes.add(role);
 }
 const filtered=add.filter(g=>!(uncertainTypes.has('shoe')&&['shoe','wintershoe','deepshoe'].includes(g.key))&&!(uncertainTypes.has('outer')&&['outer','deepouter','raincoat'].includes(g.key)));
 // Prefer the most specific clothing category when several rules request the same role.
 const unique=filtered.filter(g=>!(g.key==='shoe'&&filtered.some(x=>['wintershoe','deepshoe'].includes(x.key)))&&!(g.key==='wintershoe'&&filtered.some(x=>x.key==='deepshoe'))&&!(g.key==='outer'&&filtered.some(x=>x.key==='deepouter')));
 return {checks,add:unique,other};
}
function homeCheckCopy(g,w){
 const kinds=new Set(g.issues.map(x=>x.key.split(':')[0]));
 const t=w?.feels_like_c??w?.temperature_c,degree=Number.isFinite(t)?(t>0?'+':'')+Math.round(t)+' °C':'такую температуру';
 const questions=[],limits=[];
 if(kinds.has('confirmed_temperature'))limits.push('Подтверждённый температурный диапазон не подходит.');
 else if(['unknown_temperature','estimated_temperature','unverified_extreme_cold'].some(k=>kinds.has(k)))questions.push('Тепло при '+degree+'?');
 if(kinds.has('precipitation'))limits.push('По сохранённым данным вещь не защищает от осадков.');
 else if(kinds.has('unknown_precipitation'))questions.push(w?.snowing?'Есть защита от снега?':'Есть защита от дождя?');
 if(kinds.has('wind'))limits.push('По сохранённым данным вещь не защищает от сильного ветра.');
 else if(kinds.has('unknown_wind'))questions.push('Защищает от сильного ветра?');
 const known=['confirmed_temperature','unknown_temperature','estimated_temperature','unverified_extreme_cold','precipitation','unknown_precipitation','wind','unknown_wind'];
 for(const x of g.issues)if(!known.includes(x.key.split(':')[0]))limits.push(homeGapTip(x));
 return [...new Set([...limits,...questions])].join(' ');
}
function homeAdviceDialog(gaps,w,wardrobe){
 const groups=homeAdviceGroups(gaps,wardrobe);
 const section=(title,rows)=>rows.length?'<section class="home-advice-section"><h3>'+esc(title)+'</h3>'+rows.join('')+'</section>':'';
 const chevron='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
 const row=(title,description,visual,action,label)=>'<button type="button" class="home-advice-row" data-action="'+esc(action)+'" aria-label="'+esc(label+': '+title)+'"><span class="home-advice-thumb">'+visual+'</span><span class="home-advice-copy"><strong>'+esc(title)+'</strong><span class="home-advice-detail">'+esc(description)+'</span></span><span class="home-advice-action">'+esc(label)+chevron+'</span></button>';
 const checks=groups.checks.map(g=>row(g.garment?.name||g.title,homeCheckCopy(g,w),g.garment?photo(g.garment):'', 'home-check:'+g.garment_id,'Уточнить'));
 const additions=groups.add.map(g=>row(homeGapCopy(g)[0],g.key==='umbrella'?'В гардеробе пока нет. Сегодня пригодится.':homeGapTip(g),'<span class="home-advice-plus" aria-hidden="true">+</span>','home-add:'+g.key,'Добавить'));
 const notes=groups.other.map(g=>'<div class="home-advice-note">'+esc(homeGapTip(g))+'</div>');
 const t=w?.feels_like_c??w?.temperature_c,parts=[w?.raining?'Дождь':w?.snowing?'Снег':'',Number.isFinite(t)?'Ощущается '+(t>0?'+':'')+Math.round(t)+' °C':''].filter(Boolean);
 return '<div class="home-gap-dialog">'+(parts.length?'<div class="home-advice-weather">'+esc(parts.join(' · '))+'</div>':'')+section('Проверить вещи',checks)+section('Дополнить гардероб',additions)+section('Учесть',notes)+'</div>';
}
function homeOpenGaps(index){
 const p=dayVisibleLooks[Number(index)],pair=dayPairs[Number(index)];
 const gaps=index==='fallback'?homeFallbackGaps:p?homeCardGaps(p,pair):[];
 if(!gaps.length)return;
 modal('По погоде',homeAdviceDialog(gaps,todayComfortWeather(selectedPlan()),state.garments));
 const root=typeof document!=='undefined'?document.getElementById('modal'):null,closeButton=root?.querySelector('.close'),heading=root?.querySelector('.section-title h2');
 if(closeButton)closeButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
 if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
}

function homeAddGarment(key){
 const item=HOME_GAP_COPY[key];if(!item)return;
 close();if(local){uploadDialog()}else{garmentForm(null)}
 const root=document.querySelector('#modal');if(!root)return;
 const title=root.querySelector('h2');if(title)title.textContent=item[1];
 const form=root.querySelector('form');if(!form)return;
 
 if(!local){const cat=form.querySelector('[name=category]'),sub=form.querySelector('[name=subtype]');if(cat&&item[2])cat.value=item[2];if(sub&&item[3])sub.value=item[3]}
}
function homePartialPieces(plan,w){
 const wardrobe=state.garments.filter(g=>g.availability==='available'&&catalogUsable(g));
 const ids=[];for(const c of ['Верх','Низ','Обувь','Верхняя одежда','Платье / комбинезон']){const g=wardrobe.find(g=>g.profile?.category===c);if(g)ids.push(g.id)}
 return ids.length?{garment_ids:ids,title:'Ваши вещи',unranked:true}:null;
}

function homePreviewPhoto(plan,w,scene,target){
 const rows=rankRegistry(expandedReadyRegistry(publishedLookOptions()),recommendationContext(plan));
 const ids=target?.garment_ids||[],wanted=new Set(ids),t=w?.feels_like_c??w?.temperature_c;
 const score=p=>{const overlap=p.garment_ids.filter(id=>wanted.has(id)).length;const sameBase=ids.length&&pairedKey(ids)===pairedKey(p.garment_ids);return (sameBase?100:0)+(ids.length?30*overlap/Math.max(ids.length,p.garment_ids.length):0)+(scene==='outdoor'&&homeWeatherKnown(w)&&pairedWeatherOK(p.garment_ids,w)?5:0)+(p.recommendation?.score||0)*.05};
 const options=rows.filter(p=>{const r=matchingRender(p.garment_ids,p.rendered);if(!r||!renderEligible(p.garment_ids))return false;const tag=r.review?.pair_scene||r.scene;return scene==='outdoor'?tag==='outdoor'&&homeWeatherKnown(w)&&outfitWeatherReady(p.garment_ids,w):tag==='indoor'||(!tag&&outfitKey(p.garment_ids)===pairedKey(p.garment_ids))});
 return options.filter(p=>!ids.length||pairedKey(ids)===pairedKey(p.garment_ids)||p.garment_ids.filter(id=>wanted.has(id)).length>=Math.ceil(Math.min(ids.length,p.garment_ids.length)*.6)).sort((a,b)=>score(b)-score(a))[0]||null;
}

function homeArchivePreview(plan,w,scene,target){
 if(scene!=='outdoor'||!homeWeatherKnown(w))return null;
 const wardrobe=state.garments.filter(g=>catalogUsable(g)),wanted=new Set(target?.garment_ids||[]);
 const rows=rankRegistry(expandedReadyRegistry(publishedLookOptions()),recommendationContext(plan));
 return rows.filter(p=>{const r=matchingRender(p.garment_ids,p.rendered);return r&&renderEligible(p.garment_ids)&&(r.review?.pair_scene||r.scene)==='outdoor'})
 .map(p=>{const errors=weatherPreflight(p.garment_ids,wardrobe,w,state.preferences);const overlap=p.garment_ids.filter(id=>wanted.has(id)).length;const severe=errors.filter(e=>/^(precipitation:|confirmed_temperature:|unverified_extreme_cold:|outerwear$|warm_layer$|footwear$|missing_)/.test(e)).length;return {p,score:severe*100+errors.length*10-overlap*.1}})
 .sort((a,b)=>a.score-b.score)[0]?.p||null;
}

let homeFallbackPair=null,homeFallbackSelection=null,homeFallbackCandidate=null,homeFallbackActiveScene=null;
function homeDisplayedLook(){const ready=dayVisibleLooks[dayCurrentIndex()];if(ready)return ready;const pair=homeFallbackPair,scene=pair&&homeFallbackActiveScene;const p=pair?.[scene]||homeFallbackCandidate;return p?.garment_ids?.length?{...p,pairKey:pair?.key,pair_scene:scene||(homeIndoorPlan(selectedPlan())?'indoor':'outdoor'),homePreview:true}:null;}
function homeFallbackPairFor(preview,scene,plan){
 const key=pairedKey(preview.garment_ids),base=pairedBase(preview.garment_ids);
 const pair={key:'fallback:'+key,base,indoor:null,outdoor:null};pair[scene]=preview;
 const other=scene==='outdoor'?'indoor':'outdoor';
 const rows=rankRegistry(expandedReadyRegistry(publishedLookOptions()),recommendationContext(plan));
 for(const candidate of rows){
  if(pairedKey(candidate.garment_ids)!==key||!renderEligible(candidate.garment_ids))continue;
  const r=matchingRender(candidate.garment_ids,candidate.rendered);if(!r||(r.review?.pair_scene||r.scene)!==other)continue;
  const attempt={...pair,[other]:candidate};
  if(dayPairVerified(attempt)){pair[other]=candidate;break}
 }
 return pair;
}
function homeFallbackCard(pair,scene){
 const p=pair[scene],r=p&&matchingRender(p.garment_ids,p.rendered);if(!r)return '';
 return '<article class="ready-look-card"><div class="home-ready-visual"><button class="ready-look-image" data-action="home-gaps:fallback"><img src="'+esc(r.image_uri)+'" alt="'+esc(p.title||'Образ')+'"></button>'+homeSceneSwitch(pair,scene)+homeGapHelp(homeFallbackGaps,'fallback')+'</div><div class="day-card-caption"><h3 class="day-card-title">'+esc(pair.outdoor?.title||pair.indoor?.title||'Образ')+'</h3></div></article>';
}
function homeSetFallbackScene(key,scene){
 const pair=homeFallbackPair;if(!pair||pair.key!==key||!['indoor','outdoor'].includes(scene)||!pair[scene])return;
 const track=document.getElementById('day-carousel');if(!track||track.dataset.preview!=='true')return;
 const html=homeFallbackCard(pair,scene);if(!html)return;
 homeFallbackSelection={key,scene};homeFallbackActiveScene=scene;track.dataset.scene=scene;track.innerHTML=html;const detail=document.getElementById('day-outfit-details');if(detail)detail.innerHTML=dayOutfitDescription(homeDisplayedLook(),0);
}
function homeCoverageMarkup(plan,w,scene,draft,partial,showGap=true){
 if(!showGap)return '';
 const p=draft||partial;homeFallbackCandidate=p;
 if(draft)homeCoverageQueue(draft);
 const qualified=homePreviewPhoto(plan,w,scene,p),preview=qualified||homeArchivePreview(plan,w,scene,p);
 const image=preview?matchingRender(preview.garment_ids,preview.rendered):null;
 const archive=!!image&&!qualified, gaps=homeGapAdvice(plan,w,scene,archive?preview:p);
 homeFallbackGaps=gaps;
 if(!image&&draft&&!gaps.length)homeFallbackGaps=[{key:'photo',title:'Фото',detail:true,owned:true,reason:'Состав подходит по погоде. Фото ещё не создано.'}];
 if(archive&&!gaps.length)homeFallbackGaps=[{key:'weather',title:'Погода',detail:true,owned:true,reason:'Этот образ пока не подтверждён для текущей погоды.'}];
 const help=homeGapHelp(homeFallbackGaps,'fallback');
 homeFallbackPair=image?homeFallbackPairFor(preview,scene,plan):null;
 const active=homeFallbackPair&&homeFallbackSelection?.key===homeFallbackPair.key&&homeFallbackPair[homeFallbackSelection.scene]?homeFallbackSelection.scene:scene;
 homeFallbackActiveScene=active;const card=homeFallbackPair?homeFallbackCard(homeFallbackPair,active):'';
 const placeholder=showGap&&!card?'<article class="ready-look-card"><div class="home-ready-visual"><div class="ready-look-image home-photo-placeholder" role="img" aria-label="Фото образа недоступно">'+icon('M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8h.01')+'</div>'+help+'</div><div class="day-card-caption"><h3 class="day-card-title">'+esc(draft?.title||partial?.title||'Образ на сегодня')+'</h3></div></article>':'';
 const visual=(card||placeholder)?'<div id="day-carousel" class="ready-look-grid" data-count="1" data-preview="true" data-scene="'+active+'" aria-label="Образ">'+ (card||placeholder)+'</div>':'';
 return visual+(!image&&showGap&&scene==='outdoor'&&!homeWeatherKnown(w)?button('Уточнить погоду','day-weather','quiet'):'');
}
function dayOutfitCard(p,i){
 const pair=dayPairs[i],r=matchingRender(p.garment_ids,p.rendered);if(!r||!pair)return '';
 const help=homeGapHelp(homeCardGaps(p,pair),i);
 return '<article class="ready-look-card"><div class="home-ready-visual"><button class="ready-look-image" data-action="day-scene-open:'+i+'"><img loading="'+(i<2?'eager':'lazy')+'" decoding="async" src="'+esc(r.image_uri)+'" alt="'+esc(p.title)+'"></button>'+homeSceneSwitch(pair,p.pair_scene)+help+'</div><div class="day-card-caption"><h3 class="day-card-title">'+esc(p.title)+'</h3>'+homeCardCounter(i)+'</div></article>';
}

function dayCurrentIndex(){return Math.max(0,dayPairs.findIndex(p=>p.key===daySelectedPairKey))}
function dayChoice(){const c=state.today_outfit;return c?.date===date()?c:null}
function dayWornIds(){return new Set((state.wear||[]).filter(x=>x.date===date()).flatMap(x=>x.garment_ids||[]))}
function dayStoragePath(g){for(const c of state.closets||[]){const zones=c.zones||[],z=zones.find(x=>x.id===g.storage_zone_id);if(!z)continue;const chain=[z.name],seen=new Set([z.id]);let parent=z.parent_id;while(parent&&!seen.has(parent)){seen.add(parent);const p=zones.find(x=>x.id===parent);if(!p)break;chain.unshift(p.name);parent=p.parent_id}return [c.name,...chain].filter(Boolean).join(' · ')}return 'Место не указано'}
function dayPickStatus(p){const ids=[...new Set([...(p?.garment_ids||[]),...(p?.weather_additions||[]).map(x=>x.garment_id)])],selected=dayChoice()?.pairKey===p?.pairKey&&dayChoice()?.scene===p?.pair_scene,worn=ids.length>0&&ids.every(id=>dayWornIds().has(id));return {selected,worn}}
function dayOutfitDescription(p,index){
 if(!p||!p.garment_ids?.length)return dayContextAdvice(null);
 const garments=p.garment_ids.map(id=>getBy('garments',id)).filter(Boolean);if(garments.length!==p.garment_ids.length)return '';
 const status=dayPickStatus(p),names=garments.map(g=>g.name),note=String(p.note||p.notes||'').trim();
 const noteIsList=note===names.join(' · ')||note===names.join(', ')||note.split(' · ').every(x=>names.includes(x.trim()));
 const action=p.homePreview?'':status.worn?'<span class="day-confirmed">'+icon('M5 12l4 4L19 6')+'<span>Носка отмечена</span></span>':status.selected?button('Отметить носку','day-wear:'+index,'primary'):button('Надеть сегодня','day-choose:'+index,'primary');
 return (action?'<div class="day-choice-row">'+action+(status.selected&&!status.worn?'<span class="day-chosen-mark">'+icon('M5 12l4 4L19 6')+' Выбран</span>':'')+'</div>':'')+

 '<section class="day-composition"><div class="day-subheading"><h2>В этом образе</h2><span>'+garments.length+'</span></div><div class="day-piece-grid">'+garments.map(g=>'<button class="day-piece" data-action="garment:'+esc(g.id)+'" aria-label="'+esc(g.name)+'"><span class="day-piece-photo">'+photo(g)+'</span><span class="day-piece-name">'+esc(g.name)+'</span></button>').join('')+'</div>'+dayContextAdvice(p)+
 '<details class="day-storage-details" '+(status.selected&&!status.worn?'open':'')+'><summary>'+icon('M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12zM12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6')+'<span>Где найти вещи</span><span class="day-disclosure" aria-hidden="true">'+icon('M6 9l6 6 6-6')+'</span></summary><div class="day-storage-list">'+garments.map(g=>'<button data-action="garment:'+esc(g.id)+'"><span>'+esc(g.name)+'</span><small>'+esc(dayStoragePath(g))+'</small></button>').join('')+'</div></details></section>'+daySavedStyleAdvice(p);
}
function dayPlansSection(){
 const plans=plansToday(),active=selectedPlan();
 return '<section class="day-lower-section day-agenda"><div class="day-subheading"><h2>Ваш день</h2>'+(plans.length?button('Добавить','day-plan:new','quiet'):'')+'</div>'+
 (plans.length?'<div class="day-agenda-list">'+plans.map(p=>'<div class="day-agenda-row '+(active?.id===p.id?'active':'')+'"><button class="day-agenda-event" data-action="day-select:'+esc(p.id)+'" aria-pressed="'+(active?.id===p.id)+'"><span class="day-agenda-time">'+esc(p.time||'—')+'</span><span><strong>'+esc(p.title)+'</strong><small>'+esc(p.place||p.kind||'')+'</small></span></button><button class="day-agenda-edit" data-action="day-plan:'+esc(p.id)+'" aria-label="Изменить событие">'+icon('M4 20l5-1 11-11-4-4L5 15z')+'</button></div>').join('')+'</div>':'<button class="day-agenda-empty" data-action="day-plan:new">'+icon('M4 5h16v16H4zM4 10h16M8 3v4M16 3v4')+'<span><strong>Свободный день</strong><small>Добавить планы</small></span><span class="day-disclosure day-disclosure-next" aria-hidden="true">'+icon('M9 6l6 6-6 6')+'</span></button>')+'</section>';
}
function dayContextAdvice(p){
 const plan=selectedPlan(),w=todayComfortWeather(plan);if(homeIndoorPlan(plan)||!homeWeatherKnown(w))return '';
 const pair=p?.homePreview?homeFallbackPair:dayPairs.find(x=>x.key===p?.pairKey);
 const ids=pair?.outdoor?.garment_ids||(p?.pair_scene==='outdoor'?p.garment_ids:[]);if(!ids.length&&!p)return '';
 const q=comfortForLook(ids||[],w),rows=q.requirements.filter(x=>x.status!=='included'&&x.hidden);
 const advice={legs:'Под брюки сегодня лучше добавить тёплый слой.',socks:'Сегодня пригодятся тёплые носки.'};
 let items=rows.map(x=>{const g=x.garment_id&&getBy('garments',x.garment_id);return '<div class="day-advice-item">'+(g?'<button class="day-piece" data-action="garment:'+esc(g.id)+'" aria-label="'+esc(g.name)+'"><span class="day-piece-photo">'+photo(g)+'</span></button>':'')+'<span><strong>'+esc(g?.name||x.title)+'</strong><small>'+esc(advice[x.kind]||'Дополнительная защита по погоде.')+(g?' '+esc(dayStoragePath(g)):' В гардеробе подходящая вещь не найдена.')+'</small></span></div>'}).join('');
 if(w.raining&&!w.snowing&&Number(w.wind_kph||0)<35&&!ids?.some(id=>/зонт/i.test(comfortKind(getBy('garments',id))))){const g=state.garments.find(g=>catalogUsable(g)&&g.availability==='available'&&/зонт/i.test(comfortKind(g)));items+='<div class="day-advice-item"><span><strong>Зонт</strong><small>'+esc(g?'Сегодня дождь. Захватите зонт: '+dayStoragePath(g)+'.':'Сегодня дождь, а подходящего зонта в гардеробе нет. Не помешало бы добавить.')+'</small></span></div>'}
 if(pair?.outdoor?.weather_assessment?.cold_adaptation)items+='<div class="day-advice-item"><span><strong>Подходит с условиями</strong><small>Наденьте термобельё и тёплые носки. Проверьте морозостойкость верхней одежды и зимней обуви. Пока она не подтверждена, только короткий выход.</small></span></div>';
 if(pair?.outdoor?.weather_assessment?.umbrella_id)items+='<div class="day-advice-item"><span><strong>Подходит с условиями</strong><small>Возьмите зонт и проверьте влагозащиту обуви. Для короткого выхода без луж; не для длительной прогулки под дождём.</small></span></div>';
 return items?'<section class="day-lower-section day-context"><h2>Забота о вас</h2>'+items+'</section>':'';
}
function daySavedStyleAdvice(p){const a=p?.rendered?.review?.style_assessment?.post;const rows=a?.status==='assessed'&&Array.isArray(a.recommendations)?a.recommendations.filter(x=>typeof x==='string'&&x.trim()):[];return rows.length?'<section class="day-lower-section day-context"><h2>Совет стилиста</h2><p>'+esc(rows.join(' · '))+'</p></section>':''}
function dayUpdateAdvice(index=dayCurrentIndex()){const p=dayVisibleLooks[index],gaps=document.getElementById('day-wardrobe-gaps');if(gaps)gaps.innerHTML=p?homeCoverageMarkup(selectedPlan(),todayComfortWeather(selectedPlan()),'outdoor',null,p,false):''}
async function dayChooseOrWear(index,mark){
 const p=dayVisibleLooks[index];if(!p||p.unavailable||!readyLook(p)||!matchingRender(p.garment_ids,p.rendered)||p.pair_scene==='outdoor'&&homeOutfitWeather(p.garment_ids,todayComfortWeather(selectedPlan())).status==='blocked')return;
 if(mark){if(dayChoice()?.pairKey!==p.pairKey||dayChoice()?.scene!==p.pair_scene)return;const worn=dayWornIds(),ids=[...new Set([...p.garment_ids,...(p.weather_additions||[]).map(x=>x.garment_id)])].filter(id=>!worn.has(id));if(ids.length)await wearGarments(ids,(state.looks||[]).find(l=>outfitKey(l.garment_ids)===outfitKey(p.garment_ids))?.id||null);notify('Носка отмечена')}
 else {state.today_outfit={date:date(),pairKey:p.pairKey,garment_ids:[...p.garment_ids],weather_additions:p.weather_additions||[],scene:p.pair_scene,title:p.title};if(local)await persist()}
 const detail=document.getElementById('day-outfit-details');if(detail){detail.dataset.index=String(index);detail.innerHTML=dayOutfitDescription(p,index)}dayUpdateAdvice(index);
}

let dayCarouselFrame=0;
function dayMobile(){return matchMedia('(max-width:600px)').matches}
function dayCarouselTrack(){return document.getElementById('day-carousel')}
function dayCarouselCards(track){return Array.from(track.children).filter(el=>el.classList.contains('ready-look-card'))}
// Full width for one look; otherwise show a narrow edge of the next look (previous on last).
function daySnapOffset(track,cards,index){
 const c=cards[index];if(!c)return 0;
 const left=c.offsetLeft-cards[0].offsetLeft,max=Math.max(0,track.scrollWidth-track.clientWidth);
 return index===cards.length-1?max:Math.max(0,Math.min(max,left));
}
function updateDayCarousel(track){
 if(!track||!track.isConnected||!dayMobile()||track.dataset.preview==='true')return;
 const cards=dayCarouselCards(track);if(!cards.length)return;
 const left=track.scrollLeft,first=cards[0].offsetLeft,width=track.clientWidth,max=Math.max(0,track.scrollWidth-width);let index=0,best=Infinity;for(let i=0;i<cards.length;i++){const offset=daySnapOffset(track,cards,i);const distance=Math.abs(offset-left);if(distance<best){best=distance;index=i}}
 daySelectedPairKey=dayPairs[index]?.key||null;
 const box=track.closest('.home-published'),counter=box.querySelector('#day-carousel-count');
 if(counter){const label=(index+1)+' / '+cards.length;if(counter.textContent!==label)counter.textContent=label;}const detail=box.querySelector('#day-outfit-details');if(detail&&detail.dataset.index!==String(index)){detail.dataset.index=String(index);detail.innerHTML=dayOutfitDescription(dayVisibleLooks[index],index);dayUpdateAdvice(index)}
}
function fitDayCarousel(restore=false){
 const track=dayCarouselTrack();if(!track||!dayMobile())return;
 const cards=dayCarouselCards(track);if(!cards.length)return;
 const width=track.clientWidth,nav=document.getElementById('nav'),fold=nav?.getBoundingClientRect().top||window.innerHeight;
 const top=track.getBoundingClientRect().top+window.scrollY,room=fold-top;
 const clearance=parseFloat(getComputedStyle(track).getPropertyValue('--day-nav-clearance')),bottomGap=Number.isFinite(clearance)?Math.max(0,clearance):4;
 track.style.setProperty('--day-track-width',width+'px');
 const peek=cards.length>1?20:0,gap=cards.length>1?12:0;
 track.style.setProperty('--day-card-width',Math.max(1,width-peek-gap)+'px');
 const captionHeight=Math.max(0,...cards.map(c=>(c.querySelector('.day-card-caption')||c.querySelector('.day-card-title'))?.getBoundingClientRect().height||0));
 const photoHeight=room>=260?Math.max(1,Math.floor(room-captionHeight-bottomGap)):Math.floor(width*1.5);
 track.style.setProperty('--day-photo-height',photoHeight+'px');
 track.classList.remove('has-next-preview');
 if(restore){const index=Math.max(0,dayPairs.findIndex(p=>p.key===daySelectedPairKey));track.scrollTo({left:daySnapOffset(track,cards,index),behavior:'instant'})}
 updateDayCarousel(track);
}
function scheduleDayCarousel(restore=true){cancelAnimationFrame(dayCarouselFrame);dayCarouselFrame=requestAnimationFrame(()=>fitDayCarousel(restore))}
let dayScrollFrame=0;document.addEventListener('scroll',e=>{if(e.target.id!=='day-carousel'||dayScrollFrame||document.hidden)return;const track=e.target;dayScrollFrame=requestAnimationFrame(()=>{dayScrollFrame=0;updateDayCarousel(track)})},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-day-step]');if(!b)return;const track=dayCarouselTrack();if(!track)return;const cards=dayCarouselCards(track),n=Math.max(0,Math.min(cards.length-1,Math.max(0,dayPairs.findIndex(p=>p.key===daySelectedPairKey))+Number(b.dataset.dayStep)));if(!cards[n])return;track.scrollTo({left:daySnapOffset(track,cards,n),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
window.addEventListener('resize',()=>scheduleDayCarousel(true),{passive:true});
window.visualViewport?.addEventListener('resize',()=>scheduleDayCarousel(true),{passive:true});
