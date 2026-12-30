'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
function market(job=0,level=790,power=810,seed=790){
 const g=hero(load({seed,now:1798430400000}),{job,n:35,level,power,grade:5,rank:64})
 g.joy.x=-1
 for(let i=0;i<170&&g.hero.x>-15;i++)g.update(.05)
 g.joy.x=0
 assert.equal(g.roads.place(),'赤沙市集')
 return g
}
test('direct street strike requires 40, cancels AFK and breaks the inn door with the body',()=>{
 for(const level of [39,40,180,790]){
  const g=market(0,level),w=g.roads,m=w.civilians[0]
  g.auto=2
  assert.equal(w.draw(m),level>=40)
  if(level<40){assert.equal(w.d.stars,0);assert.equal(g.auto,2);continue}
  assert.equal(g.auto,0);assert.equal(w.d.stars,1)
  for(let i=0;i<10;i++)g.update(.05)
  assert.ok(w.props.find(v=>v.name==='木門').dead)
 }
})
test('wounded hero holds attack through the east gate, no reset or re-entry',()=>{
 const g=market(),w=g.roads,h=g.hero
 w.draw(w.civilians[0]);g.press=true;g.joy.x=1
 g.hp=g.max*.5;g.rest=20;g.cds[1]=12
 for(let i=0;i<120&&h.x<.5;i++)g.update(.05)
 assert.ok(h.x>0&&g.hp<g.max&&g.cds[1]>6)
 assert.ok(g.press&&w.army.length&&w.d.stars)
 assert.equal(h,g.hero);assert.equal(g.joy.x,1)
})
test('all four stars in sequence, real generals, perfect guard, single-use loot and reload',()=>{
 const g=market(),w=g.roads,stars=[],musters=[]
 w.observe=e=>{if(e.type==='stars')stars.push(e.stars);if(e.type==='muster')musters.push(e.fielded)}
 w.draw(w.civilians[0]);g.press=true
 for(let i=0;i<600&&!w.d.counters;i++){
  if(w.tell?.left<=.22&&!g.cds[1])g.manualSkill(1)
  g.update(.05)
 }
 assert.deepEqual(stars,[1,2,3,4]);assert.equal(w.d.counters,1)
 assert.equal(g.rage,100)
 assert.equal(w.army.filter(v=>v.rank>=0).length,8)
 assert.deepEqual(musters,[7,30,80,160])
 assert.equal(new Set(w.army.map(v=>v.uid)).size,w.roll.posted-w.roll.lost)
 assert.ok(w.army.every(v=>v.life>0&&v.cd!=null&&v.speed>0&&g.land.pass(v.x,v.y)))
 const o=g.pickups.find(o=>o.event)
 assert.ok(o);g.collect(o);const gold=g.s.gold;g.collect({...o});assert.equal(g.s.gold,gold)
 const restored=new g.constructor(JSON.parse(JSON.stringify({...g.s,roads:w.save()})))
 assert.equal(restored.roads.d.stars,4);assert.equal(restored.hp,g.hp)
 assert.deepEqual(restored.cds,g.cds);assert.deepEqual(restored.roads.army.map(v=>v.uid),w.army.map(v=>v.uid))
})
test('all professions fight up to seven, seize flag, kill one emperor and hold the throne without guild',()=>{
 for(let job=0;job<3;job++){
  const g=market(job),w=g.roads,d=w.d,h=g.hero,seq=[],stars=[]
  w.observe=e=>{
   if(e.type==='stars')stars.push(e.stars)
   if(['war','emperor','flag','crown'].includes(e.type))seq.push(e.type)
  }
  w.draw(w.civilians[0]);g.press=true
  for(let i=0;i<1900&&!d.crowned;i++){
   if(w.tell?.left<.24&&!g.cds[1])g.manualSkill(1)
   if(d.counters&&g.rage===100&&!g.cds[3])g.manualSkill(3)
   if(d.stars===7){
    const p=!d.war?.flag?w.standard:!w.king.dead?w.king:w.throne
    g.joy.x=Math.abs(p.x-h.x)>.3?Math.sign(p.x-h.x):0
    g.joy.y=Math.abs(p.y-h.y)>.35?Math.sign(p.y-h.y):0
    if(!g.cds[2])g.manualSkill(2)
   }
   g.update(.05)
  }
  assert.deepEqual(stars,[1,2,3,4,5,6,7,0])
  assert.deepEqual(seq,['war','flag','emperor','crown'])
  assert.ok(d.crowned&&d.seal&&w.king.dead&&g.hero===h&&d.best>=300&&d.best<=w.roll.posted+w.civilians.length+40)
  assert.equal(g.social.clan,-1);assert.equal(w.army.length,0)
  assert.ok(!g.social.data.sieges)
 }
})
test('only one on-site recovery per pursuit and the second loss results in arrest',()=>{
 const g=market(),w=g.roads
 w.draw(w.civilians[0]);w.star(4);g.invul=0
 g.harm(g.max*4,w.civilians[0]);assert.equal(w.d.rising,.85)
 for(let i=0;i<17;i++)g.update(.05)
 assert.equal(g.hp,g.max*.8);assert.equal(g.rage,100);assert.equal(g.invul,3)
 g.invul=0;g.harm(g.max*4,w.civilians[0])
 assert.ok(w.d.cuffs);assert.equal(g.s.company.loot.length,1)
})
test('walk the full six-by-six road network in both directions and return via dungeon and outland exits',()=>{
 const E=load({seed:50,now:1798430400000}),g=hero(E,{n:0,level:790,power:810}),w=g.roads,h=g.hero
 const visited=new Set([0])
 const walk=e=>{
  assert.ok(e&&!e.locked)
  w.grade();g.tap(e)
  const before=g.land
  for(let i=0;i<780&&g.land===before;i++)g.update(.05)
  assert.notEqual(g.land.seed,before.seed,e.name)
  assert.equal(g.hero,h);visited.add(g.s.n)
 }
 const path=[]
 for(let r=0;r<6;r++){
  for(let i=0;i<5;i++)path.push(r%2?'W':'E')
  if(r<5)path.push('N')
 }
 for(let side of path)walk(w.exits.find(e=>e.side===side))
 assert.equal(visited.size,36)
 for(let side of path.reverse())walk(w.exits.find(e=>e.side===({N:'S',E:'W',W:'E'})[side]))
 assert.equal(g.s.n,0)
 walk(w.exits.find(e=>e.raid));assert.equal(g.s.raid,true)
 walk(w.exits[0]);assert.equal(g.s.raid,false)
 walk(w.exits.find(e=>e.out===0));assert.ok(g.expedition&&g.contest)
 walk(w.exits[0]);assert.ok(!g.contest&&!g.expedition&&g.s.n===0)
})
test('trade, confiscation and recovery preserve the original equipment UID',()=>{
 const g=market(),w=g.roads
 const trader=w.civilians.find(m=>m.role==='cart')
 Object.assign(g.hero,{x:trader.x,y:trader.y})
 w.serviceAt(trader);assert.equal(w.d.city.goods,2)
 const fence=w.civilians.find(m=>m.role==='fence'),gold=g.s.gold
 Object.assign(g.hero,{x:fence.x,y:fence.y});w.serviceAt(fence)
 assert.equal(w.d.city.goods,0);assert.ok(g.s.gold>gold)
 const uid=g.s.equipped.map(v=>v.uid)
 w.capture({role:'rival',name:'赤鴉幫'})
 const stolen=g.s.company.loot[0].gear
 assert.ok(uid.includes(stolen.uid))
 for(let i=0;i<245;i++)g.update(.05)
 const rival=w.civilians.find(m=>m.role==='nemesis')
 Object.assign(g.hero,{x:rival.x,y:rival.y});w.draw(rival);w.hit(rival,1e7)
 assert.ok(g.s.equipped.some(m=>m?.uid===stolen.uid))
 assert.equal(g.s.company.loot.length,0)
})
test('turning away with no line of sight clears stars progressively and a defender can lose the throne',()=>{
 const g=market(),w=g.roads,d=w.d
 w.draw(w.civilians[0]);w.star(3);w.sheath()
 d.last={x:30,y:32};d.unseen=2
 for(const v of w.civilians)v.hostile=false
 for(let i=0;i<480;i++)g.update(.05)
 assert.equal(d.stars,0)
 d.crowned=true;d.nextRaid=d.seconds;g.update(.05)
 assert.ok(w.siege.defend);assert.equal(w.friends.length,19)
 for(let i=0;i<1200&&d.crowned;i++)g.update(.05)
 assert.equal(d.crowned,false)
})

