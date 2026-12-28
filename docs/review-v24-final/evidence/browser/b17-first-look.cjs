'use strict'
// 慢網絡首次入場：選角畫面關閉之後，要等幾耐先見到自己的角色及身邊的怪物。頁面載入後立即按掣，是最壞情況。
// 用法：MOON_ROOT=<遊戲目錄> node b17-first-look.cjs <Mbps> <職業 0-2>
const {serve}=require('./web.cjs'),{save,ROOT}=require('../lib.cjs'),mbps=+(process.argv[2]||3),job=+(process.argv[3]||0)
;(async()=>{
 const {chromium}=require('playwright'),app=await serve(ROOT),b=await chromium.launch(),ctx=await b.newContext({viewport:{width:393,height:659},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await ctx.newPage(),c=await ctx.newCDPSession(p)
 await c.send('Network.enable');await c.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:mbps*125000,uploadThroughput:mbps*40000})
 await p.goto(app.url,{waitUntil:'commit'});await p.waitForFunction(()=>{try{return ready&&menu==='classes'}catch{return false}},null,{timeout:90000})
 await p.evaluate(j=>{action('select:'+j);action('enterRole');G.auto=0;G.invul=1e9},job)
 const t0=Date.now(),bar=[];let closed=null,hero=null,mob=null
 while(Date.now()-t0<40000&&(closed==null||hero==null||mob==null)){
  const r=await p.evaluate(()=>{const near=G.mobs.filter(m=>!m.dead&&Math.abs(m.x-G.hero.x)<5&&Math.abs(m.y-G.hero.y)<7);return {open:menu==='classes',hero:!!art['form'+G.costume],mob:near.every(m=>art[m.sprite||'m'+m.id]),text:document.querySelector('#enterRole')?.textContent}})
  const s=(Date.now()-t0)/1000;if(r.open&&r.text&&bar.at(-1)!==r.text)bar.push(r.text);if(!r.open)closed??=s;if(r.hero)hero??=s;if(r.mob)mob??=s;await p.waitForTimeout(100)}
 const gap=v=>v==null?'四十秒內未到':Math.max(0,+(v-closed).toFixed(1)),out={職業:['戰士','法師','道士'][job],Mbps:mbps,按掣至選角畫面關閉秒:+closed.toFixed(1),關閉後等主角秒:gap(hero),關閉後等怪物圖秒:gap(mob),按鈕顯示:bar}
 console.log(JSON.stringify(out));save(`b17-first-look-${mbps}m-${job}.json`,out);process.exit(0)
})().catch(e=>{console.error(String(e).slice(0,400));process.exit(1)})
