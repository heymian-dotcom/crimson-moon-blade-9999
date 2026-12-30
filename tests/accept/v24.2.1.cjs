'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const E=load({seed:317,now:1798430400000})
function create(n=0,job=0){
 return hero(E,{job,n,level:790,power:810,grade:5,rank:64})
}
function tick(g,n=1){for(let i=0;i<n;i++)g.update(.05)}
function reopen(g){
 const raw=JSON.stringify({...g.s,...g.expedition?.home,roads:g.roads.save()})
 return new E.Adventure(E.HeroArchive.validate(raw))
}
test('a prefetched patrol walks, enters unchanged, and keeps damage while a different map is saved',()=>{
 const g=create(),w=g.roads,e=w.exits.find(a=>a.side==='E')
 w.grade();w.warm(e)
 const z=w.pendingTiles.get(e).population,m=z.mobs[4],origin={x:m.x,y:m.y}
 w.remote(.25);assert(E.dist(m,origin)>0)
 Object.assign(g.hero,e);w.cross(e);assert(g.mobs.includes(m))
 m.life-=1000
 w.cross(w.exits.find(a=>a.side==='W'))
 const x=reopen(g)
 x.roads.cross(x.roads.exits.find(a=>a.side==='E'))
 assert.equal(x.mobs.find(a=>a.uid===m.uid).life,m.life)
})
test('all 18 walking expeditions resume the active boss and owner references, including live telegraphs',()=>{
 for(let id=0;id<18;id++){
  const g=create(Math.floor(id/3)*6+1,id%3),w=g.roads,e=w.exits.find(a=>a.out===id)
  Object.assign(g.hero,e);assert(w.cross(e));tick(g,80)
  const x=reopen(g)
  assert.equal(x.contest.boss.life,g.contest.boss.life)
  assert.equal(x.contest.skills.b,x.contest.boss);assert.equal(x.contest.skills.g,x)
  assert(x.mobs.includes(x.contest.boss));assert.equal(x.expedition.id,id)
  assert.equal(x.hp,g.hp);assert.equal(x.clock,g.clock);assert.deepEqual(x.cds,g.cds)
  tick(x,35);x.contest.end('retired');assert.equal(x.s.n,Math.floor(id/3)*6+1)
  assert(!x.contest&&!x.expedition)
 }
})
test('captured at a distant field, dungeon or outland, the party walks to jail within sentence',()=>{
 for(const kind of ['field','raid','out']){
  const g=create(35),w=g.roads
  if(kind!=='field')w.cross(w.exits.find(a=>kind==='raid'?a.raid:a.out!=null))
  w.grade();Object.assign(g.hero,g.land.closest({x:g.land.w-3,y:4}))
  const h=g.hero
  w.capture();tick(g,234)
  assert.equal(g.hero,h)
  assert(w.d.cuffs>0);assert.equal(w.d.escort,2,kind)
  assert.equal(w.room()?.name,'大牢')
  w.escape();assert(w.d.red&&w.d.stars)
 }
})
