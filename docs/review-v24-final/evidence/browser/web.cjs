'use strict'
// 瀏覽器測試共用工具：自己開一個只聽 127.0.0.1 的靜態伺服器，載入虛構存檔。WEBKIT=1 用 WebKit，否則用 Chromium。
// WebKit 是桌面 Linux 的引擎，不等於真機 iPhone Safari。
const http=require('http'),fs=require('fs'),path=require('path')
const {ROOT,load,hero}=require('../lib.cjs')
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4','.webm':'video/webm','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'}
const sizes={se:[375,667],i15:[393,659],max:[430,739],se_land:[667,375],i15_land:[852,393],max_land:[932,430]}
function serve(root=ROOT){return new Promise(ok=>{
 const app=http.createServer((q,r)=>{
  let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html'
  const f=path.join(root,path.normalize(p));if(!f.startsWith(root+'/')||f.includes('/.git')){r.writeHead(403);r.end();return}
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)})
 }).listen(0,'127.0.0.1',()=>ok({url:'http://127.0.0.1:'+app.address().port+'/',close:()=>app.close(),app}))
})}
async function open({root,size='i15',save=null,dsf=1,throttle=0,job=0,choose=true,hash='',record=null}={}){
 const pw=require('playwright'),wk=!!process.env.WEBKIT,app=await serve(root)
 const browser=await (wk?pw.webkit.launch():pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}))
 const [width,height]=sizes[size]||size
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dsf,isMobile:true,hasTouch:true})
 if(save)await ctx.addInitScript(s=>{try{if(!localStorage.getItem('crimson-six-v2'))localStorage.setItem('crimson-six-v2',s)}catch{}},typeof save==='string'?save:JSON.stringify(save))
 const page=await ctx.newPage(),errors=[],missing=[]
 page.on('pageerror',e=>errors.push(String(e.stack||e).slice(0,400)))
 page.on('response',r=>{if(r.status()>=400)missing.push(r.url().replace(app.url,''))})
 if(record)record(page)
 const cdp=wk?null:await ctx.newCDPSession(page)
 await page.goto(app.url+hash,{waitUntil:'load'})
 await page.waitForFunction(()=>{try{return ready===true}catch{return false}},null,{timeout:30000})
 if(!save&&choose)await page.evaluate(j=>{action('select:'+j);action('enterRole')},job)
 if(throttle&&cdp)await cdp.send('Emulation.setCPUThrottlingRate',{rate:throttle})
 return {browser,ctx,page,cdp,errors,missing,width,height,url:app.url,close:async()=>{await browser.close();app.close()}}
}
// 用遊戲引擎建立可供瀏覽器載入的虛構角色
function character(opts={},tweak=null){
 const E=load({seed:opts.seed||5}),g=hero(E,opts);g.s.time=Date.now();g.s.muted=true
 if(opts.artifacts){g.s.journey.artifacts??={};for(const [n,k] of Object.entries(opts.artifacts))g.s.journey.artifacts[n]=k}
 if(opts.bound)g.s.journey.bound=opts.bound
 if(tweak)tweak(g.s,E,g)
 g.s.away=undefined;delete g.s.away
 return g.s
}
// 截圖位置。設定 MOON_SHOTS 就寫到指定資料夾，不會蓋過覆核當日的截圖。
const SHOTS=process.env.MOON_SHOTS||path.join(__dirname,'../shots');fs.mkdirSync(SHOTS,{recursive:true})
module.exports={serve,open,character,sizes,SHOTS}
