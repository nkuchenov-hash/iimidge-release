'use strict';
const RAW_DEMO=[{"id":"raw-01-white-tee","filename":"01-white-tee.webp","label":"Белая футболка","scene":"На кровати"},{"id":"raw-02-black-turtleneck","filename":"02-black-turtleneck.webp","label":"Чёрная водолазка","scene":"В шкафу"},{"id":"raw-03-grey-sweatshirt","filename":"03-grey-sweatshirt.webp","label":"Серый свитшот","scene":"На кресле"},{"id":"raw-04-blue-striped-shirt","filename":"04-blue-striped-shirt.webp","label":"Рубашка в полоску","scene":"На человеке"},{"id":"raw-05-beige-cardigan","filename":"05-beige-cardigan.webp","label":"Бежевый кардиган","scene":"На полу"},{"id":"raw-06-cream-knit","filename":"06-cream-knit.webp","label":"Молочный свитер","scene":"На кровати"},{"id":"raw-07-denim-jacket","filename":"07-denim-jacket.webp","label":"Джинсовая куртка","scene":"На вешалке"},{"id":"raw-08-camel-coat","filename":"08-camel-coat.webp","label":"Пальто кэмел","scene":"На человеке"},{"id":"raw-09-black-trench","filename":"09-black-trench.webp","label":"Чёрный тренч","scene":"На вешалке"},{"id":"raw-10-olive-puffer","filename":"10-olive-puffer.webp","label":"Оливковый пуховик","scene":"На кровати"},{"id":"raw-11-black-trousers","filename":"11-black-trousers.webp","label":"Чёрные брюки","scene":"На вешалке"},{"id":"raw-12-light-jeans","filename":"12-light-jeans.webp","label":"Светлые джинсы","scene":"На полу"},{"id":"raw-13-beige-skirt","filename":"13-beige-skirt.webp","label":"Юбка миди","scene":"На кровати"},{"id":"raw-14-black-slipdress","filename":"14-black-slipdress.webp","label":"Платье-комбинация","scene":"На вешалке"},{"id":"raw-15-grey-lounge-pants","filename":"15-grey-lounge-pants.webp","label":"Серые брюки","scene":"На кровати"},{"id":"raw-16-white-blouse","filename":"16-white-blouse.webp","label":"Белая блуза","scene":"На вешалке"},{"id":"raw-17-red-hoodie","filename":"17-red-hoodie.webp","label":"Красное худи","scene":"На кресле"},{"id":"raw-18-brown-leather-jacket","filename":"18-brown-leather-jacket.webp","label":"Кожаная куртка","scene":"На человеке"},{"id":"raw-19-navy-blazer","filename":"19-navy-blazer.webp","label":"Тёмно-синий жакет","scene":"В шкафу"},{"id":"raw-20-khaki-parka","filename":"20-khaki-parka.webp","label":"Парка хаки","scene":"В прихожей"},{"id":"raw-21-white-sneakers","filename":"21-white-sneakers.webp","label":"Белые кеды","scene":"На полу"},{"id":"raw-22-black-loafers","filename":"22-black-loafers.webp","label":"Чёрные лоферы","scene":"На полу"},{"id":"raw-23-brown-ankle-boots","filename":"23-brown-ankle-boots.webp","label":"Коричневые ботильоны","scene":"На ковре"},{"id":"raw-24-tall-black-boots","filename":"24-tall-black-boots.webp","label":"Высокие сапоги","scene":"В прихожей"},{"id":"raw-25-cream-scarf","filename":"25-cream-scarf.webp","label":"Молочный шарф","scene":"На кровати"},{"id":"raw-26-black-leather-gloves","filename":"26-black-leather-gloves.webp","label":"Кожаные перчатки","scene":"На полке"},{"id":"raw-27-black-cap","filename":"27-black-cap.webp","label":"Чёрная бейсболка","scene":"На стуле"},{"id":"raw-28-brown-bag","filename":"28-brown-bag.webp","label":"Коричневая сумка","scene":"На диване"},{"id":"raw-29-black-backpack","filename":"29-black-backpack.webp","label":"Чёрный рюкзак","scene":"На полу"},{"id":"raw-30-taupe-beanie","filename":"30-taupe-beanie.webp","label":"Вязаная шапка","scene":"На кровати"},{"id":"raw-31-cream-mittens","filename":"31-cream-mittens.webp","label":"Молочные варежки","scene":"На кровати"}];
function rawDemoState(){const x=defaults();return {...x,uploads:RAW_DEMO.map(p=>({id:p.id,filename:p.filename,test_label:p.label,scene:p.scene,original_uri:new URL('raw-uploads/'+p.filename,document.baseURI).href,status:'pending',created_at:new Date().toISOString(),source:'synthetic-fixture'})),settings:{...x.settings,onboarding_completed:true,onboarding_step:3},profile:{...x.profile,display_name:'Демо'}}}
const UPLOAD_STATUS={pending:'Не обработано',processing:'Обрабатывается',needs_review:'Требует проверки',approved:'Обработано',failed:'Ошибка обработки'};
function linkedGarment(p){return (state.garments||[]).find(g=>g.id===p.garment_id||g.source_upload_id===p.id)}
function uploadStatus(p){return ['approved','needs_review'].includes(p.status)&&!linkedGarment(p)?'Карточка удалена':UPLOAD_STATUS[p.status]||'Не обработано'}
function uploadQueue(){const rows=state.uploads||[];const ready=rows.filter(p=>p.status==='approved'&&linkedGarment(p)).length;const pending=rows.filter(p=>!p.status||p.status==='pending').length;const review=rows.filter(p=>p.status==='needs_review'&&linkedGarment(p)).length;return '<div class="upload-toolbar"><div><strong>'+rows.length+' фото</strong><small>'+ready+' обработано · '+review+' на проверке · '+pending+' ожидают обработки</small></div>'+button('+ Загрузить','upload-new','quiet')+'</div>'+(rows.length?'<div class="raw-grid">'+rows.map(p=>'<article class="raw-tile"><button class="raw-photo" data-action="upload-view:'+esc(p.id)+'"><img loading="lazy" src="'+esc(p.original_uri)+'" alt="'+esc(p.test_label||p.filename)+'"></button><div class="raw-caption"><strong>'+esc(p.test_label||p.filename)+'</strong><span>'+esc(uploadStatus(p))+'</span></div></article>').join('')+'</div>':empty('Нет загруженных фотографий','Добавьте фото с камеры или из галереи.',button('Загрузить фото','upload-new','primary')))}
function uploadDialog(){modal('Загрузить фотографии','<form id="raw-upload-form"><label>Оригиналы фотографий</label><input name="files" type="file" accept="image/*" multiple required><p class="note">Фотографии попадут в очередь без удаления фона. Карточка появится в гардеробе только после обработки и проверки.</p><button class="primary" type="submit">Загрузить</button></form>')}
function rawFile(file){return new Promise((ok,no)=>{if(!file.type.startsWith('image/')||file.size>15*1024*1024)return no(Error('Выберите фото до 15 МБ'));const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>no(Error('Не удалось прочитать фото'));r.readAsDataURL(file)})}
async function addRawFiles(files){if(!files.length)throw Error('Выберите фотографии');if(files.length>30)throw Error('Не более 30 фото за раз');const rows=[];for(const f of files){rows.push({id:uid(),filename:f.name,original_uri:await rawFile(f),status:'pending',created_at:new Date().toISOString(),source:'user'})}state.uploads=[...rows,...(state.uploads||[])];await persist();close();ward='uploads';navigate('wardrobe')}
function viewRaw(id){const p=(state.uploads||[]).find(x=>x.id===id);if(!p)return;const g=linkedGarment(p);modal('Исходное фото','<img class="raw-original" src="'+esc(p.original_uri)+'" alt="'+esc(p.test_label||p.filename)+'"><h3>'+esc(p.test_label||p.filename)+'</h3><p class="note">'+esc(uploadStatus(p))+(p.scene?' · '+esc(p.scene):'')+'</p><p class="note">Оригинал сохранён.</p>'+(g?button('Открыть карточку','upload-linked:'+g.id,'primary'):button('Удалить фото','upload-delete:'+p.id,'quiet danger')))}
async function deleteRaw(id){const p=(state.uploads||[]).find(x=>x.id===id);if(!p||linkedGarment(p))return;if(!confirm('Удалить исходную фотографию?'))return;state.uploads=state.uploads.filter(p=>p.id!==id);await persist();close();render()}
/* Two reviewed fixture-specific cutouts; no automated recognition claim. */
const CATALOG_PILOT=[
 {raw:'raw-21-white-sneakers',file:'21-white-sneakers.svg',name:'Белые кеды',category:'Обувь',subtype:'Кеды на шнуровке',color:'Белый',hex:'#e0ded7',style:['Повседневный','Спортивный']},
 {raw:'raw-28-brown-bag',file:'28-brown-bag.svg',name:'Коричневая сумка',category:'Сумка',subtype:'Сумка с двумя ручками',color:'Коричневый',hex:'#754b36',style:['Повседневный']}
];
function applyCatalogPilot(s){
 if((s.demo_catalog_revision||0)>=2)return s;
 if((s.demo_catalog_revision||0)<1)for(const f of CATALOG_PILOT){
  const u=(s.uploads||[]).find(x=>x.id===f.raw&&x.source==='synthetic-fixture'&&x.status==='pending');
  if(!u)continue;
  const id='catalog-'+f.raw;
  if(!s.garments.some(g=>g.id===id||g.source_upload_id===u.id)){
   const uri=new URL('../catalog/processed/'+f.file,u.original_uri).href;
   s.garments.push({id,name:f.name,source_upload_id:u.id,profile:{...baseProfile(),category:f.category,subtype:f.subtype,primary_color:f.color,color_hex:f.hex,style_tags:f.style,material_tags:[],season_tags:[],temperature_range:{min_c:null,max_c:null},rain_suitable:false,wind_suitable:false},asset:{original_uri:u.original_uri,processed_uri:uri,thumbnail_uri:uri,background_removed:true,source:'pilot-manual-mask-v1'},price:null,storage_zone_id:null,favorite:false,availability:'available',wears:0,days_idle:0});
  }
  u.status='approved';u.garment_id=id;
 }
 for(const f of [{"raw":"raw-01-white-tee","name":"Белая футболка","category":"Верх","subtype":"Футболка","color":"Белый","hex":"#e9e9e7","style":["Повседневный"]},{"raw":"raw-04-blue-striped-shirt","name":"Рубашка в полоску","category":"Верх","subtype":"Рубашка","color":"Голубой","hex":"#889dbf","secondary":["Белый"],"style":["Повседневный","Деловой"]},{"raw":"raw-05-beige-cardigan","name":"Бежевый кардиган","category":"Верх","subtype":"Кардиган","color":"Бежевый","hex":"#c0ad96","style":["Повседневный"]},{"raw":"raw-12-light-jeans","name":"Светлые джинсы","category":"Низ","subtype":"Джинсы","color":"Голубой","hex":"#8fa9bd","style":["Повседневный"]}]){
 const u=(s.uploads||[]).find(x=>x.id===f.raw&&x.source==='synthetic-fixture'&&x.status==='pending');
 if(!u)continue;
 const id='catalog-'+f.raw;
 if(!s.garments.some(g=>g.id===id||g.source_upload_id===u.id)){
 const uri=new URL('../catalog/studio/'+f.raw.slice(4)+'-alpha-v16.webp?v=0616',u.original_uri).href;
 s.garments.push({id,name:f.name,source_upload_id:u.id,profile:{...baseProfile(),category:f.category,subtype:f.subtype,primary_color:f.color,color_hex:f.hex,secondary_colors:f.secondary||[],style_tags:f.style,material_tags:[],season_tags:[],temperature_range:{min_c:null,max_c:null},rain_suitable:false,wind_suitable:false},asset:{original_uri:u.original_uri,processed_uri:uri,thumbnail_uri:uri,background_removed:true,source:'demo-studio-unverified-v16'},price:null,storage_zone_id:null,favorite:false,availability:'available',wears:0,days_idle:0});
 }
 u.status='needs_review';u.garment_id=id;
 }
 s.demo_catalog_revision=2;return s;
}

