'use strict';
// A selected outfit is a set of wardrobe IDs, not a manually positioned collage.
let tryonReference=null, tryonResult=null, tryonContext=null;
function outfitKey(ids){return JSON.stringify([...new Set(ids)].sort())}
function matchingRender(ids,rendered){if(readyRender(ids,rendered))return rendered;return existingModelRenders().find(r=>r.target==='model'&&readyRender(ids,r))||null}
function currentRender(ids){return matchingRender(ids,tryonResult)||matchingRender(ids,proposal?.rendered)}
function personPreview(ids,rendered=null,compact=false){
 const r=matchingRender(ids,rendered);return r?'<div class="person-preview"><img src="'+esc(r.image_uri)+'" alt="Виртуальная примерка выбранного образа"></div>':
 '<div class="model-empty'+(compact?' compact':'')+'"><div class="model-empty-inner">'+icon('M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M8 11l-3 7 3 1 1-3v6m6-11 4 7-3 1-1-3v6M9 10h6')+'<h2>Образ на модели</h2><p>'+ (local?'Для фотореалистичной примерки требуется подключение ИИ.':'Посмотрите, как выбранные вещи выглядят вместе.')+'</p></div></div>';
}
function outfitStrip(ids,editable=false){
 const items=ids.map(id=>getBy('garments',id)).filter(Boolean);
 return '<div class="outfit-strip">'+items.map(g=>'<div class="outfit-piece-wrap"><button type="button" class="outfit-piece" data-action="garment:'+esc(g.id)+'">'+photo(g)+'<span>'+esc(g.name)+'</span></button>'+(editable?button('Заменить ↔','replace-piece:'+g.id,'quiet'):'')+'</div>').join('')+'</div>';
}
function recommendationView(){
 if(!proposal?.garment_ids?.length)return empty('Подберите образ','Выберите повод, остальное подберёт стилист.',button('Подобрать','suggest','primary'));
 const ids=proposal.garment_ids;requestOutfitRender(proposal);const r=currentRender(ids);
 return (r?'<div class="model-stage">'+personPreview(ids,r)+'</div>':'<div class="fit-notice">'+icon('M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M8 11l-3 7 3 1 1-3v6m6-11 4 7-3 1-1-3v6M9 10h6')+'<span>'+esc(renderStatus(ids))+'</span></div>')+ '<div class="recommendation-title"><div><h2>'+esc(proposal.title)+'</h2><p>'+esc(proposal.note||'Сочетание из вашего гардероба')+'</p></div></div><div class="content-actions">'+(r?button('Примерить на себе','tryon-open','primary'):autoRenderAvailable()&&renderEligible(ids)&&!['queued','running'].includes(outfitJobs.get(outfitSourceKey(ids))?.status)?button(outfitJobs.get(outfitSourceKey(ids))?.status==='failed'?'Повторить генерацию':'Создать фотографию','render-retry','primary'):'')+button('Другой образ','suggest','quiet')+'</div><div class="section-title pieces-title"><h3>Вещи в образе</h3>'+button('Состав','pick','quiet')+'</div>'+outfitStrip(ids,true)+'<div class="content-actions">'+(r?button('Сохранить','save-look','primary'):'')+button('Для мероприятия','event','quiet')+'</div>';
}
function replacePieceForm(id){
 const g=getBy('garments',id);if(!g||!proposal)return;
 const items=state.garments.filter(x=>x.availability==='available'&&catalogUsable(x)&&x.profile.category===g.profile.category&&x.id!==id&&!proposal.garment_ids.includes(x.id));
 modal('Заменить вещь',items.length?'<div class="replacement-grid">'+items.map(x=>'<button class="replacement-item" data-action="'+esc('replace-confirm:'+id+':'+x.id)+'">'+photo(x)+'<span>'+esc(x.name)+'</span></button>').join('')+'</div>':empty('Нет альтернатив','Добавьте другие вещи этой категории.'));
}
function invalidateRender(){tryonResult=null;if(proposal)delete proposal.rendered}
async function tryonDialog(garmentId=null){
 const ids=garmentId?[garmentId]:[...(proposal?.garment_ids||[])];
 if(!ids.length){notify('Сначала подберите образ');return}
 if(!local&&ids.some(id=>!catalogVerified(getBy('garments',id)))){notify('Сначала подтвердите точность всех вещей');return}
 if(local||!state.capabilities.ai_configured){close();modal('Виртуальная примерка','<p>Генерация изображения на человеке пока недоступна в автономном превью. Для неё требуется серверный ИИ. Подбор и замена вещей доступны.</p>');return}
 const caps=await api('/try-on/capabilities');
 if(!caps.configured)throw Error('Генерация не настроена на сервере');
 tryonContext={ids,title:garmentId?getBy('garments',garmentId)?.name:proposal.title,garmentId};
 close();modal('Виртуальная примерка','<form id="tryon-form"><label>На ком показать образ</label><select name="target">'+(caps.preset_model?'<option value="model">Постоянная модель</option>':'')+'<option value="self">Моё фото</option></select><label>Фото в полный рост (для своей примерки)</label><input type="file" name="person" accept="image/jpeg,image/png,image/webp"><p class="note">'+(tryonReference?'Ваше фото уже выбрано в этой сессии.':'Фото передаётся серверному ИИ для генерации.')+'</p><button class="primary" type="submit">Сгенерировать образ</button></form>');
}
async function runTryon(form){
 if(!tryonContext)throw Error('Сначала выберите вещи');
 const data=new FormData(form),target=String(data.get('target')||'self'),file=data.get('person'),ctx=tryonContext;
 if(target==='self'&&file?.size)tryonReference=file;
 if(target==='self'&&!tryonReference)throw Error('Добавьте фото в полный рост');
 const ids=ctx.ids;if(ids.some(id=>!catalogVerified(getBy('garments',id))))throw Error('Требуется проверка точности вещей');const key=outfitKey(ids),body=new FormData();body.set('garment_ids',ids.join(','));body.set('occasion',ctx.title||'');body.set('target',target);if(!ctx.garmentId)body.set('verify_outfit','true');
 if(target==='self')body.set('person',tryonReference,tryonReference.name||'person.jpg');
 const submitButton=form.querySelector('button[type=submit]');submitButton.textContent='Создаём изображение…';
 try{const r=await api('/try-on','POST',body,300000);if(!r.image_uri)throw Error('Сервер не вернул изображение');const result={...r,outfit_key:key,target};
 if(ctx.garmentId){close();modal(ctx.title,'<img class="raw-original" src="'+esc(r.image_uri)+'" alt="Примерка вещи">'+button('К вещи','garment:'+ctx.garmentId,'quiet'));return}
 if(!proposal||outfitKey(proposal.garment_ids)!==key)throw Error('Состав образа изменился');
 if(target==='model'&&r.verified){await refreshGenerationStatus();if(!renderIsRegistered(result))throw Error('Визуализация не входит в проверенный реестр');}tryonResult=result;proposal.rendered=result;close();render()}finally{if(submitButton.isConnected)submitButton.textContent='Сгенерировать образ'}
}

