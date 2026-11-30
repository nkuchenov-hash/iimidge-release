const assert=require('node:assert/strict');
const {catalogShadowGeometry:g,catalogShadowKind:k}=require('./catalog-shadow.js');
const w=108,h=144;
function frame(l,t,r,b){const p=new Uint8ClampedArray(w*h*4);for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)p[(y*w+x)*4+3]=255;return p}
const shoe=g(frame(9,45,98,98),w,h,'shoe'),bag=g(frame(9,15,98,128),w,h,'bag');
assert(shoe&&bag&&shoe.y<bag.y);assert(shoe.width>40&&shoe.width<94);assert(shoe.x>45&&shoe.x<55);assert.equal(g(frame(0,0,107,143),w,h,'shoe'),null);assert.equal(g(frame(9,15,98,128),w,h,'soft').kind,'soft');assert.equal(k('Обувь'),'shoe');assert.equal(k('Сумка'),'bag');assert.equal(k('Верх'),'soft');console.log('catalog shadow geometry: OK');
