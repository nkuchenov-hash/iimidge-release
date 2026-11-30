'use strict';
// Catalog presentation only. Never write these shadows or positioning into source assets.
const catalogShadowCache=new Map();
function catalogShadowKind(category){return category==='Обувь'?'shoe':category==='Сумка'?'bag':'soft'}
function catalogShadowGeometry(rgba,w,h,kind){
 const bottom=new Int16Array(w).fill(-1);let l=w,r=-1,t=h,b=-1,count=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(rgba[(y*w+x)*4+3]<96)continue;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);bottom[x]=y;count++}
 if(r<l||count<20||count>w*h*.93||l===0||r===w-1||t===0||b===h-1)return null;
 const span=r-l+1,depth=b-t+1;
 if(kind==='soft')return {kind,scale:1,dx:0,dy:0};
 // Scale by alpha bounds, not transparent canvas. A shoe gets slightly more width.
 const scale=Math.min((kind==='shoe'?.91:.84)*w/span,.86*h/depth,1.15);
 const dx=w/2-(l+r+1)/2;
 const dy=kind==='shoe'?h*.055:0;
 const points=[];
 for(let x=l;x<=r;x++){if(bottom[x]<0)continue;const local=[];for(let xx=Math.max(l,x-2);xx<=Math.min(r,x+2);xx++)if(bottom[xx]>=0)local.push(bottom[xx]);local.sort((a,b)=>a-b);const y=local[Math.floor(local.length/2)];if(y<b-depth*(kind==='shoe'?.48:.18))continue;points.push([x,y]);}
 return {kind,scale,dx:dx*scale,dy,points,span,depth,w,h};
}
function catalogShadowSvg(geo){
 const {w,h,kind,scale,dx,dy,points}=geo;
 // Each small stroke follows the actual lower contour; two blur passes mimic ambient
 // and contact occlusion. No detached generic oval below the object.
 const path=points.map(([x,y])=>{const X=w/2+(x+.5-w/2)*scale+dx,Y=h/2+(y+.8-h/2)*scale+dy;return 'M'+X.toFixed(2)+' '+Y.toFixed(2)+'v'+(kind==='shoe'?2.0:1.0)}).join('');
 const a=kind==='shoe'?'.29':'.22',b=kind==='shoe'?'.42':'.37';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'"><defs><filter id="a" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="3.2 1.8"/></filter><filter id="b" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="1.25 .65"/></filter></defs><g fill="none" stroke="#181512" stroke-linecap="round"><path d="'+path+'" stroke-width="4.5" opacity="'+a+'" filter="url(#a)"/><path d="'+path+'" stroke-width="1.7" opacity="'+b+'" filter="url(#b)"/></g></svg>';
}
function catalogApplyShadow(img){
 const tile=img.closest('button.catalog-photo');if(!tile||!img.complete||!img.naturalWidth)return;
 const kind=tile.dataset.shadowKind,key=kind+'|'+(img.currentSrc||img.src);
 let geo=catalogShadowCache.get(key);
 if(geo===undefined){
  try{const w=108,h=144,c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true}),s=Math.min(w/img.naturalWidth,h/img.naturalHeight);const iw=img.naturalWidth*s,ih=img.naturalHeight*s;ctx.drawImage(img,(w-iw)/2,(h-ih)/2,iw,ih);geo=catalogShadowGeometry(ctx.getImageData(0,0,w,h).data,w,h,kind);if(catalogShadowCache.size>=256)catalogShadowCache.clear();catalogShadowCache.set(key,geo)}catch{return}
 }
 if(!geo)return;
 tile.classList.add('catalog-shadow-ready');
 if(geo.kind==='soft')return;
 tile.style.setProperty('--studio-scale',geo.scale.toFixed(4));
 tile.style.setProperty('--studio-x',(100*geo.dx/geo.w).toFixed(3)+'%');
 tile.style.setProperty('--studio-y',(100*geo.dy/geo.h).toFixed(3)+'%');
 tile.style.setProperty('--studio-shadow','url("data:image/svg+xml,'+encodeURIComponent(catalogShadowSvg(geo))+'")');
}
if(typeof document!=='undefined'){
 document.addEventListener('load',e=>{if(e.target instanceof HTMLImageElement&&e.target.closest('button.catalog-photo'))catalogApplyShadow(e.target)},true);
}
if(typeof module!=='undefined')module.exports={catalogShadowGeometry,catalogShadowKind,catalogShadowSvg};
