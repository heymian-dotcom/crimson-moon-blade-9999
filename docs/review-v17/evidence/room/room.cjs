// Prototype: authoritative room reusing V17's Terrain and collision, binary snapshots, spatial hash, per-client area of interest.
const fs=require('fs'),{WebSocketServer}=require('ws'),R=require('path').join(__dirname,'../../../../')
const port=+process.argv[2],rooms=+process.argv[3],mobsPer=+process.argv[4]||46,HZ=20
const src=['lands','clans','field'].map(n=>fs.readFileSync(R+n+'.js','utf8')).join('\n')
const {Terrain,Realms}=new Function(src+'\nreturn {Terrain,Realms}')()
const worlds=Array.from({length:rooms},(_,i)=>{const L=new Terrain(2741,Realms[0],0,false,0);const w={L,p:new Map(),m:[],ev:[],id:1}
 for(let k=0;k<mobsPer;k++){const q=L.free[(k*97+i*13)%L.free.length];w.m.push({id:60000+k,x:q.x,y:q.y,hp:255,f:0,t:k%20,dirty:true})}return w})
let out=0,msgs=0,inp=0,busy=0,ticks=0,maxTick=0,seen=0,recips=0
const wss=new WebSocketServer({port,perMessageDeflate:false})
wss.on('connection',(ws,req)=>{const w=worlds[+new URL(req.url,'http://x').searchParams.get('r')%rooms]
 const c=w.L.start,p={id:w.id++,x:c.x+Math.random(),y:c.y+Math.random(),dx:0,dy:0,hp:255,f:0,cd:0,atk:0,ws,known:new Map()}
 w.p.set(p.id,p);ws.on('message',b=>{inp++;p.dx=b.readInt8(0)/127;p.dy=b.readInt8(1)/127;p.atk=b[2]});ws.on('close',()=>w.p.delete(p.id))})
const key=(x,y)=>(x>>2)*1000+(y>>2)
function tick(w){
 const dt=1/HZ,L=w.L,grid=new Map(),all=[...w.p.values(),...w.m]
 for(const p of w.p.values()){const l=Math.hypot(p.dx,p.dy);if(l>.1){const s=3.55*dt/l,x=p.x+p.dx*s,y=p.y+p.dy*s;if(L.pass(x,y)){p.x=x;p.y=y}else if(L.pass(x,p.y))p.x=x;else if(L.pass(p.x,y))p.y=y}p.f=l>.1?1:0;p.cd-=dt}
 for(const m of w.m)if(--m.t<=0){m.t=20;m.vx=(Math.random()-.5)*2;m.vy=(Math.random()-.5)*2}else{const x=m.x+(m.vx||0)*dt,y=m.y+(m.vy||0)*dt;if(L.pass(x,y)){m.x=x;m.y=y}}
 for(const e of all){const k=key(e.x,e.y);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(e)}
 const near=(p,r)=>{const o=[];for(let x=(p.x-r)>>2;x<=(p.x+r)>>2;x++)for(let y=(p.y-r)>>2;y<=(p.y+r)>>2;y++){const a=grid.get(x*1000+y);if(a)for(const e of a)if(e!==p&&Math.hypot(e.x-p.x,e.y-p.y)<=r)o.push(e)}return o}
 w.ev.length=0
 for(const p of w.p.values())if(p.atk&&p.cd<=0){p.cd=p.atk===2?4.4:.46;p.f|=2;let n=0;for(const e of near(p,p.atk===2?5.6:2.5)){if(!L.clear(p,e)||n++>7)continue;e.hp-=3;if(e.hp<=0)e.hp=255;w.ev.push({x:e.x,y:e.y,id:e.id,d:9999})}}
 for(const p of w.p.values()){
  if(p.ws.readyState!==1)continue
  const vis=[];for(const e of near(p,13))if(Math.abs(e.x-p.x)<7&&Math.abs(e.y-p.y)<11)vis.push(e)
  vis.push(p);seen+=vis.length;recips++
  const buf=Buffer.allocUnsafe(4+vis.length*8+w.ev.length*7);let o=2,n=0
  for(const e of vis){const s=((e.x*64)|0)*4194304+((e.y*64)|0)*64+e.f*8+(e.hp>>5);if(p.known.get(e.id)===s)continue;p.known.set(e.id,s);buf.writeUInt16LE(e.id,o);buf.writeUInt16LE(e.x*64|0,o+2);buf.writeUInt16LE(e.y*64|0,o+4);buf[o+6]=e.f;buf[o+7]=e.hp;o+=8;n++}
  buf.writeUInt16LE(n,0)
  for(const v of w.ev)if(Math.abs(v.x-p.x)<7&&Math.abs(v.y-p.y)<11){buf.writeUInt16LE(v.id,o);buf.writeUInt32LE(v.d,o+2);buf[o+6]=1;o+=7}
  out+=o+6;msgs++;p.ws.send(buf.subarray(0,o))
 }
}
setInterval(()=>{const s=process.hrtime.bigint();for(const w of worlds)if(w.p.size)tick(w);const ms=Number(process.hrtime.bigint()-s)/1e6;busy+=ms;ticks++;maxTick=Math.max(maxTick,ms)},1000/HZ)
let base=null
process.on('message',m=>{if(m==='start'){out=msgs=inp=busy=ticks=maxTick=seen=recips=0;base={cpu:process.cpuUsage(),t:Date.now()}}
 if(m==='stop'){const u=process.cpuUsage(base.cpu),t=(Date.now()-base.t)/1000;let n=0;for(const w of worlds)n+=w.p.size
  process.send({n,cpu:+((u.user+u.system)/1e4/t).toFixed(1),tick:+(busy/ticks).toFixed(2),max:+maxTick.toFixed(1),hz:+(ticks/t).toFixed(1),kbs:+(out/1024/t/n).toFixed(2),up:+(inp/t/n).toFixed(1),vis:+(seen/recips).toFixed(0),rss:Math.round(process.memoryUsage().rss/1048576)})}})
wss.on('listening',()=>process.send('up'))
