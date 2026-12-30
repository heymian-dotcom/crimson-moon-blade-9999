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
test('six independent fronts keep fighting through save, army orders, personal annexation and a palace defence',()=>{
 let g=create(),w=g.roads
 for(let i=0;i<6;i++)g.s.quests['f'+i*6]={...E.newQuest(),wins:1}
 g.q.wins=1
 Object.assign(g.hero,w.drum);w.d.crowned=true;w.d.owner='義軍';w.serviceAt()
 assert.equal(w.theatres.length,6)
 assert.equal(new Set(w.theatres.flatMap(f=>f.column.map(v=>v.uid))).size,30)
 tick(g,180)
 const state=()=>w.theatres.map(a=>[a.remaining,a.column.map(v=>[v.uid,v.life]),a.age])
 const before=state()
 for(let i=0;i<6;i++)assert(before[i][0]<6+2*i||before[i][1].length<5)
 g=reopen(g);w=g.roads;assert.deepEqual(state(),before)
 w.command();assert(w.theatres.every(a=>a.order===1))
 w.d.nextRaid=w.d.seconds;tick(g,20)
 assert(w.siege.defend);assert.equal(w.theatres.length,6)
 assert(w.theatres.every(a=>a.age>before[0][2]))
 assert.equal(w.civilians.filter(v=>v.battle).length,24)
 const f=w.front
 Object.assign(g.hero,g.land.gate)
 const jade=g.s.jade
 for(const m of w.civilians.filter(m=>m.role==='provinceGuard')){
  if(m.province===0)w.hit(m,1e9)
  else assert(!w.targetable(m))
 }
 assert.equal(f.remaining,0)
 w.serviceAt();assert.equal(g.s.jade,jade+80);assert.equal(w.theatres.length,5)
 assert(w.d.city.regions.includes(0));assert(w.siege.defend)
 w.serviceAt();assert.equal(g.s.jade,jade+80)
})
test('citizens remember services, repay favours, appoint actual deputies and form coalitions',()=>{
 const g=create(),w=g.roads,d=w.d
 const resident=r=>w.civilians.find(v=>v.role===r)
 const inn=resident('inn')
 Object.assign(g.hero,inn.home);g.s.gold+=100;w.serviceAt(inn)
 assert.equal(inn.bond.debt,22)
 w.draw(resident('rival'));tick(g)
 assert(w.events.some(e=>e.type==='repay'))
 const m=resident('merchant')
 w.draw(m);w.hit(m,1e8)
 tick(g,65)
 const deputy=w.civilians.find(v=>v.subFor===m.uid)
 assert(deputy&&!deputy.dead&&deputy.role===m.role)
 assert(m.bond.trust<0)
 for(const v of [resident('officer'),resident('dice')])w.remember(v,-40,'遇襲')
 w.star(3);tick(g,15)
 assert(d.city.alliance.length>=2);assert(w.civilians.some(v=>v.name.includes('討伐使')))
 const x=reopen(g)
 assert.deepEqual(x.roads.d.city.alliance,d.city.alliance)
 assert.equal(x.roads.civilians.find(v=>v.uid===m.uid).bond.trust,m.bond.trust)
 w.star(0);w.fill();d.seconds+=47;tick(g,14)
 assert(!m.dead&&!w.civilians.some(v=>v.subFor===m.uid))
})
test('two aerial hits end in a physical slam, followed by a grounded execution',()=>{
 const g=create(),w=g.roads
 Object.assign(g.hero,{x:-15,y:41});w.d.red=true
 const a=w.enlist(0),b=w.enlist(1)
 Object.assign(a,{x:-14,y:41,armour:0,air:.4,lift:.55,life:1e9,max:1e9})
 Object.assign(b,{x:-12,y:41,armour:0,life:1e8,max:1e8})
 w.swing(0,1,0);assert(a.air&&w.events.some(e=>e.type==='aerial'))
 w.swing(0,1,0);assert(a.down&&b.life<b.max&&w.events.some(e=>e.type==='slam'))
 a.life=1e6
 w.swing(0,1,0)
 assert(a.dead&&w.events.some(e=>e.type==='execution'&&e.uid===a.uid))
})
test('arrest during an incoming barrage stops the remaining projectiles without executing a second loss',()=>{
 const g=create(),w=g.roads
 Object.assign(g.hero,{x:-15,y:41});w.d.red=true;w.star(4);w.fill()
 g.invul=0;w.d.rise=true
 const gold=g.s.gold
 for(let i=0;i<8;i++)w.shoot(g.hero,g.hero,1e9)
 tick(g)
 assert(w.d.cuffs);assert.equal(w.shots.length,0);assert.equal(gold-g.s.gold,500)
})
test('rolling daily allowance, no repeated receipt or coins for a single unit across a week',()=>{
 let now=1798430400000
 const engine=load({seed:7,now:()=>now}),g=hero(engine,{n:35,job:0,level:180}),w=g.roads
 w.d.red=true
 for(let day=0;day<8;day++){
  now+=86400000
  const gold=g.s.gold
  for(let i=0;i<270;i++){
   const m=w.enlist()
   w.d.total+=8;w.d.seconds+=2;w.reward(m)
   const o=g.pickups.pop()
   if(o){g.collect(o);g.collect({...o})}
   w.reward(m);assert.equal(g.pickups.length,0)
   w.army.pop()
  }
  assert.equal(w.d.coins,240);assert.equal(g.s.gold-gold,240*12)
 }
})

