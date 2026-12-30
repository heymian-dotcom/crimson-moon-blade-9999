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
test('all professions fight up to seven, seize flag, kill one emperor and hold the throne without guild',()=>{
 for(let job=0;job<3;job++){
  const g=market(job),w=g.roads,d=w.d,h=g.hero,seq=[],stars=[]
  w.observe=e=>{
   if(e.type==='stars')stars.push(e.stars)
   if(['war','emperor','flag','crown'].includes(e.type))seq.push(e.type)
  }
  w.draw(w.civilians[0]);g.press=true
  for(let i=0;i<1900&&!d.crowned;i++){
   if(w.tell?.left<.24&&!g.cds[1])g.manualSkill(1)
   if(d.counters&&g.rage===100&&!g.cds[3])g.manualSkill(3)
   if(d.stars===7){
    const p=!d.war?.flag?w.standard:!w.king.dead?w.king:w.throne
    g.joy.x=Math.abs(p.x-h.x)>.3?Math.sign(p.x-h.x):0
    g.joy.y=Math.abs(p.y-h.y)>.35?Math.sign(p.y-h.y):0
    if(!g.cds[2])g.manualSkill(2)
   }
   g.update(.05)
  }
  assert.deepEqual(stars,[1,2,3,4,5,6,7,0])
  assert.deepEqual(seq,['war','flag','emperor','crown'])
  assert.ok(d.crowned&&d.seal&&w.king.dead&&g.hero===h&&d.best>=10000)
  assert.equal(g.social.clan,-1);assert.equal(w.army.length,0)
  assert.ok(!g.social.data.sieges)
 }
})
test('only one on-site recovery per pursuit and the second loss results in arrest',()=>{
 const g=market(),w=g.roads
 w.draw(w.civilians[0]);w.star(4);g.invul=0
 g.harm(g.max*4,w.civilians[0]);assert.equal(w.d.rising,.85)
 for(let i=0;i<17;i++)g.update(.05)
 assert.equal(g.hp,g.max*.8);assert.equal(g.rage,100);assert.equal(g.invul,3)
 g.invul=0;g.harm(g.max*4,w.civilians[0])
 assert.ok(w.d.cuffs);assert.equal(g.s.company.loot.length,1)
})
