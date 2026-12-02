'use strict';
// A published image is admitted only by the exact source-revision contract.
let PREBUILT_RENDERS=[];
function demoModelLook(){return null}
function demoModelOptions(){return []}
if(local&&demo){
 fetch('https://raw.githubusercontent.com/nkuchenov-hash/iimidge-release/main/model-looks/verified/manifest.json',{cache:'no-store'}).then(r=>r.ok?r.json():[]).then(rows=>{
  if(!Array.isArray(rows))return;
  PREBUILT_RENDERS=rows.filter(r=>r?.verified===true&&typeof r.source_key==='string'&&typeof r.outfit_key==='string'&&/^model-looks\/verified\/[a-f0-9]{24}\.webp$/.test(r.image_uri)).map(r=>({...r,image_uri:'https://raw.githubusercontent.com/nkuchenov-hash/iimidge-release/main/'+r.image_uri}));
  if(PREBUILT_RENDERS.length&&typeof render==='function'&&state.settings.onboarding_completed)render();
 }).catch(()=>{});
}
