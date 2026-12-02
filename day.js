'use strict';
let daySelection=null,dayLooks=[],dayKey='',dayForecast=null,dayBusy=false;
const planKinds=['Работа','Семинар','Прогулка','Встреча','Ресторан','Спорт','Другое'];
const demoPlans=()=>[{id:'demo-seminar',date:date(),time:'11:00',title:'Семинар',kind:'Семинар',place:'В помещении'},{id:'demo-walk',date:date(),time:'17:00',title:'Прогулка',kind:'Прогулка',place:'На улице'}];
function plansToday(){return (state.day_plans||[]).filter(p=>p.date===date()).sort((a,b)=>a.time.localeCompare(b.time))}
function selectedPlan(){const a=plansToday();return a.find(x=>x.id===daySelection)||a[0]||null}
let dayTestWeather=null;
const DAY_WEATHER_TTL=30*60*1000,DAY_WEATHER_REFRESH=15*60*1000;
let dayWeatherObservedAt=0,dayWeatherValue=null,dayWeatherMode='city',dayWeatherRefreshing=false,dayWeatherTimer=null;
function noteDayWeather(value,observedAt=Date.now(),mode='city'){dayWeatherValue=value;dayWeatherObservedAt=observedAt;dayWeatherMode=mode}
function syncDayWeather(){if(weather&&weather!==dayWeatherValue){dayForecast=null;noteDayWeather(weather,Date.now(),'geo')}}
function freshDayWeather(){syncDayWeather();return dayWeatherObservedAt>0&&Date.now()-dayWeatherObservedAt<DAY_WEATHER_TTL?weather:null}
function currentForecast(){return freshDayWeather()?dayForecast:null}
function weatherAt(plan){if(dayTestWeather)return dayTestWeather;if(!state.preferences.use_weather&&!demo)return null;const current=freshDayWeather(),fc=dayForecast;if(!current||!fc||!plan?.time||!fc.current_time)return current;const hour=fc.current_time.slice(0,13)+':00',target=fc.current_time.slice(0,10)+'T'+plan.time.slice(0,2)+':00';if(target<=hour)return current;return (fc.hours||[]).find(x=>x.time===target)?.weather||current}
function todayComfortWeather(plan){if(dayTestWeather)return dayTestWeather;const current=weatherAt(null),fc=currentForecast();if(!current||!fc)return current;const hours=(fc.hours||[]).filter(h=>fc.current_time&&h.time>fc.current_time.slice(0,13)+':00'&&h.time.startsWith(fc.current_time.slice(0,10)));return weatherEnvelope([current,weatherAt(plan),...hours.map(h=>h.weather)].filter(Boolean))}
async function refreshWeatherIfNeeded(){if(section!=='today'||dayWeatherRefreshing||(!demo&&!state.preferences.use_weather))return;syncDayWeather();if(dayWeatherObservedAt&&Date.now()-dayWeatherObservedAt<DAY_WEATHER_REFRESH)return;dayWeatherRefreshing=true;try{if(dayWeatherMode==='geo')await getWeather();else if(state.profile.home_city)await fetchDayWeather(state.profile.home_city,true)}catch{/* Do not recommend outdoor looks from expired data. */}finally{dayWeatherRefreshing=false;if(!freshDayWeather()&&section==='today'){dayKey='';render()}}}
function startDayWeatherRefresh(){if(dayWeatherTimer!==null)return;dayWeatherTimer=setInterval(()=>void refreshWeatherIfNeeded(),30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshWeatherIfNeeded()});window.addEventListener('focus',()=>void refreshWeatherIfNeeded())}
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
 const w=weatherAt(plan),fc=dayTestWeather?null:currentForecast(),current=dayTestWeather||freshDayWeather(),city=dayTestWeather?'Тест':fc?.city||state.profile.home_city||'Ваш город';
 const dateLabel=new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',weekday:'long'}).format(new Date());
 const upper=todayOutfitSection();
 return '<div class="day-top"><div class="day-date">'+esc(dateLabel)+'</div>'+weatherCompact(current,city,fc)+'</div>'+upper+dayPlansSection()+seasonalIntro()+'<div id="day-context-advice">'+dayContextAdvice(dayVisibleLooks[dayCurrentIndex()])+'</div>';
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
 const fc=dayTestWeather?null:currentForecast(),w=dayTestWeather||freshDayWeather(),city=dayTestWeather?'Тестовый прогноз':fc?.city||state.profile.home_city||'Ваш город',rain=weatherRain(fc,w),[label,path]=weatherCondition(w);
 const form='<details class="weather-settings" '+(!w?'open':'')+'><summary>Изменить город</summary><form id="day-weather-form"><label>Город</label><input name="city" required value="'+esc(state.profile.home_city||'')+'" placeholder="Санкт-Петербург"><button type="submit" class="primary">Получить прогноз</button></form>'+button('Моё местоположение','weather','quiet')+'</details>';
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
 else {const g=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(city)+'&count=1&language=ru',{signal:AbortSignal.timeout(12000)});if(!g.ok)throw Error('Не удалось найти город');const loc=(await g.json()).results?.[0];if(!loc)throw Error('Город не найден');
 const q=new URLSearchParams({latitude:loc.latitude,longitude:loc.longitude,timezone:'auto',forecast_days:'2',current:'temperature_2m,apparent_temperature,rain,snowfall,wind_speed_10m,weather_code,relative_humidity_2m',hourly:'temperature_2m,apparent_temperature,rain,snowfall,wind_speed_10m,weather_code,relative_humidity_2m,precipitation_probability',daily:'temperature_2m_min,temperature_2m_max'});
 const r=await fetch('https://api.open-meteo.com/v1/forecast?'+q,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Прогноз недоступен');const v=await r.json(),h=v.hourly,c=v.current;const toWeather=(temp,feel,rain,snow,wind,code,humidity,probability)=>({temperature_c:temp,feels_like_c:feel,raining:rain>0,snowing:snow>0,wind_kph:wind,weather_code:code,humidity,precipitation_probability:probability});f={city:loc.name,date:v.daily.time[0],source:'Open-Meteo',current_time:c.time,min:v.daily.temperature_2m_min[0],max:v.daily.temperature_2m_max[0],current:toWeather(c.temperature_2m,c.apparent_temperature,c.rain,c.snowfall,c.wind_speed_10m,c.weather_code,c.relative_humidity_2m),hours:h.time.map((t,i)=>({time:t,weather:toWeather(h.temperature_2m[i],h.apparent_temperature[i],h.rain[i],h.snowfall[i],h.wind_speed_10m[i],h.weather_code[i],h.relative_humidity_2m[i],h.precipitation_probability[i])})).filter(x=>x.time.startsWith(v.daily.time[0]))}}
 dayForecast=f;weather=f.current;noteDayWeather(weather);state.weather_cache={city,forecast:f,savedAt:Date.now()};if(automatic){if(local)try{localStorage.setItem(STORAGE+'-weather',JSON.stringify(state.weather_cache))}catch{}dayKey='';if(section==='today')render();return}await putState('profile',{...state.profile,home_city:city});await putState('preferences',{...state.preferences,use_weather:true});dayKey='';close();render();weatherDialog();
}
function integrationsView(){const caps=state.integration_status||{};const services=[['Стилист и рекомендации','GigaChat / YandexGPT / совместимый API','text'],['Анализ фото','Мультимодальный провайдер','vision'],['Каталожные фото','Графический провайдер','catalog'],['Виртуальная примерка','Графический провайдер','tryon'],['Погода','Open-Meteo / Яндекс Погода','weather']];modal('Интеграции','<div class="integration-list">'+services.map(([title,desc,key])=>'<div><strong>'+title+'</strong><small>'+desc+'</small><span>'+esc(caps[key]?.configured?'Настроено · '+caps[key].provider:key==='weather'&&local?'Open-Meteo · тестовый режим':'Не подключено')+'</span></div>').join('')+'</div><p class="note">Ключи хранятся на сервере. Настройка провайдера не означает подтверждённое качество. Платные запросы не выполняются автоматически.</p>')}
async function initDay(){startDayWeatherRefresh();if(local){state.day_plans=state.day_plans||[]}else{state.day_plans=await api('/day-plans');state.integration_status=await api('/integrations/status')}}

