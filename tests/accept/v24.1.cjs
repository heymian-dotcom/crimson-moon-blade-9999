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
 // Recreate the same starting save for staying on the map and resuming
 // auto-progression in the offline worker.
 for(const offline of [false,true]){
  const g=new E.Adventure(structuredClone(s))
  E.startJourney(g.s)
  assert.ok(E.waitingKings(g.s).some(q=>E.canSweepGate(g.kit,q)))
  let enters=0
  g.emit=k=>{if(k==='enter')enters++}
  g.auto=2
  g.waitForGear=true
  g.rerate()
  assert.equal(g.auto,2)
  assert.equal(g.idleMode,1)
  if(offline)g.auto=g.idleMode
  const start=g.s.k
  for(let t=0;t<6000;t++)g.update(.05)
  assert.ok(enters<=20&&g.s.k-start>=150,JSON.stringify({offline,enters,kills:g.s.k-start}))
 }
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

test('siege entry and daily rewards reflect difficulty and manual time',()=>{
 for(const d of [0,1,2])for(const manual of [true,false]){
  const g=hero(load({now}),{level:39}),f=g.social
  f.join(0)
  assert.equal(f.siege(d),false);assert.match(f.siegeLock,/40/)
  g.s.level=40;g.s.journey.chapter=0
  assert.equal(f.siege(d),false);assert.match(f.siegeLock,/第一章/)
  g.s.journey.chapter=1
  const loot=[]
  g.emit=(k,v)=>{if(k==='siegeResult')loot.push(v.prizes.map(p=>p.grade))}
  for(let i=0;i<5;i++){
   assert.ok(f.siege(d));f.war.seconds-=50;f.war.handy=manual?15:0;f.end(true)
  }
  const later=manual?[[],[4],[5]][d]:[]
  assert.deepEqual(loot,[(manual?[[4,4,4],[4,4,4,5],Array(6).fill(5)]:[[4],[4],[5,5,5]])[d],later,later,later,[]])
 }
})
test('a fresh character wins novice duels but needs tactics against the strongest rivals',()=>{
 for(const job of [0,1,2])for(const rank of [0,1,5]){
  const E=load({seed:100+job,now}),g=new E.Adventure({...E.saveBase(),chosen:true,job})
  E.startJourney(g.s)
  const f=g.social,v=f.list.find(v=>f.eligible(v)&&v.id%6===rank)
  assert.ok(f.startPK(v))
  for(let t=0;t<1800&&f.duel;t++){
   if(g.chasing!==v)g.tap(v,v)
   if(E.dist(v,g.hero)<(job?g.job.range-.2:2.25))for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100))g.manualSkill(i)
   if(g.hp<g.max*.5&&!g.cds[1])g.manualSkill(1)
   g.update(.05)
  }
  assert.ok(!f.duel)
  assert.equal(f.data.pk,rank===5?0:1,JSON.stringify({job,rank}))
 }
})

function delve(n=0){
 const E=load({now,seed:5}),g=hero(E,{n,level:120,chapter:2}),R=E.Realm,j=g.s.journey
 j.stones=0;j.artifacts={}
 function down(){
  assert.ok(R.delve(g))
  g.manualUntil=1e9;g.legend.life=1;g.legend.shieldUntil=0;g.hit(g.legend,1e9,true)
  assert.ok(j.depth.ready)
 }
 return {R,g,j,down}
}
test('delve closes on map change and cannot exit during a fight',()=>{
 const {R,g,j,down}=delve()
 down();R.delve(g)
 assert.equal(R.leave(g),false)
 g.enter(1)
 assert.ok(!j.depth);assert.equal(j.stones,0);assert.deepEqual(j.artifacts,{})
})
test('exit requires five continuous undamaged seconds at the marker',()=>{
 const {R,g,j,down}=delve()
 down();assert.ok(R.leave(g))
 const e=j.depth.exit
 assert.ok(Math.hypot(e.x-g.hero.x,e.y-g.hero.y)>=6)
 Object.assign(g.hero,{x:e.x,y:e.y})
 R.leaving(g,3);g.hp--;R.leaving(g,.05);assert.equal(e.left,5)
 R.leaving(g,2);g.hero.x+=3;R.leaving(g,.05);assert.equal(e.left,5)
 g.hero.x=e.x;R.leaving(g,4.99);assert.ok(j.depth);R.leaving(g,.02)
 assert.ok(!j.depth);assert.equal(j.stones,1)
})
test('delve limits payouts, uses progression and allows one interrupted floor retry',()=>{
 const {R,g,j,down}=delve()
 for(let i=1;i<=4;i++){
  down();down();assert.deepEqual(j.depth.loot,[])
  R.extract(g);assert.equal(j.stones,2*Math.min(i,3))
 }
 const b=delve(10)
 R.delve(g);b.R.delve(b.g)
 assert.ok(g.legend.max>=.75*b.g.legend.max)
 g.legend=null;assert.ok(R.delve(g));g.legend=null
 assert.equal(R.delve(g),false);assert.ok(!j.depth)
})
for(const kind of ['war','escort'])test('marked '+kind+' contracts have cooldown, payout and daily cap',()=>{
 const {g,R}=delve()
 g.social.join(0)
 for(let i=0;i<3;i++){
  assert.ok(R.contract(g,kind))
  const r=g.realm,count=r.contract.need,gold=g.s.gold
  R.finishContract(g,r,{})
  assert.equal(r.contract.need,count)
  for(let k=0;k<count;k++){
   const m=g.mobs.find(v=>v.contract&&!v.dead)
   assert.ok(m);m.dead=1;R.finishContract(g,r,m)
  }
  assert.ok(!r.contract)
  if(kind==='escort')assert.equal(g.s.gold-gold,40000+r.wealth*300)
  assert.equal(R.contract(g,kind),false)
  g.s.seconds+=600
 }
 assert.equal(R.contract(g,kind),false)
})