// Render-first contract: an outfit image belongs to exact current garment revisions.
let outfitRenders=new Map(),outfitJobs=new Map(),outfitQueue=[],outfitRunning=false;
const OUTFIT_BATCH_SIZE=10;let outfitBatchPending=false;function refreshOutfitProgress(){if(section==='looks'||section==='today')render()}
function outfitSourceKey(ids){return JSON.stringify([...new Set(ids)].sort().map(id=>{const g=getBy('garments',id);return [id,g?.asset?.asset_blob_sha||g?.asset?.processed_uri||'']}))}
function renderEligible(ids){const gs=ids.map(id=>getBy('garments',id));const cats=new Set(gs.map(g=>g?.profile?.category));return ids.length>=2&&ids.length<=8&&cats.has('Обувь')&&(cats.has('Платье / комбинезон')||cats.has('Верх')&&cats.has('Низ'))&&gs.every(g=>g?.availability==='available'&&catalogUsable(g))}
function autoRenderAvailable(){return !local&&!!state.capabilities.tryon_configured&&!!state.capabilities.vision_configured}
function requestOutfitRender(p,retry=false){const ids=p?.garment_ids||[];if(!retry||!autoRenderAvailable()||!renderEligible(ids)||p.complete===false)return;if(budgetRoom()<=0){notify('Дневной лимит визуализаций исчерпан или не настроен');return false}const key=outfitSourceKey(ids);if(matchingRender(ids,p.rendered)||(!retry&&outfitJobs.has(key))||['queued','running'].includes(outfitJobs.get(key)?.status))return;outfitJobs.set(key,{status:'queued'});outfitQueue[p.home_priority?'unshift':'push']({key,ids:[...ids],title:p.title||p.name||'',note:p.note||p.notes||'',pair_base_ids:p.pair_base_ids||null,pair_scene:p.pair_scene||null,weather_context:p.weather_context||null});queueMicrotask(runOutfitQueue);return true}
async function runOutfitQueue(){if(outfitRunning)return;outfitRunning=true;try{while(outfitQueue.length){const j=outfitQueue.shift();if(j.key!==outfitSourceKey(j.ids)||!renderEligible(j.ids)){outfitJobs.delete(j.key);continue}outfitJobs.set(j.key,{status:'running'});if(section==='looks'||section==='today')render();try{const fd=new FormData();fd.set('garment_ids',j.ids.join(','));fd.set('target','model');fd.set('occasion',j.title.slice(0,200));fd.set('note',j.note.slice(0,1500));fd.set('verify_outfit','true');fd.set('require_style_review','true');if(j.weather_context)fd.set('weather_context',JSON.stringify(j.weather_context));if(j.pair_base_ids&&j.pair_scene){fd.set('pair_base_ids',j.pair_base_ids.join(','));fd.set('pair_scene',j.pair_scene)}const x=await api('/try-on','POST',fd,300000);if(!x.image_uri||x.source_key!==j.key||!x.verified||!outfitReviewPassed(j.ids,x))throw Error('Рендер не прошёл проверку соответствия');outfitRenders.set(j.key,{...x,garment_ids:j.ids,title:j.title,note:j.note,image_uri:x.image_uri,outfit_key:outfitKey(j.ids),source_key:j.key,target:'model',verified:true});outfitJobs.set(j.key,{status:'ready'})}catch(e){outfitJobs.set(j.key,{status:'failed',error:String(e.message||e)});if(e.status===429){for(const x of outfitQueue)outfitJobs.delete(x.key);outfitQueue.length=0}}await refreshGenerationStatus();if(section==='looks'||section==='today')render()}}finally{outfitRunning=false}}
function budgetRoom(){const b=state.outfit_budget;if(!b)return 0;return Math.max(0,Math.min(b.remaining??Infinity,b.attempts_remaining??Infinity))}
function pendingOutfitBatch(){const seen=new Set(),ready=new Set(existingModelRenders().filter(r=>r?.verified).map(r=>r.source_key));return currentPlans().filter(p=>{const ids=p.garment_ids||[],key=outfitSourceKey(ids);if(seen.has(key)||p.pair_scene||!planQualityCurrent(p)||!renderEligible(ids)||ready.has(key)&&matchingRender(ids,p.rendered)||['queued','running'].includes(outfitJobs.get(key)?.status))return false;seen.add(key);return true}).sort((a,b)=>Number(b.score||0)-Number(a.score||0))}
function generationBudgetText(){const b=state.outfit_budget;if(local)return 'Тариф и генерация подключаются на сервере';if(!b)return 'Лимит ещё не загружен';return b.daily_limit===null?'Без дневного лимита · сегодня '+b.accepted+' готовых':b.daily_limit===0?'Генерация не активирована':'Сегодня '+b.accepted+' из '+b.daily_limit+' · осталось '+b.remaining}
function outfitBatchControls(){const pending=pendingOutfitBatch().length,b=state.outfit_budget,room=budgetRoom(),auto=state.preferences?.outfit_generation_mode==='auto',queued=[...outfitJobs.values()].filter(j=>j.status==='queued').length,running=[...outfitJobs.values()].filter(j=>j.status==='running').length;return '<div class="content-actions"><small class="note">'+pending+' подходящих комплектов · '+esc(generationBudgetText())+'</small>'+button(auto?'Автогенерация':'Ручная генерация','profile-edit:generation','quiet')+(!auto&&pending&&room>0&&autoRenderAvailable()&&!outfitBatchPending&&!queued&&!running?button('Создать '+Math.min(pending,room,OUTFIT_BATCH_SIZE)+' лучших','render-batch','quiet'):'')+((queued||running||b?.running)?'<small class="note">В работе: '+Math.max(running,b?.running||0)+' · В очереди: '+queued+'</small>':'')+'</div>'}
async function refreshGenerationStatus(){if(local)return;try{const [r,b]=await Promise.all([api('/try-on/renders'),api('/try-on/budget')]);const old=JSON.stringify([state.outfit_renders?.map(x=>x.image_uri),state.outfit_budget]);state.outfit_renders=r;state.outfit_budget=b;if(old!==JSON.stringify([r.map(x=>x.image_uri),b])&&!document.querySelector('dialog[open]'))refreshOutfitProgress()}catch{}}
let generationPoll=null;
function startGenerationPoll(){if(local||generationPoll)return;generationPoll=setInterval(()=>{if(state.preferences?.outfit_generation_mode==='auto'||state.outfit_budget?.running||section==='looks'||section==='today')void refreshGenerationStatus()},15000)}
async function startOutfitBatch(){if(outfitBatchPending||!autoRenderAvailable()||outfitRunning||outfitQueue.length)return;outfitBatchPending=true;try{await refreshGenerationStatus();const caps=await api('/try-on/capabilities');if(!caps.configured||!caps.preset_model)throw Error('Для пакетной генерации нужна подключённая постоянная модель');const pending=pendingOutfitBatch().slice(0,Math.min(OUTFIT_BATCH_SIZE,budgetRoom()));let n=0;for(const p of pending)if(requestOutfitRender(p,true))n++;notify(n?'В очередь добавлено: '+n:'Нет подходящих комплектов или исчерпан лимит')}catch(e){notify(String(e.message||e))}finally{outfitBatchPending=false;refreshOutfitProgress()}}

