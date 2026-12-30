'use strict'
// Mutate only an in-memory copy of the actual source. Every original must pass
// before its deliberately broken replacement is run.
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
const fixture=(E,power=810)=>{
 const g=hero(E,{job:1,level:180,n:16,rank:64,power})
 Object.assign(g.hero,{x:-15,y:41})
 return g
}
const checks=[
 ['full health at border','shift(g.hero,true);','shift(g.hero,true);g.hp=g.max;',E=>{
  const g=fixture(E);g.hp=Math.round(g.max*.24)
  g.roads.cross(g.roads.exits.find(e=>e.side==='E'))
  assert(g.hp<g.max,'full health at border')
 }],
 ['fixed training sword','[i])*g.atk*mult','[i])*1*mult',E=>{
  const damage=power=>{
   const g=fixture(E,power),w=g.roads
   w.d.red=true;w.civilians[0].hostile=true;E.reseed(7)
   w.swing(0,1,Math.PI)
   return w.damage
  }
  assert(damage(810)>damage(25),'fixed training sword')
 }],
 ['duplicate reward','if(d.paid[o.event])return false','if(false)return false',E=>{
  const g=fixture(E),o={event:'guard-1',xp:0,gold:10,jade:0},a=g.s.gold
  g.collect({...o});g.collect({...o})
  assert(g.s.gold===a+10,'duplicate reward')
 }],
 ['cloned troop id','uid:id,world:true','uid:1,world:true',E=>{
  const w=fixture(E).roads
  w.star(4);w.fill()
  assert(new Set(w.army.filter(m=>m.life>0).map(v=>v.uid)).size===160,'cloned troop id')
 }]
]
for(const [name,a,b,test] of checks){
 test(load())
 const broken=load({patch:s=>{assert.ok(s.includes(a));return s.replace(a,b)}})
 assert.throws(()=>test(broken),e=>e.code==='ERR_ASSERTION'&&e.message===name)
 console.log(name,'rejected')
}
const code=fs.readFileSync('play.js','utf8'),from=code.indexOf('function startTide(')
const guard=code.slice(from,code.indexOf('resetInputs();menu=',from))
const test=prefix=>{
 const enters=new Function('G',prefix+'return true} return startTide()')({roads:{active:4}})
 assert(!enters,'auto tide')
}
test(guard)
assert.throws(()=>test(guard.replace('if(G.roads?.active)return','')),/auto tide/)
console.log('auto tide rejected')
