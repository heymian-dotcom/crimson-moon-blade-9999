'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
function market(job=0,level=790,power=810,seed=790){
 const g=hero(load({seed,now:1798430400000}),{job,n:35,level,power,grade:5,rank:64})
 g.joy.x=-1
 for(let i=0;i<170&&g.hero.x>-15;i++)g.update(.05)
 g.joy.x=0
 assert.equal(g.roads.place(),'赤沙市集')
 return g
}
test('direct street strike requires 40, cancels AFK and breaks the inn door with the body',()=>{
 for(const level of [39,40,180,790]){
  const g=market(0,level),w=g.roads,m=w.civilians[0]
  g.auto=2
  assert.equal(w.draw(m),level>=40)
  if(level<40){assert.equal(w.d.stars,0);assert.equal(g.auto,2);continue}
  assert.equal(g.auto,0);assert.equal(w.d.stars,1)
  for(let i=0;i<10;i++)g.update(.05)
  assert.ok(w.props.find(v=>v.name==='木門').dead)
 }
})
test('wounded hero holds attack through the east gate, no reset or re-entry',()=>{
 const g=market(),w=g.roads,h=g.hero
 w.draw(w.civilians[0]);g.press=true;g.joy.x=1
 g.hp=g.max*.5;g.rest=20;g.cds[1]=12
 for(let i=0;i<120&&h.x<.5;i++)g.update(.05)
 assert.ok(h.x>0&&g.hp<g.max&&g.cds[1]>6)
 assert.ok(g.press&&w.army.length&&w.d.stars)
 assert.equal(h,g.hero);assert.equal(g.joy.x,1)
})
test('all four stars in sequence, real generals, perfect guard, single-use loot and reload',()=>{
 const g=market(),w=g.roads,stars=[]
 w.observe=e=>{if(e.type==='stars')stars.push(e.stars)}
 w.draw(w.civilians[0]);g.press=true
 for(let i=0;i<600&&!w.d.counters;i++){
  if(w.tell?.left<=.22&&!g.cds[1])g.manualSkill(1)
  g.update(.05)
 }
 assert.deepEqual(stars,[1,2,3,4]);assert.equal(w.d.counters,1)
 assert.equal(g.rage,100)
 assert.equal(w.army.filter(v=>v.rank>=0).length,8)
 assert.equal(new Set(w.army.map(v=>v.uid)).size,160)
 assert.ok(w.army.every(v=>v.life>0&&v.cd!=null&&v.speed>0&&g.land.pass(v.x,v.y)))
 const o=g.pickups.find(o=>o.event)
 assert.ok(o);g.collect(o);const gold=g.s.gold;g.collect({...o});assert.equal(g.s.gold,gold)
 const restored=new g.constructor(JSON.parse(JSON.stringify({...g.s,roads:w.save()})))
 assert.equal(restored.roads.d.stars,4);assert.equal(restored.hp,g.hp)
 assert.deepEqual(restored.cds,g.cds);assert.deepEqual(restored.roads.army.map(v=>v.uid),w.army.map(v=>v.uid))
})
