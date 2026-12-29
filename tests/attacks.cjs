// Run node --test tests/attacks.cjs from the repository root.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=['lands','clans','field','challenge'].map(n=>fs.readFileSync(__dirname+'/../'+n+'.js','utf8')).join('\n')
const {Adventure,saveBase,CrownBattle,HunterTrack,crownClearance,projectileContact,point,posePoint,radialPoint,aimAngle,dist,sweepAngle,rng}=new Function(src+'\nreturn {Adventure,saveBase,CrownBattle,HunterTrack,crownClearance,projectileContact,point,posePoint,radialPoint,aimAngle,dist,sweepAngle,rng}')()
const dt=1/60
function battle(kind,job=0,rank=0){
 const g=new Adventure(saveBase());g.changeJob(job)
 const f=new CrownBattle(g,{region:0,rank},rng(111))
 f.chains[0]=[kind]
 f.log=[]
 f.notice=(key,c)=>f.log.push([key,f.elapsed,c.ok])
 while(!f.warning)f.tick(dt)
 return f
}
function until(f,condition){
 for(let i=0;i<800&&f.active&&!condition();i++)f.tick(dt)
 assert(condition(),'Expected combat condition not reached')
}
test('the dragon leaps along a physical arc, plants, and knocks back on contact only',()=>{
 const f=battle('fire'),c=f.cue,h=posePoint(f.g.hero),before=posePoint(f.boss)
 let highest=0,poses=new Set()
 while(f.warning){
  assert.equal(f.hearts,3)
  highest=Math.max(highest,f.boss.air);poses.add(f.boss.pose)
  assert.equal(f.cue.x,c.x);assert.equal(f.cue.y,c.y)
  f.tick(dt)
 }
 assert(highest>1.5)
 assert.deepEqual([...poses].sort(),[-1,0,1,2,3])
 assert(dist(f.boss,before)>2.7)
 assert(dist(f.boss,c)<.01)
 assert.equal(f.hearts,2);assert.equal(f.boss.air,0)
 assert.deepEqual(f.log.map(([k])=>k),['warn','launch','impact'])
 for(let i=0;i<19;i++)f.tick(dt)
 assert(dist(f.g.hero,h)>.75)
})
test('a redirect after a committed leap is not tracked or punished',()=>{
 const f=battle('fire'),target=posePoint(f.cue)
 until(f,()=>f.left<.23)
 f.cast(4)
 assert(f.safe)
 assert.equal(f.cue.perfect,true)
 until(f,()=>!f.warning)
 assert.equal(f.phase,'open');assert.equal(f.hearts,3)
 assert.equal(f.perfect,1);assert.equal(f.g.rage,100);assert(f.riposte)
 assert.equal(dist(f.boss,target),0)
})
test('short-term memory distinguishes motion, repeated dodges, and a stationary hero',()=>{
 const stationary=point(10,12),t=new HunterTrack(stationary)
 assert.deepEqual(t.forecast(stationary,.85),stationary)
 for(let i=1;i<=24;i++)t.follow(point(10+i*.06,12),dt,5)
 const now=point(11.44,12),lead=t.forecast(now,.85)
 assert(lead.x>now.x+.72&&lead.x<=now.x+.851)
 for(let i=0;i<60;i++)t.follow(now,dt,2)
 t.note(point(10,11),point(10,13))
 t.note(point(9,10),point(9.3,12))
 assert(t.forecast(now,1).y>now.y+.75)
 t.note(point(10,13),point(10,11))
 assert.deepEqual(t.forecast(now,1),now)
})
test('the hunter changes its response to different play styles at the same turn',()=>{
 const choose=setup=>{
  const f=battle('hunt')
  f.previous=null;f.random=()=>.5
  setup(f)
  return f.decide()
 }
 assert.equal(choose(f=>{f.track.pressure=1}),'sweep')
 assert.equal(choose(f=>{f.track.kiting=.8}),'lane')
 assert.equal(choose(f=>{f.track.streak=2}),'salvo')
 assert.equal(choose(f=>{f.g.walls=[{segments:[posePoint(f.boss)],radius:1.3}]}),'fire')
 const f=battle('fire')
 f.g.walls=[{segments:[posePoint(f.boss)],radius:1.3}]
 f.regroup('link',.61)
 assert(dist(f.motion.to,f.boss)>1.4)
 const start=posePoint(f.boss)
 f.tick(dt)
 assert(dist(start,f.boss)<.01)
})
test('charge and missiles hit while travelling, even if one step would tunnel through a moving target',()=>{
 for(const kind of ['lane','salvo']){
  const f=battle(kind),c=f.cue
  until(f,()=>!f.warning)
  assert.equal(f.hearts,2);assert(c.progress>.04&&c.progress<.96)
  assert.equal(f.log.filter(([k])=>k==='impact').length,1)
  const w=battle(kind)
  w.tap(point(8.65,12.46))
  until(w,()=>!w.warning)
  assert.equal(w.hearts,3)
  assert.equal(w.phase,'open')
 }
 const r={start:point(2,0),end:point(9,0)}
 assert(projectileContact(r,0,1,point(5,-1),point(5,1),.3))
 assert(!projectileContact(r,0,1,point(5,1),point(5,2),.3))
})
test('a sweep clears behind its blade and all classes can dash behind the pivot',()=>{
 for(let job=0;job<3;job++){
  const f=battle('sweep',job,2),c=f.cue
  const behind=radialPoint(c.origin,sweepAngle(c,.22),2.65)
  assert(crownClearance(c,behind,.08)<0)
  assert(crownClearance(c,behind,.52)>0)
  const a=aimAngle(f.g.hero,c.origin)
  f.g.joy=point(Math.cos(a),Math.sin(a));f.cast(4)
  f.g.joy=point(0,0)
  if(!f.safe)f.tap(radialPoint(c.origin,a,1.1))
  until(f,()=>!f.warning)
  assert.equal(f.phase,'open')
  assert.equal(f.hearts,3)
 }
})
test('the parry window follows real time-to-contact and rewards precision, never a pre-cast',()=>{
 for(const kind of ['lane','salvo','sweep','cross','fire']){
  const f=battle(kind)
  until(f,()=>f.canParry)
  assert(f.nextHit<=.31)
  f.cast(1);assert(f.warning&&f.cue.blocked)
  until(f,()=>!f.warning)
  assert.equal(f.hearts,3);assert(f.riposte);assert.equal(f.perfect,1)
  const early=battle(kind)
  early.cast(1)
  until(early,()=>!early.warning)
  assert.equal(early.hearts,2)
 }
})
test('attacking a grounded tell can chip armor but cannot skip a bar or the enraged phase',()=>{
 const f=battle('fire')
 f.damage(f.boss,1e9,true)
 assert.equal(f.boss.max-f.boss.life,f.segmentHP*.35)
 f.damage(f.boss,1e9,true)
 assert.equal(f.segment,0);assert(!f.enraged)
 for(let i=0;i<2;i++){
  f.chains[i]=['fire']
  until(f,()=>f.warning)
  f.tap(f.g.hero.x>12?point(9,12):point(15,12))
  until(f,()=>f.phase==='open')
  f.damage(f.boss,1e9,true)
 }
 assert(f.enraged);assert.equal(f.log.filter(([k])=>k==='enrage').length,1)
})
function fieldTrial(wild=false){
 const g=new Adventure(saveBase())
 g.land.grid.fill(0);g.mobs=[];g.zones=[];g.hero=point(13,12)
 const m=g.spawn(point(10.2,12),2)
 m.wild=wild;m.id=0;m.cd=0;m.alert=5;m.swing=2
 g.invul=g.wait=g.stun=g.guard=0
 const log=[]
 g.emit=(k,z)=>log.push(k)
 g.monster(m,dt)
 return {g,m,log}
}
test('world strikes have travel, one contact and a visible blow, and never continue after death',()=>{
 for(const wild of [true,false]){
  const {g,m,log}=fieldTrial(wild)
  const oldHP=g.hp,from=posePoint(m)
  assert(m.assault)
  assert.equal(m.assault.action,'fire');assert(log.includes('bossTell'))
  for(let i=0;i<86;i++)g.resolveZones(dt,posePoint(g.hero))
  assert(m.air>0&&dist(m,from)>.5);assert.equal(oldHP,g.hp)
  for(let i=0;i<20;i++)g.resolveZones(dt,posePoint(g.hero))
  assert(g.hp<oldHP);assert(!m.assault);assert.equal(m.air,0)
  assert.equal(log.filter(k=>k==='bossHit').length,1)
  const aborted=fieldTrial(wild)
  aborted.m.dead=40
  for(let i=0;i<200;i++)aborted.g.resolveZones(dt,aborted.g.hero)
  assert.equal(aborted.g.hp,oldHP);assert(!aborted.log.includes('bossHit'))
 }
})
test('wild and map bosses consider obstacles and withhold attacks from ineligible auto fighters',()=>{
 for(const wild of [true,false]){
  const {m,g}=fieldTrial(wild)
  g.auto=1
  g.resolveZones(dt,posePoint(g.hero))
  assert(!m.assault);assert.equal(g.zones.length,0)
  g.auto=0;g.land.grid[12*g.land.w+12]=1
  assert.equal(g.leaderStrike(m),false);assert.equal(g.zones.length,0)
 }
})
