'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const now=1798430400000
function market(){
 const E=load({seed:790,now})
 const g=hero(E,{job:0,n:35,level:790,power:810,grade:5,rank:64})
 g.cancel();g.roads.grade();Object.assign(g.hero,{x:-15,y:41})
 return {E,g,w:g.roads}
}
const raw=g=>JSON.stringify({...g.s,roads:g.roads.save()})
const reopen=(E,g)=>new E.Adventure(E.HeroArchive.validate(raw(g)))
function tick(g,n){for(let i=0;i<n;i++)g.update(.05)}
test('a slain shopkeeper stays dead through a week, an area crossing, a job change and two reloads',()=>{
 const {E,g,w}=market(),m=w.living.find(v=>v.role==='fence')
 const before=w.living.length
 Object.assign(g.hero,m.home);assert(w.draw(m));w.hit(m,1e9)
 assert(m.dead&&m.life===0&&w.service!==m)
 const gold=g.s.gold;w.serviceAt(m);assert.equal(g.s.gold,gold)
 w.star(0);w.fill();w.d.seconds+=7*86400;tick(g,60)
 assert.equal(w.living.length,before-1)
 const west=w.exits.find(e=>e.side==='W')
 Object.assign(g.hero,west);w.cross(west)
 g.changeJob(1)
 const x=reopen(E,g)
 x.roads.cross(x.roads.exits.find(e=>e.side==='E'))
 const y=reopen(E,x),r=y.roads
 assert.equal(r.living.length,before-1)
 assert(r.civilians.find(v=>v.uid===m.uid).dead&&r.roll.fallen[m.uid])
 assert(!r.civilians.some(v=>v.subFor||v.role==='fence'&&!v.dead))
 assert.equal(market().w.living.length,before)
})
test('the whole town can be emptied, the last attack cannot start a new pursuit, and no court, retinue or counterattack returns',()=>{
 const {E,g,w}=market()
 const ids=new Set(w.living.map(v=>v.uid))
 assert.equal(ids.size,17)
 w.d.red=true;w.star(7);w.fill();w.startWar()
 for(const m of w.army)w.hit(m,1e9,true)
 w.fill();assert.equal(w.army.length,0)
 for(const m of w.civilians.filter(v=>v.battle))w.hit(m,1e9)
 w.siege.flag=true;w.hit(w.king,1e9);w.decree()
 assert(w.d.crowned&&w.king.dead)
 for(const m of w.living.slice()){
  Object.assign(g.hero,m.home)
  assert(w.draw(m),m.role);w.hit(m,1e9);assert(m.dead)
 }
 tick(g,10)
 assert(w.d.city.cleared&&w.empty&&!w.active)
 assert.equal(w.events.filter(e=>e.type==='cleared').length,1)
 const x=reopen(E,g),r=x.roads
 r.d.seconds+=86400*365
 const pos=[x.hero.x,x.hero.y],id=r.d.id
 x.press=true;tick(x,80);x.press=false
 assert.deepEqual([x.hero.x,x.hero.y],pos)
 r.startWar(true);r.startWar();r.fill()
 assert.equal(r.d.id,id)
 assert(r.d.crowned&&!r.siege&&r.king.dead&&!r.active&&r.empty&&!r.army.length&&!r.friends.length)
 assert(!r.civilians.some(v=>ids.has(v.uid)&&!v.dead))
 assert.equal(r.roll.lost,1000)
})
test('a retreat reuses wounded guards, never a dead guard, even after saving off duty',()=>{
 const {g,w,E}=market()
 w.d.red=true;w.star(4);w.fill()
 const [fallen,injured]=w.army
 const ids=new Set(w.army.map(v=>v.uid));assert.equal(ids.size,160)
 w.hit(fallen,1e9);w.hit(injured,3800)
 const hp=injured.life
 w.star(0);w.fill()
 assert.equal(w.roll.rest.length,159)
 const bad=JSON.parse(raw(g))
 bad.roads.city.roll.rest[1][0]=bad.roads.city.roll.rest[0][0]
 assert.throws(()=>E.HeroArchive.validate(JSON.stringify(bad)))
 const r=reopen(E,g).roads
 r.d.red=true;r.star(4);r.fill()
 assert.equal(r.army.length,159)
 assert(r.army.every(m=>ids.has(m.uid)&&m.uid!==fallen.uid))
 assert.equal(r.army.find(m=>m.uid===injured.uid).life,hp)
 for(const m of r.army)r.hit(m,1e9,true)
 r.fill();r.star(0);r.fill();r.star(4);r.fill()
 assert.equal(r.army.length,0);assert.equal(r.roll.posted,160)
 r.star(5);r.fill()
 assert(!r.army.some(m=>m.rank>=0||ids.has(m.uid)))
})
test('palace casualties remain vacant on the next siege, and losing the throne never resurrects the emperor',()=>{
 const {E,w,g}=market()
 w.startWar();w.d.red=true
 const [lost,injured]=w.civilians.filter(v=>v.battle)
 w.hit(lost,1e9);w.hit(injured,2000)
 w.lose()
 const r=reopen(E,g).roads
 r.startWar();r.d.red=true
 assert.equal(r.civilians.filter(v=>v.battle).length,23)
 assert(!r.civilians.some(v=>v.uid===lost.uid))
 assert.equal(r.civilians.find(v=>v.uid===injured.uid).life,injured.life)
 r.hit(r.king,1e9);r.lose();r.startWar()
 assert(r.king.dead)
})
test('seven-star deployment keeps lanes clear and caps simultaneous windups at two',()=>{
 const {g,w,E}=market()
 g.invul=60;w.draw(w.civilians[0]);w.star(7);w.fill()
 assert.equal(w.army.length,1000)
 assert.equal(new Set(w.army.map(m=>m.x+','+m.y)).size,1000)
 assert(w.army.every(m=>E.dist(m,g.hero)>=6.9&&g.land.pass(m.x,m.y)))
 let peak=0,told=false
 for(let i=0;i<160;i++){
  g.update(.05)
  peak=Math.max(peak,w.army.filter(v=>E.dist(g.hero,v)<2.85).length)
  assert(w.pending.size<=2);told||=w.pending.size>0
  assert(w.roll.posted===1000&&w.army.length+w.roll.lost===1000)
 }
 assert(told&&peak>0&&peak<=8,'peak '+peak)
})
test('legacy deaths and substitutes migrate permanently, clumped troops keep identities on dispersal',()=>{
 const {g,w,E}=market()
 w.d.red=true;w.star(4);w.fill()
 const old=JSON.parse(raw(g)),p=old.roads.state
 delete old.roads.city.roll
 const v=p.civilians.find(v=>v.role==='inn')
 v.dead=true;v.life=0;v.recover=1
 p.civilians.push({...v,dead:false,life:100,uid:++old.roads.id,subFor:v.uid})
 for(const row of p.army){row[3]=-15;row[4]=41}
 const x=new E.Adventure(E.HeroArchive.validate(JSON.stringify(old))),r=x.roads
 assert.equal(r.army.length,160);assert.equal(r.army[4].x,-15)
 tick(x,2)
 assert.equal(new Set(r.army.map(m=>m.uid)).size,160)
 assert(r.army.filter(m=>E.dist(m,x.hero)<=2).length<=2)
 assert(r.roll.fallen[v.uid]&&!r.civilians.some(m=>m.subFor))
})
