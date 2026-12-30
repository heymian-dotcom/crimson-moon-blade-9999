'use strict'
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const assert=require('node:assert/strict')
const E=load({seed:790,now:1798430400000})
const counts={raid:0,hard:0,out:0,refused:0,city:0}
for(let n=0;n<36;n++){
 const all=['raid','hard',...n%6?[]:[0,1,2]]
 for(const kind of all){
  const g=hero(E,{job:n%3,n,level:790,power:810,grade:5,rank:64}),w=g.roads,h=g.hero
  const walk=e=>{
   assert(e&&!e.locked,JSON.stringify([n,kind,e,w.exits]))
   const land=g.land
   w.grade();g.tap(e)
   for(let t=0;g.land===land&&t<680;t++)g.update(.05)
   assert.notEqual(g.land.seed,land.seed,JSON.stringify([n,kind,e,h]))
   assert.equal(h,g.hero)
  }
  if(kind==='hard'){
   const e=w.exits.find(o=>o.hard)
   assert(e.locked);assert(!w.cross(e));counts.refused++
   g.s.quests['d'+n]={...E.newQuest(),wins:1};w.prepare(g.land)
  }
  const trip=typeof kind==='number'
  const e=w.exits.find(e=>trip?e.out===g.region*3+kind:e.raid&&!!e.hard===(kind==='hard'))
  walk(e)
  if(trip)assert.equal(g.expedition?.id,e.out)
  else {assert(g.s.raid);assert.equal(g.s.hard,kind==='hard')}
  walk(w.exits[0])
  assert.equal(g.s.n,n);assert(!g.s.raid&&!g.expedition&&!g.contest)
  counts[trip?'out':kind]++
 }
}
const g=hero(E,{n:16,level:790,power:810}),w=g.roads,h=g.hero
for(const a of w.landmarks.filter(m=>m.shop)){
 const p=E.point(-15,41),path=w.path(p,a)
 assert(path.length>0&&E.dist(path.at(-1),a)<.7,a.name)
 counts.city++
}
const e=w.exits.find(o=>o.side==='E')
w.grade()
Object.assign(h,{x:e.x-.9,y:e.y});g.hp=Math.round(g.max*.55);g.cds[2]=7
g.guard=.7;g.rage=71;g.press=true;g.joy.x=1;w.d.red=true;w.star(4);w.fill();w.d.chain=298;w.d.chainLeft=6
g.pickups.push({...E.posePoint(h),age:0,xp:1,gold:10,jade:0,event:'near'})
g.pickups.push({x:8,y:12,age:0,xp:1,gold:10,jade:0,event:'far'})
w.shoot({x:h.x-2,y:h.y,uid:1701},h,20)
const ids=w.army.map(v=>v.uid),before=[g.hp,g.invul,g.guard,g.clock,g.rage,g.cds[2],w.d.stars,w.d.chain]
assert(w.cross(e))
assert.equal(h,g.hero);assert(g.press&&g.joy.x===1);assert.equal(w.shots[0].uid,1701)
assert.deepEqual([g.hp,g.invul,g.guard,g.clock,g.rage,g.cds[2],w.d.stars,w.d.chain],before)
assert.deepEqual(w.army.map(v=>v.uid),ids)
assert.deepEqual(g.pickups.map(o=>o.event),['near'])
assert(w.cross(w.exits.find(o=>o.side==='W')))
assert.deepEqual(g.pickups.map(o=>o.event).sort(),['far','near'])
assert.deepEqual(w.army.map(v=>v.uid),ids)
console.log(JSON.stringify({counts,before,distinct:new Set(ids).size,roundTrip:w.d.crossed,loot:g.pickups.map(o=>o.event)}))
