'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const day=fs.readFileSync('day.js','utf8');
const read=p=>fs.readFileSync(p,'utf8');
const forecastCode=day.slice(day.indexOf('async function fetchDayWeather('),day.indexOf('function integrationsView('));
const envelopeCode=day.split('\n').filter(l=>l.startsWith('function weatherAt(')||l.startsWith('function todayComfortWeather(')).join('\n');
const rules=read('weather-policy.js')+'\n'+read('comfort.js');
const run=new Function('fetch',rules+'\n'+forecastCode+'\n'+envelopeCode+`
 const city='Санкт-Петербург',demo=true,local=true,dayTestWeather=null,state={profile:{home_city:city},preferences:{use_weather:true}},section='test';
 const STORAGE='weather-smoke',localStorage={setItem(){}},date=()=>new Date().toISOString().slice(0,10),dayWeatherCity=()=>city,render=()=>{},noteDayWeather=()=>{},freshDayWeather=()=>weather,currentForecast=()=>dayForecast;
 let dayForecast=null,weather=null,dayKey='';
 return async()=>{await fetchDayWeather(city,true);return {forecast:dayForecast,current:weather,weatherAt,todayComfortWeather}};
 `)(fetch);
(async()=>{
 const {forecast:f,current:w,weatherAt,todayComfortWeather}=await run()();
 assert.equal(f.source,'Open-Meteo');assert.match(f.current_time,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
 assert.ok(Number.isFinite(w.temperature_c)&&Number.isFinite(w.feels_like_c)&&Number.isFinite(w.wind_kph));
 assert.ok(f.hours.length>=23);assert.ok(f.hours.every(x=>Number.isFinite(x.weather.temperature_c)&&Number.isFinite(x.weather.feels_like_c)));
 const future=f.hours.filter(x=>x.time>f.current_time.slice(0,13)+':00');
 if(future.length){
   const last=future.at(-1),plan={time:last.time.slice(11,16)},envelope=todayComfortWeather(plan);
   assert.deepEqual(weatherAt(plan),last.weather);assert.ok(envelope);
   const hours=[w,...future.map(x=>x.weather)];assert.equal(envelope.feels_like_c,Math.min(...hours.map(x=>x.feels_like_c)));assert.equal(envelope.max_feels_like_c,Math.max(...hours.map(x=>x.feels_like_c)));
 }
 console.log(JSON.stringify({provider:f.source,city:f.city,observed:f.current_time,current:w,hourly:f.hours.length,futureHours:future.length}));
})().catch(error=>{console.error(error);process.exitCode=1});
