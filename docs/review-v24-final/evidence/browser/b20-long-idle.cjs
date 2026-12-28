'use strict'
// 真瀏覽器長時間掛機：全自動打怪，按真實時間逐分鐘記錄記憶體、頁面節點、圖片、幀率及擊殺。
// 目的：開住掛一晚，會不會愈來愈慢、愈食愈多記憶體。只限 Chromium（要用除錯協定讀記憶體）。
// 用法：[TAG=v180] node b20-long-idle.cjs [版本目錄] [分鐘] [職業]
const {open,character}=require('./web.cjs'),{save,ROOT}=require('../lib.cjs'),root=process.argv[2]||ROOT,minutes=+(process.argv[3]||60),job=+(process.argv[4]||0),tag=process.env.TAG||'v24'
;(async()=>{
 const t=await open({root,size:'i15',save:character({job,level:30,n:3,grade:3,power:120})}),{page,cdp,errors}=t,rows=[]
 await cdp.send('Performance.enable')
 await page.evaluate(()=>{if(menu)close();toggleAuto(1);window.__f=0;const d=P.draw.bind(P);P.draw=(...a)=>{__f++;return d(...a)}})
 const t0=Date.now();let k0=null
 const sample=async m=>{
  const f0=await page.evaluate(()=>[__f,performance.now()]);await page.waitForTimeout(5000);const f1=await page.evaluate(()=>[__f,performance.now()])
  await cdp.send('HeapProfiler.collectGarbage');const x=(await cdp.send('Performance.getMetrics')).metrics,v=n=>x.find(y=>y.name===n).value
  const g=await page.evaluate(()=>{let b=0,n=0;for(const k in art){const a=art[k];if(a?.naturalWidth){b+=a.naturalWidth*a.naturalHeight*4;n++}}let store=0;for(const k of Object.keys(localStorage))store+=localStorage[k].length;return {n,mb:b/1048576,k:S.k,lv:S.level,map:S.n,menu,auto:G.auto,fx:P.fx.length,feed:feed.length,store,mobs:G.mobs.length,stats:JSON.stringify(S).length}})
  k0??=g.k;rows.push({分鐘:m,幀率:+((f1[0]-f0[0])*1000/(f1[1]-f0[1])).toFixed(1),程式記憶體MB:+(v('JSHeapUsedSize')/1048576).toFixed(2),頁面節點:v('Nodes'),監聽器:v('JSEventListeners'),圖片數:g.n,解碼後圖片MB:Math.round(g.mb),擊殺:g.k-k0,等級:g.lv,地圖:g.map,選單:g.menu,掛機模式:g.auto,特效數:g.fx,怪物數:g.mobs,存檔字元:g.stats,本機儲存字元:g.store,錯誤:errors.length})
  save(`b20-long-idle-${tag}-${job}.json`,{版本:tag,職業:['戰士','法師','道士'][job],預定分鐘:minutes,紀錄:rows,錯誤:errors.slice(0,5)});console.log(JSON.stringify(rows.at(-1)))
 }
 await page.waitForTimeout(20000);await sample(0)
 for(let m=1;m<=minutes;m++){const left=t0+m*60000-Date.now();if(left>0)await page.waitForTimeout(left);if(m<=5||m%5===0)await sample(m)}
 await t.close();process.exit(0)
})().catch(e=>{console.error(String(e.stack||e).slice(0,600));process.exit(1)})
