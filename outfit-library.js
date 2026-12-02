'use strict';
function wardrobePlanRevision(g){return JSON.stringify([REGISTRY_QUALITY.version,g.asset?.asset_blob_sha||g.asset?.processed_uri||'',g.profile||{}])}
function qualityRevision(ids){return JSON.stringify([...ids].sort().map(id=>[id,wardrobePlanRevision(getBy('garments',id))]))}
function planQualityCurrent(p){return p.quality_passed===true&&p.quality_version===REGISTRY_QUALITY.version&&p.quality_revision===qualityRevision(p.garment_ids)}
function currentPlans(){return (state.outfit_plans||[]).filter(p=>Array.isArray(p.garment_ids)&&renderEligible(p.garment_ids)&&p.source_key===outfitSourceKey(p.garment_ids))}
function existingModelRenders(){return [...(state.outfit_renders||[]),...outfitRenders.values(),...(typeof PREBUILT_RENDERS!=='undefined'&&demo?PREBUILT_RENDERS:[])]}
async function refreshOutfitLibrary(changedIds=[],explicit=false){
 if(!local){const [renders,library,budget]=await Promise.all([api('/try-on/renders'),api('/outfit-plans'),api('/try-on/budget')]);state.outfit_budget=budget;state.outfit_renders=renders;state.outfit_plans=library.plans;state.outfit_processed=library.processed}
 state.outfit_plans=state.outfit_plans||[];state.outfit_processed=state.outfit_processed||{};
 if(local)for(const g of state.garments)fillStyleEstimates(g.profile);
 const active=state.garments.filter(g=>g.availability==='available'&&catalogUsable(g));
 const dirty=active.filter(g=>changedIds.includes(g.id)&&state.outfit_processed[g.id]!==wardrobePlanRevision(g));
 if(!explicit&&!dirty.length)return;
 const existing=new Map(state.outfit_plans.map(p=>[p.source_key,p])),added=new Map(),processed={};
 const add=plans=>{for(const p of plans){if(!p.complete||!p.quality_passed||!renderEligible(p.garment_ids))continue;const source_key=outfitSourceKey(p.garment_ids),quality_revision=qualityRevision(p.garment_ids),prior=added.get(source_key)||existing.get(source_key);if(prior&&prior.quality_revision===quality_revision&&prior.quality_passed&&Number(prior.score)>=p.score)continue;added.set(source_key,{...prior,...p,source_key,quality_revision,id:prior?.id||uid()})}};
 
 // Scan across seasonal contexts; each incremental scan locks the changed item. No result count quota.
 const scan=async opts=>{add(await calculateRegistryStyle('',null,opts));add(await calculateRegistryStyle('Прогулка · На улице',{feels_like_c:3,temperature_c:3},opts));add(await calculateRegistryStyle('Прогулка · На улице',{feels_like_c:-5,temperature_c:-5},opts))};
 if(explicit){await scan({});for(const g of active)processed[g.id]=wardrobePlanRevision(g)}
 else for(const g of dirty){await scan({locked_ids:[g.id]});processed[g.id]=wardrobePlanRevision(g)}
 const updates=[...added.values()];
 if(local){for(const p of updates)existing.set(p.source_key,p);state.outfit_plans=[...existing.values()];Object.assign(state.outfit_processed,processed);await persist()}
 else {for(let i=0;i<updates.length;i+=100)await api('/outfit-plans','POST',{plans:updates.slice(i,i+100),processed:{},return_library:false});const result=await api('/outfit-plans','POST',{plans:[],processed});state.outfit_plans=result.plans;state.outfit_processed=result.processed}
 dayKey='';
}
function styleAttributeFields(p){
 const a=p.style_attributes||{},sel=(key,label,options)=>'<label>'+label+'</label><select name="attr_'+key+'">'+options.map(([id,n])=>'<option value="'+esc(id)+'" '+((a[key]||'unknown')===id?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>',unknown=['unknown','Не известно'];
 const input=(key,label)=>'<label>'+label+'</label><input name="attr_'+key+'" value="'+esc(a[key]||'')+'">';
 return '<details class="section"><summary>Характеристики для стилиста</summary>'+input('cut','Крой')+input('length','Длина')+sel('volume','Объём',[unknown,['fitted','Прилегающий'],['regular','Обычный'],['relaxed','Свободный'],['oversized','Оверсайз']])+sel('surface','Фактура',[unknown,['smooth','Гладкая'],['knit','Вязаная'],['ribbed','Рубчик'],['denim','Деним'],['leather-like','Кожаная по виду'],['woven','Тканая'],['fleece','Ворсистая'],['satin-like','Атласная по виду'],['other','Другая']])+sel('pattern','Рисунок',[unknown,['solid','Однотонный'],['stripe','Полоска'],['check','Клетка'],['print','Принт'],['other','Другой']])+input('fabric_description','Описание материала')+input('fiber_composition','Состав по этикетке или подтверждённым данным')+sel('thickness','Толщина',[unknown,['light','Тонкая'],['medium','Средняя'],['heavy','Плотная']])+sel('warmth','Теплота',[unknown,['light','Лёгкая'],['moderate','Средняя'],['warm','Тёплая'],['insulated','Утеплённая']])+sel('layer','Слой',[unknown,['base','Базовый'],['middle','Промежуточный'],['outer','Наружный'],['accessory','Аксессуар']])+'<p class="note">Значения с предположением по типу: '+Object.values(a.evidence||{}).filter(x=>x==='type_estimate').length+'. Неизвестные свойства не подтверждены. Состав и теплота требуют проверки.</p><label class="check"><input type="checkbox" name="attr_confirmed" >Подтверждаю введённые характеристики</label><label class="check"><input type="checkbox" name="temperature_confirmed" '+(p.temperature_confirmed?'checked':'')+'>Температурный диапазон проверен на практике</label><label class="check"><input type="checkbox" name="weather_confirmed" '+(p.weather_confirmed?'checked':'')+'>Свойства защиты от погоды подтверждены</label></details>'
}
function readStyleAttributes(f,prior){const out={...(prior||{}),evidence:{...(prior?.evidence||{})}};for(const k of ['surface','volume','pattern','cut','fabric_description','fiber_composition','thickness','warmth','length','layer']){const v=String(f.get('attr_'+k)||'').trim();if(v!==String(out[k]||'')){out[k]=v;out.evidence[k]=v&&v!=='unknown'&&f.has('attr_confirmed')?'user_confirmed':'unknown'}else if(v&&v!=='unknown'&&f.has('attr_confirmed'))out.evidence[k]='user_confirmed'}return out}

const GARMENT_TYPE_ESTIMATES=[["surface","knit","кардиган|свитер|водолаз|бини|вареж"],["surface","denim","джинс|деним"],["surface","leather-like","кожан"],["pattern","stripe","полоск"],["pattern","check","клетк"],["volume","oversized","оверсайз|oversize"],["volume","relaxed","широк|свободн"],["volume","regular","прямые"],["warmth","insulated","пуховик|утеплен|утеплён"],["warmth","warm","пальто|парка|свитер"],["warmth","moderate","кардиган|водолаз|свитшот|худи"],["warmth","light","футболка|топ|платье-комбинац"],["layer","middle","кардиган|свитер|свитшот|худи"],["layer","base","футболка|блуза|рубашка|водолаз"]];
function fillStyleEstimates(p){const a=p.style_attributes||{},out={...a,evidence:{...(a.evidence||{})}},k=String(p.subtype||'').toLowerCase();for(const [field,value,pattern] of GARMENT_TYPE_ESTIMATES){if(!Object.hasOwn(out.evidence,field)&&(!out[field]||out[field]==='unknown')&&new RegExp(pattern).test(k)){out[field]=value;out.evidence[field]='type_estimate'}}if(!Object.hasOwn(out.evidence,'layer')&&(!out.layer||out.layer==='unknown')){if(p.category==='Верхняя одежда'){out.layer='outer';out.evidence.layer='type_estimate'}else if(String(p.category||'').startsWith('Аксессуар')||p.category==='Сумка'){out.layer='accessory';out.evidence.layer='type_estimate'}}p.style_attributes=out;return p}

// Paired outfit policy v1: only removable outdoor layers may differ.
function pairedKind(g){return String((g?.profile?.subtype||'')+' '+(g?.name||'')).toLowerCase()}
function pairedOuter(g){return g?.profile?.category==='Верхняя одежда'&&!/блейзер|жакет|пиджак/i.test(pairedKind(g))}
function pairedAccessory(g){return /^аксессуар/i.test(g?.profile?.category||'')&&/шапка|бини|шарф|перчат|вареж|ушанк|балаклав/i.test(pairedKind(g))}
function pairedBase(ids){return ids.filter(id=>{const g=getBy('garments',id);return g&&!pairedOuter(g)&&!pairedAccessory(g)})}
function pairedKey(ids){return outfitKey(pairedBase(ids))}
function pairedCompatible(inside,outside){return !!inside?.length&&inside.every(id=>outside.includes(id))&&pairedKey(inside)===pairedKey(outside)&&outside.every(id=>inside.includes(id)||pairedOuter(getBy('garments',id))||pairedAccessory(getBy('garments',id)))}
function pairedWeatherOK(ids,w){
 const items=ids.map(id=>getBy('garments',id)).filter(Boolean),outer=items.filter(pairedOuter),t=w?.feels_like_c??w?.temperature_c;
 if(!Number.isFinite(t))return false;
 if(outer.length>1)return false;
 if(items.some(g=>{const p=g.profile||{},r=p.temperature_range||p.style_attributes?.temperature_range;return p.temperature_confirmed&&r&&(Number.isFinite(r.min_c)&&t<r.min_c||Number.isFinite(r.max_c)&&t>r.max_c)}))return false;
 if(t<=-10&&!outer.some(g=>/пуховик|зимн|утепл/i.test(pairedKind(g))))return false;
 if(t<=-15)return false; // no verified extreme-cold range in the demo wardrobe
 if(t>=25&&items.some(g=>/свитер|водолаз|свитшот|худи|сапог/i.test(pairedKind(g))))return false;
 if((w?.raining||w?.snowing)&&items.some(g=>{const p=g.profile||{};return (p.category==='Обувь'||pairedOuter(g))&&p.weather_confirmed&&p.rain_suitable===false||p.category==='Обувь'&&/лофер|босонож|сандал/i.test(pairedKind(g))}))return false;
 if(t<15&&!outer.length)return false;
 if(t<10&&!outer.some(g=>(t<=0?/пуховик|парка|дубл[её]н|зимн|утепл/i:/пуховик|парка|пальто|дубл[её]н|зимн|утепл/i).test(pairedKind(g))))return false;
 if(t<=5&&!items.some(g=>/свитер|водолаз|свитшот|худи|кардиган|джемпер/i.test(pairedKind(g))))return false;
 if(t<=0&&!items.some(g=>g.profile?.category==='Обувь'&&/ботин|ботильон|сапог/i.test(pairedKind(g))))return false;
 if(t>=22&&outer.length)return false;
 return true;
}
function pairedLayerOptions(base,w,wardrobe){
 const garments=base.map(id=>getBy('garments',id)).filter(Boolean);
 const color=g=>String(g?.profile?.primary_color||'').toLowerCase();
 const neutral=c=>/черн|сер|бел|молоч|беж|корич|крем|кэмел|графит/.test(c);
 const score=g=>garments.reduce((n,b)=>n+(color(g)===color(b)?2:neutral(color(g))||neutral(color(b))?1:0),0);
 return wardrobe.filter(g=>g.availability==='available'&&catalogUsable(g)&&pairedOuter(g)&&!base.includes(g.id)).map(g=>({ids:[...base,g.id],score:score(g)})).filter(p=>renderEligible(p.ids)&&pairedCompatible(base,p.ids)&&pairedWeatherOK(p.ids,w)).sort((a,b)=>b.score-a.score||outfitKey(a.ids).localeCompare(outfitKey(b.ids)));
}
function buildPairedOutfits(rows,w,wardrobe=[]){
 const groups=new Map(),valid=p=>p&&p.complete!==false&&renderEligible(p.garment_ids),photo=p=>!!p&&!!matchingRender(p.garment_ids,p.rendered);
 const dedup=[...new Map(rows.filter(valid).map(p=>[outfitKey(p.garment_ids),p])).values()];
 for(const p of dedup){
  const base=pairedBase(p.garment_ids);if(!renderEligible(base))continue;
  const key=outfitKey(base);let group=groups.get(key);
  if(!group){group={key,base,indoor:null,outdoor:null};groups.set(key,group)}
  const isBase=outfitKey(p.garment_ids)===key;
  if(isBase){if(!group.indoor||photo(p))group.indoor=p}
  else if(pairedCompatible(base,p.garment_ids)&&pairedWeatherOK(p.garment_ids,w)&&(!group.outdoor||photo(p)&&!photo(group.outdoor)))group.outdoor=p;
 }
 const result=[];
 for(const g of groups.values()){
  if(!g.indoor&&!g.outdoor)continue;
  if(!g.indoor){const p=g.outdoor;g.indoor={title:p.title,garment_ids:g.base,note:'Основа того же образа без верхней одежды и уличных аксессуаров.',complete:true}}
  if(!g.outdoor&&pairedWeatherOK(g.base,w))g.outdoor={...g.indoor,garment_ids:[...g.base]};
  if(!g.outdoor){const layer=pairedLayerOptions(g.base,w,wardrobe)[0];if(layer)g.outdoor={title:g.indoor.title,garment_ids:layer.ids,note:'Тот же комплект, дополненный верхней одеждой по погоде.',complete:true};}
  if(g.outdoor&&!pairedCompatible(g.indoor.garment_ids,g.outdoor.garment_ids))throw Error('Несовместимая пара');
  if(photo(g.indoor)||photo(g.outdoor))result.push(g);
 }
 return result.sort((a,b)=>Number(photo(b.outdoor))-Number(photo(a.outdoor))||Number(photo(b.indoor)&&photo(b.outdoor))-Number(photo(a.indoor)&&photo(a.outdoor)));
}

/* Startup must not depend on AI availability or a remote plan download. */
async function initializeLookLibrary(){
 state.outfit_plans=Array.isArray(state.outfit_plans)?state.outfit_plans:[];
 state.outfit_renders=Array.isArray(state.outfit_renders)?state.outfit_renders:[];
 state.outfit_processed=state.outfit_processed&&typeof state.outfit_processed==='object'&&!Array.isArray(state.outfit_processed)?state.outfit_processed:{};
}
function mergePublishedPlanRegistry(rows){
 if(!local||!demo||!Array.isArray(rows))return false;
 const seen=new Set(state.outfit_plans.map(p=>p.source_key));
 const usedIds=new Set(state.outfit_plans.map(p=>p.id));
 let changed=false;
 for(const p of rows){
  if(!p||p.complete!==true||!Array.isArray(p.garment_ids)||new Set(p.garment_ids).size!==p.garment_ids.length||!renderEligible(p.garment_ids))continue;
  const key=outfitSourceKey(p.garment_ids);
  if(p.source_key!==key||seen.has(key))continue;
  const id=typeof p.id==='string'&&!usedIds.has(p.id)?p.id:uid();
  // Registry plans are drafts; image verification is performed by the separate render registry.
  const {rendered,image_uri,verified,review,...draft}=p;
  state.outfit_plans.push({...draft,id,source_key:key});
  seen.add(key);usedIds.add(id);changed=true;
 }
 return changed;
}
let publishedPlanImport=null;
function importPublishedPlanRegistry(){
 if(!local||!demo)return Promise.resolve(false);
 if(publishedPlanImport)return publishedPlanImport;
 publishedPlanImport=(async()=>{
  try{
   const response=await fetch('style-generation-plan.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)});
   if(!response.ok)return false;
   const body=await response.json();
   if(!mergePublishedPlanRegistry(body?.plans))return false;
   await persist();return true;
  }catch(e){console.warn('Outfit plan registry import unavailable',e);return false}
  finally{publishedPlanImport=null}
 })();
 return publishedPlanImport;
}

async function calculateRegistryStyle(prompt,w,opts){return calculateStyle(prompt,w,{...opts,registry:true})}
