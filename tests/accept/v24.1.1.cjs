'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const now=Date.UTC(2026,11,28,1,5)
function veteran(job=0,n=35,seed=790){
 const E=load({seed,now})
 const g=hero(E,{job,n,level:790,grade:5,rank:80,power:810})
 return {E,g,f:g.social,r:g.social.street,s:g.s}
}
function earn(g,xp){g.collect({gold:0,jade:0,xp})}
test('Lv.790 keeps old progress and can reach 791 and 792 from real field drops',()=>{
 for(const job of [0,1,2]){
  const {E,g,s}=veteran(job)
  s.xp=58493045
  const old=JSON.stringify(s),a=new E.Adventure(E.HeroArchive.validate(old))
  assert.equal(a.s.level,790);assert.equal(a.s.xp,s.xp)
  assert.deepEqual(a.s.equipped,s.equipped)
  earn(a,0);assert.equal(a.s.xp,s.xp)
  for(const [level,limit] of [[790,115],[791,215]]){
   let kills=0
   while(a.s.level===level&&kills<limit){
    a.drop(a.hero,0);a.collect(a.pickups.pop());kills++
   }
   assert.equal(a.s.level,level+1)
   assert.ok(kills>=limit-12&&kills<=limit,'no instant windfall or frozen bar')
   assert.ok(a.s.xp>=0&&a.s.xp<E.cost(a.s.level))
   const again=E.HeroArchive.validate(JSON.stringify(a.s))
   assert.equal(again.level,a.s.level);assert.equal(again.xp,a.s.xp)
  }
 }
})
test('the six story gates still bank regular XP and never multiply an old balance',()=>{
 const {g,s,E}=veteran()
 for(const [chapter,level] of E.chapterCaps.entries()){
  s.journey.chapter=chapter;s.level=level;s.xp=E.cost(level)-1
  earn(g,61);assert.equal(s.level,level);assert.equal(s.xp,E.cost(level)+60)
 }
 s.journey.chapter=6;g.gainLevels()
 assert.equal(s.level,181);assert.equal(s.xp,60)
 earn(g,61);assert.ok(s.xp>10000&&s.xp<20000)
})
test('returning through an older client cannot freeze an existing over-180 hero at a stale chapter',()=>{
 const {s,E}=veteran()
 s.journey.chapter=2;s.xp=E.cost(s.level)-5
 const a=new E.Adventure(E.HeroArchive.validate(JSON.stringify(s)))
 earn(a,10)
 assert.equal(a.s.level,791);assert.equal(a.s.journey.chapter,2)
 assert.equal(a.s.journey.stones,s.journey.stones)
 assert.deepEqual(a.s.journey.seals,s.journey.seals)
})