async function restoreDayWeather(){const city=state.profile.home_city;if(!city||(!demo&&!state.preferences.use_weather))return;let cached=state.weather_cache;if(local)try{const small=JSON.parse(localStorage.getItem(STORAGE+'-weather')||'null');if(small&&(!cached||small.savedAt>cached.savedAt))cached=small}catch{}if(cached?.city===city&&Date.now()-cached.savedAt<30*60*1000&&cached.forecast?.date===date()&&Number.isFinite(cached.forecast?.current?.weather_code)&&cached.forecast?.hours?.some(h=>Number.isFinite(h.weather?.precipitation_probability))){dayForecast=cached.forecast;weather=dayForecast.current;noteDayWeather(weather,cached.savedAt);dayKey='';render();return}try{await fetchDayWeather(city,true)}catch{/* No fabricated weather, no blocking startup. */}}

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
 const good=compatible.find(o=>known&&outfitWeatherReady(o.garment_ids,w));
 const same=inside&&known&&inside.rendered?.scene!=='indoor'&&inside.rendered?.review?.pair_scene!=='indoor'&&outfitWeatherReady(inside.garment_ids,w)?inside:null;
 const outside=good||same||null;
 const pair={key:g.key,base:g.base,indoor:inside,outdoor:outside?{...outside,weather_additions:comfortForLook(outside.garment_ids,w).additions.filter(x=>x.hidden)}:null,contextMatched:true};
 if(scene==='indoor'&&inside||scene==='outdoor'&&outside){recommended.push(pair)}
 // No weather-qualified recommendations until a forecast is available.
 }
 const value=p=>p[scene]?.recommendation?.score??-Infinity;
 recommended.sort((a,b)=>value(b)-value(a));other.sort((a,b)=>value(b)-value(a));
 return {pairs:recommended,heading:recommended.length?'Что наденем сегодня?':scene==='outdoor'&&!known?'Уточняем погоду':'Нет подходящих готовых образов'};
}
function todayOutfitSection(){
 const scene=dayScene||'outdoor',selection=selectTodayPairs(publishedLookOptions(),todayComfortWeather(selectedPlan()),state.garments,selectedPlan(),scene);dayPairs=selection.pairs;
 if(!dayPairs.some(p=>p.key===daySelectedPairKey))daySelectedPairKey=dayPairs[0]?.key||null;
 dayVisibleLooks=dayPairs.map(pair=>({...pair[scene],pairKey:pair.key,pair_base_ids:pair.base,pair_scene:scene,contextMatched:pair.contextMatched,title:pair.indoor?.title||pair.outdoor?.title||'Образ',garment_ids:pair[scene]?.garment_ids||[],unavailable:!pair[scene]||!matchingRender(pair[scene].garment_ids,pair[scene].rendered)}));
 const tabs='<div class="day-scene-tabs" role="group" aria-label="Образы на сегодня">'+[['outdoor','На улице'],['indoor','В помещении']].map(([key,label])=>'<button type="button" class="'+(scene===key?'active':'')+'" aria-pressed="'+(scene===key)+'" data-action="day-scene:'+key+'">'+label+'</button>').join('')+'</div>';
 const controls=dayVisibleLooks.length>1?'<div class="day-carousel-controls"><button type="button" data-day-step="-1" aria-label="Предыдущий образ">'+icon('M15 18l-6-6 6-6')+'</button><span id="day-carousel-count" aria-live="polite">1 / '+dayVisibleLooks.length+'</span><button type="button" data-day-step="1" aria-label="Следующий образ">'+icon('M9 18l6-6-6-6')+'</button></div>':'';
 const fallback=!dayVisibleLooks.length?recommendationDraft(selectedPlan(),todayComfortWeather(selectedPlan()),scene):null,missing=!dayVisibleLooks.length&&!fallback&&scene==='outdoor'?incompleteWeatherLook(selectedPlan(),todayComfortWeather(selectedPlan())):null;
 const cards=dayVisibleLooks.length?'<div id="day-carousel" class="ready-look-grid" data-scene="'+scene+'" data-count="'+dayVisibleLooks.length+'" aria-label="Галерея образов">'+dayVisibleLooks.map((p,i)=>dayOutfitCard(p,i)).join('')+'</div>':'<div class="day-scene-empty">'+(fallback?'Комплект на сегодня':scene==='outdoor'&&!homeWeatherKnown(todayComfortWeather(selectedPlan()))?'Уточняем погоду':'Подготовим гардероб к текущим условиям')+homeCoverageMarkup(selectedPlan(),todayComfortWeather(selectedPlan()),scene,fallback,missing)+'</div>';
 return '<section class="day-section home-published"><div class="section-title"><h1>'+esc(dayVisibleLooks.length?selection.heading:fallback?'Что наденем сегодня?':scene==='outdoor'&&!homeWeatherKnown(todayComfortWeather(selectedPlan()))?'Уточняем погоду':'Дополним образ?')+'</h1>'+button('Все луки','look:library','quiet')+'</div>'+ '<div class="day-scene-bar">'+tabs+controls+'</div>'+cards+(dayVisibleLooks.length&&scene==='outdoor'?homeCoverageMarkup(selectedPlan(),todayComfortWeather(selectedPlan()),scene,null,dayVisibleLooks[dayCurrentIndex()],false):'')+(dayVisibleLooks.length?'<div class="day-outfit-details" id="day-outfit-details" data-index="'+dayCurrentIndex()+'">'+dayOutfitDescription(dayVisibleLooks[dayCurrentIndex()],dayCurrentIndex())+'</div>':'')+'</section>';
}


