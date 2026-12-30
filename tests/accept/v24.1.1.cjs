'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const now=Date.UTC(2026,11,28,1,5)
function veteran(job=0,n=35,seed=790){
 const E=load({seed,now})
 const g=hero(E,{job,n,level:790,grade:5,rank:80,power:810})
 return {E,g,f:g.social,r:g.social.street,s:g.s}
}
function earn(g,xp){g.collect({gold:0,jade:0,xp})}
test('Lv.790 keeps old progress and can reach 791 and 792 from real field drops',()=>{
 for(const job of [0,1,2]){
  const {E,g,s}=veteran(job)
  s.xp=58493045
  const old=JSON.stringify(s),a=new E.Adventure(E.HeroArchive.validate(old))
  assert.equal(a.s.level,790);assert.equal(a.s.xp,s.xp)
  assert.deepEqual(a.s.equipped,s.equipped)
  earn(a,0);assert.equal(a.s.xp,s.xp)
  for(const [level,limit] of [[790,115],[791,215]]){
   let kills=0
   while(a.s.level===level&&kills<limit){
    a.drop(a.hero,0);a.collect(a.pickups.pop());kills++
   }
   assert.equal(a.s.level,level+1)
   assert.ok(kills>=limit-12&&kills<=limit,'no instant windfall or frozen bar')
   assert.ok(a.s.xp>=0&&a.s.xp<E.cost(a.s.level))
   const again=E.HeroArchive.validate(JSON.stringify(a.s))
   assert.equal(again.level,a.s.level);assert.equal(again.xp,a.s.xp)
  }
 }
})
test('the six story gates still bank regular XP and never multiply an old balance',()=>{
 const {g,s,E}=veteran()
 for(const [chapter,level] of E.chapterCaps.entries()){
  s.journey.chapter=chapter;s.level=level;s.xp=E.cost(level)-1
  earn(g,61);assert.equal(s.level,level);assert.equal(s.xp,E.cost(level)+60)
 }
 s.journey.chapter=6;g.gainLevels()
 assert.equal(s.level,181);assert.equal(s.xp,60)
 earn(g,61);assert.ok(s.xp>10000&&s.xp<20000)
})
test('returning through an older client cannot freeze an existing over-180 hero at a stale chapter',()=>{
 const {s,E}=veteran()
 s.journey.chapter=2;s.xp=E.cost(s.level)-5
 const a=new E.Adventure(E.HeroArchive.validate(JSON.stringify(s)))
 earn(a,10)
 assert.equal(a.s.level,791);assert.equal(a.s.journey.chapter,2)
 assert.equal(a.s.journey.stones,s.journey.stones)
 assert.deepEqual(a.s.journey.seals,s.journey.seals)
})

