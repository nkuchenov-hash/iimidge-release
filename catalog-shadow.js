'use strict';
// Catalog presentation only. The source RGBA and outfit renderers are untouched.
const catalogShadowCache=new Map();
function catalogShadowKind(category){return category==='Обувь'?'shoe':category==='Сумка'?'bag':'soft'}
function catalogShadowGeometry(rgba,w,h,kind){
 const cols=new Uint16Array(w);let l=w,r=-1,t=h,b=-1,count=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(rgba[(y*w+x)*4+3]<64)continue;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);count++}
 if(r<l||count<20||count>w*h*.93||l===0||r===w-1||t===0||b===h-1)return null;
 if(kind==='soft')return {kind};
 const span=r-l+1,depth=b-t+1,band=Math.max(2,Math.round(depth*(kind==='shoe'?.24:.11)));
 for(let y=b-band+1;y<=b;y++)for(let x=l;x<=r;x++)if(rgba[(y*w+x)*4+3]>=64)cols[x]++;
 let total=cols.reduce((a,v)=>a+v,0),acc=0,lo=l,hi=r;
 for(let x=l;x<=r;x++){acc+=cols[x];if(acc>=total*.04){lo=x;break}}
 acc=0;for(let x=r;x>=l;x--){acc+=cols[x];if(acc>=total*.04){hi=x;break}}
 const cx=(lo+hi+1)/2,sw=Math.min(w*.93,Math.max(span*.49,hi-lo+1+span*.16));
 const sh=kind==='shoe'?Math.min(h*.065,span*.105):Math.min(h*.045,span*.09);
 return {kind,x:100*cx/w,y:100*(b+.9)/h,width:100*sw/w,height:100*sh/h};
}
function catalogApplyShadow(img){
 const tile=img.closest('button.catalog-photo');if(!tile||!img.complete||!img.naturalWidth)return;
 const kind=tile.dataset.shadowKind,key=kind+'|'+(img.currentSrc||img.src);
 let geo=catalogShadowCache.get(key);
 if(geo===undefined){
  try{
   const w=108,h=144,c=document.createElement('canvas');c.width=w;c.height=h;
   const ctx=c.getContext('2d',{willReadFrequently:true}),s=Math.min(w/img.naturalWidth,h/img.naturalHeight);
   const iw=img.naturalWidth*s,ih=img.naturalHeight*s;
   ctx.drawImage(img,(w-iw)/2,(h-ih)/2,iw,ih);
   geo=catalogShadowGeometry(ctx.getImageData(0,0,w,h).data,w,h,kind);
   if(catalogShadowCache.size>=256)catalogShadowCache.clear();
   catalogShadowCache.set(key,geo);
  }catch{return}
 }
 if(!geo)return;
 tile.classList.add('catalog-shadow-ready');
 if(geo.kind==='soft')return;
 for(const [name,v] of Object.entries({x:geo.x,y:geo.y,w:geo.width,h:geo.height}))tile.style.setProperty('--contact-'+name,v.toFixed(3)+'%');
}
if(typeof document!=='undefined'){
 document.addEventListener('load',e=>{if(e.target instanceof HTMLImageElement&&e.target.closest('button.catalog-photo'))catalogApplyShadow(e.target)},true);
}
if(typeof module!=='undefined')module.exports={catalogShadowGeometry,catalogShadowKind};
