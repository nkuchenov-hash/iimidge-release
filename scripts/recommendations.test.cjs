'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
const src=fs.readFileSync('style-expert.js','utf8')+'\n'+fs.readFileSync('recommendations.js','utf8');
test('exact style assessment and contextual recommendation on the existing wardrobe',()=>{
 const api=new Function(src+';return {evaluateComposition,rankRegistry,expandedReadyRegistry}')();
 const g=(id,category,name,color)=>({id,name,availability:'available',profile:{category,subtype:name,primary_color:color}});
 const wardrobe=[g('top','Верх','Водолазка','Чёрный'),g('hood','Верх','Худи','Красный'),g('bottom','Низ','Брюки','Чёрный'),g('shoe','Обувь','Лоферы','Чёрный')];
 const office={title:'Классика',garment_ids:['top','bottom','shoe']},casual={title:'Casual',garment_ids:['hood','bottom','shoe']};
 const ctx={wardrobe,preferences:{},plan:{kind:'Семинар'},today:'2026-12-02',wear:[]};
 assert.ok(api.evaluateComposition(office.garment_ids,wardrobe));assert.equal(api.evaluateComposition(['top','shoe'],wardrobe),null);
 assert.equal(api.rankRegistry([casual,office],ctx)[0].title,'Классика');
 assert.equal(api.rankRegistry([casual,office],{...ctx,preferences:{avoided_colors:['Чёрный']}}).length,0);
 assert.equal(api.rankRegistry([office],{...ctx,feedback:{[JSON.stringify([...office.garment_ids].sort())]:-1}}).length,0);
 const fresh=api.rankRegistry([office],ctx)[0].recommendation.score;
 const worn=api.rankRegistry([office],{...ctx,wear:[{date:'2026-12-01',garment_ids:office.garment_ids}]})[0].recommendation.score;assert.ok(worn<fresh);
 wardrobe[0].availability='laundry';assert.equal(api.rankRegistry([office],ctx).length,0);
});
