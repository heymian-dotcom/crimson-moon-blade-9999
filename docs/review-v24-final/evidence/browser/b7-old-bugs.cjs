'use strict'
// 舊 Bug 的瀏覽器重驗：17 亮屏、18 圖片記憶體、19 錯誤回報、22 圖片版本、23 離線計算中途出錯。
// 用法：node b7-old-bugs.cjs <wake|worker|memory> [版本目錄]
const {open,character}=require('./web.cjs'),{save,ROOT}=require('../lib.cjs'),path=require('path'),part=process.argv[2],root=process.argv[3]||ROOT,name=path.basename(root)
;(async()=>{
 if(part==='wake'){
  const t=await open({root,save:character({level:30,n:5})}),{page}=t,out={}
  await page.evaluate(()=>{window.__w={req:0,rel:0};let cur=null;Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{__w.req++;cur={release:async()=>{__w.rel++;cur?.onrelease?.();cur=null},addEventListener(){}};return cur}},configurable:true});window.__auto=()=>{cur?.onrelease?.();cur=null;__w.rel++};let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true});window.__hide=v=>{hid=v;if(v)__auto();document.dispatchEvent(new Event('visibilitychange'))}})
  await page.evaluate(()=>{if(menu)close();toggleAuto(1)});await page.waitForTimeout(600);out.開始掛機後有沒有申請亮屏=(await page.evaluate(()=>__w.req))>0
  await page.evaluate(()=>{action('journey');action('wake')});await page.waitForTimeout(200);out.手動開啟後申請次數=await page.evaluate(()=>__w.req)
  await page.evaluate(()=>{if(menu)close();toggleAuto(1);__hide(true)});await page.waitForTimeout(200);await page.evaluate(()=>{__hide(false)});await page.waitForTimeout(600);out.切走再返回後有沒有重新申請=(await page.evaluate(()=>__w.req))>1
  // BUG-19：注入一次例外，看玩家及擁有者能否得知
  out.錯誤紀錄位置=await page.evaluate(()=>{const old=P.draw;P.draw=()=>{P.draw=old;throw Error('測試例外')};return new Promise(r=>setTimeout(()=>r({本機紀錄:typeof Rescue==='undefined'?0:Rescue.log.length,統計預設:S.journey?.diag?'開':'關',有沒有上傳程式:/fetch\([^)]*(error|report|diag)/i.test(document.documentElement.innerHTML)}),500))})
  // BUG-22：圖片網址有沒有版本參數
  const urls=[];page.on('request',r=>{if(/\.webp/.test(r.url()))urls.push(r.url())});await page.evaluate(()=>{G.enter(12);return preload()});out.圖片請求=urls.length;out.帶版本參數=urls.filter(u=>/\?v=/.test(u)).length;out.樣式及標籤內無版本圖片=await page.evaluate(async()=>{const seen=new Set();for(const s of document.styleSheets){try{for(const m of [...s.cssRules].map(r=>r.cssText).join('\n').matchAll(/url\("?([^")]+\.(?:webp|png))"?\)/g))seen.add(m[1])}catch{}}return [...seen].filter(u=>!/\?v=/.test(u)).length+'／'+seen.size})
  out.頁面錯誤=t.errors;console.log(JSON.stringify(out,null,1));save('b7-wake.json',out);process.exit(0)
 }
 if(part==='worker'){ // BUG-23：Worker 算到一半出錯，後備流程應只補餘下部分
  const s=character({level:30,n:5,grade:3,power:120}),out={};const run=async mode=>{const t=await open({root,save:{...s,away:undefined}}),{page}=t
   await page.evaluate(mode=>{const Real=Worker;window.Worker=class{constructor(u){this.r=new Real(u);let n=0,dead=false;this.r.onmessage=e=>{if(dead)return;n++;if(mode==='半途出錯'&&e.data.percent>=50&&!e.data.done){this.onmessage?.(e);dead=true;this.r.terminate();setTimeout(()=>this.onerror?.(new Event('error')),0);return}this.onmessage?.(e)};this.r.onerror=e=>this.onerror?.(e)}postMessage(m){this.r.postMessage(m)}terminate(){this.r.terminate()}}
    if(menu)close();toggleAuto(2);S.k=0;S.gold=0},mode)
   const r=await page.evaluate(async()=>{let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true});hid=true;document.dispatchEvent(new Event('visibilitychange'));S.away.time-=3600*1000;hid=false;document.dispatchEvent(new Event('visibilitychange'));const s0=S.seconds,k0=S.k;action('settle');const t0=Date.now();while(menu!=='reward'&&Date.now()-t0<50000)await new Promise(r=>setTimeout(r,100));return {畫面:menu,計算遊戲秒數:Math.round(S.seconds-s0),擊殺:S.k-k0}});await t.close();return r}
  out.正常=await run('正常');out.半途出錯=await run('半途出錯');console.log(JSON.stringify(out,null,1));save('b7-worker.json',out);process.exit(0)
 }
 if(part==='memory'){
  const t=await open({root,save:character({level:120,n:0,grade:5,power:700})}),{page,cdp}=t,rows=[]
  await cdp.send('Performance.enable');const size=async label=>{const a=await page.evaluate(()=>{let b=0,n=0;for(const k in art){const a=art[k];if(a?.naturalWidth){b+=a.naturalWidth*a.naturalHeight*4;n++}}return {n,mb:Math.round(b/1048576)}});await cdp.send('HeapProfiler.collectGarbage');const m=(await cdp.send('Performance.getMetrics')).metrics,h=m.find(x=>x.name==='JSHeapUsedSize').value,d=m.find(x=>x.name==='Nodes').value;rows.push({階段:label,圖片數:a.n,解碼後MB:a.mb,程式記憶體MB:+(h/1048576).toFixed(1),頁面節點:d})}
  await page.evaluate(()=>{if(menu)close();G.invul=1e9;for(let n=0;n<36;n++)for(const p of 'fd')S.quests[p+n]={...newQuest(),wins:1,done:true,step:p==='f'?6:8,count:1}});await page.waitForTimeout(1500);await size('開局第 1 圖')
  for(const n of [6,12,18,24,30]){await page.evaluate(async n=>{G.enter(n);await preload()},n)}await size('行晒六境')
  for(const j of [1,2,0]){await page.evaluate(async j=>{G.changeJob(j);await preload()},j)}await size('再轉齊三職業')
  await page.evaluate(async()=>{for(let i=0;i<30;i++){G.enter(i*7%36);await preload()}});await size('再換 30 次地圖');await page.evaluate(()=>toggleAuto(1));await page.waitForTimeout(9000);await size('再自動掛機 9 秒')
  console.table(rows);save(`b7-memory-${name}.json`,rows);process.exit(0)
 }
})().catch(e=>{console.error(String(e.stack||e).slice(0,600));process.exit(1)})