/* Home coverage: verified photo -> wearable composition -> explicit wardrobe gaps. */
function homeWeatherKnown(w){return Number.isFinite(w?.feels_like_c??w?.temperature_c)}
function homeCandidateRows(plan,w,scene){
 const ctx=recommendationContext(plan),rows=[...currentPlans().filter(p=>planQualityCurrent(p)),...expandedReadyRegistry(publishedLookOptions())];
 const ranked=rankRegistry(rows,ctx),seen=new Set();
 const unique=ranked.filter(p=>{const k=outfitKey(p.garment_ids);if(seen.has(k)||!renderEligible(p.garment_ids))return false;seen.add(k);return true});
 return unique;
}
function homeDraftFromRows(rows,plan,w,scene){
 for(const p of rows){
  const base=pairedBase(p.garment_ids);
  const variants=scene==='indoor'?[base]:[p.garment_ids,...pairedLayerOptions(base,w,state.garments).map(x=>x.ids)];
  for(const initial of variants){
   if(scene==='outdoor'&&!homeWeatherKnown(w))continue;
   const q=scene==='outdoor'?comfortForLook(initial,w):{missing:[],additions:[]};
   if(q.missing.length)continue;
   const ids=[...new Set([...initial,...q.additions.filter(x=>!x.hidden).map(x=>x.garment_id)])];
   if(!renderEligible(ids)||matchingRender(ids,null)||scene==='outdoor'&&!outfitWeatherReady(ids,w))continue;
   const checked=rankRegistry([{...p,garment_ids:ids,rendered:null}],recommendationContext(plan))[0];
   const assessment=checked?.recommendation?.exact;if(!assessment?.quality_passed)continue;
   return {...p,...assessment,garment_ids:ids,rendered:null,complete:true,quality_passed:true,pair_base_ids:pairedBase(ids),pair_scene:scene,weather_context:scene==='outdoor'?w:null,weather_additions:q.additions.filter(x=>x.hidden),source_key:outfitSourceKey(ids),note:'Подходящий состав из вашего гардероба. Фото пока не готово.'};
  }
 }
 return null;
}
function recommendationDraft(plan,w,scene){
 if(scene==='outdoor'&&!homeWeatherKnown(w))return null;
 const rows=homeCandidateRows(plan,w,scene);
 // First complete a verified outdoor look with weather accessories, rather than invent a new base.
 if(scene==='outdoor'){
  const ready=rankRegistry(expandedReadyRegistry(publishedLookOptions()),recommendationContext(plan)).filter(p=>{const r=matchingRender(p.garment_ids,p.rendered);return r&&(r.review?.pair_scene||r.scene)==='outdoor'&&pairedWeatherOK(p.garment_ids,w)});
  const adapted=homeDraftFromRows(ready,plan,w,scene);if(adapted)return adapted;
 }
 const draft=homeDraftFromRows(rows,plan,w,scene);if(draft)return draft;
 const fresh=expertPlans(state.garments,state.preferences,planPrompt(plan)+' · '+(scene==='indoor'?'В помещении':'На улице'),scene==='outdoor'?w:null,catalogUsable,{limit:24});
 return homeDraftFromRows(rankRegistry(fresh.filter(p=>p.complete&&p.quality_passed),recommendationContext(plan)),plan,w,scene);
}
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
  if(t<=0)add('wintershoe','Закрытые зимние ботинки или сапоги','Для холодной погоды.',g=>category('Обувь')(g)&&type(g,/ботин|ботильон|сапог/i));
  const q=assessComfort(partial?.garment_ids||[],available,w,state.preferences);
  for(const x of q.missing)add(x.kind,x.title,'Поможет дополнить образ в текущую погоду.',g=>comfortMatches(g,x.kind));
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
function homeCoverageQueue(p){
 if(!p||!p.quality_passed||local||state.preferences?.outfit_generation_mode!=='auto'||!autoRenderAvailable()||budgetRoom()<=0)return;
 const key=outfitSourceKey(p.garment_ids);if(outfitJobs.has(key)||matchingRender(p.garment_ids,p.rendered))return;
 // One priority candidate, deduplicated against normal/manual/worker requests.
 requestOutfitRender({...p,home_priority:true},true);
}
const HOME_GAP_COPY={
 head:['Шапку-то в такую погоду не забыли?','Добавить шапку','Аксессуар','Шапка'],
 neck:['А шарф есть? С ним будет уютнее.','Добавить шарф','Аксессуар','Шарф'],
 hands:['Руки тоже хочется держать в тепле. Есть перчатки?','Добавить перчатки','Аксессуар','Перчатки'],
 legs:['Под брюки сегодня пригодится тёплый слой.','Добавить термобельё','Низ','Термобельё'],
 tights:['К юбке сегодня пригодятся тёплые колготки.','Добавить колготки','Аксессуар','Колготки'],
 socks:['Не забудьте про тёплые носки.','Добавить носки','Аксессуар','Носки'],
 umbrella:['Кажется, сегодня без зонта не обойтись. У вас есть?','Добавить зонт','Аксессуар','Зонт'],
 raincoat:['В такой ветер зонт может не спасти. Есть дождевик?','Добавить дождевик','Верхняя одежда','Дождевик'],
 outer:['А что наденем поверх? Добавьте сезонную куртку или пальто.','Добавить верхнюю одежду','Верхняя одежда',''],
 middle:['Может, у вас есть ещё тёплый свитер?','Добавить свитер','Верх','Свитер'],
 wintershoe:['Надеюсь, у вас есть тёплые ботинки! Покажите их.','Добавить ботинки','Обувь','Ботинки'],
 deepouter:['Для такого мороза нужна проверенная тёплая верхняя одежда.','Добавить зимнюю куртку','Верхняя одежда',''],
 deepshoe:['Есть обувь для сильного мороза? Уточним её температурный диапазон.','Добавить зимнюю обувь','Обувь',''],
 shoe:['А обувь? Покажите, в чём любите ходить.','Добавить обувь','Обувь',''],
 top:['Покажите ещё пару любимых вещей для верха.','Добавить верх','Верх',''],
 bottom:['Какие брюки или юбки у вас ещё есть?','Добавить низ','Низ','']
};
function homeGapCopy(g){return HOME_GAP_COPY[g.key]||[g.reason,'Добавить вещь','','']}
function homeGapButton(g){if(g.owned)return '';return '<button type="button" class="home-gap-pill" data-action="home-add:'+esc(g.key)+'">+ '+esc(homeGapCopy(g)[1])+'</button>'}
function homeAddGarment(key){
 const item=HOME_GAP_COPY[key];if(!item)return;
 if(local){uploadDialog()}else{garmentForm(null)}
 const root=document.querySelector('#modal');if(!root)return;
 const title=root.querySelector('h2');if(title)title.textContent=item[1];
 const form=root.querySelector('form');if(!form)return;
 const hint=document.createElement('p');hint.className='note';hint.textContent='Сфотографируйте свою вещь. После обработки сможем использовать её в новых образах.';form.prepend(hint);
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
 const options=rows.filter(p=>{const r=matchingRender(p.garment_ids,p.rendered);if(!r||!renderEligible(p.garment_ids))return false;const tag=r.review?.pair_scene||r.scene;return scene==='outdoor'?tag==='outdoor':tag==='indoor'||(!tag&&outfitKey(p.garment_ids)===pairedKey(p.garment_ids))});
 return options.filter(p=>!ids.length||pairedKey(ids)===pairedKey(p.garment_ids)||p.garment_ids.filter(id=>wanted.has(id)).length>=Math.ceil(Math.min(ids.length,p.garment_ids.length)*.6)).sort((a,b)=>score(b)-score(a))[0]||null;
}
function homePreviewActions(preview,draft,gaps){
 const buttons=gaps.filter(g=>!g.owned).slice(0,2).map(homeGapButton);
 if(draft&&preview){const shown=new Set(preview.garment_ids);for(const id of draft.garment_ids.filter(id=>!shown.has(id))){const g=getBy('garments',id);if(!g||buttons.length>=2)continue;buttons.push('<button type="button" class="home-gap-pill" data-action="garment:'+esc(id)+'">'+esc('Добавим в новую версию: '+g.name)+'</button>')}}
 return buttons.join('');
}
function homeCoverageMarkup(plan,w,scene,draft,partial,showGap=true){
 const p=draft||partial,gaps=homeGapAdvice(plan,w,scene,p);
 if(draft)homeCoverageQueue(draft);
 const status=draft?(local?'Новая фотография ещё не создана':state.preferences?.outfit_generation_mode!=='auto'?'Для новой фотографии включите автогенерацию':budgetRoom()<=0?'Лимит визуализаций пока недоступен':renderStatus(draft.garment_ids)):'';
 const preview=showGap&&p?homePreviewPhoto(plan,w,scene,p):null;
 const image=preview?matchingRender(preview.garment_ids,preview.rendered):null;
 const overlay=homePreviewActions(preview,draft,gaps);
 const visual=image?'<div class="home-coverage-visual"><img class="home-coverage-photo" src="'+esc(image.image_uri)+'" alt="'+esc(preview.title||'Основа образа')+'"><div class="home-preview-label">Фото до дополнений</div>'+(overlay?'<div class="home-gap-overlay">'+overlay+'</div>':'')+'</div>':'';
 const hidden=draft?.weather_additions||[];
 const body=draft?visual+'<h3>'+esc(draft.title||'Образ из гардероба')+'</h3><p class="note">'+esc(status)+(image?' · на фото предыдущая версия':'')+'</p>'+button('Посмотреть состав','day-draft-open','quiet')+(hidden.length?'<p class="note">Дополнительно: '+esc(hidden.map(x=>getBy('garments',x.garment_id)?.name||x.title).join(', '))+'</p>':''):partial&&showGap?visual+'<h3>Дополним образ?</h3><p class="note">'+(image?'На фото основа образа. Для текущей погоды нужны дополнения.':'Пока нет фотографии подходящего образа.')+'</p>':'';
 const advice=gaps.length?'<section class="day-lower-section home-gap-advice"><h3>Дополним гардероб?</h3>'+gaps.map(g=>'<div class="home-gap-row"><p>'+esc(g.owned?g.title+' уже есть, но сейчас недоступна эта вещь.':homeGapCopy(g)[0])+'</p>'+homeGapButton(g)+'</div>').join('')+'</section>':'';
 const insufficient=!draft&&showGap&&!gaps.length&&scene==='outdoor'&&homeWeatherKnown(w)?'<p class="note">Пока не нашли подтверждённый комплект для такой погоды. Уточните свойства одежды или добавьте другие вещи.</p>'+button('Добавить вещь','garment:new','quiet'):'';
 return body+advice+insufficient;
}
function dayOutfitCard(p,i){const r=p.garment_ids.length?matchingRender(p.garment_ids,p.rendered):null;if(!r)return '<article class="ready-look-card">'+(p.garment_ids.length?'<button class="ready-look-image day-pair-pending" data-action="day-scene-open:'+i+'"><span>Фото этой версии ещё не готово</span></button>':'<div class="ready-look-image day-pair-pending"><span>Нет подходящего наружного слоя</span></div>')+'<h3 class="day-card-title">'+esc(p.title)+'</h3></article>';const gaps=p.pair_scene==='outdoor'?homeGapAdvice(selectedPlan(),todayComfortWeather(selectedPlan()),'outdoor',p).filter(g=>!g.owned).slice(0,2):[];const pills=gaps.map(homeGapButton).join('');return '<article class="ready-look-card"><div class="home-ready-visual"><button class="ready-look-image" data-action="day-scene-open:'+i+'"><img loading="'+(i<2?'eager':'lazy')+'" decoding="async" src="'+esc(r.image_uri)+'" alt="'+esc(p.title||p.name)+'"></button>'+(pills?'<div class="home-gap-overlay">'+pills+'</div>':'')+'</div><h3 class="day-card-title">'+esc(p.title||p.name)+'</h3></article>'}

