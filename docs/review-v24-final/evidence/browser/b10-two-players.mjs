// 多人版畫面：本機伺服器（記憶體資料庫）＋ 兩個互相獨立的瀏覽器 + 十二個機械人。只聽 127.0.0.1。
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url),pw=require('playwright'),WebSocket=createRequire(process.env.MOON_ROOT+'/package.json')('ws')
const {host}=await import(pathToFileURL(process.env.MOON_ROOT+'/server/start.mjs').href)
const dir=(process.env.MOON_SHOTS||new URL('../shots/',import.meta.url).pathname).replace(/\/?$/,'/'),app=host({code:'local-review'}),url=await app.ready,ws=url.replace('http','ws')+'/world',wait=ms=>new Promise(r=>setTimeout(r,ms)),bots=[]
for(let i=0;i<12;i++){const s=new WebSocket(ws,{origin:url});bots.push(s);await new Promise(r=>s.on('open',r));s.send(JSON.stringify({kind:'login',code:'local-review',name:'機兵'+String.fromCharCode(65+i),job:i%3}));let me=null,seq=0;s.on('message',b=>{const d=JSON.parse(b);if(d.you||d.id)me=d.you||me});setInterval(()=>{if(s.readyState===1){const a=Math.random()*6.28;s.send(JSON.stringify({kind:'move',x:Math.cos(a),y:Math.sin(a),seq:++seq}));s.send(JSON.stringify({kind:'attack',skill:Math.random()<.3?1:0}))}},400+i*20)}
const browsers=[],pages=[]
for(const [name,job,size] of [['甲',0,{width:393,height:659}],['乙',1,{width:393,height:659}]]){
 const b=await (process.env.WEBKIT?pw.webkit:pw.chromium).launch();browsers.push(b);const c=await b.newContext({viewport:size,deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e)));pages.push(p)
 await p.goto(url);if(!job)await p.screenshot({path:dir+'13-mp-login.jpg',type:'jpeg',quality:78});await p.fill('#code','local-review');await p.fill('#name','旅人'+name);await p.click(`[data-job="${job}"]`);await p.click('#join');await p.waitForSelector('#stage:not([hidden])',{timeout:8000})
}
await wait(1500);for(const p of pages)await p.click('#attack').catch(()=>{});await wait(600)
await pages[0].screenshot({path:dir+'13-mp-player-a.jpg',type:'jpeg',quality:78});await pages[1].screenshot({path:dir+'13-mp-player-b.jpg',type:'jpeg',quality:78})
await pages[0].click('#panel');await wait(400);await pages[0].screenshot({path:dir+'13-mp-panel.jpg',type:'jpeg',quality:78})
console.log(JSON.stringify({在線:app.world.users.size,頁面錯誤:pages.map(p=>p.errs)}));process.exit(0)
