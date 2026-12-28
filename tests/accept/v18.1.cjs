const test=require('node:test'),assert=require('node:assert/strict')
const engine=require('../../docs/review-v17/evidence/engine.cjs')
function hero(job=0){
 const E=engine(52)
 return new E.Adventure({...E.saveBase(),chosen:true,job})
}
test('fixed step reproduces a fight across refresh rates',()=>{
 function run(rate){
  let g=hero()
  g.auto=1
  for(let i=0;i<rate*40;i++)g.frameStep(1/rate)
  return [g.clock,g.hero,g.hp,g.s.k,g.s.drops,g.s.gold,g.mobs.map(m=>m.life)]
 }
 assert.deepEqual(run(30),run(60));assert.deepEqual(run(60),run(120))
})
test('impulse mass, wall impact and 10000 safe trajectories',()=>{
 let g=hero(),h=g.hero
 g.mobs=[]
 const m=g.spawn({...h})
 for(let k of [0,1]){
  Object.assign(m,h,{elite:k})
  g.impulse(m,0,7,1)
  for(let i=0;i<15;i++)g.slide(.05)
  assert(Math.abs(m.x-h.x-(k?.28:1.75))<.03)
 }
 let impacts=0
 const rand=engine().rng(22)
 for(let i=0;i<10000;i++){
  Object.assign(m,g.land.free[Math.floor(rand()*g.land.free.length)],{life:1000,elite:0})
  g.impulse(m,rand()*Math.PI*2,13,200)
  for(let n=0;n<20;n++)g.slide(.05)
  assert(g.land.pass(m.x,m.y))
  if(m.life<1000){assert(m.stopped>0);impacts++}
 }
 assert(impacts>100)
})
test('timed block, perfect evade, automatic play and time carry',()=>{
 for(const id of [1,4])for(const auto of [0,1]){
  let g=hero()
  g.auto=auto;g.acc=.033;g.skill(id,null,true)
  if(!auto)assert(Math.abs(g.parryUntil-g.clock-.033-(id===1?.3:.24))<.001)
  g.harm(100,g.mobs[0])
  assert.equal(g.counterUntil>0,!auto)
  if(!auto&&id===4){assert(g.slowUntil>g.clock);assert.equal(g.edge(g.mobs[0]),2.45)}
 }
})
test('interrupt, posture, charged blow and execution',()=>{
 const g=hero()
 g.mobs=[];const v=g.spawn({x:g.hero.x+1,y:g.hero.y},1)
 v.wind=1;v.life=v.max=1e7
 g.charge(1,0)
 assert(v.life<v.max&&v.stopped>0&&!v.wind)
 g.stagger(v,60);assert(v.broken>g.clock)
 v.life=.23*v.max;g.rage=100;g.skill(3,null,true)
 assert(v.dead&&g.invul>0&&g.rage>=30)
})
for(let j=0;j<3;j++)for(let n=0;n<3;n++)test('combo '+j+' / '+n,()=>{
 const g=hero(j),[a,b]=[[[4,2],[1,3],[2,0]],[[4,0],[2,3],[3,0]],[[2,3],[3,0],[4,1]]][j][n]
 g.mobs=[];g.target=g.spawn({x:g.hero.x+1,y:g.hero.y},1)
 g.target.life=g.target.max=1e8;g.rage=100
 g.skill(a,null,true)
 if(!j&&a===1)g.harm(100,g.target)
 if(a===4)Object.assign(g.target,{x:g.hero.x+1,y:g.hero.y})
 if(!j&&a===2){g.chain=2;g.chainUntil=1}
 g.skill(b,null,true)
 assert.equal(g.comboId,j*3+n)
})
test('hit stop bounded in rolling window',()=>{
 let g=hero(),total=0
 for(let i=0;i<50;i++)total+=g.freeze(.06,i*.019)
 assert(total>0&&total<=.140001)
})
test('charge takes a banked riposte exactly once and respects its own cooldown',()=>{
 const g=hero();g.mobs=[]
 const m=g.spawn({...g.hero,x:g.hero.x+.4},1)
 m.life=m.max=1e8;g.counterUntil=g.clock+1.25
 g.charge(1,0);assert(g.counterUntil<g.clock)
 const hp=m.life;g.charge(1,0);assert.equal(hp,m.life)
})
for(const j of [1,2])test('main technique builds posture only once on cast, job '+j,()=>{
 const g=hero(j);g.mobs=[]
 const m=g.spawn({...g.hero,x:g.hero.x+.5},1);m.life=m.max=1e8;g.target=m
 g.manualSkill(2,m);assert.equal(m.posture,12);g.classTick(.05);assert.equal(m.posture,12)
})
