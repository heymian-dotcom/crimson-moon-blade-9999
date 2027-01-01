'use strict'
// Start from the last live and last working revisions. Use actual idle kills
// (no inflated drop probability) and reload through the worker's checkpoint.
// These isolated heroes never touch a browser profile or a network save.
const assert=require('node:assert/strict')
const {load,hero,source}=require('../../docs/review-v24-final/evidence/lib.cjs')
const {divineStock}=new Function(source()+'\nreturn {divineStock}')()
const now=1798430400000,seconds=Number(process.argv[2]||7200)
assert(seconds>=300&&Number.isSafeInteger(seconds))
for(const base of ['9401145','eb0435c']){
 for(let job=0;job<3;job++){
  const seed=(base==='9401145'?790:33)+job
  const old=load({seed,now,commit:base}),E=load({seed,now})
  const prior=hero(old,{job,level:790,power:810,n:35,rank:64,grade:5})
  const s=prior.s
  s.bag=Array.from({length:40},(_,i)=>old.identify(s,{job,lock:true,grade:3,rank:32,slot:i%6,set:1,mod:0,power:80+i}))
  const ids=s.equipped.map(v=>v.uid),locked=s.bag.map(v=>v.uid)
  s.wear=base==='9401145'
  let g=new E.Adventure(E.HeroArchive.validate(JSON.stringify({...s,roads:prior.roads.save()})))
  assert.deepEqual(g.s.equipped.map(v=>v.uid),ids)
  assert.deepEqual(g.s.bag.map(v=>v.uid),locked)
  const originals=new Set(divineStock(g.s).map(v=>v.uid))
  const kills=g.s.k,seen=new Set(),hours=[]
  g.growth.huntSlot=job
  let peakDry=0,supreme=0,divine=0
  for(let elapsed=0;elapsed<seconds;){
   const next=Math.min(seconds,elapsed+600)
   g.auto=2
   for(let t=elapsed*20;t<next*20;t++){
    g.update(.05)
    peakDry=Math.max(peakDry,g.growth.idleDry||0)
    assert(peakDry<150)
   }
   const state=JSON.stringify(g.checkpoint())
   g=new E.Adventure(E.HeroArchive.validate(state))
   const stock=divineStock(g.s),all=new Set(stock.map(o=>o.uid))
   for(const uid of seen)assert(all.has(uid),'previously kept gear disappeared')
   for(const uid of locked)assert(g.s.bag.some(v=>v.uid===uid&&v.lock))
   for(const o of stock){
    if(originals.has(o.uid)||seen.has(o.uid))continue
    assert(o.kept&&Number.isSafeInteger(o.uid))
    assert.equal(o.slot,job)
    assert.equal(o.job,job)
    if(o.grade===4)divine++
    else{assert.equal(o.grade,5);supreme++}
    seen.add(o.uid)
   }
   assert.equal(divine,g.growth.idleDivine||0)
   assert.equal(supreme,g.growth.idleSupreme||0)
   assert.equal(supreme,Math.floor(seen.size/5))
   assert.equal(g.growth.idleStreak||0,seen.size%5)
   assert(seen.size>=Math.floor((g.s.k-kills)/150))
   hours.push({at:next,kills:g.s.k-kills,divine,supreme,overflow:g.s.vaultGear?.length||0,bytes:Buffer.byteLength(state)})
   elapsed=next
  }
  const before=g.s.equipped.map(v=>v.uid)
  const round=old.HeroArchive.validate(JSON.stringify(g.checkpoint()))
  assert.deepEqual(round.equipped.map(v=>v.uid),before)
  assert.equal(round.vaultGear?.length,g.s.vaultGear?.length)
  assert(seen.size>0)
  console.log(JSON.stringify({base,seed,job,seconds,wear:s.wear,peakDry,total:seen.size,divine,supreme,checkpoints:hours}))
 }
}
