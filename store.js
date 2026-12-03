'use strict';
const $=s=>document.querySelector(s), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2), date=()=>{let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const local=true; const demo=local&&new URLSearchParams(location.search).get('mode')!=='personal'; const STORAGE=demo?'iimidge-lime-demo-066':'iimidge-lime-local-v1'; const defaults=()=>({uploads:[],garments:[],closets:[],looks:[],collections:[],planner:[],wear:[],profile:{id:'me',display_name:'',home_city:''},preferences:{id:'me',preferred_styles:[],use_weather:false,cold_sensitivity:0},body_profile:{id:'me',height_cm:null,top_size:'',bottom_size:'',shoe_size:'',fit_notes:''},settings:{id:'me',onboarding_completed:false,onboarding_step:0},capabilities:{ai_configured:false},history:[]});

const FIDELITY_LABELS={uploaded:'Загружено',processing:'Обрабатывается',draft:'Черновик',needs_review:'Требует проверки',verified:'Проверено',rejected:'Отклонено',failed:'Ошибка обработки'};
function catalogReconstructed(r){const x=r?.source_reconstruction;return !!x&&typeof x==='object'&&Object.keys(x).length===2&&['limitations','inferred_details'].every(k=>Array.isArray(x[k])&&x[k].length>0&&x[k].every(v=>typeof v==='string'&&v.trim()))}
function catalogVerified(g){const a=g?.asset,r=a?.review;if(!a?.background_removed||!a?.processed_uri||r?.status!=='verified'||r.rule_version!=='1.6'||r.reasons?.length!==0)return false;const i=['silhouette','proportions','color','texture','pattern','seams','hardware','detail_count','no_invented_details','source_sufficient'],v=['clean_alpha','no_clipping','no_halos','no_external_shadow','sharpness','studio_quality'],minor=['silhouette','proportions','color','texture','seams','studio_quality'];let count=0;for(const [keys,checks] of [[i,r.identity],[v,r.visual]]){if(!checks||Object.keys(checks).length!==keys.length)return false;for(const k of keys){if(k==='source_sufficient'&&r.source_reconstruction!=null){if(catalogReconstructed(r)&&checks[k]==='uncertain')continue;return false}if(checks[k]==='pass')continue;if(r.rule_version==='1.6'&&checks[k]==='minor'&&minor.includes(k)){count++;continue}return false}}return count<=2&&(r.minor_notes||[]).length===count&&(r.minor_notes||[]).every(n=>typeof n==='string'&&n.trim())}
function catalogDemo(g){return false}
function catalogUsable(g){return catalogVerified(g)}
function catalogLabel(g){if(g?.asset?.source==='demo-source-original-v21')return 'Исходное фото';if(g?.asset?.source==='demo-source-mask-v21')return 'Контур · черновик';return catalogVerified(g)?(catalogReconstructed(g.asset.review)?'Реконструкция по фото':'Проверено'):(FIDELITY_LABELS[g?.asset?.review?.status]||'Требует проверки')==='Проверено'?'Требует проверки':FIDELITY_LABELS[g?.asset?.review?.status]||'Требует проверки'}
function catalogStatusDetails(g){const r=g?.asset?.review;return '<p class="note"><strong>'+esc(catalogLabel(g))+'</strong>'+(catalogDemo(g)?' · Демо-визуализация':'')+'</p>'+(catalogReconstructed(r)?'<p class="note">Невидимые части восстановлены приблизительно. '+esc(r.source_reconstruction.limitations.join(' · '))+' Если результат не подходит, можно загрузить новое фото.</p>':'')+(r?.minor_notes?.length?'<p class="note">Допустимые отличия: '+esc(r.minor_notes.join(' · '))+'</p>':'')+(r?.reasons?.length?'<p class="note">'+esc(r.reasons.join(' · '))+'</p>':'')+(g?.asset?.original_uri?'<p class="note"><a href="'+esc(g.asset.original_uri)+'" target="_blank" rel="noopener">Сравнить с оригиналом</a></p>':'')}

function enforceCatalogAdmission(s){
 s.uploads=s.uploads||[];s.catalog_archive=s.catalog_archive||{garments:[],looks:[],planner:[],wear:[]};
 const rejected=(s.garments||[]).filter(g=>!catalogVerified(g));const rejectedIds=new Set(rejected.map(g=>g.id));
 for(const g of rejected){let u=s.uploads.find(x=>x.id===g.source_upload_id||x.garment_id===g.id||x.original_uri===g.asset?.original_uri);if(!u&&g.asset?.original_uri){u={id:g.source_upload_id||'upload-'+g.id,original_uri:g.asset.original_uri,filename:g.name,test_label:g.name,source:'user',created_at:new Date().toISOString()};s.uploads.push(u)}if(u){u.status='pending';delete u.garment_id;delete u.asset;u.last_rejection='Предыдущая карточка не прошла обязательную технологию. Требуется новая обработка.'}if(!s.catalog_archive.garments.some(x=>x.id===g.id))s.catalog_archive.garments.push(g)}
 s.garments=(s.garments||[]).filter(catalogVerified);
 const ids=new Set(s.garments.map(g=>g.id));const badLooks=(s.looks||[]).filter(l=>!l.garment_ids?.length||l.garment_ids.some(id=>!ids.has(id)));const badIds=new Set(badLooks.map(l=>l.id));s.catalog_archive.looks.push(...badLooks);s.looks=(s.looks||[]).filter(l=>!badIds.has(l.id));s.catalog_archive.planner.push(...(s.planner||[]).filter(p=>badIds.has(p.look_id)));s.planner=(s.planner||[]).filter(p=>!badIds.has(p.look_id));s.catalog_archive.wear.push(...(s.wear||[]).filter(w=>w.garment_ids?.some(id=>rejectedIds.has(id))||badIds.has(w.look_id)));s.wear=(s.wear||[]).filter(w=>!w.garment_ids?.some(id=>rejectedIds.has(id))&&!badIds.has(w.look_id));for(const c of s.collections||[])c.look_ids=(c.look_ids||[]).filter(id=>!badIds.has(id));for(const c of s.closets||[])for(const z of c.zones||[])z.garment_ids=(z.garment_ids||[]).filter(id=>ids.has(id));
 for(const u of s.uploads){if(!s.garments.some(g=>g.source_upload_id===u.id||g.id===u.garment_id||g.asset?.original_uri===u.original_uri)&&['approved','verified','needs_review'].includes(u.status)){u.status='pending';delete u.garment_id;delete u.asset;}}
 return s;
}

let state=defaults(), token='', storageMode='checking', storageDb=null;
if(!local){try{token=sessionStorage.getItem('iimidge-token')||''}catch{}}
async function api(path,method='GET',body,timeout=60000){if(local)throw new Error('Серверные функции недоступны в веб-превью.');let headers={};if(token)headers.Authorization='Bearer '+token;let init={method,headers,signal:AbortSignal.timeout(timeout)};if(body instanceof FormData)init.body=body;else if(body!==undefined){headers['Content-Type']='application/json';init.body=JSON.stringify(body)}const r=await fetch('/api/v1'+path,init);if(!r.ok){const j=await r.json().catch(()=>({}));let e=new Error(typeof j.detail==='string'?j.detail:`Ошибка ${r.status}`);e.status=r.status;throw e}return r.json()}
// IndexedDB avoids the small shared localStorage quota on github.io.
function openStorage(){return new Promise((resolve,reject)=>{
  let done=false;const finish=(error,db)=>{if(done){db?.close();return}done=true;clearTimeout(timer);error?reject(error):resolve(db)};
  const timer=setTimeout(()=>finish(new Error('Storage timeout')),2500);
  try{const req=indexedDB.open(demo?'iimidge-demo-066':'iimidge-wardrobe-v2',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('snapshots'))req.result.createObjectStore('snapshots')};req.onsuccess=()=>finish(null,req.result);req.onerror=()=>finish(req.error||new Error('Storage unavailable'));req.onblocked=()=>finish(new Error('Storage blocked'))}catch(e){finish(e)}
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
function startupAdmissionStamp(s){return JSON.stringify([s.accepted_catalog_revision||0,(s.garments||[]).map(g=>g.id),(s.uploads||[]).map(u=>[u.id,u.status,u.garment_id,!!u.asset]),(s.looks||[]).map(l=>l.id),(s.planner||[]).map(p=>p.id),(s.wear||[]).map(w=>w.id),(s.collections||[]).map(c=>c.look_ids),(s.closets||[]).flatMap(c=>(c.zones||[]).map(z=>z.garment_ids)),!!s.catalog_archive])}
async function loadLocal(){
  const old=oldSnapshot();let dbRecord=null;try{storageDb=await openStorage();dbRecord=asSnapshot(await snapshotIO());storageMode='indexeddb'}catch{storageDb?.close();storageDb=null}
  const latest=[old,dbRecord].filter(Boolean).sort((a,b)=>b.savedAt-a.savedAt)[0];if(latest)state={...defaults(),...latest.data};else if(demo)state=rawDemoState();
  const before=startupAdmissionStamp(state);enforceCatalogAdmission(state);
  const winterSeeded=demo&&seedWinterUploads(state);
  if(demo)applyAcceptedCatalog23(state);
  const storageSeeded=demo&&seedDemoStorage(state);
  // Do not rewrite an unchanged snapshot on startup.
  if(winterSeeded||storageSeeded||!latest||latest===old||before!==startupAdmissionStamp(state))await persist();else storageIndicator();
}

async function load(){if(local){await loadLocal();state.outfit_plans=state.outfit_plans||[];state.outfit_processed=state.outfit_processed||{};return}let b=await api('/app/bootstrap');let [garments,closets,looks,collections,planner,wear]=await Promise.all(['/garments','/closets','/looks','/look-collections','/planner','/wear-log'].map(p=>api(p)));state={...state,...b,garments,closets,looks,collections,planner,wear};await refreshOutfitLibrary()}
function assertCanonicalModelPhoto(value,previous){
 const photos=Array.isArray(value.model_photos)?value.model_photos:[],uri=value.model_reference_uri||null,id=value.selected_model_photo_id||null;
 if(new Set(photos.map(x=>x.id)).size!==photos.length)throw Error('Повторяющийся ID фотографии модели');
 const selected=photos.find(x=>x.id===id);
 if((uri&&!selected)||(!uri&&id)||(selected&&selected.uri!==uri)||(value.avatar_uri||null)!==uri)throw Error('Фото профиля и модели должны совпадать');
 const prior=new Map((previous?.model_photos||[]).map(x=>[x.id,x.uri]));
 if(photos.some(x=>prior.has(x.id)&&prior.get(x.id)!==x.uri))throw Error('Новая фотография требует нового ID');
 if(uri&&!value.model_reference_revision)throw Error('Отсутствует ревизия модели');
 return value;
}
async function putState(kind,value){if(kind==='profile')assertCanonicalModelPhoto(value,state.profile);if(local){state[kind]=value;await persist()}else{await api('/app/'+kind.replaceAll('_','-'),'PUT',value);await load()}}
async function save(kind,value){if(kind==='looks'&&value.garment_ids?.some(id=>!catalogUsable(getBy('garments',id))))throw Error('Для образа нужны проверенные вещи');if(local){const list=state[kind];let v={...value,id:value.id||uid()};let i=list.findIndex(x=>x.id===v.id);if(i<0)list.unshift(v);else list[i]=v;await persist();return v}const paths={closets:'/closets',looks:'/looks',collections:'/look-collections',planner:'/planner'};let v=await api(paths[kind],'POST',value);await load();return v}
async function remove(kind,id){if(local){state[kind]=state[kind].filter(x=>x.id!==id);if(kind==='garments'){const invalid=state.looks.filter(l=>l.garment_ids.includes(id));state.look_archive=[...(state.look_archive||[]),...invalid];let empty=invalid.map(l=>l.id);state.looks=state.looks.filter(l=>!empty.includes(l.id));state.outfit_plans=(state.outfit_plans||[]).filter(p=>!p.garment_ids.includes(id));if(state.outfit_processed)delete state.outfit_processed[id];state.planner=state.planner.filter(p=>!empty.includes(p.look_id));for(let c of state.collections)c.look_ids=c.look_ids.filter(x=>!empty.includes(x))}if(kind==='looks'){state.planner=state.planner.filter(p=>p.look_id!==id);for(let c of state.collections)c.look_ids=c.look_ids.filter(x=>x!==id)}if(kind==='closets'){const valid=new Set(state.closets.flatMap(c=>c.zones.map(z=>z.id)));for(let g of state.garments)if(!valid.has(g.storage_zone_id))g.storage_zone_id=null}persist();return}const paths={garments:'/garments',closets:'/closets',looks:'/looks',collections:'/look-collections',planner:'/planner'};await api(paths[kind]+'/'+encodeURIComponent(id),'DELETE');await load()}
function photoFile(file){return new Promise((resolve,reject)=>{if(!file||!file.type.startsWith('image/'))return reject(new Error('Выберите изображение'));let reader=new FileReader();reader.onerror=reject;reader.onload=()=>{let img=new Image();img.onerror=()=>reject(new Error('Не удалось открыть фото'));img.onload=()=>{let c=document.createElement('canvas'),s=Math.min(1,850/Math.max(img.width,img.height));c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);let ctx=c.getContext('2d');ctx.fillStyle='#f3f3f3';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.76))};img.src=reader.result};reader.readAsDataURL(file)})}
async function garmentDraft(file){if(local){let uri=await originalPhoto(file);let processed=await cutoutPhoto(file);return {asset:{original_uri:uri,processed_uri:processed,thumbnail_uri:processed,background_removed:true,source:'local-cutout-v1',review:{status:'needs_review',reasons:['Автоматическая проверка точности недоступна в автономном режиме.']}},confidence:0,suggested_name:'Новая вещь',profile:baseProfile()}}let f=new FormData();f.append('image',file);return api('/garments/analyze','POST',f)}
function baseProfile(){return {category:'Верх',subtype:'',primary_color:'',color_hex:'#999999',secondary_colors:[],style_tags:[],occasion_tags:[],material_tags:[],season_tags:[],temperature_range:{min_c:-10,max_c:30},rain_suitable:false,wind_suitable:true,formality:2}}
async function saveGarment(old,draft,fields){const p={...draft.profile,...fields.profile};if(local&&!catalogVerified({asset:draft.asset})){const u=state.uploads.find(x=>x.original_uri===draft.asset.original_uri);if(!u)state.uploads.push({id:uid(),filename:fields.name,test_label:fields.name,original_uri:draft.asset.original_uri,status:'pending',source:'user'});await persist();throw Error('Фото сохранено в Загруженных. В гардероб допускаются только проверенные вещи.')}if(local){let v={...old,...fields,id:old?.id||uid(),profile:p,asset:draft.asset,wears:old?.wears||0,days_idle:old?.days_idle||0};let i=state.garments.findIndex(g=>g.id===v.id);if(i<0)state.garments.unshift(v);else state.garments[i]=v;await persist();await refreshOutfitLibrary([v.id]);return}if(old){await api('/garments/'+old.id,'PUT',{...old,...fields,profile:p,asset:draft.asset})}else{let v=await api('/garments','POST',{name:fields.name,draft:{...draft,profile:p},price:fields.price,storage_zone_id:fields.storage_zone_id});if(fields.favorite||fields.availability!=='available')await api('/garments/'+v.id,'PUT',{...v,...fields,profile:p})}await load()}
async function wearGarments(ids,look_id=null){if(local){for(let id of ids){let g=state.garments.find(g=>g.id===id);if(g&&!state.wear.some(w=>w.date===date()&&w.garment_ids.includes(id)))g.wears=(g.wears||0)+1}state.wear.push({id:uid(),date:date(),garment_ids:ids,look_id});await persist()}else{await api('/wear-log','POST',{garment_ids:ids,look_id,date:date(),source:look_id?'look':'manual'});await load()}}
let suggestionCursor=0;

