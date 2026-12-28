// In-memory, local-only bots. No production address, account or save.
import {host} from '../../server/start.mjs'
import {WebSocket} from 'ws'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const count=Number(process.argv[2]||40),seconds=Number(process.argv[3]||30)
if(!Number.isInteger(count)||count>100||count<1||!Number.isFinite(seconds)||seconds<5)throw Error('room.mjs 40 30')
const code=randomUUID(),app=host({code}),origin=await app.ready
let joins=0,frames=0,bytes=0,rejoined=0,started=Date.now()
const bots=Array.from({length:count},(_,i)=>({name:'測試俠'+i,job:i%3,seq:0}))
function connect(b){
 const s=b.ws=new WebSocket(origin.replace('http','ws')+'/world',{origin})
 s.on('error',()=>{})
 s.on('open',()=>s.send(JSON.stringify({kind:'login',code,name:b.name,job:b.job,token:b.token})))
 s.on('message',raw=>{
  bytes+=raw.length
  const a=JSON.parse(raw)
  if(a.kind==='welcome'){
   if(b.token){assert.equal(a.id,b.id);rejoined++}
   joins++;b.id=a.id;b.token=a.token
  }
  if(a.kind==='frame'){frames++;b.frames=(b.frames||0)+1}
 })
}
bots.forEach(connect)
const timer=setInterval(()=>{
 const t=(Date.now()-started)/1000
 for(const [i,b] of bots.entries())if(b.ws.readyState===1){
  const angle=t*.35+i*.018
  b.ws.send(JSON.stringify({kind:'move',x:Math.cos(angle),y:Math.sin(angle),seq:++b.seq}))
  b.ws.send(JSON.stringify({kind:'attack',skill:i%2===1}))
 }
},200)
setTimeout(()=>{for(const b of bots.slice(0,Math.ceil(count/4))){b.ws.terminate();setTimeout(()=>connect(b),300)}},seconds*500)
await new Promise(r=>setTimeout(r,seconds*1000))
clearInterval(timer)
const result={count,seconds,joins,rejoined,frames,bytes,minFrames:Math.min(...bots.map(b=>b.frames||0)),ticks:app.world.tickNo,online:app.world.users.size,heroes:app.db.status().heroes}
console.log(result)
await app.stop()
assert.equal(result.online,count);assert.equal(result.heroes,count);assert.equal(rejoined,Math.ceil(count/4));assert(result.minFrames>0)
