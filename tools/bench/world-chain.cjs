'use strict'
// Exhaustive edge/escort and extraction fixtures. Use live terrain, map gates
// and timers. Position the hero for each isolated edge, never in the movies.
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const assert=require('node:assert/strict')
const E=load({seed:237,now:1798430400000})
const results=[]
const create=n=>hero(E,{n,job:n%3,level:790,power:810,grade:5,rank:64})
const tick=(g,n)=>{for(let i=0;i<n;i++)g.update(.05)}
for(let n=0;n<36;n++){
 const g=create(n),w=g.roads,h=g.hero
 const row={map:n,edges:[],jail:[],floors:0}
 g.s.quests['d'+n]={...E.newQuest(),wins:1}
 w.prepare(g.land);w.grade()
 const home=g.land
 for(const step of w.exits.filter(o=>!o.delve)){
  const e=w.exits.find(a=>a.x===step.x&&a.y===step.y)
  assert(e&&!e.locked)
  w.warm(e)
  const L=w.pendingTiles.get(e),a=w.offset(e,L)
  Object.assign(h,{x:e.x,y:e.y})
  g.cds[2]=7;g.hp=Math.floor(g.max*.45);g.guard=.65;g.rage=71;g.press=true
  const rights=[g.cds[2],g.hp,g.guard,g.rage,g.invul,g.clock]
  assert(w.cross(e));assert.equal(g.land,L);assert.equal(h,g.hero)
  assert.deepEqual([g.cds[2],g.hp,g.guard,g.rage,g.invul,g.clock],rights)
  assert(Math.abs(h.x+a.x-e.x)<1e-5&&Math.abs(h.y+a.y-e.y)<1e-5)
  const back=w.exits.find(o=>o.side==='R'||o.n===n&&o.side!=='D')
  assert(back)
  w.warm(back)
  const b=w.offset(back,home)
  assert(a.x+b.x===0&&a.y+b.y===0,JSON.stringify({n,a,b,e,back}))
  Object.assign(h,{x:back.x,y:back.y})
  if(g.expedition)g.contest.end('retired')
  else assert(w.cross(back))
  assert.equal(g.s.n,n);assert.equal(g.land,home)
  assert(!g.expedition&&!g.contest&&!g.s.raid&&g.press)
  row.edges.push(step.name)
 }
 for(const kind of ['field','standard','hard','out']){
  const z=create(n),r=z.roads
  z.s.quests['d'+n]={...E.newQuest(),wins:1};r.prepare(z.land)
  if(kind!=='field'){
   const e=r.exits.find(a=>kind==='out'?a.out!=null:kind==='hard'?a.hard:a.raid&&!a.hard)
   assert(r.cross(e))
  }
  r.grade()
  const pos=z.land.free.reduce((p,v)=>v.x-v.y>p.x-p.y?v:p)
  Object.assign(z.hero,pos)
  const at=z.hero
  r.capture()
  let i=0
  while(i<239&&r.d.escort!==2){tick(z,1);i++}
  assert.equal(z.hero,at)
  assert(r.d.cuffs>0&&r.d.escort===2,JSON.stringify({kind,n,h:z.hero,i}))
  assert.equal(r.room().name,'大牢')
  row.jail.push(i/20)
 }
 g.press=false
 const entry=w.exits.find(e=>e.delve)
 const quest=g.s.journey
 for(let i=0;i<2;i++){
  Object.assign(h,{x:entry.x,y:entry.y});w.protection=0;g.moving=true;g.joy.x=1
  w.crossroads()
  assert(quest.depth&&!quest.depth.ready&&g.legend)
  assert(!w.cross(w.exits[0]))
  assert(!E.Realm.leave(g));assert(!E.Realm.extract(g))
  g.manualUntil=g.clock+4;g.legend.shieldUntil=0;g.hit(g.legend,1e12,true);if(g.legend?.reborn&&!g.legend.dead)g.hit(g.legend,1e12,true)
  assert(quest.depth.ready,JSON.stringify([n,i,g.legend?.life,g.legend?.id]));row.floors++
 }
 w.protection=0;g.moving=true;g.joy.x=1
 Object.assign(h,{x:12,y:1});w.crossroads()
 const out=quest.depth.exit
 assert(out)
 Object.assign(h,{x:out.x,y:out.y});E.Realm.leaving(g,4.9);g.hp--
 E.Realm.leaving(g,.1);assert.equal(out.left,5)
 E.Realm.leaving(g,5.01);assert(!quest.depth)
 results.push(row)
}
console.log(JSON.stringify({seed:237,edges:results.reduce((s,v)=>s+v.edges.length,0),jails:results.length*4,longest:Math.max(...results.flatMap(v=>v.jail)),results}))
