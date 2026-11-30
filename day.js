'use strict';
let daySelection=null,dayLooks=[],dayKey='',dayForecast=null,dayBusy=false;
const planKinds=['Работа','Семинар','Прогулка','Встреча','Ресторан','Спорт','Другое'];
const demoPlans=()=>[{id:'demo-seminar',date:date(),time:'11:00',title:'Семинар',kind:'Семинар',place:'В помещении'},{id:'demo-walk',date:date(),time:'17:00',title:'Прогулка',kind:'Прогулка',place:'На улице'}];
function plansToday(){return (state.day_plans||[]).filter(p=>p.date===date()).sort((a,b)=>a.time.localeCompare(b.time))}
function selectedPlan(){const a=plansToday();return a.find(x=>x.id===daySelection)||a[0]||null}
function weatherAt(plan){if(!state.preferences.use_weather&&!demo)return null;if(!dayForecast)return weather;const t=plan?.time||'12:00',h=dayForecast.hours.find(x=>x.time.endsWith(t.slice(0,2)+':00'));return h?.weather||dayForecast.current||null}
function planPrompt(plan){return plan?[plan.title,plan.kind,plan.place,plan.time].filter(Boolean).join(' · '):'На каждый день'}
function readyLook(p){return p&&p.garment_ids?.length&&p.garment_ids.every(id=>getBy('garments',id)?.availability==='available')}
function daySignature(){return JSON.stringify([selectedPlan(),weatherAt(selectedPlan()),state.garments.map(g=>[g.id,g.availability,g.favorite,g.profile]),state.preferences.preferred_styles])}
function localDayLooks(){
 const plan=selectedPlan(),sig=daySignature();if(sig===dayKey)return;
 dayKey=sig;dayLooks=[];const curated=demoModelOptions(plan,weatherAt(plan));const variants=ruleVariants(planPrompt(plan),weatherAt(plan));dayLooks=[...curated,...variants.filter(p=>!curated.some(x=>outfitKey(x.garment_ids)===outfitKey(p.garment_ids)))].slice(0,3);
}
async function refreshDayLooks(){
 const plan=selectedPlan(),sig=daySignature();
 if(local||!(state.capabilities.text_configured||state.capabilities.ai_configured)){dayKey='';localDayLooks();render();return}
 dayBusy=true;render();try{const result=await api('/outfits/recommendations','POST',{prompt:planPrompt(plan),weather:weatherAt(plan),locked_ids:[],excluded_ids:[]},120000);if(daySignature()===sig){dayLooks=result.filter(readyLook).map(p=>({...p,source:'ai'}));dayKey=sig}}finally{dayBusy=false;render()}
}
function thumbnailLook(p){const r=matchingRender(p.garment_ids,p.rendered);if(r)return '<img class="look-photo" src="'+esc(r.image_uri)+'" alt="Визуализация образа">';
 const gs=p.garment_ids.map(id=>getBy('garments',id)).filter(Boolean);return '<div class="mini-look" data-count="'+gs.length+'">'+gs.slice(0,5).map(g=>'<div>'+photo(g)+'</div>').join('')+'</div>';
}
function dayHome(){
 const plans=plansToday(),plan=selectedPlan();if(!dayBusy&&(!dayLooks.length||daySignature()!==dayKey))localDayLooks();
 const fc=dayForecast,w=weatherAt(plan),city=fc?.city||state.profile.home_city||'Ваш город',temp=w?Math.round(w.temperature_c)+'°':'—°';
 const forecast=fc?Math.round(fc.min)+'° / '+Math.round(fc.max)+'°':w?'Сейчас':'Укажите город';
 const dateLabel=new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',weekday:'long'}).format(new Date());
 return '<div class="day-top"><div><div class="day-date">'+esc(dateLabel)+'</div><h1>Что наденем сегодня?</h1></div><button class="day-weather" data-action="day-weather"><strong>'+esc(temp)+'</strong><span>'+esc(city)+'</span><small>'+esc(forecast)+'</small></button></div>'+
 '<section class="day-section"><div class="section-title"><h2>Планы на день</h2>'+button('+ Добавить','day-plan:new','quiet')+'</div><div class="day-plans">'+(plans.length?plans.map(p=>'<button class="day-plan '+(p.id===plan?.id?'active':'')+'" data-action="day-select:'+esc(p.id)+'"><span>'+esc(p.time||'В течение дня')+'</span><strong>'+esc(p.title)+'</strong><small>'+esc(p.place||p.kind)+'</small></button>').join(''):'<button class="day-plan active" data-action="day-plan:new"><strong>Какие сегодня планы?</strong><small>Добавить событие</small></button>')+'</div>'+(plan?'<div class="plan-detail"><span>'+esc(w?'На '+(plan.time||'сегодня')+': '+Math.round(w.feels_like_c??w.temperature_c)+'° ощущается':'Прогноз не загружен')+'</span>'+button('Изменить','day-plan:'+plan.id,'quiet')+'</div>':'')+'</section>'+
 '<section class="day-section day-recs"><div class="section-title"><div><h2>'+esc(plan?'Для '+(plan.kind==='Семинар'?'семинара':plan.kind==='Прогулка'?'прогулки':plan.title.toLowerCase()):'Образы на сегодня')+'</h2><p class="muted">'+(dayBusy?'Подбираем…':dayLooks.some(p=>p.source==='ai')?'Рекомендации стилиста':dayLooks.some(p=>p.source==='demo-editorial')?'Демонстрационные образы':'Подбор по правилам · без ИИ')+'</p></div>'+button('Обновить ↻','day-refresh','quiet')+'</div>'+
 (dayLooks.length?'<div class="day-look-grid">'+dayLooks.map((p,i)=>'<button class="day-look" data-action="day-open:'+i+'">'+thumbnailLook(p)+'<div class="day-look-copy"><strong>'+esc(p.title)+'</strong><small>'+p.garment_ids.length+' вещей · '+(p.rendered?'На модели':'Состав образа')+'</small><span>Посмотреть →</span></div></button>').join('')+'</div>':empty('Добавьте вещи','Для подбора нужен гардероб.',button('Добавить','garment:new','primary')))+ '</section>'+
 '<section class="day-section stylist-entry"><div><h2>Персональный стилист</h2><p>Спросите, что надеть, или уточните образ под свои планы.</p></div><form id="day-ask"><input name="message" aria-label="Вопрос стилисту" placeholder="Например, что надеть на семинар?" required><button type="submit" aria-label="Отправить">↑</button></form></section>'+
 '<div class="section recent"><div class="section-title"><h2>Мой гардероб</h2>'+button('Все вещи →','nav:wardrobe','quiet')+'</div><div class="grid">'+state.garments.slice(0,4).map(garmentCard).join('')+'</div></div>';
}
function planDialog(id){
 const p=id==='new'?null:(state.day_plans||[]).find(x=>x.id===id);
 modal(p?'Изменить план':'Планы на день','<form id="day-plan-form" data-id="'+esc(p?.id||'')+'"><label>Название</label><input name="title" required maxlength="100" value="'+esc(p?.title||'')+'" placeholder="Семинар, встреча…"><label>Повод</label><select name="kind">'+planKinds.map(k=>'<option '+(p?.kind===k?'selected':'')+'>'+k+'</option>').join('')+'</select><label>Время</label><input type="time" name="time" required value="'+esc(p?.time||'12:00')+'"><label>Где</label><select name="place">'+['В помещении','На улице','В помещении и на улице'].map(x=>'<option '+(p?.place===x?'selected':'')+'>'+x+'</option>').join('')+'</select><button type="submit" class="primary">Сохранить</button>'+(p?button('Удалить план','day-delete:'+p.id,'quiet danger'):'')+'</form>');
}
async function storePlan(p){if(local){state.day_plans=state.day_plans||[];const i=state.day_plans.findIndex(x=>x.id===p.id);if(i<0)state.day_plans.push(p);else state.day_plans[i]=p;await persist()}else{await api('/day-plans','POST',p);state.day_plans=await api('/day-plans')}}
async function removePlan(id){if(local){state.day_plans=state.day_plans.filter(p=>p.id!==id);await persist()}else{await api('/day-plans/'+id,'DELETE');state.day_plans=await api('/day-plans')}}
function weatherDialog(){modal('Погода','<form id="day-weather-form"><label>Город</label><input name="city" required value="'+esc(state.profile.home_city||'')+'" placeholder="Санкт-Петербург"><button type="submit" class="primary">Получить прогноз</button><p class="note">Прогноз на выбранный город. Геолокация не обязательна.</p></form>'+button('Моё местоположение','weather','quiet'))}
async function fetchDayWeather(city,automatic=false){
 let f;
 if(!local){f=await api('/weather/day','POST',{city,date:date()})}
 else {const g=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(city)+'&count=1&language=ru',{signal:AbortSignal.timeout(12000)});if(!g.ok)throw Error('Не удалось найти город');const loc=(await g.json()).results?.[0];if(!loc)throw Error('Город не найден');
 const q=new URLSearchParams({latitude:loc.latitude,longitude:loc.longitude,timezone:'auto',forecast_days:'2',current:'temperature_2m,apparent_temperature,rain,snowfall,wind_speed_10m',hourly:'temperature_2m,apparent_temperature,rain,snowfall,wind_speed_10m',daily:'temperature_2m_min,temperature_2m_max'});
 const r=await fetch('https://api.open-meteo.com/v1/forecast?'+q,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Прогноз недоступен');const v=await r.json(),h=v.hourly,c=v.current;const toWeather=(temp,feel,rain,snow,wind)=>({temperature_c:temp,feels_like_c:feel,raining:rain>0,snowing:snow>0,wind_kph:wind});f={city:loc.name,date:v.daily.time[0],source:'Open-Meteo',min:v.daily.temperature_2m_min[0],max:v.daily.temperature_2m_max[0],current:toWeather(c.temperature_2m,c.apparent_temperature,c.rain,c.snowfall,c.wind_speed_10m),hours:h.time.map((t,i)=>({time:t,weather:toWeather(h.temperature_2m[i],h.apparent_temperature[i],h.rain[i],h.snowfall[i],h.wind_speed_10m[i])})).filter(x=>x.time.startsWith(v.daily.time[0]))}}
 dayForecast=f;weather=f.current;state.weather_cache={city,forecast:f,savedAt:Date.now()};if(automatic){if(local)await persist();dayKey='';render();return}await putState('profile',{...state.profile,home_city:city});await putState('preferences',{...state.preferences,use_weather:true});dayKey='';close();render();
}
function integrationsView(){const caps=state.integration_status||{};const services=[['Стилист и рекомендации','GigaChat / YandexGPT / совместимый API','text'],['Анализ фото','Мультимодальный провайдер','vision'],['Каталожные фото','Графический провайдер','catalog'],['Виртуальная примерка','Графический провайдер','tryon'],['Погода','Open-Meteo / Яндекс Погода','weather']];modal('Интеграции','<div class="integration-list">'+services.map(([title,desc,key])=>'<div><strong>'+title+'</strong><small>'+desc+'</small><span>'+esc(caps[key]?.configured?'Настроено · '+caps[key].provider:key==='weather'&&local?'Open-Meteo · тестовый режим':'Не подключено')+'</span></div>').join('')+'</div><p class="note">Ключи хранятся на сервере. Настройка провайдера не означает подтверждённое качество. Платные запросы не выполняются автоматически.</p>')}
async function initDay(){if(local){state.day_plans=state.day_plans||[]}else{state.day_plans=await api('/day-plans');state.integration_status=await api('/integrations/status')}}

async function restoreDayWeather(){const city=state.profile.home_city;if(!city||(!demo&&!state.preferences.use_weather))return;const cached=state.weather_cache;if(cached?.city===city&&Date.now()-cached.savedAt<30*60*1000&&cached.forecast?.date===date()){dayForecast=cached.forecast;weather=dayForecast.current;dayKey='';render();return}try{await fetchDayWeather(city,true)}catch{/* No fabricated weather, no blocking startup. */}}
