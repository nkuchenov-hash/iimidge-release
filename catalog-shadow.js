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
 for(let x=l;x<=r;x++){if(bottom[x]<0)continue;const local=[];for(let xx=Math.max(l,x-2);xx<=Math.min(r,x+2);xx++)if(bottom[xx]>=0)local.push(bottom[xx]);local.sort((a,b)=>a-b);const y=local[Math.floor(local.length/2)];if(y<b-depth*(kind==='shoe'?.34:.12))continue;points.push([x,y]);}
 return {kind,scale,dx:dx*scale,dy,points,span,depth,w,h};
}
function catalogShadowSvg(geo){
 const {w,h,kind,scale,dx,dy,points}=geo;
 // Neutral, restrained contact occlusion. No dark outline or heavy cast shadow.
 let previous=null;
 const path=points.map(([x,y])=>{const X=w/2+(x+.5-w/2)*scale+dx,Y=h/2+(y+.65-h/2)*scale+dy;
 const op=previous&&x-previous[0]<=2&&Math.abs(y-previous[1])<=3?'L':'M';previous=[x,y];return op+X.toFixed(2)+' '+Y.toFixed(2)}).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'"><defs><filter id="a" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="2.8 1.65"/></filter><filter id="b" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="1.25 .85"/></filter></defs><g fill="none" stroke="#484848" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'" stroke-width="3.2" opacity=".14" filter="url(#a)"/><path d="'+path+'" stroke-width="1.4" opacity=".19" filter="url(#b)"/></g></svg>';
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
// Automatic canvas processing is disabled; helpers retained for explicit use.
if(typeof module!=='undefined')module.exports={catalogShadowGeometry,catalogShadowKind,catalogShadowSvg};

/* Outfit contact shadow: computed once from the bottom of the alpha silhouette. */
const outfitShadowCache=new Map();
function outfitContactGeometry(rgba,w,h){
 let l=w,r=-1,t=h,b=-1,count=0;const bottom=new Int16Array(w).fill(-1);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(rgba[(y*w+x)*4+3]<128)continue;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);bottom[x]=y;count++}
 if(count<30||count>w*h*.8||l===0||r===w-1||t===0||b>=h-1||b-t<h*.45)return null;
 const feet=[];let run=null,threshold=b-Math.max(6,Math.round((b-t)*.055));
 for(let x=l;x<=r+1;x++){
  if(x<=r&&bottom[x]>=threshold){
   if(!run)run={l:x,r:x,b:bottom[x],points:[]};
   run.r=x;run.b=Math.max(run.b,bottom[x]);run.points.push([x+.5,bottom[x]+.5]);
  }else if(run){if(run.points.length>=3)feet.push(run);run=null}
 }
 if(!feet.length)return null;
 // Compact run-length silhouette, sampled from the same alpha mask; no additional image decode.
 const runs=[];
 for(let y=t;y<=b;y+=2){
  let start=-1;
  for(let x=l;x<=r+1;x++){
   const opaque=x<=r&&rgba[(y*w+x)*4+3]>=128;
   if(opaque&&start<0)start=x;
   if(!opaque&&start>=0){runs.push('M'+start+' '+y+'h'+(x-start)+'v2h-'+(x-start)+'z');start=-1}
  }
 }
 return {w,h,feet,silhouette:runs.join('')};
}
function outfitContactSvg(g){
 // Work in a 144-unit reference coordinate system even with a more precise alpha sample.
 const k=g.h/144;
 // Barely visible broad silhouette shadow behind the portrait, never a hard outline.
 const silhouette=g.silhouette?'<path d="'+g.silhouette+'" fill="#343434" opacity=".045" transform="translate('+(.8*k)+' '+(1.05*k)+')" filter="url(#silhouette)"/>':'';

 const ambient=g.feet.map(f=>{
  const x=(f.l+f.r+1)/2,y=f.b+.15*k,rx=Math.max(2.2*k,(f.r-f.l+1)*.58);
  return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+(rx+1.6*k)+'" ry="'+1.25*k+'" opacity=".075" filter="url(#soft)"/>';
 }).join('');
 const contact=g.feet.map(f=>{
  // The dense band overlaps the actual alpha edge, rather than floating below a bounding box.
  const path=f.points.map(([x,y],i)=>(i?'L':'M')+x+' '+(y-.12*k)).join(' ');
  return '<path d="'+path+'" stroke="#343434" fill="none" stroke-width="'+.95*k+'" stroke-linecap="round" stroke-linejoin="round" opacity=".24" filter="url(#near)"/>';
 }).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+g.w+' '+g.h+'"><defs><filter id="silhouette" filterUnits="userSpaceOnUse" x="0" y="0" width="'+g.w+'" height="'+g.h+'"><feGaussianBlur stdDeviation="'+2.8*k+'"/></filter><filter id="soft" x="-80%" y="-250%" width="260%" height="600%"><feGaussianBlur stdDeviation="'+1.65*k+' '+.7*k+'"/></filter><filter id="near" filterUnits="userSpaceOnUse" x="0" y="0" width="'+g.w+'" height="'+g.h+'"><feGaussianBlur stdDeviation="'+.32*k+' '+.22*k+'"/></filter></defs>'+silhouette+'<g fill="#343434">'+ambient+'</g>'+contact+'</svg>';
}
function applyOutfitContact(img){
 if(!img.matches('.ready-look-image img,.collection-image:not(.reference-image) img,.person-preview img,img.outfit-detail-photo')||!img.complete||!img.naturalWidth)return;
 const key=img.currentSrc||img.src;if(img.dataset.outfitShadow===key)return;img.dataset.outfitShadow=key;
 let val=outfitShadowCache.get(key);
 if(val===undefined){try{const h=288,w=Math.max(1,Math.round(h*img.naturalWidth/img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);const geo=outfitContactGeometry(ctx.getImageData(0,0,w,h).data,w,h);val=geo?'url("data:image/svg+xml,'+encodeURIComponent(outfitContactSvg(geo))+'")':null;if(outfitShadowCache.size>=128)outfitShadowCache.clear();outfitShadowCache.set(key,val)}catch{return}}
 if(val){img.style.setProperty('--outfit-contact-shadow',val);img.classList.add('outfit-contact-ready')}
}
// The shadow is decorative: only process visible loaded images, one per idle task.
// Never scan every gallery image on the main thread during scrolling.
if(typeof document!=='undefined'){
 const pending=new Set(),selector='.ready-look-image img,.collection-image:not(.reference-image) img,.person-preview img,img.outfit-detail-photo';
 let scheduled=false;
 const visible=img=>{const r=img.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<window.innerHeight&&r.right>0&&r.left<window.innerWidth};
 const idle=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:1500}):setTimeout(fn,80);
 function schedule(){if(scheduled||document.hidden||!pending.size)return;scheduled=true;idle(()=>{scheduled=false;if(document.hidden)return;let next=null;for(const img of pending){pending.delete(img);if(img.isConnected&&visible(img)){next=img;break}}if(next)applyOutfitContact(next);schedule()})}
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){pending.add(entry.target);observer.unobserve(entry.target)}}schedule()}):null;
 function enqueue(img){if(!img.matches(selector)||!img.complete||!img.naturalWidth||img.dataset.outfitShadow===(img.currentSrc||img.src))return;if(observer)observer.observe(img);else if(visible(img)){pending.add(img);schedule()}}
 document.addEventListener('load',e=>{if(e.target instanceof HTMLImageElement)enqueue(e.target)},true);
 document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll(selector).forEach(enqueue),{once:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){document.querySelectorAll(selector).forEach(enqueue);schedule()}});
}
