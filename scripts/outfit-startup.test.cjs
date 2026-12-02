'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const src=fs.readFileSync('outfit-library.js','utf8');
test('startup preserves existing records and registry import is deduplicated and revision checked',async()=>{
 const state={looks:[{id:'saved'}],outfit_plans:[{id:'keep',source_key:'old'}]};
 const good={id:'plan-1',garment_ids:['top','bottom','shoe'],source_key:'current',complete:true,verified:true,image_uri:'unverified.webp'};
 let writes=0,fetches=0;
 const ctx=vm.createContext({local:true,demo:true,state,console,AbortSignal,uid:()=> 'generated',renderEligible:ids=>ids.length===3&&ids.includes('shoe'),outfitSourceKey:()=> 'current',persist:async()=>{writes++},fetch:async()=>{fetches++;return {ok:true,json:async()=>({plans:[good,good,{...good,source_key:'stale'},{...good,garment_ids:['top','top','shoe']}]})}}});
 vm.runInContext(src,ctx);
 await vm.runInContext('initializeLookLibrary()',ctx);
 assert.equal(state.looks[0].id,'saved');assert.equal(state.outfit_plans.length,1);assert.equal(fetches,0);
 assert.equal(await vm.runInContext('importPublishedPlanRegistry()',ctx),true);
 assert.equal(state.outfit_plans.length,2);assert.equal(state.outfit_plans[1].source_key,'current');assert.equal(state.outfit_plans[1].verified,undefined);assert.equal(state.outfit_plans[1].image_uri,undefined);assert.equal(writes,1);
 assert.equal(await vm.runInContext('importPublishedPlanRegistry()',ctx),false);assert.equal(writes,1);
});
test('offline registry failure does not block startup or delete data',async()=>{
 const state={outfit_plans:[{id:'existing'}],looks:[{id:'saved'}]};
 const ctx=vm.createContext({local:true,demo:true,state,console:{warn(){}},AbortSignal,fetch:async()=>{throw Error('offline')}});
 vm.runInContext(src,ctx);await vm.runInContext('initializeLookLibrary()',ctx);assert.equal(await vm.runInContext('importPublishedPlanRegistry()',ctx),false);assert.equal(state.outfit_plans.length,1);assert.equal(state.looks.length,1);
});
test('HTML loads library before app and both startup functions exist',()=>{
 const html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('app.js','utf8');
 assert.ok(html.indexOf('src="outfit-library.js?')<html.indexOf('src="app.js?'));
 for(const name of ['initializeLookLibrary','importPublishedPlanRegistry']){assert.ok(app.includes(name+'('));assert.match(src,new RegExp('function '+name+'\\('))}
});