test('32 active travellers across every field, while the 24 stealable identities stay compatible',()=>{
 const {E,g}=veteran()
 for(let n=0;n<36;n++){
  g.enter(n)
  const f=g.social,r=f.street,h=g.hero
  assert.equal(f.data.roster.length,24);assert.equal(f.list.length+r.patrol.length,32)
  assert.equal(new Set([...f.list,...r.patrol].map(v=>v.uid)).size,32)
  assert.ok(r.patrol.every(v=>!g.mobs.includes(v)&&g.land.pass(v.x,v.y)&&!v.side))
  assert.ok(r.patrol.filter(v=>Math.abs(v.x-h.x)<4.2&&Math.abs(v.y-h.y)<6).length>=6,'map '+n)
  const start=r.patrol.map(E.posePoint)
  g.auto=2
  for(let i=0;i<80;i++)f.tick(.05)
  assert.ok(r.patrol.some((v,i)=>E.dist(v,start[i])>.6))
  assert.ok(!r.red&&!r.battle);assert.equal(g.auto,2);assert.equal(g.hp,g.max)
 }
 assert.equal(E.HeroArchive.validate(JSON.stringify(g.s)).company.roster.length,24)
})
test('eight enemies encircle without a target tap, use all three jobs and have at least local boss health',()=>{
 for(const n of [0,5,12,22,35]){
  const {g,r,f,E}=veteran(0,n)
  const roster=f.list.slice(),terrain=g.land
  g.auto=2
  assert.ok(r.surround());assert.ok(!r.surround());assert.equal(g.auto,0)
  assert.ok(!r.engage(f.list[1]));assert.equal(g.land,terrain)
  assert.equal(r.enemies.length,8);assert.equal(new Set(r.enemies.map(v=>v.job)).size,3)
  const min=Math.round(920000*g.scale)
  assert.ok(r.enemies.every(v=>v.max>=min&&g.mobs.includes(v)&&v.side===-1))
  const attackers=new Set(),hurt=g.harm.bind(g)
  g.harm=(d,v,...rest)=>{if(v?.hunter)attackers.add(v);hurt(d,v,...rest)}
  for(let i=0;i<100;i++)g.update(.05)
  const a=r.enemies
  assert.ok(attackers.size>=4,'simultaneous attackers on '+n+': '+attackers.size)
  assert.ok(a.some(v=>v.x<g.hero.x-.5)&&a.some(v=>v.x>g.hero.x+.5))
  assert.ok(a.some(v=>v.y<g.hero.y-.5)&&a.some(v=>v.y>g.hero.y+.5))
  assert.ok(g.hp<g.max&&g.hp>0)
  r.withdraw();r.tick(4.1)
  assert.ok(!r.red&&!r.battle&&!g.mobs.some(v=>v.hunter))
  assert.ok(f.list.every((v,i)=>v===roster[i]))
  assert.equal(E.HeroArchive.validate(JSON.stringify(g.s)).company.loot.length,0)
 }
})
test('encirclement has one comeback, no equipment loss, no retaliation on reload and no free gear',()=>{
 const {E,g,s,r}=veteran()
 s.level=39;assert.equal(r.surround(),false);s.level=790
 const old=JSON.stringify(s.equipped)
 assert.ok(r.surround())
 const v=r.enemies[0],h=E.posePoint(g.hero)
 const fall=()=>{g.invul=g.guard=0;g.harm(g.max*100,v)}
 fall();assert.ok(g.stun&&r.battle)
 g.update(1.5)
 assert.ok(!g.stun&&g.hp>0&&g.invul>0&&r.battle)
 assert.equal(g.rage,100);assert.equal(g.cds[4],0)
 assert.ok(E.dist(g.hero,h)<1)
 const copy=new E.Adventure(E.HeroArchive.validate(JSON.stringify(s)))
 assert.ok(!copy.social.street.red&&!copy.social.street.battle)
 fall()
 assert.ok(!r.red&&!r.battle&&g.stun)
 assert.equal(JSON.stringify(s.equipped),old);assert.equal(s.company.loot.length,0)
 g.update(3.5);assert.ok(r.surround())
 for(const m of [...r.enemies])g.hit(m,m.life*20,true)
 r.tick(.05);assert.ok(!r.battle&&!r.red)
 assert.equal(s.company.street.breakouts,1)
 assert.equal(s.company.street.best,8)
 assert.equal(s.drops,0);assert.ok(s.xp>0)
 assert.equal(E.HeroArchive.validate(JSON.stringify(s)).company.street.breakouts,1)
})
test('a readied attack has frozen geometry and a last-moment guard breaks the encirclement',()=>{
 const {g,r}=veteran()
 assert.ok(r.surround())
 const squad=r.battle.squad
 for(let i=0;i<100&&!squad.tell;i++)g.update(.05)
 assert.ok(squad.tell&&squad.tell.total>=1)
 const t=squad.tell,lanes=JSON.stringify(t.lanes)
 while(t.left>.2)g.update(.05)
 assert.equal(JSON.stringify(t.lanes),lanes)
 g.manualSkill(1)
 const life=r.enemies.map(v=>v.life)
 g.update(.25)
 assert.ok(squad.open>0&&!squad.tell)
 assert.ok(r.enemies.filter((v,i)=>v.life<life[i]).length>=4)
 assert.ok(g.hp===g.max&&g.counterUntil>g.clock)
})
test('a timely dash can leave the locked lane and expose the formation, early dashes cannot',()=>{
 for(const nearImpact of [true,false]){
  const {g,r,E}=veteran(1)
  r.surround()
  const squad=r.battle.squad
  for(let i=0;i<100&&!squad.tell;i++)g.update(.05)
  const t=squad.tell
  assert.ok(t)
  while(t.left>(nearImpact?.2:.55))g.update(.05)
  const {a,b,r:width}=t.lanes[0]
  const dir=E.aimAngle(a,b)+Math.PI/2
  g.joy=E.point(Math.cos(dir),Math.sin(dir));g.manualSkill(4);g.joy=E.point(0,0)
  assert.ok(E.pathDistance(g.hero,a,b)>width)
  g.update(t.left+.05)
  assert.ok(squad.open>0)
  assert.equal(g.counterUntil>g.clock,nearImpact)
  assert.equal(g.rage===100,nearImpact)
 }
})
test('a mobile player can call a scattered patrol and the formation weakens when only three remain',()=>{
 const {g,r,E}=veteran()
 const far=g.land.free.find(v=>E.dist(g.hero,v)>22)
 Object.assign(g.hero,far)
 assert.ok(r.surround())
 assert.equal(r.battle.squad.multiplier,.25)
 assert.ok(r.enemies.every(v=>E.dist(g.hero,v)<8&&g.land.pass(v.x,v.y)))
 for(const v of r.enemies.slice(0,5))g.hit(v,50*v.max,true)
 assert.equal(r.battle.squad.multiplier,.72)
 assert.ok(r.rally());g.update(.85);assert.ok(r.allies.length)
 assert.equal(g.s.company.roster.length,24)
})
test('all three jobs need more than a held attack but can defeat the eight using timed counters',()=>{
 const {match}=require('../../tools/bench/encirclement.cjs')
 for(const job of [0,1,2]){
  for(const gear of ['regular','veteran']){
   const lost=match(job,35,'hold',825,gear),won=match(job,35,'counter',825,gear)
   assert.equal(lost.result,'戰敗');assert.ok(lost.rise)
   assert.equal(won.result,'清場');assert.equal(won.kills,8)
   assert.ok(won.time>=8&&won.time<105&&won.parry>=1&&won.tells>1,JSON.stringify(won))
  }
 }
})

