'use strict';
// A selected outfit is a set of wardrobe IDs, not a manually positioned collage.
let tryonReference=null, tryonResult=null, tryonContext=null;
function outfitKey(ids){return JSON.stringify([...new Set(ids)].sort())}
function matchingRender(ids,rendered){return rendered?.image_uri&&outfitKey(ids)===rendered.outfit_key?rendered:null}
function currentRender(ids){return matchingRender(ids,tryonResult)||matchingRender(ids,proposal?.rendered)||demoModelLook(ids)}
function personPreview(ids,rendered=null,compact=false){
 const r=matchingRender(ids,rendered)||demoModelLook(ids);return r?'<div class="person-preview"><img src="'+esc(r.image_uri)+'" alt="Виртуальная примерка выбранного образа"><span class="render-label">'+(r.demo?'Демо-образ':'ИИ-визуализация')+'</span></div>':
 '<div class="model-empty'+(compact?' compact':'')+'"><div class="model-empty-inner">'+icon('M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M8 11l-3 7 3 1 1-3v6m6-11 4 7-3 1-1-3v6M9 10h6')+'<h2>Образ на модели</h2><p>'+ (local?'Для фотореалистичной примерки требуется подключение ИИ.':'Посмотрите, как выбранные вещи выглядят вместе.')+'</p></div></div>';
}
function outfitStrip(ids,editable=false){
 const items=ids.map(id=>getBy('garments',id)).filter(Boolean);
 return '<div class="outfit-strip">'+items.map(g=>'<button class="outfit-piece" data-action="'+esc((editable?'replace-piece:':'garment:')+g.id)+'">'+photo(g)+'<span>'+esc(g.name)+'</span>'+(editable?'<small>Заменить ↔</small>':'')+'</button>').join('')+'</div>';
}
function recommendationView(){
 if(!proposal?.garment_ids?.length)return empty('Подберите образ','Выберите повод, остальное подберёт стилист.',button('Подобрать','suggest','primary'));
 const ids=proposal.garment_ids;const r=currentRender(ids);
 return (r?'<div class="model-stage">'+personPreview(ids,r)+'</div>':'<div class="fit-notice">'+icon('M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M8 11l-3 7 3 1 1-3v6m6-11 4 7-3 1-1-3v6M9 10h6')+'<span>Образ на модели'+(local?' · ИИ не подключён':'')+'</span></div>')+ '<div class="recommendation-title"><div><h2>'+esc(proposal.title)+'</h2><p>'+esc((ids.some(id=>catalogDemo(getBy('garments',id)))?'Демонстрационный образ · ':'')+(proposal.note||'Сочетание из вашего гардероба'))+'</p></div></div><div class="content-actions">'+button(r?'Обновить примерку':'Примерить образ','tryon-open','primary')+button('Другой образ','suggest','quiet')+'</div><div class="section-title pieces-title"><h3>Вещи в образе</h3>'+button('Состав','pick','quiet')+'</div>'+outfitStrip(ids,true)+'<div class="content-actions">'+button('Сохранить','save-look','primary')+button('Для мероприятия','event','quiet')+'</div>';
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
 const ids=ctx.ids;if(ids.some(id=>!catalogVerified(getBy('garments',id))))throw Error('Требуется проверка точности вещей');const key=outfitKey(ids),body=new FormData();body.set('garment_ids',ids.join(','));body.set('occasion',ctx.title||'');body.set('target',target);
 if(target==='self')body.set('person',tryonReference,tryonReference.name||'person.jpg');
 const submitButton=form.querySelector('button[type=submit]');submitButton.textContent='Создаём изображение…';
 try{const r=await api('/try-on','POST',body,300000);if(!r.image_uri)throw Error('Сервер не вернул изображение');const result={image_uri:r.image_uri,outfit_key:key,target};
 if(ctx.garmentId){close();modal(ctx.title,personPreview(ids,result)+button('К вещи','garment:'+ctx.garmentId,'quiet'));return}
 if(!proposal||outfitKey(proposal.garment_ids)!==key)throw Error('Состав образа изменился');
 tryonResult=result;proposal.rendered=result;close();render()}finally{if(submitButton.isConnected)submitButton.textContent='Сгенерировать образ'}
}
