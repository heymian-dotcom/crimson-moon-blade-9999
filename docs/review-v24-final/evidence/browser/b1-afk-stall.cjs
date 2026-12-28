'use strict'
// 掛機死循環在畫面上是甚麼樣：由「未達標」開始自動推圖，再換上達標裝備，觀察 10 秒。
const {open,character,SHOTS}=require('./web.cjs'),{save}=require('../lib.cjs'),path=require('path')
;(async()=>{
 const make=power=>character({level:40,n:4,grade:4,rank:40,power,k:3000,chapter:0},(s,E)=>{
  for(let n=5;n<36;n+=6)s.quests['f'+n]={...E.newQuest(),step:6}
  s.forge=[40,40,40,40,40,40]
 })
 const out=[]
 for(const [name,power] of [['未達標',260],['達標',520]]){
  const t=await open({save:make(power)}),{page}=t
  const r=await page.evaluate(async()=>{
   if(menu)close()
   let enters=0,frames=0,long=0,lastAt=performance.now();const emit=G.emit;G.emit=(k,z)=>{if(k==='enter')enters++;return emit(k,z)}
   const loop=at=>{frames++;if(at-lastAt>100)long++;lastAt=at;requestAnimationFrame(loop)};requestAnimationFrame(loop)
   toggleAuto(1);const k=S.k,x=S.gold,t0=performance.now();await new Promise(r=>setTimeout(r,10000))
   return {秒:+((performance.now()-t0)/1000).toFixed(1),擊殺:S.k-k,金幣:S.gold-x,重新入圖:enters,每秒幀數:Math.round(frames/10),超過100毫秒的幀:long,位置:G.title,模式:G.auto,任務文字:document.getElementById('goal')?.textContent||document.querySelector('[data-op=goal]')?.textContent||''}
  })
  await page.screenshot({path:path.join(SHOTS,'afk-'+(power===260?'normal':'stall')+'.jpg')})
  // 玩家推一下搖桿能否脫身
  out.push({裝備:name,...r,例外:t.errors.length});await t.close()
 }
 // 離線結算
 const t=await open({save:make(520)}),{page}=t
 const s=await page.evaluate(async()=>{
  if(menu)close();toggleAuto(1);await new Promise(r=>setTimeout(r,600))
  let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true})
  hid=true;document.dispatchEvent(new Event('visibilitychange'));S.away.time-=8*3600*1000;const k=S.k
  hid=false;document.dispatchEvent(new Event('visibilitychange'));const at=performance.now();action('settle');let pct=0
  while(performance.now()-at<45000&&menu!=='reward'){await new Promise(r=>setTimeout(r,250))}
  return {menu,已等秒:Math.round((performance.now()-at)/1000),畫面:document.getElementById('panel').innerText.replace(/\s+/g,' ').slice(0,200)}
 })
 await page.screenshot({path:path.join(SHOTS,'afk-stall-settle.jpg')});await t.close()
 console.table(out);console.log('八小時離線結算',s);save('b1-afk-stall'+(process.env.WEBKIT?'-webkit':'')+'.json',{畫面:out,八小時離線結算:s})
})().catch(e=>{console.error(e);process.exit(1)})
