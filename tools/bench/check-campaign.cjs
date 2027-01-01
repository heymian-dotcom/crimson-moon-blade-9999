'use strict'
// Read-only checks of every sampled frame and all crossing pairs. The first
// two crossings are peaceful arrival and the last two are after the coronation.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
function audit(log,events){
 const crosses=[],paid=new Set(),fallen=new Set()
 const finite=!!log[0]?.roster
 if(finite){
  const enlist=events.filter(e=>e.type==='muster')
  assert.deepEqual(enlist.map(e=>e.star),[1,2,3,4,5,6,7])
  assert.deepEqual(enlist.slice(3).map(e=>e.fielded),[160,300,500,1000])
  assert(log.some(a=>a.stars===4&&a.alive===160&&new Set(a.generals.map(m=>m[1])).size===8))
  assert(log.some(a=>a.stars===4&&a.counters>0))
 }
 assert.deepEqual(events.filter(e=>e.type==='stars').map(e=>e.stars),[1,2,3,4,5,6,7,0])
 for(const k of ['flag','emperor','crown'])assert.equal(events.filter(e=>e.type===k).length,1)
 for(const e of events)if(e.type==='loot'){assert(!paid.has(e.id),'double payment');paid.add(e.id)}
 assert(paid.has('jade-seal'))
 for(const gate of ['木門','皇城門'])assert.ok(events.some(e=>e.type==='break'&&e.name===gate),gate)
 if(!finite)assert(log.some(a=>a.stars===4&&a.alive===160&&a.counters>0))
 assert(log.some(a=>a.stars===7&&a.alive===1000))
 assert(events.some(e=>e.type==='burst'))
 for(const [i,v] of log.entries()){
  assert(!v.tide&&!v.menu&&!v.fail,'left main world')
  assert.equal(v.alive,new Set(v.pursuers).size,'pursuer count')
  if(finite){
   const {posted,lost,off,rest}=v.roster
   assert(v.same,'hero, camera or world replaced')
   assert.equal(v.alive+lost+off+rest,posted,'invalid population')
   assert(v.visible<=v.alive&&v.fighting<=v.alive)
   const ids=new Set(v.pursuers),prev=log[i-1]
   if(prev){
    assert(lost>=prev.roster.lost)
    if(posted!==prev.roster.posted){
     // At 30+ frames/s the player may draw a weapon in the frame between
     // the promotion and the subsequent 20 Hz muster. Require the matching
     // order, exactly once, in the frame in which the roll actually changed.
     const order=v.events.filter(e=>e.type==='muster'&&e.star===v.stars)
     assert.equal(order.length,1,'replenished without a promotion')
     assert.equal(order[0].posted,posted)
     assert(posted>prev.roster.posted)
    }
    if(v.stars>0)for(const id of prev.pursuers)if(!ids.has(id))fallen.add(id)
   }
   for(const id of ids)assert(!fallen.has(id),'dead soldier returned')
   assert.equal(new Set(v.generals.map(m=>m[1])).size,v.generals.length)
   for(const [uid] of v.generals)assert(ids.has(uid))
  }else if(v.stars===4&&v.generals){
   assert.equal(v.alive,160)
   assert.equal(new Set(v.generals.map(m=>m[1])).size,8)
   for(const [uid] of v.generals)assert(v.pursuers.includes(uid))
  }
  if(!i)continue
  const a=log[i-1],b=v
  assert.equal(a.player,b.player)
  assert(b.time>=a.time&&b.time<=a.time+.150001,'simulation gap')
  if(a.area===b.area)continue
  const before=new Set(a.pursuers),kept=b.pursuers.filter(x=>before.has(x)).length
  if(a.stars){
   assert(a.hp<a.max&&b.hp<b.max,'hp reset')
   assert(kept>0&&a.loot.length,'pursuers or unclaimed loot')
   assert(a.loot.some(o=>o[0]&&b.loot.some(v=>v[0]===o[0])),'loot discarded at boundary')
   if(a.invul!=null){
    const burst=b.events.find(e=>e.type==='burst')
    const expected=Math.max(0,a.invul-(b.time-a.time),burst ? .74-(b.time-burst.time) : 0)
    assert(Math.abs(b.invul-expected)<1e-7,'unexpected invulnerability')
   }
   assert(a.input[2]&&b.input[2]&&(a.input[0]||a.input[1]),'held controls')
   assert(a.cds.some(c=>c>0),'no cooldown on departure')
   for(const [n,c] of a.cds.entries())if(c>.16)assert(b.cds[n]>=c-(b.time-a.time)-1e-5,'cooldown reset')
   assert(b.stars>=a.stars)
  }
  crosses.push({frame:i,from:a.area,to:b.area,dt:b.time-a.time,kept,hp:[a.hp,b.hp],cd:[a.cds,b.cds],stars:[a.stars,b.stars],loot:[a.loot.length,b.loot.length]})
 }
 const end=log.at(-1)
 assert(end.seal&&end.crowned&&end.area==='赤沙市集')
 return {kills:end.kills,combo:end.best,sim:end.time,frames:log.length,counters:end.counters,paid:paid.size,crosses}
}
if(require.main===module)for(const i of process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2]){
 const dir=path.resolve(process.env.MOON_OUT||'../evidence','campaign-'+i)
 const log=require(dir+'/log.json'),events=require(dir+'/events.json')
 const inputs=require(dir+'/inputs.json')
 const result=audit(log,events)
 for(const [idx,a] of log.entries())if(a.events.some(e=>e.type==='burst')){
  assert(inputs.some(v=>v.k==='r'&&v.on&&v.f<=idx&&v.f>=idx-4),'burst without a button')
 }
 if(!process.env.OLDER_MOVIE){
  // The provincial roster must never filter a palace unit out of targeting or drawing.
  const atWar=log.filter(v=>v.palace?.length)
  assert.ok(atWar.length>0,'missing garrison')
  const ids=atWar[0].palace.map(v=>v[0])
  assert.equal(new Set(ids).size,24)
  assert.equal(atWar[0].palace.filter(v=>v[1]).length,4)
  let contact=0,inFrame=0
  const casualties=new Set(),onScreen=new Set()
  for(const a of atWar){
   const [x,y,u,v]=a.camera,[width,height]=a.size||[490,800]
   assert.deepEqual(a.palace.map(v=>v[0]),ids)
   for(const [uid,leader,life,targetable,here,X,Y,max,hit] of a.palace){
    assert(here&&(!life||targetable),'palace soldier hidden or invulnerable')
    if(!life)casualties.add(uid)
    if(life&&x+X*u>=0&&x+X*u<width&&y+Y*v>=0&&y+Y*v<height){inFrame++;onScreen.add(uid)}
    if(life<max||hit!=null)contact++
   }
  }
  assert(contact>0&&inFrame>0&&casualties.size>0,'no physical engagement')
  result.palace={guards:ids.length,leaders:4,seen:onScreen.size,observations:inFrame,fallen:casualties.size}
  const order=[['stars',1],['break','木門'],['cross','赤沙城郊'],['stars',2],['stars',3],['cross','赤沙市集'],['stars',4],['counter'],['burst'],['stars',5],['stars',6],['stars',7],['war'],['break','皇城門'],['flag'],['emperor'],['crown'],['loot','first-crown'],['cross','赤沙市集']]
  let pos=0
  for(const e of events){
   const [type,detail]=order[pos]||[]
   if(e.type===type&&(detail==null||detail===(e.stars??e.name??e.to??e.id)))pos++
  }
  assert.equal(pos,order.length,'missing action '+JSON.stringify(order[pos]))
  const crown=events.find(e=>e.type==='crown')
  assert(events.some(e=>e.type==='loot'&&e.id==='first-crown'&&e.time>=crown.time))
  assert(log.some(v=>v.stars===3&&v.position.x>0&&v.input[2]))
 }
 const idx=log.findIndex((v,i)=>i&&log[i-1].stars&&v.area!==log[i-1].area)
 const fail=(index,changes,pattern)=>{
  const test=log.slice();test[index]={...test[index],...changes}
  assert.throws(()=>audit(test,events),pattern)
 }
 fail(idx,{hp:log[idx].max},/hp reset/)
 fail(idx,{invul:1.6},/unexpected invulnerability/)
 fail(idx,{alive:99999},/pursuer count/)
 fail(idx,{tide:true},/left main world/)
 assert.throws(()=>audit(log,[...events,events.find(e=>e.type==='loot')]),/double payment/)
 console.log(JSON.stringify({job:i,...result,rejected:['heal','invulnerability','fake headcount','tide','double loot']}))
}
module.exports={audit}
