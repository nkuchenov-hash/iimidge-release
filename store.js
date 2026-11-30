'use strict';
const $=s=>document.querySelector(s), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2), date=()=>{let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const local=true; const demo=local&&new URLSearchParams(location.search).get('mode')!=='personal'; const STORAGE=demo?'iimidge-lime-demo-v1':'iimidge-lime-local-v1'; const defaults=()=>({garments:[],closets:[],looks:[],collections:[],planner:[],wear:[],profile:{id:'me',display_name:'',home_city:''},preferences:{id:'me',preferred_styles:[],use_weather:false,cold_sensitivity:0},body_profile:{id:'me',height_cm:null,top_size:'',bottom_size:'',shoe_size:'',fit_notes:''},settings:{id:'me',onboarding_completed:false,onboarding_step:0},capabilities:{ai_configured:false},history:[]});
let state=defaults(), token='', storageMode='checking', storageDb=null;
if(!local){try{token=sessionStorage.getItem('iimidge-token')||''}catch{}}
async function api(path,method='GET',body,timeout=60000){if(local)throw new Error('Серверные функции недоступны в веб-превью.');let headers={};if(token)headers.Authorization='Bearer '+token;let init={method,headers,signal:AbortSignal.timeout(timeout)};if(body instanceof FormData)init.body=body;else if(body!==undefined){headers['Content-Type']='application/json';init.body=JSON.stringify(body)}const r=await fetch('/api/v1'+path,init);if(!r.ok){const j=await r.json().catch(()=>({}));let e=new Error(typeof j.detail==='string'?j.detail:`Ошибка ${r.status}`);e.status=r.status;throw e}return r.json()}
// IndexedDB avoids the small shared localStorage quota on github.io.
function openStorage(){return new Promise((resolve,reject)=>{
  let done=false;const finish=(error,db)=>{if(done){db?.close();return}done=true;clearTimeout(timer);error?reject(error):resolve(db)};
  const timer=setTimeout(()=>finish(new Error('Storage timeout')),2500);
  try{const req=indexedDB.open(demo?'iimidge-demo-055':'iimidge-wardrobe-v2',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('snapshots'))req.result.createObjectStore('snapshots')};req.onsuccess=()=>finish(null,req.result);req.onerror=()=>finish(req.error||new Error('Storage unavailable'));req.onblocked=()=>finish(new Error('Storage blocked'))}catch(e){finish(e)}
})}
function snapshotIO(value){return new Promise((resolve,reject)=>{
  let tx,req,result;try{tx=storageDb.transaction('snapshots',value===undefined?'readonly':'readwrite');const table=tx.objectStore('snapshots');req=value===undefined?table.get('wardrobe'):table.put(value,'wardrobe')}catch(e){reject(e);return}
  const timer=setTimeout(()=>{try{tx.abort()}catch{}reject(new Error('Storage timeout'))},3000);
  req.onsuccess=()=>{result=req.result};tx.oncomplete=()=>{clearTimeout(timer);resolve(result)};tx.onabort=tx.onerror=()=>{clearTimeout(timer);reject(tx.error||new Error('Storage transaction failed'))};
})}
function asSnapshot(raw){if(!raw||typeof raw!=='object')return null;if(raw.version===2&&raw.data&&Array.isArray(raw.data.garments))return raw;if(Array.isArray(raw.garments))return {version:2,savedAt:0,data:raw};return null}
function oldSnapshot(){try{return asSnapshot(JSON.parse(localStorage.getItem(STORAGE)||'null'))}catch{return null}}
function storageIndicator(){const el=document.querySelector('#connection');if(el&&local){el.textContent=storageMode==='memory'?'Только текущая сессия · экспортируйте данные': (demo?'Демо':'Личный гардероб');el.title=storageMode==='memory'?'Браузер запрещает запись. После закрытия страницы данные будут потеряны.':''}}
async function persist(){
  const record={version:2,savedAt:Date.now(),data:state};
  if(storageDb){try{await snapshotIO(record);storageMode='indexeddb';storageIndicator();return true}catch{storageDb.close();storageDb=null}}
  try{localStorage.setItem(STORAGE,JSON.stringify(record));storageMode='localstorage';storageIndicator();return true}catch{storageMode='memory';storageIndicator();return false}
}
async function loadLocal(){
  const old=oldSnapshot();let dbRecord=null;try{storageDb=await openStorage();dbRecord=asSnapshot(await snapshotIO());storageMode='indexeddb'}catch{storageDb?.close();storageDb=null}
  const latest=[old,dbRecord].filter(Boolean).sort((a,b)=>b.savedAt-a.savedAt)[0];if(latest)state={...defaults(),...latest.data};else if(demo)state=demoState();if(demo)migrateDemoPhotos(state);
  // Probe writes even on a fresh profile; do not block navigation on failure.
  await persist();
}

