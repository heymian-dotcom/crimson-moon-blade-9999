'use strict'
// 首次下載量：由空白瀏覽器開始，量到選角畫面、按下進入江湖、第一隻怪倒下、入場 15 秒為止；並列出開戰時仍未載入的主要圖片。
// 用法：[WEBKIT=1] node b3-first-load.cjs [版本目錄] [限速 Mbps]（限速只適用 Chromium）
const {serve,SHOTS}=require('./web.cjs'),{ROOT,save}=require('../lib.cjs'),path=require('path'),zlib=require('zlib')
const root=process.argv[2]||ROOT,mbps=+(process.argv[3]||0),wk=!!process.env.WEBKIT
;(async()=>{
 const pw=require('playwright'),app=await serve(root),b=await(wk?pw.webkit.launch():pw.chromium.launch()),out={版本:path.basename(root),引擎:wk?'WebKit':'Chromium',限速:mbps?mbps+' Mbps／60 ms':'無'},per={}
 for(const job of [0,1,2]){
  const ctx=await b.newContext({viewport:{width:393,height:659},deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message))
  if(mbps&&!wk){const c=await ctx.newCDPSession(p);await c.send('Network.enable');await c.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:mbps*125000,uploadThroughput:375000})}
  let raw=0,gz=0,n=0,miss=[];const pend=[],files=[];p.on('response',r=>pend.push((async()=>{try{const x=await r.body(),u=new URL(r.url()).pathname;n++;raw+=x.length;const text=/\.(js|css|html|mjs)$|\/$/.test(u);gz+=text?zlib.gzipSync(x).length:x.length;files.push([u,x.length]);if(r.status()>=400)miss.push(u)}catch{}})()))
  const snap=async()=>{await Promise.all(pend.splice(0));return {請求:n,KB:Math.round(raw/1024),壓縮後KB:Math.round(gz/1024),秒:+((Date.now()-t0)/1000).toFixed(1)}}
  const t0=Date.now();await p.goto(app.url);await p.waitForFunction(()=>{try{return ready&&menu==='classes'}catch{return false}},null,{timeout:60000});await p.waitForTimeout(600);const r={選角畫面:await snap()}
  await p.evaluate(j=>{action('select:'+j);action('enterRole');G.auto=0},job)
  // 入場當刻：場上已出現但未載入的圖
  const holes=()=>p.evaluate(()=>{const bad=new Set();for(const m of G.mobs){if(Math.hypot(m.x-G.hero.x,m.y-G.hero.y)>7)continue;const k='m'+m.id;const a=art[k]??art['a/m'+m.id];if(a&&!a.naturalWidth)bad.add(k)}for(const k in art)if(art[k]&&!art[k].naturalWidth&&art[k].complete===false)bad.add(k);return [...bad].slice(0,40)})
  r.入場時未載入=(await holes()).length
  await p.evaluate(()=>{window.__k=S.k;window.__iv=setInterval(()=>{const m=G.nearest(G.mobs,G.hero,m=>!m.dead);if(m){G.tap(m,m);G.manualSkill(0);G.manualSkill(2)}},120)})
  await p.waitForFunction(()=>S.k>window.__k,null,{timeout:60000});r.第一隻怪倒下=await snap();r.倒下時未載入=(await holes()).length
  await p.waitForTimeout(12000);r.入場十五秒=await snap();r.十五秒時未載入=(await holes()).length;r.錯誤=errs.length;r.欠缺檔案=miss
  if(job===0){await p.screenshot({path:path.join(SHOTS,'first-15s.jpg')});out.最大檔案=files.sort((a,c)=>c[1]-a[1]).slice(0,8).map(f=>f[0]+' '+Math.round(f[1]/1024)+' KB')}
  per[['戰士','法師','道士'][job]]=r;await ctx.close()
 }
 out.職業=per;console.log(JSON.stringify(out,null,1));save(`b3-first-load-${path.basename(root)}-${wk?'webkit':'chromium'}${mbps?'-'+mbps+'mbps':''}.json`,out);await b.close();process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