test('a future set survives file import byte for byte and loads sealed',async()=>{
 const E=load({now}),g=hero(E),a=E.HeroArchive
 g.s.equipped[0].set=40
 const raw=JSON.stringify(g.s,null,2)
 const restored=await a.unpack(await a.pack(raw))
 assert.equal(restored,raw)
 const item=new E.Adventure(JSON.parse(restored)).s.equipped[0]
 assert.equal(item.futureSet,40);assert.ok(item.lock)
 assert.match(E.gearTitle(item),/封存 #40/)
})

test('local scheduled backups are readable and only rotate timestamped files',async t=>{
 const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite')
 const {backups,Operations}=await import('../../server/ops.mjs')
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'moon-copy-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const source=path.join(dir,'world.db'),db=new Operations(source)
 t.after(()=>db.db.close())
 fs.writeFileSync(path.join(dir,'personal.db'),'keep')
 const stop=backups(source,dir,{every:600,keep:3})
 t.after(stop)
 await new Promise(r=>setTimeout(r,4000))
 const files=fs.readdirSync(dir).filter(f=>/^\d{13}\.db$/.test(f))
 assert.equal(files.length,3)
 for(const f of files){
  const copy=new DatabaseSync(path.join(dir,f),{readOnly:true})
  try{assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check,'ok')}finally{copy.close()}
 }
 assert.equal(fs.readFileSync(path.join(dir,'personal.db'),'utf8'),'keep')
})

for(const i of [1,4])test('field, hunt and crown share defensive window '+i,()=>{
 const max=i===1?.30:.24
 for(const lead of [max-.005,max+.01,max+.06]){
  const good=lead<max
  const E=load({now}),make=()=>new E.Adventure({...E.saveBase(),chosen:true})
  for(const hunt of [false,true]){
   const g=make()
   if(hunt)assert.ok(E.FieldHunt.start(g,true))
   const m=hunt?g.contest.boss:g.mobs[0]
   const events=[]
   g.emit=(k,z)=>{if(k==='fieldParry'||k==='edge'&&z.block)events.push(k)}
   g.manualSkill(i);g.clock+=lead
   if(!hunt)g.harm(50,m)
   else{
    const f=g.contest.skills
    f.impact(g.hero,{hits:new Set(),origin:m,power:.1})
   }
   assert.equal(events.length,Number(good))
  }
  // A projectile may touch before the defensive window expires and only
  // be resolved at the end of the 50 ms tick.
  const late=make()
  late.manualSkill(i)
  const contact=late.clock+lead
  late.clock=contact+.025
  late.harm(50,late.mobs[0],contact)
  assert.equal(late.counterUntil>late.clock,good)
  const f=new E.CrownBattle(make(),{region:0,rank:0},E.rng(111))
  f.chains[0]=['fire']
  for(let t=0;t<1000&&(!f.warning||f.left>lead);t++)f.tick(.005)
  const cue=f.cue
  f.cast(i)
  assert.equal(!!cue.perfect,good)
 }
})
test('dashing clear still grants a single real critical counter',()=>{
 for(let n=0;n<20;n++){
  const E=load({seed:5+n,now}),g=hero(E,{job:1,n:8})
  g.mobs=[];g.land.pass=()=>true;g.land.clear=()=>true
  const m=g.spawn({x:g.hero.x+5,y:g.hero.y},1)
  m.life=m.max=1e12;m.stopped=99
  g.zones=[{...g.hero,radius:1.6,left:n%2?.1:.2,total:1,m}]
  g.joy={x:1,y:0};g.manualSkill(4);g.joy={x:0,y:0}
  assert.ok(E.dist(g.hero,g.zones[0])>1.6)
  for(let k=0;k<6;k++)g.update(.05)
  assert.ok(g.counterUntil>=g.clock)
  g.combo=1;g.traits.crit=-1;g.target=m
  let critical=false
  E.Relics.strike=(game,enemy,d,crit)=>{critical=crit;return d}
  g.manualSkill(0)
  assert.equal(critical,true)
  assert.equal(g.counterUntil,-1)
 }
})

