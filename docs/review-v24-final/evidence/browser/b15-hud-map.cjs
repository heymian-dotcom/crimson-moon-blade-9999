'use strict'
// 戰場介面座標：搖桿離左邊幾遠（Safari 左緣返回手勢）、各按鈕中心離右下角幾遠（右手拇指範圍）、上半部按鈕佔用。
const {open,character}=require('./web.cjs'),{save}=require('../lib.cjs')
;(async()=>{
 const out=[]
 for(const size of ['se','i15','max','i15_land']){
  const t=await open({size,save:character({level:60,n:12,grade:4,power:300,k:3000,journey:true})})
  out.push(await t.page.evaluate(size=>{
   if(menu)close();G.invul=1e9;G.auto=0;hud(0)
   const b=[...document.querySelectorAll('#play button,#joystick')].filter(e=>e.offsetParent&&!e.closest('#shade')&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();return {名:e.id||e.dataset.op||e.dataset.skill||e.className,左:Math.round(r.left),上:Math.round(r.top),寬:Math.round(r.width),高:Math.round(r.height),離右下:Math.round(Math.hypot(innerWidth-(r.left+r.width/2),innerHeight-(r.top+r.height/2)))}})
   const top=b.filter(r=>r.上<innerHeight*.45&&r.左>innerWidth*.45),area=top.reduce((n,r)=>n+r.寬*r.高,0)/(innerWidth*.55*innerHeight*.45)
   return {視窗:size+' '+innerWidth+'×'+innerHeight,搖桿離左邊:b.find(r=>r.名==='joystick').左,右上按鈕數:top.length,右上區域被按鈕佔:Math.round(area*100)+'%',按鈕:b}
  },size));await t.close()
 }
 for(const r of out)console.log(r.視窗,'搖桿離左邊',r.搖桿離左邊,'右上按鈕',r.右上按鈕數,r.右上區域被按鈕佔,'\n ',r.按鈕.map(b=>b.名+' '+b.左+','+b.上+' '+b.寬+'×'+b.高+' r'+b.離右下).join(' | '))
 save('b15-hud-map.json',out)
})().catch(e=>{console.error(e);process.exit(1)})