test('veterans start a 20-v-24 siege, all 43 AI units deploy and four bosses flank the hero on either side',()=>{
 for(const defend of [false,true]){
  const {g,E,s,f}=veteran()
  f.join(0);f.fill()
  if(defend)f.data.owner=0
  const team=[...f.data.team],old=E.posePoint(g.hero),seed=g.land.seed
  const fighters=new Set(),swing=f.swing.bind(f)
  f.swing=(v,m)=>{fighters.add(v);swing(v,m)}
  assert.ok(f.siege(1,defend))
  const w=f.war,a=f.list.filter(v=>v.side===1),b=f.list.filter(v=>v.side===-1)
  assert.equal(a.length+1,20);assert.equal(b.length,24)
  assert.equal(new Set(f.list.map(v=>v.uid)).size,43)
  assert.equal(new Set(f.list.map(v=>v.name)).size,43)
  assert.ok(f.list.every(v=>v.name&&g.land.pass(v.x,v.y)))
  assert.deepEqual(a.filter(v=>v.party).map(v=>v.id),team)
  assert.ok(b.every(v=>g.mobs.includes(v)))
  assert.ok(w.large);assert.equal(w.squad.members.length,4)
  assert.ok(w.squad.members.every(v=>b.includes(v)&&v.max>=Math.round(g.scale*920000)))
  assert.equal(new Set(w.squad.members.map(v=>v.job)).size,3)
  const seen=new Set(),hit=g.harm.bind(g)
  g.harm=(d,v,...args)=>{if(v?.hunter)seen.add(v);hit(d,v,...args)}
  g.invul=12
  for(let i=0;i<200;i++)g.update(.05)
  assert.ok(seen.size>=3,'bosses in contact '+seen.size)
  assert.ok(fighters.size>=17,'too few combatants '+fighters.size)
  assert.ok(fighters.size>0&&[...fighters].some(v=>v.id>=24))
  assert.ok(f.volley());assert.ok(!f.volley())
  assert.equal(s.company.roster.length,24)
  assert.equal(E.HeroArchive.validate(JSON.stringify(s)).company.roster.length,24)
  f.end(false)
  assert.ok(!g.social.war&&!g.social.squad&&!g.mobs.some(v=>v.hunter))
  assert.equal(g.social.list.length,24)
  assert.equal(g.land.seed,seed);assert.ok(E.dist(g.hero,old)<.1)
  assert.deepEqual(s.company.team,team)
 }
})
test('the classic siege and mass battle keep the original lock, shared daily reward and control rules',()=>{
 const {f,g,s,E}=veteran()
 assert.equal(f.siege(0,false,true),false)
 f.join(1)
 s.level=39;assert.equal(f.siege(0,false,true),false)
 s.level=40;s.journey.chapter=0;assert.equal(f.siege(0,false,true),false)
 s.journey.chapter=1;assert.ok(f.siege(2))
 assert.equal(f.list.filter(v=>v.side<0).length,11);assert.ok(!f.squad)
 f.end(false)
 let F=g.social
 assert.ok(F.siege(2,false,true))
 const w=F.war
 assert.ok(w.large);assert.ok(!g.land.pass(w.c,27))
 F.takeDown(w.gate,true)
 assert.equal(w.stage,1);assert.ok(g.land.pass(w.c,27))
 for(const v of F.list)v.dead=90
 Object.assign(g.hero,w.flag)
 g.invul=50
 for(let i=0;i<162;i++)g.update(.05)
 assert.equal(w.stage,2)
 Object.assign(g.hero,w.throne)
 for(let i=0;i<305;i++){g.manualAttack();g.update(.05)}
 assert.ok(!g.social.war)
 assert.equal(s.company.owner,1);assert.equal(s.company.wins,1)
 assert.deepEqual(g.social.siegeLoot(2),[0,1])
 assert.ok(g.social.siege(2,true,false))
 assert.equal(g.social.list.filter(v=>v.side<0).length,11)
 assert.equal(E.HeroArchive.validate(JSON.stringify(s)).company.roster.length,24)
})
test('soldiers and nearby monsters cannot steal the perfect block from an announced heavy attack',()=>{
 for(const war of [false,true]){
  const {g,f,r}=veteran()
  if(war){f.join(1);f.siege(0,false,true)}
  else r.surround()
  const squad=f.squad
  for(let i=0;i<160&&!squad.tell;i++)g.update(.05)
  const t=squad.tell
  assert.ok(t)
  while(t.left>.2)g.update(.05)
  g.manualSkill(1)
  g.harm(g.max*.05,g.mobs.find(v=>!v.hunter&&!v.structure))
  g.update(.25)
  assert.ok(squad.open>0,'counter in '+(war?'siege':'field'))
  assert.equal(g.rage,100)
 }
})
test('mass siege pays one field drop per six defeats, respects daily limits and returns from defence',()=>{
 const {g,f,s,E}=veteran()
 f.join(0);f.data.owner=0
 assert.ok(f.siege(1,true,true))
 for(const [i,v] of f.war.enemies.slice(0,12).entries()){
  f.takeDown(v,true)
  assert.equal(g.pickups.length,Math.floor((i+1)/6))
 }
 f.war.handy=80;f.war.seconds=.03
 g.update(.05)
 assert.ok(!g.social.war&&s.company.wins===1)
 assert.deepEqual(g.social.siegeLoot(1),[1,0])
 assert.ok(!s.company.loot.length)
 assert.equal(E.HeroArchive.validate(JSON.stringify(s)).company.roster.length,24)
})
test('a first import from V18 with half a level keeps half a level, V24.1 native points remain unchanged',()=>{
 for(const commit of ['e830d08','1f9cb84','80ba674']){
  const old=load({commit,seed:790,now}),E=load({seed:790,now})
  const g=new old.Adventure({...old.saveBase(),chosen:true,time:now,level:790,xp:6360})
  if(commit==='80ba674')g.s.build='24.1'
  const imported=new E.Adventure(E.HeroArchive.validate(JSON.stringify(g.s)))
  assert.equal(imported.s.level,790)
  assert.equal(imported.s.xp,commit==='80ba674'?6360:E.cost(790)/2,commit)
  const twice=new E.Adventure(E.HeroArchive.validate(JSON.stringify(imported.s)))
  assert.equal(twice.s.xp,imported.s.xp)
 }
})
test('compact XP is reversible even when the scaled product exceeds safe integer precision',()=>{
 const {source}=require('../../docs/review-v24-final/evidence/lib.cjs')
 const {readProgress,storeProgress,baseCost,cost}=new Function(source()+'\nreturn {readProgress,storeProgress,baseCost,cost}')()
 for(const level of [181,790,791,1740,9999,60000]){
  const legacy=baseCost(level)
  const step=legacy<30000?1:19
  for(let xp=0;xp<legacy;xp+=step){
   const state={chosen:true,level,xp}
   readProgress(state)
   const stored=storeProgress(state)
   assert.equal(stored.xp,xp,'V18 at '+level+' with '+xp)
   readProgress(stored)
   assert.equal(stored.xp,state.xp)
  }
  for(const xp of [0,1,94312,cost(level)-1]){
   const stored=storeProgress({level,xp})
   assert.ok(stored.xp<legacy)
   readProgress(stored)
   assert.equal(stored.xp,xp)
  }
 }
 const state={level:9999,chosen:true,xp:94312}
 readProgress(state);assert.equal(storeProgress(state).xp,94312)
})
