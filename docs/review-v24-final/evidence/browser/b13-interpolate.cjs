'use strict'
// 畫面插值：步長 50 毫秒（每秒 20 步），量度畫面上主角每秒有幾多個不同位置；再錄低四種擊殺後怪物的消失方式。
const {open,character}=require('./web.cjs'),{save}=require('../lib.cjs')
;(async()=>{const t=await open({size:'i15',save:character({level:60,n:3,grade:4,power:300})}),{page}=t
 const r=await page.evaluate(async()=>{if(menu)close();G.auto=0;G.invul=1e9;const xs=[],sim=[];const draw=P.draw.bind(P);P.draw=(...a)=>{const q=draw(...a);xs.push(+(P.cam?.x??P.x??0).toFixed(3));sim.push(+(G.hero.x+G.hero.y).toFixed(4));return q};G.joy={x:.8,y:.2};const t0=performance.now();await new Promise(r=>setTimeout(r,2000));G.joy={x:0,y:0};const s=(performance.now()-t0)/1000;return {畫格每秒:Math.round(xs.length/s),畫面不同位置每秒:Math.round(new Set(xs).size/s),模擬不同位置每秒:Math.round(new Set(sim).size/s)}})
 console.log(r);save('b13-interpolate.json',r);process.exit(0)})().catch(e=>{console.error(String(e.stack||e).slice(0,400));process.exit(1)})
