'use strict';
// A single exact composition assessment, plus contextual ranking. No image generation.
const recommendationNorm=v=>String(v||'').toLowerCase().replace(/ё/g,'е').trim();
const recommendationKey=ids=>JSON.stringify([...new Set(ids)].sort());
const compositionCache=new Map();
function evaluateComposition(ids,wardrobe,prefs={},appearance={},prompt='',w=null){
 // Exact scoring only uses the garments in this composition. Keep full wardrobe for weather checks.
 const today=new Date().toISOString().slice(0,10),garments=w?wardrobe:wardrobe.filter(g=>ids.includes(g.id));
 const cacheKey=JSON.stringify([today,ids,garments.map(g=>[g.id,g.name,g.profile,g.availability,g.favorite,g.days_idle]),prefs,appearance,prompt,w]);
 if(compositionCache.has(cacheKey))return compositionCache.get(cacheKey);
 const result=calculateComposition(ids,wardrobe,prefs,appearance,prompt,w);
 if(compositionCache.size>=256)compositionCache.delete(compositionCache.keys().next().value);
 compositionCache.set(cacheKey,result);return result;
}
function calculateComposition(ids,wardrobe,prefs={},appearance={},prompt='',w=null){
 const row=expertPlans(wardrobe,prefs,prompt,w,()=>true,{exact_ids:ids,appearance})[0];
 if(!row)return null;
 const b=row.score_breakdown,intrinsic=b.color+b.formality+b.shape+b.texture+b.pattern+b.layer;
 return {...row,intrinsic,method:'heuristic',criteria:[
 {name:'Цвет',value:b.color,max:STYLE_POLICY.weights.color},
 {name:'Формальность',value:b.formality,max:STYLE_POLICY.weights.formality},
 {name:'Баланс объёмов',value:b.shape,max:STYLE_POLICY.weights.shape*.5},
 {name:'Фактуры',value:b.texture,max:STYLE_POLICY.weights.texture},
 {name:'Принты',value:b.pattern,max:0.2},
 {name:'Слои',value:b.layer,max:STYLE_POLICY.weights.layer*.5}
 ],summary:row.quality_passed?'Сочетание проходит предварительный фильтр правил.':'Сочетание требует дополнительной стилистической оценки.'};
}
function styleReviewMarkup(ids,r){
 const v=r?.review?.style_assessment?.post,q=evaluateComposition(ids,state.garments,state.preferences,state.profile?.appearance);
 const tips=(v?.recommendations||[]).filter(x=>typeof x==='string'&&x.trim()),summary=typeof v?.summary==='string'?v.summary.trim():'';
 const criteria=q?.criteria||[];
 const bars=criteria.map(x=>{const value=Number(x.value),max=Number(x.max);if(!Number.isFinite(value))return '';const amount=max>0?Math.min(100,Math.abs(value)/max*100):0;return '<div class="analysis-score"><div><span>'+esc(x.name)+'</span><strong>'+esc((value>0?'+':'')+value.toFixed(2))+'</strong></div><div class="analysis-score-track" aria-hidden="true"><i class="'+(value<0?'negative':'')+'" style="--amount:'+amount+'%"></i></div></div>'}).join('');
 const ai=v?.status==='assessed'?'<section class="look-analysis-block"><h3>Визуальная оценка ИИ</h3>'+(summary?'<p>'+esc(summary)+'</p>':'')+'<div class="analysis-ai-criteria">'+Object.entries(v.criteria||{}).map(([k,x])=>'<div><h4>'+esc(STYLE_CRITERIA_LABELS[k]||k)+'</h4><strong>'+esc(String(x.rating??'—'))+'</strong><p>'+esc(x.reason||'')+'</p></div>').join('')+'</div>'+(tips.length?'<div class="look-style-advice"><h4>Советы стилиста</h4><ul>'+tips.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'')+'</section>':'<p class="analysis-unknown">Визуальная оценка ИИ ещё не выполнена.</p>';
 return '<details class="builder-meta look-disclosure look-analysis-details"><summary>Анализ сочетания</summary><section class="look-analysis-block"><h3>Оценка по правилам</h3>'+(q?'<p>'+esc(q.summary)+'</p><div class="analysis-score-grid">'+bars+'</div><p class="detail-subnote">Баллы показывают вклад критериев в алгоритм, не процент качества. Ноль — нет вклада или недостаточно данных; отрицательное значение — штраф.</p>':'<p class="analysis-unknown">Недостаточно данных для расчёта.</p>')+'</section>'+ai+'</details>';
}
const STYLE_CRITERIA_LABELS={color:'Цвет',silhouette:'Силуэт',texture:'Фактуры',composition:'Композиция',personal:'Индивидуальность',relevance:'Актуальность',coherence:'Целостность'};
function recommendationScore(p,ctx){
 const ids=p.garment_ids||[],items=ids.map(id=>ctx.wardrobe.find(g=>g.id===id));if(!ids.length||items.some(g=>!g||g.availability!=='available'))return null;
 const prefs=ctx.preferences||{},m=p.look_meta||{},vote=ctx.feedback?.[recommendationKey(ids)];if(vote===-1)return null;
 const tags=[p.title,p.name,...(m.styles||[]),...(m.occasions||[]),...items.flatMap(g=>g.profile?.style_tags||[])].map(recommendationNorm);
 const colors=items.flatMap(g=>[g.profile?.primary_color,...(g.profile?.secondary_colors||[])]).map(recommendationNorm);
 const matches=(a,b)=>a&&b&&(a===b||a.includes(b)||b.includes(a));
 const avoided=(prefs.avoided_styles||[]).map(recommendationNorm).some(x=>tags.some(t=>matches(t,x)))||(prefs.avoided_colors||[]).map(recommendationNorm).some(x=>colors.some(t=>matches(t,x)));if(avoided)return null;
 const plan=ctx.plan,kind=recommendationNorm([plan?.kind,plan?.title].filter(Boolean).join(' ')),formal=/работ|семинар|делов|офис|встреч/.test(kind),evening=/ресторан|театр|ужин|вечер|свадьб/.test(kind),sport=/спорт|трениров/.test(kind),casual=/прогул|выходн/.test(kind);
 const types=items.map(g=>recommendationNorm([g.name,g.profile?.subtype].join(' ')));
 const veryCasual=types.some(x=>/худи|свитшот|брюки на завяз|спортивн/.test(x));
 if((formal||evening)&&veryCasual)return null;
 if(sport&&!types.some(x=>/кроссов|кед|спортивн/.test(x)))return null;
 const prompt=formal?'Офис':evening?'Ресторан':sport?'Спорт':casual?'Прогулка':'';
 const exact=evaluateComposition(ids,ctx.wardrobe,prefs,ctx.appearance,prompt,null);if(!exact)return null;
 const review=p.rendered?.review?.style_assessment?.post;if(review?.status==='assessed'&&review.decision==='reject')return null;
 let score=exact.intrinsic, reasons=[];const taste=referenceTasteBonus(prefs,[...tags,exact.title]);if(taste>0){score+=taste;reasons.push('Близко к понравившимся референсам')}
 if(review?.status==='assessed'&&review.decision==='accept'){score+=2;reasons.push('Экспертная оценка ИИ')}
 if(formal||evening||sport||casual){score+=exact.score_breakdown.formality*1.5;reasons.push('Подходит по формальности для выбранного события')}
 if((prefs.preferred_styles||[]).map(recommendationNorm).some(x=>tags.some(t=>matches(t,x)))){score+=1.2;reasons.push('Любимый стиль')}
 if((prefs.preferred_colors||[]).map(recommendationNorm).some(x=>colors.some(t=>matches(t,x)))){score+=.6;reasons.push('Предпочитаемые цвета')}
 score+=Math.min(.6,items.filter(g=>g.favorite).length*.2);if(vote===1){score+=1.5;reasons.push('Понравившееся сочетание')}
 const now=Date.parse(ctx.today||''),recent=(ctx.wear||[]).filter(x=>{const elapsed=now-Date.parse(x.date);return Number.isFinite(elapsed)&&elapsed>=0&&elapsed<=7*86400000});
 const repeats=recent.filter(x=>recommendationKey(x.garment_ids||[])===recommendationKey(ids));if(repeats.length)score-=Math.min(3,repeats.length*1.5);
 else if(recent.length){score+=.5;reasons.push('Не повторяет комплект за последние 7 дней')}
 score+=Math.min(.5,items.reduce((n,g)=>n+Math.min(20,Number(g.days_idle)||0),0)/Math.max(1,items.length)*.025);
 return {score,reasons,exact};
}
function rankRegistry(rows,ctx){return rows.map(p=>({p,q:recommendationScore(p,ctx)})).filter(x=>x.q).sort((a,b)=>b.q.score-a.q.score||recommendationKey(a.p.garment_ids).localeCompare(recommendationKey(b.p.garment_ids))).map(({p,q})=>({...p,recommendation:q}))}
function recommendationContext(plan){return {wardrobe:state.garments,preferences:state.preferences,appearance:state.profile?.appearance,feedback:state.style_feedback,wear:state.wear,plan,today:date()}}
function expandedReadyRegistry(rows){return rows.flatMap(p=>p.paired_renders?[...Object.values(p.paired_renders).map(r=>({...p,garment_ids:JSON.parse(r.outfit_key),rendered:r,title:r.title||p.title,paired_renders:null,look_meta:null}))]:[p])}
