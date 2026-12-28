import test from 'node:test'
import assert from 'node:assert/strict'
import {WebSocket} from 'ws'
import {host} from '../../server/start.mjs'
export async function enter(origin,login){
 const ws=new WebSocket(origin.replace('http','ws')+'/world',{origin})
 const msgs=[]
 const send=x=>ws.send(JSON.stringify(x))
 const ready=new Promise((resolve,reject)=>{
  ws.on('open',()=>send({kind:'login',code:'local-test',job:0,...login}))
  ws.on('message',raw=>{
   const m=JSON.parse(raw);msgs.push(m)
   if(m.kind==='welcome'||m.kind==='denied')resolve(m)
  });ws.on('error',reject)
 })
 return {ws,send,msgs,...await ready}
}
const pause=ms=>new Promise(r=>setTimeout(r,ms))
test('40 real sockets share one battle, chat, guest reconnect and delete',{timeout:30000},async t=>{
 const srv=host({code:'local-test',live:false}),origin=await srv.ready
 t.after(()=>srv.stop())
 const denied=await enter(origin,{code:'wrong',name:'玩家甲'});assert.equal(denied.kind,'denied')
 const clients=await Promise.all(Array.from({length:40},(_,i)=>enter(origin,{name:'玩家'+i})))
 const w=srv.world
 assert.equal(w.users.size,40)
 for(const c of clients)c.send({kind:'move',x:1,y:0,seq:1})
 clients[1].send({kind:'chat',text:'一起打王'})
 await pause(80)
 for(let i=0;i<6;i++)w.tick(w.time+50)
 for(const c of clients)c.send({kind:'attack'})
 await pause(80)
 w.tick(w.time+50);w.tick(w.time+50)
 await pause(80)
 const frames=clients.map(c=>c.msgs.filter(e=>e.kind==='frame').at(-1))
 assert(frames.every(f=>f.players.length===40&&f.players[0].x>5))
 assert(frames.every(f=>JSON.stringify(f.mobs)===JSON.stringify(frames[0].mobs)))
 assert(frames[0].mobs.length<w.areas[0].monsters.length)
 assert(clients[0].msgs.some(m=>m.text==='一起打王'))
 const c=clients[0];c.ws.terminate();await pause(60)
 w.tick(w.time+30000)
 const restored=await enter(origin,{token:c.token});assert.equal(restored.id,c.id)
 assert(w.users.get(c.id).x>5)
 restored.send({kind:'delete',confirm:'玩家0'});await pause(60)
 assert.equal(srv.db.one('SELECT * FROM heroes WHERE id=?',c.id),undefined)
})
test('server time caps offline income and late guard can cancel queued damage',async t=>{
 const srv=host({live:false}),w=srv.world;await srv.ready;t.after(()=>srv.stop())
 const msgs=[],connect=data=>w.login(data,a=>msgs.push(a),()=>{})
 let p=connect({name:'離線玩家',job:1})
 const token=msgs[0].token
 w.leave(p);w.tick(w.time+86400000);p=connect({token})
 assert.equal(p.coins,480)
 p.pending.push({due:w.time+150,d:250});w.command(p,{kind:'guard'});w.tick(w.time+200);assert.equal(p.hp,500)
})