// Calculation jobs are deduplicated and never run on the UI thread.
const styleCache=new Map(),stylePending=new Map();
let styleWorker=null,styleJobId=0,styleRefreshTimer=null;
function styleInput(prompt,currentWeather,options){
 const votes=state.style_feedback||{};
 const garments=state.garments.filter(g=>g.availability==='available'&&catalogUsable(g)).map(g=>({id:g.id,name:g.name,profile:g.profile,favorite:!!g.favorite,days_idle:g.days_idle||0,availability:g.availability}));
 const input={garments,preferences:state.preferences,prompt,weather:currentWeather,options:{limit:24,appearance:{...(state.profile.appearance||{})},liked_keys:Object.keys(votes).filter(k=>votes[k]===1),rejected_keys:Object.keys(votes).filter(k=>votes[k]===-1),...options}};
 return {input,key:JSON.stringify(input)};
}
function styleRefresh(){
 if(styleRefreshTimer!==null)return;
 styleRefreshTimer=setTimeout(()=>{styleRefreshTimer=null;if(typeof render==='function'&&(section==='today'||section==='looks'&&look==='builder'))render()},0);
}
function styleFail(error){
 const jobs=[...stylePending.values()];stylePending.clear();
 for(const j of jobs){styleCache.set(j.key,{rows:[],error});j.resolve([])}
 if(styleWorker)styleWorker.terminate();styleWorker=null;
}
function queueStyle(input,key){
 if(styleCache.has(key))return Promise.resolve(styleCache.get(key).rows);
 if(stylePending.has(key))return stylePending.get(key).promise;
 let resolve;const promise=new Promise(r=>resolve=r),id=++styleJobId;
 stylePending.set(key,{id,key,promise,resolve});
 try{
 if(!styleWorker){
 styleWorker=new Worker(new URL('style-worker.js?v=comfort-v2-6',document.baseURI));
 styleWorker.onmessage=({data})=>{
 const job=[...stylePending.values()].find(j=>j.id===data.id);if(!job)return;
 stylePending.delete(job.key);if(styleCache.size>=8)styleCache.delete(styleCache.keys().next().value);
 const rows=Array.isArray(data.rows)?data.rows:[];styleCache.set(job.key,{rows,error:data.error||null,elapsed_ms:data.elapsed_ms});job.resolve(rows);if(!stylePending.size&&styleWorker){styleWorker.terminate();styleWorker=null}
 };
 styleWorker.onerror=e=>styleFail(e.message||'Не удалось запустить подбор');
 styleWorker.onmessageerror=()=>styleFail('Ошибка передачи данных');
 }
 styleWorker.postMessage({id,...input});
 }catch(e){styleFail(String(e.message||e))}
 return promise;
}
async function calculateStyle(prompt='',currentWeather=null,options={}){const {input,key}=styleInput(prompt,currentWeather,options);const rows=await queueStyle(input,key);const error=styleCache.get(key)?.error;if(error){styleCache.delete(key);throw Error(error)}return rows}
function ruleVariants(prompt='',currentWeather=null,options={}){
 const {input,key}=styleInput(prompt,currentWeather,options);
 if(styleCache.has(key))return styleCache.get(key).rows;
 return [];
}
function styleStatus(){return stylePending.size?'pending':[...styleCache.values()].some(x=>x.error)?'error':'ready'}
function ruleLook(prompt='',currentWeather=null){const rows=ruleVariants(prompt,currentWeather);return rows[suggestionCursor++%Math.max(1,rows.length)]||{title:'Подбор образа',garment_ids:[],note:'Подбор ещё не готов'};}
async function suggest(prompt='',currentWeather=null){
 const rows=await calculateStyle(prompt,currentWeather);
 return rows[suggestionCursor++%Math.max(1,rows.length)]||{title:'Нет доступных сочетаний',garment_ids:[],note:'Не удалось подобрать образ из доступных вещей.'};
}
function styleEngine(gs,prefs,prompt,w,eligible){return expertPlans(gs,prefs,prompt,w,eligible,{limit:24})}
