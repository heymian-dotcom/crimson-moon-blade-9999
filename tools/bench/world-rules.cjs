'use strict'
// Isolated engine fixtures. No campaign recording or real player data.
const assert=require('node:assert/strict')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const E=load({seed:790,now:1798430400000})
function fixture(job=0){
 const g=hero(E,{job,n:35,level:790,power:810,grade:5,rank:64})
 g.cancel()
 Object.assign(g.hero,{x:-15,y:37})
 g.invul=0;g.roads.d.red=true
 return g
}
const result={}
const attacks=[]
for(let rank=0;rank<8;rank++){
 const records=[]
 for(const mode of ['unguarded','guard','dash']){
  const g=fixture(),w=g.roads
  w.star(4)
  const m=w.enlist(rank)
  Object.assign(m,{x:-15,y:35})
  w.cue(m)
  const name=w.tell.name,health=g.hp,shields=m.armour
  for(let i=0;i<23;i++){
   if(i===20&&mode!=='unguarded')g.manualSkill(mode==='guard'?1:4)
   g.clock+=.05;w.resolve(.05)
  }
  assert.equal(w.tell,null)
  if(mode==='unguarded'){
   assert.equal(w.d.counters,0)
   assert(g.hp<health)
  }else{
   assert.equal(w.d.counters,1);assert.equal(g.rage,100);assert.equal(g.cds[3],0)
   assert.equal(g.hp,health)
   if(mode==='guard')assert.equal(m.armour,0)
   if(mode==='dash')assert(g.nextDodge>g.clock)
  }
  records.push({name,mode,damage:health-g.hp,counter:w.d.counters,shields,after:m.armour,rage:g.rage})
 }
 attacks.push(records)
}
assert.equal(new Set(attacks.map(r=>r[0].name)).size,8)
result.generals=attacks
const awakenings=[]
for(let job=0;job<3;job++){
 const g=fixture(job),w=g.roads
 w.star(4)
 const m=w.enlist(0)
 Object.assign(m,{x:-15,y:36,life:1e8,max:1e8})
 w.awaken()
 const at=[]
 for(let i=0;i<35;i++){
  const beat=w.d.burst?.beat
  w.burst(.05)
  if(beat!=null&&w.d.burst?.beat!==beat)at.push([i+1,m.life,!!m.stopped,!!m.air,!!m.poison])
 }
 assert(!w.d.burst)
 assert.equal(at.length,[3,6,4][job])
 assert(m.life<m.max)
 if(!job)assert(at[0][3])
 if(job===1)assert(at[0][2]&&g.walls.length&&w.fx.some(v=>v.kind==='scorch'))
 if(job===2){
  assert(at[0][4]&&g.beast)
  for(let i=0;i<35;i++){
   const a=w.enlist();a.role='guard'
   w.hit(a,a.max*8)
   w.hit(a,a.max*8)
  }
  assert.equal(w.friends.filter(v=>v.role==='ghost').length,12)
  assert.equal(w.d.total,35)
  const newUnit=w.enlist()
  w.hit(newUnit,1e8,true)
  assert.equal(w.d.total,35)
  w.d.seconds+=8.1;w.allyStep(.05)
  assert.equal(w.friends.length,0)
 }
 awakenings.push({job,beats:at,walls:g.walls.length})
}
result.awakenings=awakenings
{
 const g=fixture(),w=g.roads
 w.d.red=true;w.star(4)
 w.cadence=2;w.swing(0,1,Math.PI)
 assert.equal(g.timer.stops.length,0)
 const v=w.enlist(0)
 Object.assign(v,{x:-9,y:36,armour:0,vx:16,vy:0})
 const old=v.life
 w.fly(v,.05)
 assert(v.broken>g.clock&&v.life<old)
 const dropped={event:'soldier-tests-997',xp:0,gold:10,jade:0,age:0,x:-15,y:37}
 const start=g.s.gold
 g.collect({...dropped})
 const next=new E.Adventure(E.HeroArchive.validate(JSON.stringify({...g.s,roads:w.save()})))
 next.collect({...dropped})
 assert.equal(next.s.gold,start+10)
 result.wall={healthLost:old-v.life,breakSeconds:v.broken-g.clock,emptySwingStops:g.timer.stops.length,goldIncludingReplay:next.s.gold-start}
}
{
 const g=fixture(),w=g.roads,d=w.d,c=d.city,seen=[w.identity]
 c.rescued++;seen.push(w.identity)
 d.lifeKills=500;seen.push(w.identity)
 c.stolen=3;seen.push(w.identity)
 c.guild=true;seen.push(w.identity)
 c.rackets=3;seen.push(w.identity)
 c.rackets=0;d.crowned=true;seen.push(w.identity)
 c.rackets=3;seen.push(w.identity)
 assert.deepEqual(seen,['劍客','大俠','魔頭','山賊首領','行會霸主','地下皇帝','國君','暴君'])
 result.titles=seen
}
console.log(JSON.stringify(result,null,2))
