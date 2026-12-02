'use strict';
// A single library of durable plans. A scan is keyed by the item revision and its styling metadata.
function wardrobePlanRevision(g){return JSON.stringify([g.asset?.asset_blob_sha||g.asset?.processed_uri||'',g.profile||{}])}
function currentPlans(){return (state.outfit_plans||[]).filter(p=>Array.isArray(p.garment_ids)&&renderEligible(p.garment_ids)&&p.source_key===outfitSourceKey(p.garment_ids))}
function existingModelRenders(){return [...(state.outfit_renders||[]),...outfitRenders.values(),...(typeof PREBUILT_RENDERS!=='undefined'&&demo?PREBUILT_RENDERS:[])]}
async function refreshOutfitLibrary(){
 if(!local){const [renders,library]=await Promise.all([api('/try-on/renders'),api('/outfit-plans')]);state.outfit_renders=renders;state.outfit_plans=library.plans;state.outfit_processed=library.processed}
 state.outfit_plans=state.outfit_plans||[];state.outfit_processed=state.outfit_processed||{};
 const active=state.garments.filter(g=>g.availability==='available'&&catalogUsable(g));
 const dirty=active.filter(g=>state.outfit_processed[g.id]!==wardrobePlanRevision(g));
 if(!dirty.length)return;
 const existing=new Set([...state.outfit_plans.map(p=>p.source_key),...existingModelRenders().map(r=>r.source_key)]);
 const added=[],processed={};
 const add=plans=>{for(const p of plans){if(!p.complete||!renderEligible(p.garment_ids))continue;const source_key=outfitSourceKey(p.garment_ids);if(existing.has(source_key))continue;existing.add(source_key);added.push({...p,source_key,id:uid()})}};
 const first=!Object.keys(state.outfit_processed).length;
 if(first){add(ruleVariants('',null,{limit:24}));for(const g of active)processed[g.id]=wardrobePlanRevision(g)}
 else for(const g of dirty){
   const opts={locked_ids:[g.id],limit:6};
   let plans=ruleVariants('',null,opts).filter(p=>p.garment_ids.includes(g.id)&&p.complete);
   if(!plans.length)plans=ruleVariants('Прогулка · На улице',{feels_like_c:3,temperature_c:3},opts).filter(p=>p.garment_ids.includes(g.id)&&p.complete);
   if(!plans.length)plans=ruleVariants('Прогулка · На улице',{feels_like_c:-5,temperature_c:-5},opts).filter(p=>p.garment_ids.includes(g.id)&&p.complete);
   add(plans);processed[g.id]=wardrobePlanRevision(g);
 }
 if(local){state.outfit_plans.push(...added);Object.assign(state.outfit_processed,processed);await persist()}
 else {for(let i=0;i<added.length;i+=100)await api('/outfit-plans','POST',{plans:added.slice(i,i+100),processed:{}});const result=await api('/outfit-plans','POST',{plans:[],processed});state.outfit_plans=result.plans;state.outfit_processed=result.processed}
 dayKey='';
}
function styleAttributeFields(p){
 const a=p.style_attributes||{},sel=(key,label,options)=>'<label>'+label+'</label><select name="attr_'+key+'">'+options.map(([id,n])=>'<option value="'+esc(id)+'" '+((a[key]||'unknown')===id?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>',unknown=['unknown','Не известно'];
 const input=(key,label)=>'<label>'+label+'</label><input name="attr_'+key+'" value="'+esc(a[key]||'')+'">';
 return '<details class="section"><summary>Характеристики для стилиста</summary>'+input('cut','Крой')+input('length','Длина')+sel('volume','Объём',[unknown,['fitted','Прилегающий'],['regular','Обычный'],['relaxed','Свободный'],['oversized','Оверсайз']])+sel('surface','Фактура',[unknown,['smooth','Гладкая'],['knit','Вязаная'],['ribbed','Рубчик'],['denim','Деним'],['leather-like','Кожаная по виду'],['woven','Тканая'],['fleece','Ворсистая'],['satin-like','Атласная по виду'],['other','Другая']])+sel('pattern','Рисунок',[unknown,['solid','Однотонный'],['stripe','Полоска'],['check','Клетка'],['print','Принт'],['other','Другой']])+input('fabric_description','Описание материала')+input('fiber_composition','Состав по этикетке или подтверждённым данным')+sel('thickness','Толщина',[unknown,['light','Тонкая'],['medium','Средняя'],['heavy','Плотная']])+sel('warmth','Теплота',[unknown,['light','Лёгкая'],['moderate','Средняя'],['warm','Тёплая'],['insulated','Утеплённая']])+sel('layer','Слой',[unknown,['base','Базовый'],['middle','Промежуточный'],['outer','Наружный'],['accessory','Аксессуар']])+'<p class="note">Неизвестные свойства не считаются подтверждёнными. Заполняйте только известное.</p><label class="check"><input type="checkbox" name="attr_confirmed" >Подтверждаю введённые характеристики</label><label class="check"><input type="checkbox" name="temperature_confirmed" '+(p.temperature_confirmed?'checked':'')+'>Температурный диапазон проверен на практике</label><label class="check"><input type="checkbox" name="weather_confirmed" '+(p.weather_confirmed?'checked':'')+'>Свойства защиты от погоды подтверждены</label></details>'
}
function readStyleAttributes(f,prior){const out={...(prior||{}),evidence:{...(prior?.evidence||{})}};for(const k of ['surface','volume','pattern','cut','fabric_description','fiber_composition','thickness','warmth','length','layer']){const v=String(f.get('attr_'+k)||'').trim();if(v!==String(out[k]||'')){out[k]=v;out.evidence[k]=v&&v!=='unknown'&&f.has('attr_confirmed')?'user_confirmed':'unknown'}else if(v&&v!=='unknown'&&f.has('attr_confirmed'))out.evidence[k]='user_confirmed'}return out}
