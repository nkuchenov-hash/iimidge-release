'use strict';
// Provisional, adjustable clothing comfort rules, not medical or measured insulation standards.
const COMFORT_VERSION='comfort-v1';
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
function weatherEnvelope(samples){
 const rows=samples.filter(w=>Number.isFinite(w?.feels_like_c??w?.temperature_c));if(!rows.length)return null;
 const cold=rows.reduce((a,b)=>(b.feels_like_c??b.temperature_c)<(a.feels_like_c??a.temperature_c)?b:a);
 return {...cold,feels_like_c:cold.feels_like_c??cold.temperature_c,max_feels_like_c:Math.max(...rows.map(w=>w.feels_like_c??w.temperature_c)),wind_kph:Math.max(...rows.map(w=>Number(w.wind_kph)||0)),raining:rows.some(w=>w.raining||[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(w.weather_code)),snowing:rows.some(w=>w.snowing||[71,73,75,77,85,86].includes(w.weather_code)),sample_count:rows.length};
}
function assessComfort(ids,wardrobe,w,prefs={}){
 const t=w?.feels_like_c??w?.temperature_c;if(!Number.isFinite(t))return {status:'unknown',requirements:[],additions:[],missing:[],version:COMFORT_VERSION};
 const shift=Math.max(-2,Math.min(2,Number(prefs.cold_sensitivity)||0))*2,wet=!!(w.raining||w.snowing),wind=Number(w.wind_kph)||0,items=wardrobe.filter(g=>ids.includes(g.id)),skirt=items.some(g=>/юбк|платье/i.test(comfortKind(g))),req=[];
 if(t<=5+shift||t<=8+shift&&(wet||wind>=25))req.push('head');
 if(t<=0+shift||t<=4+shift&&(wet||wind>=25))req.push('hands','neck');
 if(skirt&&t<=10+shift)req.push('tights');else if(!skirt&&t<=-5+shift)req.push('legs');
 if(t<=-5+shift)req.push('socks');
 const requirements=req.map(kind=>{const title=comfortTypes.find(x=>x[0]===kind)[1],present=items.find(g=>g.availability==='available'&&comfortMatches(g,kind)),hidden=kind==='legs'||kind==='socks',owned=present||wardrobe.find(g=>g.availability==='available'&&comfortMatches(g,kind));return {kind,title,hidden,garment_id:owned?.id||null,status:present?'included':owned?'available':'missing'}});
 const missing=requirements.filter(x=>x.status==='missing'),additions=requirements.filter(x=>x.status==='available');
 return {status:missing.length?'missing':additions.some(x=>!x.hidden)?'adaptation_required':'complete',requirements,additions,missing,version:COMFORT_VERSION,apparent:t};
}
function comfortForLook(ids,w){return assessComfort(ids,state.garments.filter(g=>catalogUsable(g)),w,state.preferences)}
function outfitWeatherReady(ids,w){return pairedWeatherOK(ids,w)&&comfortForLook(ids,w).status==='complete'}
function comfortAdviceMarkup(ids,r,w){
 const q=comfortForLook(ids,w),saved=r?.review?.style_assessment?.post;
 const rows=q.requirements.filter(x=>x.status!=='included').map(x=>{const g=x.garment_id&&getBy('garments',x.garment_id);return '<div class="day-advice-item">'+(g?'<span class="day-piece-photo">'+photo(g)+'</span>':'')+'<span><strong>'+esc(g?.name||x.title)+'</strong><small>'+esc(x.status==='missing'?'Нет в доступном гардеробе · необходимо по условиям':x.hidden?'Под одежду · не меняет состав лука':'Видимое дополнение · из гардероба')+'</small></span></div>'}).join('');
 return '<section class="builder-meta"><h3>Совет стилиста</h3>'+(rows?'<h4>Дополнения по погоде</h4>'+rows:q.status==='unknown'?'<p class="note">Нет данных для погодной оценки.</p>':'<p class="note">По текущим условиям дополнительных защитных слоёв не требуется.</p>')+(saved?.status==='assessed'&&saved.recommendations?.length?'<h4>Как улучшить образ</h4><p>'+esc(saved.recommendations.join(' · '))+'</p><small>Сохранённое заключение ИИ-стилиста</small>':'<p class="note">Экспертная оценка этого образа пока не сохранена.</p>')+'</section>';
}