test('peaceful dialogue never triggers a service, payment, or draw, and changing profession preserves a pursuit',()=>{
 const g=market(),w=g.roads,bank=g.s.gold
 for(const m of w.civilians){
  Object.assign(g.hero,{x:m.x,y:m.y})
  w.talk(m)
  assert.equal(w.d.stars,0);assert.equal(g.s.gold,bank)
 }
 Object.assign(g.hero,{x:-15,y:41});w.draw(w.civilians[0])
 g.cds[2]=3;const h=g.hero
 g.changeJob(1)
 assert.equal(g.s.job,1);assert.equal(w.d.stars,1);assert.equal(g.cds[2],3)
 assert.equal(g.hero,h)
})
test('one sweep of 100 real troops has a single 55ms stop and leaves 60 survivors without replacements',()=>{
 const g=market(),w=g.roads
 w.d.red=true;w.star(4);w.fill()
 const units=w.army.filter(v=>v.rank<0).slice(0,100)
 for(let v of w.army){v.x=-35;v.y=41}
 for(let v of units){v.x=-15;v.y=40}
 const old=new Set(w.army.map(v=>v.uid))
 w.cadence=2;w.swing(0,1,0)
 assert.equal(w.d.total,100)
 assert.equal(g.timer.stops.length,1)
 assert.ok(Math.abs(g.timer.stops[0].length-.055)<1e-6)
 w.fill()
 assert.equal(w.army.filter(m=>!old.has(m.uid)).length,0)
 assert.equal(w.roll.lost,100);assert.equal(w.army.length,60)
 for(let i=0;i<5;i++)w.impact(4,false)
 assert.ok(g.timer.stops.reduce((v,t)=>v+t.length,0)<=.140001)
})
test('survivors of one thousand distinct troops persist in a compact save, no second clock or duplicated drops',()=>{
 const E=load({seed:33}),g=hero(E,{level:790,power:810,n:35}),w=g.roads
 Object.assign(g.hero,{x:-15,y:41})
 w.draw(w.civilians[0]);w.star(7);w.fill();g.press=true
 assert.equal(new Set(w.army.map(m=>m.uid)).size,1000)
 for(let i=0;i<80;i++)g.update(.05)
 const raw=JSON.stringify({...g.s,roads:w.save()})
 assert.ok(Buffer.byteLength(raw)<280000)
 const x=new E.Adventure(E.HeroArchive.validate(raw))
 assert.equal(x.clock,g.clock);assert.equal(x.hp,g.hp)
 assert.deepEqual(x.roads.army.map(m=>[m.uid,m.x,m.y,m.life,m.cd]),w.army.map(m=>[m.uid,m.x,m.y,m.life,m.cd]))
 assert.equal(new Set(x.roads.army.map(m=>m.uid)).size,1000-w.roll.lost)
 assert.ok(x.roads.army.every(m=>m.life>0))
 assert.equal(x.pickups.length,g.pickups.length)
 x.update(.05);assert.equal(x.clock,g.clock+.05)
})
test('same street slash at three input rates uses the real loadout for every profession',()=>{
 for(let j=0;j<3;j++){
  const measure=(power,fps)=>{
   const g=market(j,180,power,33),w=g.roads
   w.d.red=true;w.civilians[0].hostile=true
   w.swing(0,1,Math.PI)
   const first=w.damage
   g.press=true;w.star(1)
   for(let f=0;f<fps*2;f++)g.frameStep(1/fps)
   return [first,w.cadence,w.d.total,w.d.stars]
  }
  const high=measure(810,60),low=measure(25,60)
  assert.ok(high[0]>low[0])
  for(let fps of [30,120])assert.deepEqual(measure(810,fps),high)
 }
})
test('all eight services have walking routes before the siege and a directed dash vaults walls but never the gate',()=>{
 const g=market(),w=g.roads,h=g.hero
 for(const a of w.landmarks.filter(m=>m.shop)){
  const path=w.path(h,a)
  assert.ok(path.length&&Math.hypot(path.at(-1).x-a.x,path.at(-1).y-a.y)<.7,a.name)
 }
 Object.assign(h,{x:-9,y:36})
 g.joy.x=1;g.manualSkill(4)
 assert(h.x>-8&&w.events.some(e=>e.type==='vault'))
 assert.equal(w.d.stars,0)
 Object.assign(h,{x:-15,y:27})
 g.joy.x=0;g.joy.y=-1;g.cds[4]=0;g.manualSkill(4)
 assert(h.y>26)
})

