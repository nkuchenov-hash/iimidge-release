'use strict';
importScripts('weather-policy.js?v=comfort-v2-1','comfort.js?v=comfort-v2-1','style-expert.js?v=comfort-v2-1');
self.onmessage=({data})=>{
 const {id,garments,preferences,prompt,weather,options}=data;
 try{const start=performance.now();const rows=expertPlans(garments,preferences,prompt,weather,()=>true,options);self.postMessage({id,rows,elapsed_ms:performance.now()-start})}
 catch(error){self.postMessage({id,error:String(error.message||error)})}
};
