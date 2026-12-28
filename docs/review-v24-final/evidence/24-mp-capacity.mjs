// 容量測試：伺服器獨立一個程序，機械人在另外兩個程序，經本機網絡連線。量度每步計算時間、延遲、處理器用量。
// 這是 4 核雲端測試機、零網絡延遲、機械人只會走圈及攻擊；不等於真人負載，也不等於公網。
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {fork} from 'node:child_process'
import {put} from './out.mjs'
const ROOT=process.env.MOON_ROOT,self=new URL(import.meta.url).pathname,[,,role,A,B,C]=process.argv
if(role==='server'){
 const {host}=await import(pathToFileURL(ROOT+'/server/start.mjs')),app=host({code:'c'}),origin=await app.ready,w=app.world,times=[],lags=[];let last=0
 const tick=w.tick.bind(w);w.tick=now=>{const t=performance.now();if(last)lags.push(t-last-50);last=t;tick(now);times.push(performance.now()-t)}
 process.send({origin});let cpu,at
 process.on('message',m=>{if(m==='start'){times.length=lags.length=0;cpu=process.cpuUsage();at=performance.now()}
  if(m==='stop'){const u=process.cpuUsage(cpu),q=(a,p)=>+[...a].sort((x,y)=>x-y)[Math.floor(a.length*p)].toFixed(1);process.send({在線:w.users.size,步數:times.length,'p50 毫秒':q(times,.5),'p95 毫秒':q(times,.95),'p99 毫秒':q(times,.99),'最長毫秒':q(times,.9999),'步與步遲到 p95':q(lags,.95),'處理器用量':Math.round((u.user+u.system)/10/(performance.now()-at))+'%','記憶體 MB':Math.round(process.memoryUsage().rss/1048576)});process.exit(0)}
  if(m.spread)for(const p of w.users.values())p.map=p.id%12})
}else if(role==='bots'){
 const {WebSocket}=createRequire(ROOT+'/package.json')('ws'),n=+C,bots=[];let bytes=0,frames=0
 await Promise.all(Array.from({length:n},(_,i)=>new Promise(r=>{const s=new WebSocket(A.replace('http','ws')+'/world',{origin:A});bots.push(s);s.on('error',()=>r());s.on('open',()=>s.send(JSON.stringify({kind:'login',code:'c',name:'容量'+B+'號'+i,job:i%3})));let first=true;s.on('message',m=>{bytes+=m.length;frames++;if(first){first=false;r()}})})))
 process.send('up');let seq=0;setInterval(()=>{seq++;bots.forEach((s,i)=>{if(s.readyState===1&&s.bufferedAmount<1e6){const a=seq*.07+i*.1;s.send(JSON.stringify({kind:'move',x:Math.cos(a),y:Math.sin(a),seq}));s.send(JSON.stringify({kind:'attack',skill:i%2===1}))}})},200)
 process.on('message',m=>{if(m==='start')bytes=frames=0;if(m==='stop'){process.send({bytes,frames});process.exit(0)}})
}else{
 const rows=[],wait=c=>new Promise(r=>c.once('message',r))
 for(const [count,spread] of [[100,0],[200,0],[300,0],[400,0],[400,1]]){
  const srv=fork(self,['server'],{env:process.env,silent:true}),{origin}=await wait(srv)
  const bots=[0,1].map(k=>fork(self,['bots',origin,k,count/2],{env:process.env,silent:true}));await Promise.all(bots.map(wait));if(spread)srv.send({spread:true})
  await new Promise(r=>setTimeout(r,1200));for(const c of [srv,...bots])c.send('start');const secs=8;await new Promise(r=>setTimeout(r,secs*1000))
  const got=Promise.all(bots.map(wait)),stat=wait(srv);for(const c of [srv,...bots])c.send('stop');const s=await stat,b=await got
  rows.push({人數:count,分佈:spread?'平均 12 圖':'同一張圖',...s,'每人 KB/秒':+(b.reduce((x,y)=>x+y.bytes,0)/count/secs/1024).toFixed(1),'每人每秒畫面':+(b.reduce((x,y)=>x+y.frames,0)/count/secs).toFixed(1),'伺服器上行 Mbps':Math.round(b.reduce((x,y)=>x+y.bytes,0)*8/secs/1e6)})
 }
 console.table(rows);put('24-mp-capacity.json',JSON.stringify(rows,null,1)+'\n');process.exit(0)
}
