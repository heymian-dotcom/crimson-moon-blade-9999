'use strict'
// Read the preceding game's source from git and create independent synthetic
// saved games. No access to user storage, saved games on disk or remote APIs.
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const assert=require('node:assert/strict')
const base=process.argv[2]||'79a155f',seed=790,now=1798430400000
const old=load({commit:base,seed,now}),current=load({seed,now})
const snapshot=g=>JSON.stringify({...g.s,roads:g.roads.save()})
const state=g=>({
 job:g.s.job,level:g.s.level,gear:g.s.equipped.map(o=>o?.uid),
 hp:g.hp,cds:g.cds,hero:[g.hero.x,g.hero.y],rage:g.rage,stars:g.roads.d.stars,rise:g.roads.d.rise,
 total:g.roads.d.total,paid:g.roads.d.paid,army:g.roads.army.map(v=>[v.uid,v.life,v.cd,v.x,v.y])
})
for(let job=0;job<3;job++){
 for(const star of [4,5,6,7]){
  const g=hero(old,{level:790,job,power:810,rank:64,grade:5,n:35}),w=g.roads
  Object.assign(g.hero,{x:-15,y:41})
  w.draw(w.civilians[0]);w.star(star);w.fill()
  g.hp=Math.floor(g.max*.55);g.rage=72;g.cds[2]=3.25
  w.d.rise=true;w.d.paid.once=true;w.army[7].life-=850
  const raw=snapshot(g)
  const active=new current.Adventure(current.HeroArchive.validate(raw))
  assert.deepEqual(state(active),state(g))
  const converted=snapshot(active)
  const back=new old.Adventure(old.HeroArchive.validate(converted))
  assert.deepEqual(state(back),state(g))
  const roundtrip=new current.Adventure(current.HeroArchive.validate(converted))
  assert.deepEqual(state(active),state(roundtrip))
  active.update(.05)
  assert.equal(active.roads.d.stars,star);assert(active.roads.d.rise)
  console.log(JSON.stringify({base,seed,job,star,army:w.army.length,hp:g.hp,prior:Buffer.byteLength(raw),updated:Buffer.byteLength(converted),roundtrip:true}))
 }
}
const g=hero(old,{level:790,job:0,power:810,rank:64,n:18})
g.roads.d.crowned=true;g.roads.d.owner='義軍'
Object.assign(g.hero,g.land.gate)
g.roads.challenge()
const record=g.roads.d.city.front
assert(record)
const next=new current.Adventure(current.HeroArchive.validate(snapshot(g))),w=next.roads
assert.equal(w.theatres.length,1)
assert.equal(w.front.remaining,record.remaining)
assert.equal(w.front.region,record.region)
w.command()
assert.equal(w.front.column.length,5)
console.log(JSON.stringify({base,oldFront:record.region,guards:w.front.remaining,allies:w.front.column.length}))