async function load(){if(local){await loadLocal();return}let b=await api('/app/bootstrap');let [garments,closets,looks,collections,planner,wear]=await Promise.all(['/garments','/closets','/looks','/look-collections','/planner','/wear-log'].map(p=>api(p)));state={...state,...b,garments,closets,looks,collections,planner,wear}}
async function putState(kind,value){if(local){state[kind]=value;await persist()}else{await api('/app/'+kind.replaceAll('_','-'),'PUT',value);await load()}}
async function save(kind,value){if(local){const list=state[kind];let v={...value,id:value.id||uid()};let i=list.findIndex(x=>x.id===v.id);if(i<0)list.unshift(v);else list[i]=v;await persist();return v}const paths={closets:'/closets',looks:'/looks',collections:'/look-collections',planner:'/planner'};let v=await api(paths[kind],'POST',value);await load();return v}
async function remove(kind,id){if(local){state[kind]=state[kind].filter(x=>x.id!==id);if(kind==='garments'){for(let l of state.looks)l.garment_ids=l.garment_ids.filter(x=>x!==id);let empty=state.looks.filter(l=>!l.garment_ids.length).map(l=>l.id);state.looks=state.looks.filter(l=>l.garment_ids.length);state.planner=state.planner.filter(p=>!empty.includes(p.look_id));for(let c of state.collections)c.look_ids=c.look_ids.filter(x=>!empty.includes(x))}if(kind==='looks'){state.planner=state.planner.filter(p=>p.look_id!==id);for(let c of state.collections)c.look_ids=c.look_ids.filter(x=>x!==id)}if(kind==='closets'){const valid=new Set(state.closets.flatMap(c=>c.zones.map(z=>z.id)));for(let g of state.garments)if(!valid.has(g.storage_zone_id))g.storage_zone_id=null}persist();return}const paths={garments:'/garments',closets:'/closets',looks:'/looks',collections:'/look-collections',planner:'/planner'};await api(paths[kind]+'/'+encodeURIComponent(id),'DELETE');await load()}
function photoFile(file){return new Promise((resolve,reject)=>{if(!file||!file.type.startsWith('image/'))return reject(new Error('Выберите изображение'));let reader=new FileReader();reader.onerror=reject;reader.onload=()=>{let img=new Image();img.onerror=()=>reject(new Error('Не удалось открыть фото'));img.onload=()=>{let c=document.createElement('canvas'),s=Math.min(1,850/Math.max(img.width,img.height));c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);let ctx=c.getContext('2d');ctx.fillStyle='#f3f3f3';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.76))};img.src=reader.result};reader.readAsDataURL(file)})}
async function garmentDraft(file){if(local){let uri=await originalPhoto(file);let processed=await cutoutPhoto(file);return {asset:{original_uri:uri,processed_uri:processed,thumbnail_uri:processed,background_removed:true,source:'local-cutout-v1'},confidence:0,suggested_name:'Новая вещь',profile:baseProfile()}}let f=new FormData();f.append('image',file);return api('/garments/analyze','POST',f)}
function baseProfile(){return {category:'Верх',subtype:'',primary_color:'',color_hex:'#999999',secondary_colors:[],style_tags:[],occasion_tags:[],material_tags:[],season_tags:[],temperature_range:{min_c:-10,max_c:30},rain_suitable:false,wind_suitable:true,formality:2}}
async function saveGarment(old,draft,fields){const p={...draft.profile,...fields.profile};if(local){let v={...old,...fields,id:old?.id||uid(),profile:p,asset:draft.asset,wears:old?.wears||0,days_idle:old?.days_idle||0};let i=state.garments.findIndex(g=>g.id===v.id);if(i<0)state.garments.unshift(v);else state.garments[i]=v;await persist();return}if(old){await api('/garments/'+old.id,'PUT',{...old,...fields,profile:p,asset:draft.asset})}else{let v=await api('/garments','POST',{name:fields.name,draft:{...draft,profile:p},price:fields.price,storage_zone_id:fields.storage_zone_id});if(fields.favorite||fields.availability!=='available')await api('/garments/'+v.id,'PUT',{...v,...fields,profile:p})}await load()}
async function wearGarments(ids,look_id=null){if(local){for(let id of ids){let g=state.garments.find(g=>g.id===id);if(g&&!state.wear.some(w=>w.date===date()&&w.garment_ids.includes(id)))g.wears=(g.wears||0)+1}state.wear.push({id:uid(),date:date(),garment_ids:ids,look_id});await persist()}else{await api('/wear-log','POST',{garment_ids:ids,look_id,date:date(),source:look_id?'look':'manual'});await load()}}
let suggestionCursor=0;
function ruleLook(prompt='',currentWeather=null){
  const pool=state.garments.filter(g=>g.availability==='available'&&g.asset?.background_removed);
  const temp=Number.isFinite(currentWeather?.temperature_c)?currentWeather.temperature_c:null;
  const neutral=/чёрн|черн|бел|сер|беж|молоч|коричнев|графит|navy|black|white|grey|gray|beige|brown/i;
  const styleSet=new Set((state.preferences.preferred_styles||[]).map(x=>x.toLowerCase()));
  const fit=g=>{const p=g.profile,t=p.temperature_range||{};let score=(g.favorite?1:0)+Math.min(1,(g.days_idle||0)/10)+(p.style_tags||[]).filter(x=>styleSet.has(x.toLowerCase())).length*.5;
    if(temp!==null){if(temp<(t.min_c??-30)||temp>(t.max_c??50))score-=2;if(currentWeather?.raining&&!p.rain_suitable&&['Обувь','Верхняя одежда'].includes(p.category))score-=1.5}return score};
  const options=(cat,max=8)=>pool.filter(g=>g.profile.category===cat).sort((a,b)=>fit(b)-fit(a)||a.id.localeCompare(b.id)).slice(0,max);
  const opt=(cat,max=8)=>{let a=options(cat,max);return a.length?a:[null]};
  const tops=opt('Верх'),bottoms=opt('Низ'),shoes=opt('Обувь',5),outer=options('Верхняя одежда',4),bags=options('Сумка',4),acc=options('Аксессуар',4),dress=options('Платье / комбинезон',6);
  const bases=[];for(const t of tops)for(const b of bottoms)for(const sh of shoes)if(t||b||sh)bases.push([t,b,sh].filter(Boolean));for(const d of dress)for(const sh of shoes)bases.push([d,sh].filter(Boolean));
  let variants=[];for(const base of bases){const coats=temp!==null&&temp>20?[null]:(outer.length?outer:[null]);for(const co of coats){const extras=bags.length?bags:acc.length?acc:[null];for(const ex of extras){const items=[...base,co,ex].filter(Boolean);const colored=new Set(items.map(x=>x.profile.primary_color||'').filter(c=>c&&!neutral.test(c)));const score=items.reduce((sum,g)=>sum+fit(g),0)-Math.max(0,colored.size-1)*1.5;variants.push({items,score})}}}
  if(!variants.length&&pool.length)variants=[{items:[pool[0]],score:0}];
  variants.sort((a,b)=>b.score-a.score);const best=variants[suggestionCursor++%Math.max(1,Math.min(variants.length,24))]?.items||[];
  const required=best.some(g=>g.profile.category==='Платье / комбинезон')?['Обувь']:['Верх','Низ','Обувь'];const missing=required.filter(cat=>!best.some(g=>g.profile.category===cat));
  return {title:prompt||'На каждый день',garment_ids:best.map(g=>g.id),note:missing.length?'Не хватает: '+missing.join(', ')+'.':'Сочетание из доступных вещей'+(temp!==null?' с учётом погоды':'')+'. Локальный подбор, без оценки ИИ.'};
}
async function suggest(prompt,weather){if(local||!state.capabilities.ai_configured)return ruleLook(prompt,weather);return api('/outfits/suggest','POST',{prompt,weather,locked_ids:[],excluded_ids:[]})}
