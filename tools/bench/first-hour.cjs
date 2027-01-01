'use strict'
// Compare push / stay from brand-new heroes. Turn on automation once.
// No synthetic gear, refills, boosts, combat inputs or increased drop rates.
const assert=require('node:assert/strict')
const {load,source}=require('../../docs/review-v24-final/evidence/lib.cjs')
const {divineStock}=new Function(source()+'\nreturn {divineStock}')()
for(const mode of [1,2])for(let job=0;job<3;job++){
 let now=1798430400000
 const seed=790+job,E=load({seed,now:()=>now})
 const s={...E.saveBase(),chosen:true,job,mode}
 const g=new E.Adventure(s)
 E.startJourney(s)
 assert.equal(s.level,1)
 const initial=divineStock(s).length
 const seen=new Set(),samples=[]
 g.growth.huntSlot=0
 g.auto=mode
 let peakDry=0,first,firstSupreme
 for(let i=1;i<=72000;i++){
  g.update(.05);now+=50
  const v=g.growth
  peakDry=Math.max(peakDry,v.idleDry||0)
  assert(peakDry<150)
  if(first==null&&(v.idleDivine||v.idleSupreme))first={at:i/20,kills:s.k}
  if(firstSupreme==null&&v.idleSupreme)firstSupreme={at:i/20,kills:s.k}
  if(i%12000===0){
   const stock=divineStock(s)
   for(const uid of seen)assert.ok(stock.some(a=>a.uid===uid))
   for(const item of stock){
    assert.equal(item.job,job)
    assert.equal(item.slot,0)
    assert(item.kept)
    seen.add(item.uid)
   }
   samples.push({seconds:i/20,kills:s.k,map:s.n,level:s.level,mode:g.auto,stock:stock.length,divine:v.idleDivine||0,supreme:v.idleSupreme||0})
  }
 }
 const z=JSON.stringify(g.checkpoint())
 const b=new E.Adventure(E.HeroArchive.validate(z))
 const final=divineStock(b.s)
 const p=b.growth
 assert.equal(final.length,initial+(p.idleDivine||0)+(p.idleSupreme||0))
 for(const uid of seen)assert(final.some(v=>v.uid===uid))
 assert.ok(first&&first.kills<=150)
 if(s.k>=750)assert.ok(firstSupreme&&firstSupreme.kills<=750)
 console.log(JSON.stringify({job,mode,seed,first,firstSupreme,peakDry,final:final.length,kills:s.k,hits:p.bladeKills||0,after:p.huntSlot,samples}))
}