test('six fronts respect exact half seconds across a partial save, without adding remote hits to the hero',()=>{
 let g=create(),w=g.roads
 Object.assign(g.hero,w.drum);w.d.crowned=true;w.d.owner='義軍';w.serviceAt()
 tick(g,17)
 assert.equal(w.theatres[0].age,.5)
 g=reopen(g);w=g.roads
 tick(g,3)
 assert(w.theatres.every(f=>f.age===1))
 w.sheath()
 tick(g,240)
 assert.equal(w.theatres.length,6)
 assert(w.theatres.every(f=>f.age===13))
 assert(!w.damage&&!w.summary)
})

test('new and migrated rivals can walk all the way from the guild to the dojo and train with no player commands',()=>{
 for(const migrated of [false,true]){
  let g=create(16,1)
  Object.assign(g.hero,{x:-15,y:41})
  g.cancel();g.roads.grade()
  if(migrated){
   const rival=g.roads.civilians.find(m=>m.hunterAI)
   rival.x=rival.home.x=-32
   g=reopen(g)
  }
  const w=g.roads,r=w.d.rival,v=w.civilians.find(m=>m.hunterAI),dojo=w.civilians.find(m=>m.role==='dojo')
  for(const m of w.civilians)assert(g.land.pass(m.x,m.y),m.name)
  const level=r.level,rank=r.rank,home={x:v.x,y:v.y}
  tick(g,200)
  assert(E.dist(v,home)>5&&E.dist(v,dojo)<=1.8)
  tick(g,700)
  assert(r.level>level&&r.rank>rank&&r.hunts>=4)
  assert(!w.d.stars&&!v.hostile)
 }
})

test('a completed walk-in hunt can be reloaded and left by road or optional map travel without carrying the outland into a field',()=>{
 for(const kind of ['road','map']){
  const g=create(16),w=g.roads,e=w.exits.find(o=>o.out!=null)
  Object.assign(g.hero,{x:e.x,y:e.y})
  assert(w.cross(e));assert(!g.enter(0))
  g.contest.end('timeout')
  assert(g.expedition.walked&&!g.contest)
  const x=reopen(g)
  assert(x.expedition?.walked&&!x.contest);tick(x,10)
  if(kind==='road')assert(x.roads.back())
  else assert(x.enter(0))
  assert(!x.expedition&&!x.contest)
  assert.equal(x.s.n,kind==='road'?16:0)
  assert(x.wild&&x.mobs.includes(x.wild))
  assert(x.roads.exits.some(o=>o.side==='D'))
 }
})
