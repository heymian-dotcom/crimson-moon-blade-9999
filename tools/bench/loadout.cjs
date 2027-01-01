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
for(const prefill of [true,false]){
const E=load({seed:33}),g=hero(E,{level:790,power:810,n:35}),w=g.roads
Object.assign(g.hero,{x:-15,y:41})
w.draw(w.civilians[0]);w.star(7);if(prefill)w.fill()
// Assert a complete live muster before any player attack. Then check the
// exact surviving IDs against the same ledger after the original four seconds.
function snapshot(){
 const raw=JSON.stringify({...g.s,roads:w.save()})
 const validated=E.HeroArchive.validate(raw)
 const army=validated.roads.state.army
 const ids=new Set(army.map(v=>v[0]))
 assert.equal(ids.size,army.length)
 assert.deepEqual([...ids].sort(),w.army.filter(v=>!v.dead&&v.life>0).map(v=>v.uid).sort())
 const bytes=Buffer.byteLength(raw)
 assert(bytes<280000)
 return {ids,bytes,roll:validated.roads.city.roll,validated}
}
const first=prefill?snapshot():null
if(first)assert.equal(first.ids.size,1000)
g.press=true
for(let i=0;i<80;i++)g.update(.05)
const {ids,bytes,roll,validated}=snapshot()
if(!roll)assert.equal(ids.size,1000)
else{
 assert.equal(roll.posted,1000)
 assert.equal(roll.lost+ids.size,1000)
 assert.equal(roll.rest.length+roll.off,0)
 if(first)for(const id of ids)assert(first.ids.has(id))
 const resumed=new E.Adventure(validated)
 assert.deepEqual(new Set(resumed.roads.army.map(v=>v.uid)),ids)
 assert.equal(resumed.roads.roll.lost,roll.lost)
}
console.log(JSON.stringify({prefill,initial:first?.ids.size,initialBytes:first?.bytes,count:ids.size,lost:roll?.lost,bytes,validated:true}))
}