function renderStatus(ids){const j=outfitJobs.get(outfitSourceKey(ids));return j?.status==='failed'?'Не прошёл генерацию или проверку':j?.status==='running'?'Создаём образ на модели…':j?.status==='queued'?'В очереди на визуализацию':!autoRenderAvailable()?'Генератор образов не подключён':'Ожидает визуализации'}
const OUTFIT_RULE_VERSION='2.1';
const OUTFIT_COMPOSITION_CHECKS=["single_person","single_view","single_outfit","single_canvas","no_collage","no_grid_or_panels","full_body","no_layout_or_text","no_unselected_items","no_external_shadow"];
const OUTFIT_RAW_CHECKS=OUTFIT_COMPOSITION_CHECKS.filter(k=>k!=='no_unselected_items');
const OUTFIT_ITEM_CHECKS=['silhouette','proportions','color','texture','pattern','seams','hardware','detail_count','no_invented_details','source_sufficient'];
function outfitQualityPassed(r){const q=r?.review?.quality_gate;return q?.version===1&&q.raw_width===1024&&q.raw_height===1536&&q.final_width===1024&&q.final_height===1536&&q.raw_alpha===true&&q.final_alpha===true&&q.final_format==='WEBP'&&q.visual_detail==='pass'&&q.no_upscale===true}
function outfitOcclusionPassed(id,r){
 const v=r?.review,e=v?.occlusion_evidence?.[id],item=v?.spec?.items?.find(x=>x.garment_id===id);
 if(!e||v.pair_scene!=='outdoor'||v.pair?.passed!==true||!v.pair_base_ids?.includes(id)||!['Верх','Низ','Платье / комбинезон'].includes(item?.profile?.category)||e.asset_revision!==item?.asset_revision||!/^[a-f0-9]{64}$/.test(e.indoor_image_sha256||''))return false;
 let a,b;try{a=new Map(JSON.parse(e.indoor_source_key));b=new Map(JSON.parse(r.source_key))}catch{return false}
 if(outfitKey([...a.keys()])!==outfitKey(v.pair_base_ids)||[...a].some(([k,x])=>b.get(k)!==x)||a.get(id)!==e.asset_revision)return false;
 const pool=[...(typeof PREBUILT_RENDERS!=='undefined'?PREBUILT_RENDERS:[]),...(typeof state!=='undefined'?(state.outfit_renders||[]):[])];
 const indoor=pool.find(x=>x.verified===true&&x.source_key===e.indoor_source_key&&x.review?.pair_scene==='indoor'&&x.review?.image_sha256===e.indoor_image_sha256);
 if(!indoor||!outfitReviewPassed([...a.keys()],indoor))return false;
 const c=indoor.review.color_gate,checks=indoor.review.items?.find(x=>x.id===id)?.checks,model=v.model_reference_hash?indoor.review.model_reference_hash===v.model_reference_hash:v.spec?.model_reference?.file_sha256===indoor.review.spec?.model_reference?.file_sha256;
 return !!(model&&c?.passed===true&&c.items?.some(x=>x.id===id&&x.status==='pass'&&x.patches?.length===3)&&checks&&OUTFIT_ITEM_CHECKS.every(k=>checks[k]==='pass'||(['proportions','texture','seams'].includes(k)&&checks[k]==='minor')));
}
function outfitReviewPassed(ids,r){if(!outfitQualityPassed(r))return false;const v=r?.review;if(!v||v.rule_version!==OUTFIT_RULE_VERSION||v.status!=='verified'||v.background!=='transparent-rgba-v1'||v.source_key!==r.source_key||typeof v.spec_id!=='string'||!v.spec_id||v.spec?.rule_version!==OUTFIT_RULE_VERSION||v.spec?.source_key!==r.source_key||v.spec?.output?.images!==1||v.spec?.output?.persons!==1||v.spec?.output?.outfits!==1||v.spec?.output?.views!==1||!Array.isArray(v.spec?.items)||v.spec.items.length!==ids.length||outfitKey(v.spec.items.map(x=>x.garment_id))!==outfitKey(ids)||!v.spec.items.every(x=>typeof x.file_sha256==='string'&&/^[a-f0-9]{64}$/.test(x.file_sha256))||!Array.isArray(v.composition_gate?.reasons)||v.composition_gate.reasons.length||!OUTFIT_RAW_CHECKS.every(k=>v.composition_gate?.checks?.[k]==='pass')||v.visual?.passed!==true||!Array.isArray(v.reasons)||v.reasons.length||!OUTFIT_COMPOSITION_CHECKS.every(k=>v.composition?.[k]==='pass'))return false;const rows=v.items;if(!Array.isArray(rows)||rows.length!==ids.length||new Set(rows.map(x=>x.id)).size!==ids.length)return false;return ids.every(id=>{const x=rows.find(y=>y.id===id);return x&&OUTFIT_ITEM_CHECKS.every(k=>x.checks?.[k]==='pass'||(x.checks?.[k]==='occluded'&&outfitOcclusionPassed(id,r)&&typeof x.notes==='string'&&x.notes.trim().length>0)||(((['proportions','texture','seams'].includes(k)&&['minor','occluded'].includes(x.checks?.[k]))||(k==='hardware'&&x.checks?.[k]==='minor'))&&typeof x.notes==='string'&&x.notes.trim().length>0))})}
function ownerApprovedDemo(ids,r){return !!(local&&demo&&r?.demo&&r?.review?.method==='owner_approval'&&typeof OWNER_APPROVED_DEMO!=='undefined'&&OWNER_APPROVED_DEMO.some(x=>x.image_uri===r.image_uri&&x.outfit_key===outfitKey(ids)&&x.source_key===r.source_key&&x.review.approval_id===r.review.approval_id))}
// Historical admission is independent of the currently selected generation model.
function renderIsRegistered(r){
 if(!r?.image_uri)return false;
 const matches=x=>x.image_uri===r.image_uri&&x.source_key===r.source_key&&x.outfit_key===r.outfit_key;
 if(local)return !!(demo&&typeof PREBUILT_RENDERS!=='undefined'&&PREBUILT_RENDERS.some(matches))|| (state.outfit_renders||[]).some(matches);
 return !!r.review?.model_reference_hash&&(state.outfit_renders||[]).some(x=>matches(x)&&x.review?.model_reference_hash===r.review.model_reference_hash);
}
function readyRender(ids,r){return r?.target==='model'&&renderIsRegistered(r)&&(outfitReviewPassed(ids,r)||ownerApprovedDemo(ids,r))&&!!r?.verified&&r.source_key===outfitSourceKey(ids)&&r.outfit_key===outfitKey(ids)&&!!r.image_uri&&ids.every(id=>catalogUsable(getBy('garments',id)))}
function readyOutfitCard(p,action){const ids=p.garment_ids,r=matchingRender(ids,p.rendered);if(!r)return '';return '<article class="ready-look-card"><button class="ready-look-image" data-action="'+esc(action)+'"><img loading="lazy" decoding="async" src="'+esc(r.image_uri)+'" alt="'+esc(p.title||p.name)+'"></button><div class="ready-look-copy"><h3>'+esc(p.title||p.name)+'</h3><p>'+esc(p.note||p.notes||'')+'</p>'+button('Открыть образ',action,'quiet')+'</div></article>'}
function draftOutfitRow(p,action){return '<div class="line-item draft-look"><div><h3>'+esc(p.title||p.name)+'</h3><p>'+esc(p.complete===false?'Неполный комплект':renderStatus(p.garment_ids))+' · '+p.garment_ids.length+' вещей</p></div>'+button('Состав',action,'quiet')+'</div>'}

