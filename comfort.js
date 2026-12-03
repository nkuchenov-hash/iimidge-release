'use strict';
// Provisional, adjustable clothing comfort rules, not medical or measured insulation standards.
const COMFORT_VERSION=WEATHER_POLICY.version;
const comfortTypes=[
 ['head','Шапка, закрывающая уши',/шапк|бини|ушанк|балаклав/i],
 ['neck','Шарф / снуд',/шарф|снуд|балаклав|манишк/i],
 ['hands','Тёплые перчатки / варежки',/перчат|вареж/i],
 ['legs','Термобельё / кальсоны под брюки',/кальсон|подштан|термобрюк|термолеггин|термоштаны|термобель[её].*(низ|брюк|комплект)|колгот/i],
 ['tights','Тёплые колготки под юбку',/колгот|термолеггин/i],
 ['socks','Тёплые носки',/термоноск|шерст.*носк|т[её]пл.*носк/i]
];
function comfortKind(g){return String((g?.profile?.subtype||'')+' '+(g?.name||''))}
function comfortMatches(g,kind){const k=comfortKind(g),warm=g.profile?.style_attributes?.warmth;if(!comfortTypes.find(x=>x[0]===kind)?.[2].test(k)||warm==='light')return false;if(/колгот/i.test(k)&&['legs','tights'].includes(kind))return /термо|утепл|т[её]пл|шерст/i.test(k)||['warm','insulated'].includes(warm);return true}
// Unknown water resistance is not a confirmed failure. Conditional short wet-weather use
// is offered only with a registered umbrella, above freezing, without snow or strong wind.
function rainAdaptationAllowed(w){return w?.raining&&!w.snowing&&Number.isFinite(w.temperature_c)&&w.temperature_c>0&&Number.isFinite(w.feels_like_c??w.temperature_c)&&(w.feels_like_c??w.temperature_c)>-5&&Number(w.wind_kph||0)<25&&![56,57,65,66,67,71,73,75,77,82,85,86,95,96,99].includes(w.weather_code)&&w.rain_adaptation_safe!==false;}
// A provisional winter outfit can be shown with explicit conditions, never certified
// by its photograph. Keep the generation preflight strict and do not alter passports.
function winterAdaptationAllowed(ids,wardrobe,w,errors){
 const t=w?.feels_like_c??w?.temperature_c;
 if(!Number.isFinite(t)||t>-5||t<WEATHER_POLICY.conditional_winter_min_c||w.raining||w.snowing||Number(w.wind_kph||0)>=WEATHER_POLICY.conditional_winter_max_wind_kph)return false;
 const items=ids.map(id=>wardrobe.find(g=>g.id===id)).filter(Boolean);
 const rows=items.map(g=>[g,weatherPassport(g)]),outer=rows.filter(([,p])=>p.role==='outer'),shoes=rows.filter(([,p])=>p.role==='shoe');
 const eligible=p=>p.min!==null&&p.max!==null&&p.points>=3&&(p.source==='confirmed'?t>=p.min:p.source==='type_estimate'&&t>=p.min-WEATHER_POLICY.conditional_winter_margin_c);
 if(outer.length!==1||!shoes.length||![...outer,...shoes].every(([,p])=>eligible(p)))return false;
 if(!['head','hands','neck'].every(kind=>items.some(g=>comfortMatches(g,kind))))return false;
 return errors.every(code=>{if(['missing_legs','missing_socks'].includes(code))return true;const [kind,id]=code.split(':'),row=[...outer,...shoes].find(([g])=>g.id===id);return !!row&&row[1].source==='type_estimate'&&['estimated_temperature','unverified_extreme_cold'].includes(kind)&&eligible(row[1])&&(w.max_feels_like_c??t)<=row[1].max;});
}
function homeWeatherAssessment(ids,wardrobe,w,prefs={}){
 const errors=weatherPreflight(ids,wardrobe,w,prefs),q=assessComfort(ids,wardrobe,w,prefs);
 if(!errors.length)return {status:q.requirements.some(x=>x.hidden&&x.status!=='included')?'conditional':'ready',issues:[],umbrella_id:null};
 if(winterAdaptationAllowed(ids,wardrobe,w,errors))return {status:'conditional',issues:errors,umbrella_id:null,cold_adaptation:true};
 const umbrella=wardrobe.find(g=>g.availability==='available'&&/зонт/i.test(comfortKind(g)));
 if(rainAdaptationAllowed(w)&&umbrella&&errors.every(code=>{const [kind,id]=code.split(':'),g=wardrobe.find(x=>x.id===id);return kind==='unknown_precipitation'&&g&&(!/лофер|босонож|сандал|туфл|балетк|кед|кроссов/i.test(comfortKind(g))&&['outer','shoe'].includes(weatherPassport(g).role));}))return {status:'conditional',issues:errors,umbrella_id:umbrella.id};
 return {status:'blocked',issues:errors,umbrella_id:null};
}
function homeOutfitWeather(ids,w){return homeWeatherAssessment(ids,state.garments.filter(g=>catalogUsable(g)),w,state.preferences)}
function weatherEnvelope(samples){
 const rows=samples.filter(w=>Number.isFinite(w?.feels_like_c??w?.temperature_c));if(!rows.length)return null;
 const cold=rows.reduce((a,b)=>(b.feels_like_c??b.temperature_c)<(a.feels_like_c??a.temperature_c)?b:a);
 return {...cold,feels_like_c:cold.feels_like_c??cold.temperature_c,max_feels_like_c:Math.max(...rows.map(w=>w.feels_like_c??w.temperature_c)),wind_kph:Math.max(...rows.map(w=>Number(w.wind_kph)||0)),raining:rows.some(w=>w.raining||[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(w.weather_code)),snowing:rows.some(w=>w.snowing||[71,73,75,77,85,86].includes(w.weather_code)),sample_count:rows.length,rain_adaptation_safe:rows.filter(w=>w.raining||w.snowing||[51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99].includes(w.weather_code)).every(w=>rainAdaptationAllowed({...w,raining:!!(w.raining||[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(w.weather_code)),snowing:!!(w.snowing||[71,73,75,77,85,86].includes(w.weather_code))}))};
}
// Conditional warmth allowance for estimated closed boots; never override confirmed limits.
function sockCompensates(g,p,t){return p.role==='shoe'&&p.source==='type_estimate'&&/сапог|ботин|ботильон/i.test(comfortKind(g))&&t>-5&&t<p.min&&p.min-t<=WEATHER_POLICY.sock_compensation_c;}
function assessComfort(ids,wardrobe,w,prefs={}){
 const t=w?.feels_like_c??w?.temperature_c;if(!Number.isFinite(t))return {status:'unknown',requirements:[],additions:[],missing:[],version:COMFORT_VERSION};
 const shift=Math.max(-2,Math.min(2,Number(prefs.cold_sensitivity)||0))*2,wet=!!(w.raining||w.snowing),wind=Number(w.wind_kph)||0,items=wardrobe.filter(g=>ids.includes(g.id)),skirt=items.some(g=>/юбк|платье/i.test(comfortKind(g))),req=[];
 if(t<=5+shift||t<=8+shift&&(wet||wind>=25))req.push('head');
 if(t<=0+shift||t<=4+shift&&(wet||wind>=25))req.push('hands','neck');
 if(skirt&&t<=10+shift)req.push('tights');else if(!skirt&&t<=-5+shift)req.push('legs');
 const sockAdaptation=t>-5+shift&&items.some(g=>sockCompensates(g,weatherPassport(g),t));
 if(t<=-5+shift||sockAdaptation)req.push('socks');
 const requirements=req.map(kind=>{const title=comfortTypes.find(x=>x[0]===kind)[1],present=items.find(g=>g.availability==='available'&&comfortMatches(g,kind)),hidden=kind==='legs'||kind==='socks',owned=present||wardrobe.find(g=>g.availability==='available'&&comfortMatches(g,kind));return {kind,title,hidden,garment_id:owned?.id||null,status:present?'included':owned?'available':'missing',...(kind==='socks'&&sockAdaptation?{conditional:true}:{})}});
 const missing=requirements.filter(x=>x.status==='missing'&&!x.conditional),additions=requirements.filter(x=>x.status==='available');
 return {status:missing.length?'missing':requirements.some(x=>x.conditional&&x.status!=='included')||additions.some(x=>!x.hidden)?'adaptation_required':'complete',requirements,additions,missing,version:COMFORT_VERSION,apparent:t};
}
function comfortForLook(ids,w){return assessComfort(ids,state.garments.filter(g=>catalogUsable(g)),w,state.preferences)}
function outfitWeatherReady(ids,w){return weatherPreflight(ids,state.garments.filter(g=>catalogUsable(g)),w,state.preferences).length===0}
function comfortAdviceMarkup(ids,r,w){
 const q=comfortForLook(ids,w),saved=r?.review?.style_assessment?.post;
 const rows=q.requirements.filter(x=>x.status!=='included').map(x=>{const g=x.garment_id&&getBy('garments',x.garment_id);return '<div class="day-advice-item">'+(g?'<span class="day-piece-photo">'+photo(g)+'</span>':'')+'<span><strong>'+esc(g?.name||x.title)+'</strong><small>'+esc(x.status==='missing'?(x.conditional?'Для этого образа нужны тёплые носки · в гардеробе не найдены':'Нет в доступном гардеробе · необходимо по условиям'):x.hidden?'Под одежду · не меняет состав лука':'Видимое дополнение · из гардероба')+'</small></span></div>'}).join('');
 return '<section class="builder-meta"><h3>Совет стилиста</h3>'+(rows?'<h4>Дополнения по погоде</h4>'+rows:q.status==='unknown'?'<p class="note">Нет данных для погодной оценки.</p>':'<p class="note">По текущим условиям дополнительных защитных слоёв не требуется.</p>')+(saved?.status==='assessed'&&saved.recommendations?.length?'<h4>Как улучшить образ</h4><p>'+esc(saved.recommendations.join(' · '))+'</p><small>Сохранённое заключение ИИ-стилиста</small>':'<p class="note">Экспертная оценка этого образа пока не сохранена.</p>')+'</section>';
}

function weatherPassport(g){
 const p=g.profile||{},k=comfortKind(g).toLowerCase(),a=p.style_attributes||{},isOuter=p.category==='Верхняя одежда'&&!/блейзер|жакет|пиджак/i.test(k);
 const slot=isOuter?'outer':({'Верхняя одежда':'middle','Обувь':'shoe','Низ':'bottom','Платье / комбинезон':'dress','Верх':'top','Сумка':'neutral'}[p.category]||(String(p.category||'').startsWith('Аксессуар')?'access':'unknown'));
 const allowed=slot==='top'?['base','middle']:[slot],r=WEATHER_POLICY.types.find(x=>allowed.includes(x[0])&&new RegExp(x[1],'i').test(k));
 let [role,min,max,points,seasons,application]=r?[r[0],...r.slice(2)]:[slot,null,null,0,[],'Назначение не определено'];
 if(['user_confirmed','label_confirmed','visual_estimate'].includes(a.evidence?.warmth)&&['light','moderate','warm','insulated'].includes(a.warmth))points={light:1,moderate:2,warm:3,insulated:4}[a.warmth];
 const confirmed=p.temperature_confirmed===true&&Number.isFinite(p.temperature_range?.min_c)&&Number.isFinite(p.temperature_range?.max_c);
 if(confirmed){min=p.temperature_range.min_c;max=p.temperature_range.max_c}
 return {role,min,max,points,seasons:p.season_tags?.length?p.season_tags:seasons,application:p.occasion_tags?.length?p.occasion_tags:[application],source:confirmed?'confirmed':r?'type_estimate':'unknown',rain:p.weather_confirmed?(p.rain_suitable?'yes':'no'):'unknown',wind:p.weather_confirmed?(p.wind_suitable?'yes':'no'):'unknown'};
}
function weatherPreflight(ids,wardrobe,w,prefs={},includeAccessories=true){
 const t=w?.feels_like_c??w?.temperature_c;if(!Number.isFinite(t))return ['unknown_weather'];
 const hottest=Math.max(t,Number.isFinite(w.max_feels_like_c)?w.max_feels_like_c:t);
 const shift=Math.max(-2,Math.min(2,Number(prefs.cold_sensitivity)||0))*2,wet=!!(w.raining||w.snowing),wind=Number(w.wind_kph)||0;
 const items=ids.map(id=>wardrobe.find(g=>g.id===id)).filter(Boolean);
 if(items.length!==ids.length||new Set(ids).size!==ids.length||items.some(g=>g.availability!=='available'))return ['missing_garment'];
 const rows=items.map(g=>[g,weatherPassport(g)]),coats=rows.filter(([,p])=>p.role==='outer'),shoes=rows.filter(([,p])=>p.role==='shoe'),torso=rows.filter(([,p])=>['outer','base','middle','dress','top'].includes(p.role));
 const errors=[];
 if(includeAccessories){const q=assessComfort(ids,wardrobe,w,prefs);for(const x of q.requirements)if(x.status==='missing'&&!x.conditional||x.status==='available'&&!x.hidden)errors.push('missing_'+x.kind)}
 if(coats.length>1||t<15+shift&&!coats.length||hottest>=22&&coats.length)errors.push('outerwear');
 const points=torso.reduce((sum,[,p])=>sum+p.points,0),required=t<=-10+shift?6:t<=0+shift?5:t<=5+shift?4:t<15+shift?3:1;
 if(points<required)errors.push('warm_layer');if(hottest>=25&&points>=3)errors.push('heat');if(!shoes.length)errors.push('footwear');
 const umbrella=w.raining&&!w.snowing&&wind<35&&items.some(g=>/зонт/i.test(comfortKind(g)));if(wet&&!coats.length&&!umbrella)errors.push('missing_rain_protection');
 for(const [g,p] of [...coats,...shoes]){
  if(p.min===null||p.max===null)errors.push('unknown_temperature:'+g.id);
  else if(t<p.min&&!sockCompensates(g,p,t)||hottest>p.max)errors.push((p.source==='confirmed'?'confirmed_temperature:':'estimated_temperature:')+g.id);
  if(wet&&!(umbrella&&p.role==='outer')&&(p.rain!=='yes'||/лофер|босонож|сандал/i.test(comfortKind(g))))errors.push((p.rain==='unknown'?'unknown_precipitation:':'precipitation:')+g.id);
  if(wind>=35&&p.role==='outer'&&p.wind!=='yes')errors.push((p.wind==='unknown'?'unknown_wind:':'wind:')+g.id);
  if(t<=-15&&p.source!=='confirmed')errors.push('unverified_extreme_cold:'+g.id);
 }
 for(const [g,p] of torso)if(p.role!=='outer'&&!coats.length&&!torso.some(([,x])=>x!==p&&x.role==='middle')&&p.source==='confirmed'&&(t<p.min||hottest>p.max))errors.push('confirmed_temperature:'+g.id);
 return [...new Set(errors)];
}

function weatherFailureText(code,wardrobe){
 const [kind,id]=code.split(':'),g=wardrobe.find(g=>g.id===id),name=g?.name||'Вещь';
 const labels={unknown_temperature:'Не знаем, для какой температуры подходит «'+name+'». Уточним?',confirmed_temperature:'«'+name+'» не подходит для такой температуры.',estimated_temperature:'По предварительной оценке «'+name+'» не рассчитана на такую температуру.',unknown_precipitation:'Не знаем, защищает ли «'+name+'» от осадков. Уточним?',precipitation:'«'+name+'» не защищает от осадков.',unknown_wind:'Не знаем, защищает ли «'+name+'» от сильного ветра.',wind:'«'+name+'» не защищает от сильного ветра.',unverified_extreme_cold:'Для сильного мороза нужно подтвердить температурный диапазон вещи «'+name+'».',outerwear:'Нужен наружный слой по погоде.',warm_layer:'Слои одежды пока не дают достаточной защиты от холода.',heat:'В этом комплекте может быть слишком жарко.',footwear:'Нужна подходящая обувь.',unknown_weather:'Сначала уточним погоду.',missing_garment:'Некоторые вещи недоступны.'};
 if(kind==='missing_rain_protection')return 'Сегодня осадки. Нужен зонт или подходящий наружный слой.';
 if(kind.startsWith('missing_'))return (comfortTypes.find(x=>x[0]===kind.slice(8))?.[1]||'Защитный слой')+' — требуется по погоде.';
 return labels[kind]||'Нужно уточнить совместимость с погодой.';
}
