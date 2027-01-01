'use strict'
// Isolate the impact of an equipment decision. Each strike starts from the
// same saved role and the same seed. These are tests, not campaign inputs.
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const assert=require('node:assert/strict')
function sample(job,rank,flank=false){
 const E=load({seed:790,now:1798430400000})
 const g=hero(E,{n:35,level:790,job,power:810,grade:5,rank:64})
 const {s,roads:r,social:F}=g
 s.gold=50000;s.jade=200
 for(let n=0;n<1200;n++)g.trainBlade()
 for(let i=0;i<rank;i++)assert(g.temper())
 Object.assign(g.hero,{x:-15,y:41})
 r.grade();r.d.red=true;r.star(4);r.fill()
 for(const a of r.army)Object.assign(a,{x:-42,y:41})
 const m=r.army.find(a=>a.role==='guard')
 Object.assign(m,{x:-15,y:39,life:5000000,max:5000000})
 F.invite(1);F.invite(5)
 Object.assign(F.list[1],{x:-17,y:41})
 Object.assign(F.list[5],{x:flank?-13:-16,y:41})
 E.reseed(287)
 r.cadence=2;r.swing(0,1,-Math.PI/2)
 assert.equal(!!r.blade.flank,flank)
 assert.equal(r.events.filter(v=>v.type==='pincer').length,+flank)
 return {job,rank,flank,gold:50000-s.gold,jade:200-s.jade,rating:g.rating,atk:g.atk,damage:m.max-m.life}
}
for(let job=0;job<3;job++){
 let before=0
 for(let rank=0;rank<=5;rank++){
  const row=sample(job,rank),paired=sample(job,rank,true).damage
  assert(row.damage>before&&Math.abs(paired-row.damage*1.28)<2)
  before=row.damage
  console.log(JSON.stringify({...row,paired}))
 }
}