test('street preview never spends a roll or starts the two-hour window',()=>{
 let time=now
 const E=load({now:()=>time}),g=hero(E,{level:39}),r=g.social.street,v=g.social.list[0]
 assert.equal(r.arm(),false);assert.match(r.lock,/40/)
 g.s.level=40;g.atk=E.BotBrain.budget(g)
 assert.equal(r.preview(v),1)
 time+=7200000
 for(const share of [1,.5,.2,0,0]){assert.equal(r.preview(v),share);assert.equal(r.share(v),share)}
 time+=7200000;assert.equal(r.preview(v),1)
 g.atk*=1.54;assert.equal(r.preview(v),0)
})

test('execution gives identical protection and rewards with shortened effects, excluding PvP',()=>{
 for(const job of [0,1,2])for(const noCinema of [false,true])for(const kind of ['elite','boss','street','duel']){
  const E=load({now}),g=hero(E,{job})
  g.mobs=[];g.land.clear=()=>true
  const m=g.spawn({x:g.hero.x+1,y:g.hero.y},kind==='boss'?2:1)
  if(kind==='duel'||kind==='street'){m.player=true;m.side=-1}
  m.broken=g.clock+1;m.life=m.max*.1
  g.target=m;g.s.noCinema=noCinema;g.hp=g.max*.5;g.invul=0;g.rage=100
  const events=[]
  g.emit=(k,v)=>{if(k==='finishMove')events.push(v)}
  g.hit=()=>{}
  g.manualSkill(3)
  if(m.player){assert.equal(events.length,0);continue}
  assert.equal(events.length,1)
  assert.equal(events[0].job,job);assert.equal(events[0].seconds,noCinema?.18:.6)
  assert.ok(Math.abs(g.hp/g.max-.62)<1e-6)
  assert.equal(g.rage,g.traits.rage+37)
  assert.ok(g.invul>=.6);assert.equal(g.slowUntil,g.clock+.25)
 }
})

test('projectiles use the first contact within a tick, including tangency',()=>{
 const {projectileFraction:at}=new Function(require('../../docs/review-v24-final/evidence/lib.cjs').source()+'\nreturn {projectileFraction}')()
 const ray={start:{x:0,y:0},end:{x:10,y:0}}
 const fraction=y=>at(ray,0,1,{x:5,y},{x:5,y},1)
 assert.equal(fraction(0),.4);assert.equal(fraction(1),.5)
 assert.equal(fraction(1.1),Infinity)
 assert.equal(at(ray,0,1,{x:7,y:0},{x:5,y:0},1),.5)
})
test('a charged strike consumes the basic attack cooldown',()=>{
 const g=hero(load({now}))
 g.charge(.9,0)
 assert.equal(g.cds[0],g.job.cd[0])
 const cuts=g.cuts
 g.manualSkill(0);assert.equal(g.cuts,cuts)
})

test('ten-minute golden totals from before the battle clock migration',()=>{
 const totals=[0,1,2].map(job=>{
  const g=hero(load({seed:386,now}),{job,n:8})
  g.auto=2
  for(let i=0;i<36000;i++)g.frameStep(1/60)
  return [g.s.k,g.hp]
 })
 assert.deepEqual(totals,[[5358,86480],[5320,66726],[5356,72671]])
})

test('the single-player release does not activate online shadow matching',async()=>{
 const {default:handler}=await import('../../netlify/functions/shadow.mjs')
 const request=new Request('https://test.invalid/api/shadow',{method:'OPTIONS',headers:{Origin:'https://heymian-dotcom.github.io'}})
 assert.equal((await handler(request)).status,503)
})
