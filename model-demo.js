'use strict';
let PREBUILT_RENDERS=[];
function demoModelLook(){return null}
function demoModelOptions(){return []}
let publishedRenderFetch=null;
function loadPublishedRenders(){if(!local||!demo||publishedRenderFetch)return publishedRenderFetch;
 publishedRenderFetch=
 fetch('model-looks/verified/manifest.json',{cache:'default',signal:AbortSignal.timeout(10000)}).then(r=>r.ok?r.json():null).then(rows=>{if(!Array.isArray(rows))return;const next=rows.filter(r=>r?.verified===true&&typeof r.source_key==='string'&&typeof r.outfit_key==='string'&&/^model-looks\/verified\/[a-f0-9]{24}\.webp$/.test(r.image_uri)).map(r=>({...r,image_uri:'https://raw.githubusercontent.com/nkuchenov-hash/iimidge-release/main/'+r.image_uri}));if(JSON.stringify(next)===JSON.stringify(PREBUILT_RENDERS))return;PREBUILT_RENDERS=next;if(typeof render==='function'&&state.settings.onboarding_completed&&['today','looks'].includes(section))render()}).catch(()=>{});return publishedRenderFetch;
}
