'use strict'
// 慢網絡首次入場（Chromium 限速）：按「進入江湖」後，主角、怪物、地磚、技能圖示幾耐先齊。
// 主角以畫面真正使用的 form 圖為準；hero 圖只供其他玩家使用，載入了也不會令主角出現。
// 用法：node b4-slow-net.cjs <版本目錄> <Mbps>
const {serve,SHOTS}=require('./web.cjs'),{save}=require('../lib.cjs'),path=require('path')
const root=process.argv[2],mbps=+process.argv[3]
;(async()=>{
 const {chromium}=require('playwright'),app=await serve(root),b=await chromium.launch(),ctx=await b.newContext({viewport:{width:393,height:659},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await ctx.newPage(),c=await ctx.newCDPSession(p)
 await c.send('Network.enable');await c.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:mbps*125000,uploadThroughput:mbps*40000})
 const t0=Date.now();await p.goto(app.url,{waitUntil:'commit'});await p.waitForFunction(()=>{try{return ready&&menu==='classes'}catch{return false}},null,{timeout:90000});const pick=(Date.now()-t0)/1000
 await p.evaluate(()=>{action('select:0');action('enterRole');G.auto=0;G.invul=1e9});const e0=Date.now(),rows=[];let all=null,shots=[1,4,8]
 for(;(Date.now()-e0)<45000;){
  const s=(Date.now()-e0)/1000,r=await p.evaluate(()=>{const near=G.mobs.filter(m=>!m.dead&&Math.abs(m.x-G.hero.x)<5&&Math.abs(m.y-G.hero.y)<7);const keys=[...cache.keys()],wait=keys.filter(k=>!art[k]);return {主角:!!art['form'+G.costume],地面:!!art['t'+G.land.theme],附近怪物:near.length,怪物圖未到:near.filter(m=>wait.includes('m'+m.id)||wait.includes(m.sprite)).length,未到圖片:wait.length,名單:wait.slice(0,6).join(',')}})
  rows.push({秒:+s.toFixed(1),...r});if(shots.length&&s>=shots[0]){const n=shots.shift();await p.screenshot({path:path.join(SHOTS,`slow-${path.basename(root)}-${mbps}m-${n}s.png`)})}
  if(!r.未到圖片){all=+s.toFixed(1);break}await p.waitForTimeout(450)}
 const first=f=>(rows.find(f)||{}).秒??null,o={版本:path.basename(root),限速:mbps+' Mbps',到選角秒:+pick.toFixed(1),見到主角秒:first(r=>r.主角),見到地面秒:first(r=>r.地面),首次怪物圖齊秒:first(r=>!r.怪物圖未到),入場後全部圖片到齊秒:all,過程:rows.filter((r,i)=>i%3===0).slice(0,14)};console.log(JSON.stringify({...o,過程:undefined}));console.table(o.過程.slice(0,8));save(`b4-slow-net-${o.版本}-${mbps}m.json`,o);process.exit(0)
})().catch(e=>{console.error(String(e).slice(0,400));process.exit(1)})