test('all eight shops have a real door, walls and walkable floor, including jail and breakout after reload',()=>{
 const g=market(),w=g.roads,d=w.d
 for(const a of w.landmarks.filter(a=>a.shop)){
  assert.equal(w.room(a),a)
  assert.ok(g.land.pass(a.x,a.y)&&g.land.pass(a.x,a.y+2))
  assert.equal(w.block(a.x,a.y-2).name,'木門')
  assert.equal(g.land.pass(a.x-2,a.y),false)
 }
 w.draw(w.civilians[0]);w.capture()
 assert.equal(w.army.length,0)
 const start={...g.hero}
 for(let i=0;i<20;i++)g.update(.05)
 assert.ok(Math.hypot(g.hero.x-start.x,g.hero.y-start.y)<=5.01)
 const next=new g.constructor(JSON.parse(JSON.stringify({...g.s,roads:w.save()})))
 assert.equal(next.roads.d.cuffs,d.cuffs)
 for(let i=0;i<210&&next.roads.d.escort!==2;i++)next.update(.05)
 const a=next.roads
 assert.equal(a.d.escort,2);assert.equal(a.place(),'大牢')
 assert.ok(a.block(a.jail.x,a.jail.y-2))
 a.escape()
 assert.ok(!a.d.cuffs&&a.d.red&&a.d.stars&&!a.block(a.jail.x,a.jail.y-2))
 assert.ok(a.events.some(v=>v.type==='escape'&&v.prison))
})
test('a conquered province has an independent garrison, first oath, taxation, rebellion and no second reward',()=>{
 for(let region=0;region<6;region++){
  const E=load({seed:790}),g=hero(E,{n:region*6,level:790,power:810,grade:5,rank:64}),w=g.roads
  const d=w.d,c=d.city
  Object.assign(g.hero,g.land.gate);d.crowned=true;d.owner='義軍';g.q.wins=1
  const jade=g.s.jade
  const conquer=()=>{
   w.serviceAt();assert.equal(c.front.region,region)
   const troops=w.civilians.filter(m=>m.role==='provinceGuard')
   assert.equal(troops.length,6+region*2);w.serviceAt()
   assert.equal(c.regions.length,0)
   for(const v of troops)w.hit(v,1e8)
   assert.equal(c.front.remaining,0)
   w.serviceAt();assert.equal(c.regions[0],region)
   assert.ok(!w.active&&!c.front);assert.equal(g.s.jade,jade+80)
  }
  conquer()
  Object.assign(g.hero,w.throne);c.rackets=3
  for(let i=0;i<2;i++){d.seconds+=200;w.serviceAt()}
  assert.equal(c.regions.length,0);assert.equal(c.provinces[region].loyalty,0)
  Object.assign(g.hero,g.land.gate);conquer()
 }
})
test('a guild can yield twice without dying in a formal challenge',()=>{
 const g=market(),w=g.roads,m=w.civilians.find(m=>m.role==='guild')
 Object.assign(g.hero,m.home)
 w.serviceAt(m);w.hit(m,1e8)
 assert.ok(w.d.city.guild&&!w.d.city.dissolved&&!m.dead&&m.life===1)
 w.star(0);w.fill();w.d.seconds+=46;g.update(.05)
 assert.ok(!m.dead);w.serviceAt(m);w.hit(m,1e8)
 assert.ok(w.d.city.dissolved&&m.friend)
 assert.ok(w.landmarks.some(a=>a.name==='義軍總舵'))
})
test('each side projects its neighbour on the same plane, including the first frame of a reversal',()=>{
 const E=load({seed:37})
 for(const side of ['N','S','E','W']){
  const g=hero(E,{n:16,level:790,power:810}),w=g.roads
  const e=w.exits.find(a=>a.side===side)
  w.grade();w.warm(e)
  const old=g.land,offset=w.offset(e,w.pendingTiles.get(e))
  Object.assign(g.hero,{x:e.x,y:e.y})
  w.cross(e)
  assert.ok(Math.abs(g.hero.x+offset.x-e.x)<.001&&Math.abs(g.hero.y+offset.y-e.y)<.001)
  const back=w.exits.find(a=>a.n===16),tile=w.pendingTiles.get(back),inverse=w.offset(back,tile)
  assert.equal(tile,old)
  assert.equal(offset.x+inverse.x,0);assert.equal(offset.y+inverse.y,0)
 }
})
test('24 palace guards and four captains remain visible, hostile and physically vulnerable during attack and defence',()=>{
 for(const defend of [false,true]){
  const g=market(),w=g.roads,d=w.d
  d.red=true;d.crowned=defend
  w.startWar(defend)
  if(!defend)w.command()
  const guard=w.civilians.filter(m=>m.battle)
  assert.equal(new Set(guard.map(v=>v.uid)).size,24)
  assert.equal(guard.filter(m=>m.captain).length,4)
  assert.equal(w.friends.filter(m=>m.battle).length,19)
  for(const m of guard){
   assert.equal(m.role,'garrison')
   assert.ok(w.here(m)&&w.targetable(m)&&w.near(m,.1).includes(m))
  }
  Object.assign(g.hero,{x:-15,y:defend?29:22})
  g.press=true
  for(let i=0;i<100&&!guard.some(m=>m.dead);i++)g.update(.05)
  assert(guard.some(m=>m.dead))
  assert(guard.every(m=>m.life<m.max||!m.dead))
  if(defend){
   for(let i=0;i<240&&d.war;i++){
    const m=guard.find(v=>!v.dead)
    if(m){g.joy.x=Math.sign(m.x-g.hero.x);g.joy.y=Math.sign(m.y-g.hero.y)}
    g.update(.05)
   }
   assert.ok(!d.war&&d.crowned&&d.why==='守城成功')
  }
 }
})