function groupPublishedPairs(options){
 const groups=new Map();
 for(const p of options){const r=p.rendered,id=r?.review?.pair_id;if(typeof id!=='string'||!id||r.review.pair?.passed!==true||!['indoor','outdoor'].includes(r.scene))continue;const g=groups.get(id)||[];g.push(p);groups.set(id,g)}
 const skip=new Set(),merged=new Map();
 for(const list of groups.values()){
  if(list.length!==2)continue;const indoor=list.find(p=>p.rendered.scene==='indoor'),outdoor=list.find(p=>p.rendered.scene==='outdoor');if(!indoor||!outdoor)continue;
  const i=indoor.rendered,o=outdoor.rendered;
  if(outfitKey(o.review.pair_base_ids||[])!==outfitKey(indoor.garment_ids)||o.review.pair_key!==i.outfit_key||i.review.pair_key!==i.outfit_key||!indoor.garment_ids.every(id=>outdoor.garment_ids.includes(id)))continue;
  if(i.review.spec?.model_reference?.file_sha256!==o.review.spec?.model_reference?.file_sha256)continue;
  let is,os;try{is=JSON.parse(i.source_key);os=new Map(JSON.parse(o.source_key))}catch{continue}
  if(!is.every(([id,rev])=>os.get(id)===rev))continue;
  skip.add(indoor);merged.set(outdoor,{...outdoor,paired_renders:{indoor:i,outdoor:o},pair_id:o.review.pair_id})
 }
 return options.filter(p=>!skip.has(p)).map(p=>merged.get(p)||p);
}
function publishedLookOptions(){
 const rows=existingModelRenders(),seen=new Set(),plans=currentPlans();
 return groupPublishedPairs(rows.flatMap(r=>{let ids;try{ids=JSON.parse(r.outfit_key)}catch{return []}if(!Array.isArray(ids)||!renderEligible(ids)||!readyRender(ids,r)||seen.has(r.source_key))return [];seen.add(r.source_key);
 const p=plans.find(p=>p.source_key===r.source_key);
 return [{...(p||{}),title:r.title||p?.title||'Образ из гардероба',note:r.note||p?.note||'Сочетание из проверенных вещей. Посадка и погодная пригодность требуют проверки.',garment_ids:ids,rendered:r,complete:true,source:'published-look'}]}));
}
function allStyleOptions(){const ready=publishedLookOptions(),drafts=currentPlans().filter(p=>!ready.some(r=>outfitKey(r.garment_ids)===outfitKey(p.garment_ids)));return [...ready,...drafts]}
function publishedHome(){const ready=publishedLookOptions();return ready.length?'<section class="day-section home-published"><div class="section-title"><h2>Образы</h2>'+button('Все луки','look:library','quiet')+'</div><p class="home-weather-note">Без учёта погоды</p><div class="ready-look-grid">'+ready.map((p,i)=>readyOutfitCard(p,'published-open:'+i)).join('')+'</div></section>':''}