function dayCurrentIndex(){return Math.max(0,dayPairs.findIndex(p=>p.key===daySelectedPairKey))}
function dayChoice(){const c=state.today_outfit;return c?.date===date()?c:null}
function dayWornIds(){return new Set((state.wear||[]).filter(x=>x.date===date()).flatMap(x=>x.garment_ids||[]))}
function dayStoragePath(g){for(const c of state.closets||[]){const zones=c.zones||[],z=zones.find(x=>x.id===g.storage_zone_id);if(!z)continue;const chain=[z.name],seen=new Set([z.id]);let parent=z.parent_id;while(parent&&!seen.has(parent)){seen.add(parent);const p=zones.find(x=>x.id===parent);if(!p)break;chain.unshift(p.name);parent=p.parent_id}return [c.name,...chain].filter(Boolean).join(' · ')}return 'Место не указано'}
function dayPickStatus(p){const ids=[...new Set([...(p?.garment_ids||[]),...(p?.weather_additions||[]).map(x=>x.garment_id)])],selected=dayChoice()?.pairKey===p?.pairKey,worn=ids.length>0&&ids.every(id=>dayWornIds().has(id));return {selected,worn}}
function dayOutfitDescription(p,index){
 if(!p||p.unavailable||!p.garment_ids?.length)return '';
 const garments=p.garment_ids.map(id=>getBy('garments',id)).filter(Boolean);if(garments.length!==p.garment_ids.length)return '';
 const status=dayPickStatus(p),names=garments.map(g=>g.name),note=String(p.note||p.notes||'').trim();
 const noteIsList=note===names.join(' · ')||note===names.join(', ')||note.split(' · ').every(x=>names.includes(x.trim()));
 const action=status.worn?'<span class="day-confirmed">'+icon('M5 12l4 4L19 6')+'<span>Носка отмечена</span></span>':status.selected?button('Отметить носку','day-wear:'+index,'primary'):button('Надеть сегодня','day-choose:'+index,'primary');
 return '<div class="day-choice-row">'+action+(status.selected&&!status.worn?'<span class="day-chosen-mark">'+icon('M5 12l4 4L19 6')+' Выбран</span>':'')+'</div>'+
 (p.recommendation?.reasons?.length?'<p class="day-look-note">'+esc(p.recommendation.reasons.join(' · '))+'</p>':'')+(note&&!noteIsList?'<p class="day-look-note">'+esc(note)+'</p>':'')+
 '<section class="day-composition"><div class="day-subheading"><h2>В этом образе</h2><span>'+garments.length+'</span></div><div class="day-piece-grid">'+garments.map(g=>'<button class="day-piece" data-action="garment:'+esc(g.id)+'" aria-label="'+esc(g.name)+'"><span class="day-piece-photo">'+photo(g)+'</span><span class="day-piece-name">'+esc(g.name)+'</span></button>').join('')+'</div>'+
 '<details class="day-storage-details" '+(status.selected&&!status.worn?'open':'')+'><summary>'+icon('M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12zM12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6')+'<span>Где найти вещи</span><span class="day-disclosure" aria-hidden="true">'+icon('M6 9l6 6 6-6')+'</span></summary><div class="day-storage-list">'+garments.map(g=>'<button data-action="garment:'+esc(g.id)+'"><span>'+esc(g.name)+'</span><small>'+esc(dayStoragePath(g))+'</small></button>').join('')+'</div></details></section>';
}
function dayPlansSection(){
 const plans=plansToday(),active=selectedPlan();
 return '<section class="day-lower-section day-agenda"><div class="day-subheading"><h2>Ваш день</h2>'+(plans.length?button('Добавить','day-plan:new','quiet'):'')+'</div>'+
 (plans.length?'<div class="day-agenda-list">'+plans.map(p=>'<div class="day-agenda-row '+(active?.id===p.id?'active':'')+'"><button class="day-agenda-event" data-action="day-select:'+esc(p.id)+'" aria-pressed="'+(active?.id===p.id)+'"><span class="day-agenda-time">'+esc(p.time||'—')+'</span><span><strong>'+esc(p.title)+'</strong><small>'+esc(p.place||p.kind||'')+'</small></span></button><button class="day-agenda-edit" data-action="day-plan:'+esc(p.id)+'" aria-label="Изменить событие">'+icon('M4 20l5-1 11-11-4-4L5 15z')+'</button></div>').join('')+'</div>':'<button class="day-agenda-empty" data-action="day-plan:new">'+icon('M4 5h16v16H4zM4 10h16M8 3v4M16 3v4')+'<span><strong>Свободный день</strong><small>Добавить планы</small></span><span class="day-disclosure day-disclosure-next" aria-hidden="true">'+icon('M9 6l6 6-6 6')+'</span></button>')+'</section>';
}
function dayContextAdvice(p){
 if(!p||p.unavailable||!p.garment_ids?.length)return '';
 const pair=dayPairs.find(x=>x.key===p.pairKey),outside=pair?.outdoor?.garment_ids||[],w=todayComfortWeather(selectedPlan());
 if(!outside.length)return '';
 const q=comfortForLook(outside,w),rows=q.additions.filter(x=>x.hidden);
 if(!rows.length)return '';
 return '<section class="day-lower-section day-context"><h2>Дополнения на сегодня</h2>'+rows.map(x=>{const g=getBy('garments',x.garment_id);return g?'<button class="day-advice-item" data-action="garment:'+esc(g.id)+'"><span class="day-piece-photo">'+photo(g)+'</span><span><strong>'+esc(g.name)+'</strong><small>'+esc(dayStoragePath(g))+' · под одежду</small></span></button>':''}).join('')+'</section>';
}
function dayUpdateAdvice(index=dayCurrentIndex()){const el=document.getElementById('day-context-advice');if(el)el.innerHTML=dayContextAdvice(dayVisibleLooks[index])}
async function dayChooseOrWear(index,mark){
 const p=dayVisibleLooks[index];if(!p||p.unavailable||!readyLook(p)||!matchingRender(p.garment_ids,p.rendered)||p.pair_scene==='outdoor'&&!outfitWeatherReady(p.garment_ids,todayComfortWeather(selectedPlan())))return;
 if(mark){if(dayChoice()?.pairKey!==p.pairKey)return;const worn=dayWornIds(),ids=[...new Set([...p.garment_ids,...(p.weather_additions||[]).map(x=>x.garment_id)])].filter(id=>!worn.has(id));if(ids.length)await wearGarments(ids,(state.looks||[]).find(l=>outfitKey(l.garment_ids)===outfitKey(p.garment_ids))?.id||null);notify('Носка отмечена')}
 else {state.today_outfit={date:date(),pairKey:p.pairKey,garment_ids:[...p.garment_ids],weather_additions:p.weather_additions||[],scene:p.pair_scene,title:p.title};if(local)await persist()}
 const detail=document.getElementById('day-outfit-details');if(detail){detail.dataset.index=String(index);detail.innerHTML=dayOutfitDescription(p,index)}dayUpdateAdvice(index);
}

