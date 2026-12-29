'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const now=Date.UTC(2026,11,28,1,5)
for(const job of [0,1,2])test('sealed chapters keep farming for five minutes, job '+job,()=>{
 const E=load({seed:3,now})
 const s={...E.saveBase(),chosen:true,job,level:40,time:now,n:4}
 for(let n=0;n<36;n++)s.quests['f'+n]={...E.newQuest(),step:6,...(n%6===5?{}:{wins:1,done:true,count:1})}
 s.forge=Array(6).fill(40)
 s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:slot%3,grade:4,rank:40,power:520,mod:slot}))
 const g=new E.Adventure(s)
 E.startJourney(g.s)
 assert.ok(E.waitingKings(g.s).some(q=>E.canSweepGate(g.kit,q)))
 let enters=0
 g.emit=k=>{if(k==='enter')enters++}
 g.auto=2
 g.waitForGear=true
 g.rerate()
 assert.equal(g.auto,2)
 g.auto=1 // idle.js resumes progression when waiting for gear
 const start=g.s.k
 for(let t=0;t<6000;t++)g.update(.05)
 assert.ok(enters<=20&&g.s.k-start>=150,JSON.stringify({enters,kills:g.s.k-start}))
})

test('holding attack and farming keep the same cadence across refresh rates',()=>{
 for(const job of [0,1,2])for(const fps of [30,60,120]){
  const counts=[0,2].map(auto=>{
   const g=hero(load({seed:77,now}),{job})
   g.mobs=[]
   const m=g.spawn({x:g.hero.x+1,y:g.hero.y},1)
   m.life=m.max=1e12;m.alert=9
   g.monster=()=>{};g.s.autoSkills=[true,false,false,false,false];g.s.autoArt=false
   let hits=0,last=-1
   g.emit=k=>{if(['cut','fireball','charm'].includes(k)&&g.clock-last>.1){hits++;last=g.clock}}
   if(auto)g.auto=auto
   else{g.press=true;g.target=m}
   for(let t=0;t<fps*60;t++){m.x=g.hero.x+1;m.y=g.hero.y;g.frameStep(1/fps)}
   return hits
  })
  assert.ok(counts[0]>=[129,117,125][job]&&Math.abs(counts[1]-counts[0])<=1,JSON.stringify({job,fps,counts}))
 }
})

test('lethal basic strike moves a corpse once without extra rewards',()=>{
 const g=hero(load({seed:8,now}))
 g.mobs=[];g.land.pass=()=>true;g.land.clear=()=>true
 const m=g.spawn({x:g.hero.x+1,y:g.hero.y},1)
 m.life=1;m.elite=false;g.target=m
 const x=m.x,k=g.s.k
 g.manualSkill(0)
 assert.ok(m.dead);assert.equal(g.s.k,k+1)
 const snapshot=()=>[g.s.k,g.s.xp,g.pickups.length,g.s.drops]
 const before=snapshot()
 for(let i=0;i<7;i++){g.slide(.05);g.hit(m,99,true)}
 assert.ok(m.x-x>=.9,'displacement '+(m.x-x))
 assert.deepEqual(snapshot(),before)
 for(const flag of ['boss','player']){
  const b={...m,[flag]:true,broken:100}
  g.mobs.push(b);g.impulse(b,0,10,100);g.slide(.05)
  assert.equal(b.x,m.x)
 }
})

test('duels disable passive healing and count each opponent once per HK day',()=>{
 let time=now
 const E=load({now:()=>time}),g=new E.Adventure({...E.saveBase(),chosen:true}),f=g.social
 const [a,b]=f.list.filter(v=>f.eligible(v))
 function win(v){
  v.dead=0
  assert.ok(f.startPK(v))
  const {drops,gold}=g.s
  g.hp=g.max*.7
  const hp=g.hp
  g.update(.05)
  assert.equal(g.hp,hp)
  f.finishPK(true)
  return [g.s.drops-drops,g.s.gold-gold]
 }
 assert.equal(win(a)[0],1)
 assert.deepEqual(win(a),[0,0])
 assert.deepEqual(win(b),[0,800])
 time+=86400000
 assert.equal(win(a)[0],1)
})
