const test=require('node:test'),assert=require('node:assert/strict')
const engine=require('../../docs/review-v17/evidence/engine.cjs')
function start(power=1){
 const {Adventure,saveBase}=engine(21),g=new Adventure({...saveBase(),chosen:true,level:40})
 const f=g.social;f.join(0);g.atk=power
 const r=f.street,v=f.list.find(v=>r.hostile(v))
 Object.assign(v,g.hero);assert(r.arm()&&r.engage(v))
 return {g,f,r,v}
}
test('PK pricing is stable, only one potion and one danger tell',()=>{
 const {g,r,v}=start()
 assert.equal(v.max,start(3).v.max)
 g.hp=.1*g.max;assert(r.drink());assert(!r.drink());assert.equal(Math.round(g.hp),Math.round(.4*g.max))
 for(let i=0;i<80&&r.battle;i++){g.update(.05);assert(r.enemies.filter(e=>e.street.tell).length<=1)}
})
test('siege opens in manual mode with a map budget',()=>{
 const {Adventure,saveBase}=engine(32),g=new Adventure({...saveBase(),chosen:true})
 const f=g.social;f.join(0);g.atk=200
 assert(!f.siege());g.s.level=40
 assert(f.siege());assert(!g.auto);assert(f.list.every(v=>v.max<2000000))
})
