'use strict';
// Composition coordinates are normalized, independent of screen size.
let selectedLayer=null, dragLayer=null, undoLayers=[], redoLayers=[], historyOwner=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function arrangeLook(ids){
  const rank={'Верх':0,'Платье / комбинезон':0,'Низ':1,'Верхняя одежда':2,'Обувь':3,'Сумка':4,'Аксессуар':5};
  const items=[...new Set(ids)].map(id=>getBy('garments',id)).filter(Boolean).sort((a,b)=>(rank[a.profile.category]??6)-(rank[b.profile.category]??6));
  const n=items.length;
  const presets={
    1:[[.5,.5,.82]],
    2:[[.25,.5,.45],[.75,.5,.45]],
    3:[[.25,.25,.44],[.25,.75,.44],[.75,.5,.45]],
    4:[[.25,.25,.44],[.25,.75,.44],[.75,.25,.44],[.75,.75,.44]],
    5:[[.25,.25,.44],[.25,.75,.44],[.75,1/6,.30],[.75,.5,.30],[.75,5/6,.30]],
    6:[[.25,1/6,.30],[.25,.5,.30],[.25,5/6,.30],[.75,1/6,.30],[.75,.5,.30],[.75,5/6,.30]]
  };
  const columns=n>9?4:3,rows=Math.ceil(n/columns),size=Math.min(1/columns,1/rows)*.88;
  const slots=presets[n]||items.map((_,i)=>[(i%columns+.5)/columns,(Math.floor(i/columns)+.5)/rows,size]);
  return items.map((g,i)=>({id:g.id,x:slots[i][0],y:slots[i][1],size:slots[i][2],rotation:0}));
}
function constrainLayer(p){
  const a=p.rotation*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  const w=c+s*1.25,h=c+s*.8;
  p.size=clamp(p.size,.08,Math.min(.95,.96/w,.96/h));
  p.x=clamp(p.x,p.size*w/2+.015,1-p.size*w/2-.015);
  p.y=clamp(p.y,p.size*h/2+.015,1-p.size*h/2-.015);
  return p;
}
function validLayout(ids,layout){const allowed=new Set(ids),defaults=arrangeLook(ids),used=new Set();const result=[];for(const p of Array.isArray(layout)?layout:[]){if(!allowed.has(p?.id)||used.has(p.id))continue;const fallback=defaults.find(x=>x.id===p.id);if(!fallback)continue;const n=(v,d,min,max)=>Number.isFinite(v)?clamp(v,min,max):d;result.push({id:p.id,x:n(p.x,fallback.x,.08,.92),y:n(p.y,fallback.y,.08,.92),size:n(p.size,fallback.size,.15,.95),rotation:n(p.rotation,0,-180,180)});used.add(p.id)}return [...result,...defaults.filter(x=>!used.has(x.id))].map(constrainLayer)}
function layerLayout(){if(!proposal)return [];proposal.layout=validLayout(proposal.garment_ids,proposal.layout);if(historyOwner!==proposal){historyOwner=proposal;undoLayers=[];redoLayers=[];selectedLayer=null}if(selectedLayer&&!proposal.layout.some(p=>p.id===selectedLayer))selectedLayer=null;return proposal.layout}
function checkpoint(){undoLayers.push({ids:[...proposal.garment_ids],layout:structuredClone(proposal.layout)});if(undoLayers.length>40)undoLayers.shift();redoLayers=[]}
function changeLayer(fn){layerLayout();checkpoint();fn();render()}
function restoreLayers(stack,dest){if(!stack.length)return;dest.push({ids:[...proposal.garment_ids],layout:structuredClone(proposal.layout)});const p=stack.pop();proposal.garment_ids=p.ids;proposal.layout=p.layout;render()}
const layerIcon=(path,label,action,disabled=false)=>`<button class="editor-tool" data-action="${esc(action)}" aria-label="${esc(label)}" title="${esc(label)}" ${disabled?'disabled':''}>${icon(path)}</button>`;
function composition(ids,layout,editable=false){const layers=editable?layerLayout():validLayout(ids,layout);return `<div class="outfit-canvas${editable?' editing':''}" ${editable?'id="outfit-canvas" aria-label="Холст образа"':''}>${layers.map(p=>{const g=getBy('garments',p.id);if(!g)return '';return `<div class="outfit-layer ${editable&&selectedLayer===p.id?'selected':''}" ${editable?`data-layer="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(g.name)}"`:''} style="--x:${p.x*100}%;--y:${p.y*100}%;--w:${p.size*100}%;--r:${p.rotation}deg">${photo(g)}${editable?'<span class="resize-layer" title="Изменить размер" aria-hidden="true"></span>':''}</div>`}).join('')}</div>`}
function outfitEditor(){const layers=layerLayout();const active=layers.find(p=>p.id===selectedLayer);return `<div class="outfit-workspace"><div class="outfit-tools">${layerIcon('M12 5v14M5 12h14','Добавить вещи','pick')}${layerIcon('M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12','Отменить','editor-undo',!undoLayers.length)}${layerIcon('M15 5l5 5-5 5m5-5H10a6 6 0 0 0 0 12','Повторить','editor-redo',!redoLayers.length)}<span class="tool-divider"></span>${layerIcon('M4 4h16v16H4z M8 8h8v8H8z','Автокомпозиция','editor-auto')}${layerIcon('M4 8l8-5 8 5-8 5z M4 13l8 5 8-5','На передний план','editor-front',!active)}${layerIcon('M5 6h14M9 6V3h6v3m2 0-1 15H8L7 6','Убрать вещь','editor-delete',!active)}</div>${composition(proposal.garment_ids,proposal.layout,true)}<div class="layer-caption"><span>${active?esc(getBy('garments',active.id)?.name):'Выберите вещь, чтобы изменить композицию'}</span>${active?`<button data-action="editor-back" class="quiet">Назад по слоям</button>`:''}</div>${active?`<div class="layer-adjust"><label>Размер<input id="layer-size" type="range" min="15" max="95" value="${Math.round(active.size*100)}" aria-label="Размер вещи"></label><label>Поворот<input id="layer-rotation" type="range" min="-180" max="180" value="${active.rotation}" aria-label="Поворот вещи"></label></div>`:''}</div>`}
function applyLayer(el,p){el.style.setProperty('--x',p.x*100+'%');el.style.setProperty('--y',p.y*100+'%');el.style.setProperty('--w',p.size*100+'%');el.style.setProperty('--r',p.rotation+'deg')}
document.addEventListener('pointerdown',e=>{const el=e.target.closest('.editing [data-layer]');if(!el||e.button!==0)return;e.preventDefault();const p=layerLayout().find(x=>x.id===el.dataset.layer);if(!p)return;selectedLayer=p.id;document.querySelectorAll('.editing .outfit-layer').forEach(x=>x.classList.toggle('selected',x===el));const rect=$('#outfit-canvas').getBoundingClientRect();dragLayer={el,p,rect,px:e.clientX,py:e.clientY,x:p.x,y:p.y,size:p.size,resize:!!e.target.closest('.resize-layer'),moved:false};el.setPointerCapture(e.pointerId)});
document.addEventListener('pointermove',e=>{const d=dragLayer;if(!d)return;const dx=(e.clientX-d.px)/d.rect.width,dy=(e.clientY-d.py)/d.rect.height;if(!d.moved&&Math.hypot(dx,dy)<.009)return;if(!d.moved){checkpoint();d.moved=true}if(d.resize)d.p.size=clamp(d.size+dx+dy*.5,.15,.95);else{d.p.x=clamp(d.x+dx,.08,.92);d.p.y=clamp(d.y+dy,.08,.92)}constrainLayer(d.p);applyLayer(d.el,d.p)});
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,()=>{if(dragLayer){dragLayer=null;render()}});
document.addEventListener('keydown',e=>{const el=e.target.closest('.editing [data-layer]');if(!el)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();selectedLayer=el.dataset.layer;render();return}if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();changeLayer(()=>{const p=proposal.layout.find(x=>x.id===el.dataset.layer);if(!p)return;selectedLayer=p.id;p.x=clamp(p.x+({ArrowRight:.02,ArrowLeft:-.02}[e.key]||0),.08,.92);p.y=clamp(p.y+({ArrowDown:.02,ArrowUp:-.02}[e.key]||0),.08,.92)})});
let sliderStart=null;document.addEventListener('input',e=>{if(!['layer-size','layer-rotation'].includes(e.target.id)||!selectedLayer)return;const p=proposal.layout.find(x=>x.id===selectedLayer);if(!p)return;if(sliderStart!==e.target){checkpoint();sliderStart=e.target}if(e.target.id==='layer-size')p.size=Number(e.target.value)/100;else p.rotation=Number(e.target.value);const el=[...document.querySelectorAll('.editing [data-layer]')].find(x=>x.dataset.layer===p.id);constrainLayer(p);if(el)applyLayer(el,p)});document.addEventListener('change',e=>{if(e.target===sliderStart){sliderStart=null;render()}});