let dayCarouselFrame=0;
function dayMobile(){return matchMedia('(max-width:600px)').matches}
function dayCarouselTrack(){return document.getElementById('day-carousel')}
function dayCarouselCards(track){return Array.from(track.children).filter(el=>el.classList.contains('ready-look-card'))}
// First and last cards align to the edges; interior cards center with previews on both sides.
function daySnapOffset(track,cards,index){
 const c=cards[index],left=c.offsetLeft-cards[0].offsetLeft,max=Math.max(0,track.scrollWidth-track.clientWidth);
 if(index===0)return 0;
 if(index===cards.length-1)return max;
 return Math.max(0,Math.min(max,left-(track.clientWidth-c.offsetWidth)/2));
}
function updateDayCarousel(track){
 if(!track||!track.isConnected||!dayMobile())return;
 const cards=dayCarouselCards(track);if(!cards.length)return;
 const left=track.scrollLeft;const index=cards.reduce((best,c,i)=>Math.abs(daySnapOffset(track,cards,i)-left)<Math.abs(daySnapOffset(track,cards,best)-left)?i:best,0);
 daySelectedPairKey=dayPairs[index]?.key||null;
 const box=track.closest('.home-published'),counter=box.querySelector('#day-carousel-count');
 if(counter)counter.textContent=(index+1)+' / '+cards.length;const detail=box.querySelector('#day-outfit-details');if(detail&&detail.dataset.index!==String(index)){detail.dataset.index=String(index);detail.innerHTML=dayOutfitDescription(dayVisibleLooks[index],index);dayUpdateAdvice(index)}
 const prev=box.querySelector('[data-day-step="-1"]'),next=box.querySelector('[data-day-step="1"]');
 if(prev)prev.disabled=index===0;if(next)next.disabled=index===cards.length-1;
}
function fitDayCarousel(restore=false){
 const track=dayCarouselTrack();if(!track||!dayMobile())return;
 const cards=dayCarouselCards(track);if(!cards.length)return;
 const trackWidth=track.clientWidth,gap=12,peek=cards.length>1?Math.max(20,Math.min(32,Math.round(trackWidth*.07))):0;
 const maxWidth=trackWidth-(cards.length>2?2*(peek+gap):cards.length===2?peek+gap:0);
 const nav=document.getElementById('nav'),fold=nav?.getBoundingClientRect().top||window.innerHeight;
 const top=track.getBoundingClientRect().top+window.scrollY;
 // Mobile layout contract: image + actual caption + bottom breathing room fit together.
 const bottomGap=parseFloat(getComputedStyle(track).getPropertyValue('--day-nav-clearance'))||20;
 const room=fold-top;
 track.style.setProperty('--day-track-width',trackWidth+'px');
 let width=Math.max(1,Math.floor(maxWidth));
 track.style.setProperty('--day-card-width',width+'px');
 // Keep the native 2:3 ratio and measure wrapped titles, not an assumed line height.
 if(room>=260){
  for(let pass=0;pass<4;pass++){
   const titleHeight=Math.max(0,...cards.map(c=>c.querySelector('.day-card-title')?.getBoundingClientRect().height||0));
   const next=Math.max(1,Math.floor(Math.min(width,(room-titleHeight-bottomGap)*2/3)));
   if(next===width)break;
   width=next;track.style.setProperty('--day-card-width',width+'px');
  }
 }
 track.classList.toggle('has-next-preview',cards.length>1);
 if(restore){
 const index=Math.max(0,dayPairs.findIndex(p=>p.key===daySelectedPairKey));
 track.scrollTo({left:daySnapOffset(track,cards,index),behavior:'instant'});
 }
 updateDayCarousel(track);
}
function scheduleDayCarousel(restore=true){cancelAnimationFrame(dayCarouselFrame);dayCarouselFrame=requestAnimationFrame(()=>fitDayCarousel(restore))}
document.addEventListener('scroll',e=>{if(e.target.id==='day-carousel')updateDayCarousel(e.target)},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-day-step]');if(!b)return;const track=dayCarouselTrack();if(!track)return;const cards=dayCarouselCards(track),n=Math.max(0,Math.min(cards.length-1,Math.max(0,dayPairs.findIndex(p=>p.key===daySelectedPairKey))+Number(b.dataset.dayStep)));if(!cards[n])return;track.scrollTo({left:daySnapOffset(track,cards,n),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
window.addEventListener('resize',()=>scheduleDayCarousel(true),{passive:true});
