'use strict'
// Full storage, locked bag, and a live seven-star roster in one archive.
// Isolated fixture, no access to a player's save.
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const assert=require('node:assert/strict')
;(async()=>{
 for(let job=0;job<3;job++){
  const E=load({seed:790,now:1798430400000}),g=hero(E,{job,level:790,power:810,n:35,rank:64,grade:5}),s=g.s,r=g.roads
  Object.assign(g.hero,{x:-15,y:41})
  s.bag=Array.from({length:40},(_,i)=>E.identify(s,{job,lock:true,grade:3,rank:32,slot:i%6,set:1,mod:0,power:80+i}))
  s.vaultGear=Array.from({length:5200},(_,i)=>E.identify(s,{job,slot:i%6,set:5,rank:64,grade:5,mod:i%6,power:810,affix:{type:i%24,rank:3},kept:true,lock:true}))
  r.draw(r.civilians[0]);r.star(7);r.fill()
  for(let i=0;i<95;i++)g.update(.05)
  const raw=JSON.stringify({...s,roads:r.save()}),text=await E.HeroArchive.pack(raw)
  assert.equal(await E.HeroArchive.unpack(text),raw)
  const b=new E.Adventure(E.HeroArchive.validate(raw))
  assert.equal(b.s.vaultGear.length,5200)
  assert.equal(b.roads.army.length,r.army.length)
  assert.equal(b.hp,g.hp)
  console.log(JSON.stringify({job,items:s.vaultGear.length,original:s.bag.length,army:r.army.length,hp:g.hp,raw:raw.length,bytes:Buffer.byteLength(raw),archive:Buffer.byteLength(text)}))
 }
})()
