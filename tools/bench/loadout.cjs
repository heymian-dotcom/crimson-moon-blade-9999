'use strict'
// Controlled comparison. Same actor, class level, gear grade, rank, angle and RNG.
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const assert=require('node:assert/strict')
for(let job=0;job<3;job++){
 const trials=[25,810].map(power=>{
  const E=load({seed:33}),g=hero(E,{n:35,level:180,job,power,grade:5,rank:64}),w=g.roads
  Object.assign(g.hero,{x:-15,y:41})
  w.d.red=true;w.civilians[0].hostile=true
  E.reseed(33);w.swing(0,1,Math.PI)
  return {power,job,level:g.s.level,atk:g.atk,gear:g.s.equipped.map(o=>o?.power),damage:w.damage}
 })
 assert.ok(trials[1].damage>trials[0].damage)
 console.log(JSON.stringify({job,trials}))
}
const E=load({seed:33}),g=hero(E,{level:790,power:810,n:35}),w=g.roads
Object.assign(g.hero,{x:-15,y:41})
w.draw(w.civilians[0]);w.star(7);g.press=true
for(let i=0;i<80;i++)g.update(.05)
const raw=JSON.stringify({...g.s,roads:w.save()})
const validated=E.HeroArchive.validate(raw)
const army=validated.roads.state.army
assert.equal(new Set(army.map(v=>v[0])).size,1000)
assert(Buffer.byteLength(raw)<280000)
console.log(JSON.stringify({count:army.length,bytes:Buffer.byteLength(raw),validated:true}))