/* Bundled studio reference images, not verified source-matched edits. */
const STUDIO_DEMO_FILES={"raw-21-white-sneakers":"21-white-sneakers-alpha-v11.webp","raw-28-brown-bag":"28-brown-bag-alpha-v11.webp"};
function studioPreviewUri(g){
 if(!local||!demo||!g)return null;
 if(g.asset?.source==='demo-studio-unverified-v16')return g.asset.processed_uri;
 if(g.asset?.source!=='pilot-manual-mask-v1')return null;
 const file=STUDIO_DEMO_FILES[g.source_upload_id];
 return file?new URL('../catalog/studio/'+file+'?v=0612',g.asset.original_uri).href:null;
}

function applyFidelityMigration(s){
 if(s.demo_fidelity_revision===1)return s;
 for(const g of s.garments){
 const u=s.uploads.find(x=>x.id===g.source_upload_id&&x.source==='synthetic-fixture');
 if(!u||!['pilot-manual-mask-v1','demo-studio-unverified-v16'].includes(g.asset?.source))continue;
 g.asset.review={status:'needs_review',rule_version:'1.5',method:'none',identity:{},visual:{},reasons:['Демонстрационная реконструкция. Точное совпадение с исходником не подтверждено.']};
 u.status='needs_review';
 }
 s.demo_fidelity_revision=1;return s;
}
