// Run with node --test tests/accept/v18.1.cjs from the repo root.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),{execFileSync}=require('node:child_process')
const read=(file,tag)=>tag?execFileSync('git',['show',tag+':'+file],{encoding:'utf8'}):fs.readFileSync(file,'utf8')
const source=new Map()
function engine(tag,seed=181){
 const math=Object.create(Math)
 math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
 if(!source.has(tag))source.set(tag,['lands','clans','field','challenge','world-kings','guild-rally','field-kings','king-skills'].map(n=>read(n+'.js',tag)).join('\n'))
 return new Function('Math',source.get(tag)+'\nreturn {Adventure,FieldHunt,saveBase,dist,lordOffset,Clock:typeof BattleClock==="function"&&BattleClock}')(math)
}
function field(job=0){
 const E=engine(),s=E.saveBase()
 Object.assign(s,{chosen:true,job,first:false})
 const log=[],g=new E.Adventure(s,(k,v)=>log.push([k,v]))
 const land=g.land,h=g.hero,m=g.mobs[0]
 Object.assign(h,{x:5,y:5})
 land.grid.fill(0)
 Object.assign(m,{x:6,y:5,elite:1,boss:false,life:1e9,max:1e9,dead:0})
 g.mobs=[m];g.target=m
 const cast=(i,at)=>{g.cds[i]=0;g.rage=100;g.manualSkill(i,at)}
 return {g,h,m,E,log,cast}
}
test('30, 60 and 120 Hz give identical damage, positions and loot',()=>{
 function play(fps){
  const {Adventure,saveBase,Clock}=engine(),damage=[],loot=[]
  const g=new Adventure(saveBase(),(k,z)=>{if(k==='damage')damage.push(z.d);if(k==='loot')loot.push(z.g.power)})
  const clock=new Clock()
  g.auto=1
  for(let n=0;n<fps*90;n++)clock.advance(1/fps,dt=>g.update(dt))
  assert(damage.length&&loot.length&&Math.abs(g.clock-90)<1e-6)
  return [damage,loot,g.hero,g.mobs.map(m=>[m.x,m.y,m.life]),g.s.gold,g.s.k]
 }
 const at60=play(60)
 for(const fps of [30,120])assert.deepEqual(play(fps),at60)
})
test('interpolation is display only, no extrapolation across a teleport',()=>{
 const {E,g,h}=field(),c=new E.Clock()
 c.remember(g);h.x+=.2
 assert.equal(c.position(h,.5).x,5.1)
 assert.equal(h.x,5.2)
 h.x+=5
 assert.equal(c.position(h,.5).x,h.x)
})
for(const elite of [0,1])test('third hit distance '+(elite?'elite':'common'),()=>{
 const {m,g,cast}=field(1)
 m.elite=elite
 for(let i=0;i<3;i++)cast(0)
 assert(m.slide)
 while(m.slide)g.slide(m,.05)
 const d=elite?.28:1.75
 assert(Math.abs((m.x-6)/d-1)<.15)
})
test('impact damage, stun, transfer and simultaneous limit',()=>{
 const {g,m}=field()
 m.elite=0
 g.land.grid[7+5*g.land.w]=1
 g.impulse(m,0,9,100)
 for(let n=0;n<6&&m.slide;n++)g.slide(m,.05)
 assert.equal(m.life,m.max-35);assert.equal(m.stopped,.8)
 g.land.grid.fill(0)
 const next={...m,x:m.x+1,life:m.max}
 g.mobs.push(next);g.impulse(m,0,13,100)
 g.slide(m,.05)
 assert.equal(next.life,next.max-20);assert(next.slide)
 for(let i=0;i<20;i++){
  const o={...m,slide:null}
  g.mobs.push(o);g.impulse(o,0,10,100)
 }
 assert.equal(g.mobs.filter(a=>a.slide).length,12)
})
test('10,000 random slides never get stuck in walls or beyond the map',()=>{
 const {Adventure,saveBase}=engine(),g=new Adventure(saveBase()),land=g.land,m=g.mobs[0]
 g.mobs=[m];m.life=m.max=1e10
 let seed=1223
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
 for(let n=0;n<10000;n++){
  do{m.x=rand()*(land.w-1);m.y=rand()*(land.h-1)}while(!land.pass(m.x,m.y))
  g.impulse(m,rand()*2*Math.PI,1+13*rand(),10)
  for(let j=0;j<24&&m.slide;j++){
   g.slide(m,.05)
   assert(land.pass(m.x,m.y)&&m.x>=0&&m.y>=0&&m.x<=land.w-1&&m.y<=land.h-1)
  }
  assert(!m.slide)
 }
})
for(const contest of [false,true])for(const [i,span] of [[1,.30],[4,.24]])test('actual press timing '+(contest?'contest ':'field ')+i,()=>{
 for(const offset of [.001,.026,.049])for(const delta of [-.016,.016]){
  const {Adventure,saveBase,FieldHunt,lordOffset}=engine()
  const g=new Adventure({...saveBase(),chosen:true})
  if(contest){
   g.s.worldKings={epoch:0,salt:10,maps:{}}
   g.lordTime=()=>120-lordOffset(0)+g.clock
   assert(FieldHunt.start(g,true))
  }
  const press=g.clock+offset
  g.manualSkill(i,null,press)
  assert(Math.abs(g.parryUntil-press-span)<1e-6)
  g.clock=press+span+delta
  if(contest)g.contest.skills.impact(g.hero,{origin:g.contest.boss,power:.1,hits:new Set()})
  else g.harm(100,g.mobs[0])
  assert.equal(g.counterUntil>g.clock,delta<0)
 }
})
test('perfect dodge slows enemies only and gives one critical riposte, never from auto',()=>{
 const {g,m,cast,log}=field()
 cast(4);g.harm(100,m)
 assert(g.slowUntil>=.35&&g.counterUntil>=1.2)
 assert.equal(g.enemyTime(.05),.05*.35)
 g.clock+=.4;m.x=g.hero.x+1;g.combo=1;g.traits.crit=-2
 cast(0)
 assert(g.counterUntil<g.clock&&m.posture>=35)
 assert(log.some(([k,v])=>k==='damage'&&v.crit&&v.d===Math.round(g.atk*13999*g.factor(0)*2.45)))
 g.auto=1;g.clock+=3;cast(4);g.harm(100,m);assert(g.counterUntil<g.clock)
})
test('posture, blue warning interrupt, red warning and execution',()=>{
 const {g,m,cast}=field()
 m.boss=true
 const zones=Array.from({length:3},()=>g.zone(g.hero,1,100,.8,1,m))
 assert(zones.some(z=>z.interruptible)&&zones.some(z=>!z.interruptible))
 g.stagger(m,20)
 assert.equal(g.zones.length,2);assert(g.zones.every(z=>!z.interruptible));assert.equal(m.stopped,.9)
 m.boss=false;g.stagger(m,100)
 assert.equal(m.breakTime,2.2)
 const hp=m.life;g.hit(m,100,false);assert.equal(hp-m.life,145)
 m.life=m.max*.24;g.hp=g.max/2;cast(3)
 assert(m.dead&&g.invul>=.6&&g.rage>=30&&g.hp>=.62*g.max)
})
test('charged slash has two power levels and uses release direction',()=>{
 for(const [duration,force] of [[.45,9],[1,13]]){
  const {g,m}=field()
  g.charge(duration,0)
  assert(m.slide&&m.slide.speed===force/2.5)
  assert.equal(m.posture,force===9?30:60)
 }
 const {g,m}=field()
 g.charge(1,Math.PI);assert.equal(m.life,m.max)
})
test('hit stop within any rolling second never exceeds 140 ms',()=>{
 const {Clock}=engine(),clock=new Clock(),hits=[]
 for(let t=0;t<5000;t+=37){
  const n=Math.round(clock.stop(t/1000,.06)*1000)
  if(!t)assert.equal(n,60)
  if(n)hits.push([t,t+n])
 }
 for(let t=0;t<5000;t++)assert(hits.reduce((n,[a,b])=>n+Math.max(0,Math.min(t+1000,b)-Math.max(t,a)),0)<=140)
})


const chains=[
 ['破陣',0,({cast,m,h})=>{cast(4);m.x=h.x+1;cast(2);assert(m.slide&&m.slide.air)}],
 ['迴天',0,({cast,g,m,h})=>{m.x=h.x+3.85;cast(1);g.harm(200,m);cast(3);assert(m.x<h.x+1.6&&m.slide)}],
 ['斷岳',0,({cast,m})=>{cast(2);cast(0);cast(0);assert.equal(m.slide.speed,14/2.5);assert.equal(m.slide.wall,.7)}],
 ['餘燼',1,({cast,g,m,h})=>{cast(4);cast(0);const hp=m.life;g.classTick(.81);assert(m.life<hp)}],
 ['蒸汽爆',1,({cast,g,m})=>{cast(2);cast(3);assert(!g.walls.length&&m.blind===1.5)}],
 ['碎冰',1,({cast,m,g})=>{cast(3);const hp=m.life;cast(0);assert(hp-m.life>9950*2.1*g.atk)}],
 ['毒獸',2,({cast,m,g})=>{cast(2);cast(3);m.poison=0;g.classTick(.01);assert(m.poison>=6)}],
 ['引爆',2,({cast,m})=>{cast(3);cast(0);assert.equal(m.poison,0)}],
 ['替身',2,({cast,g,h})=>{cast(2);const x=h.x;cast(4);const end=h.x;cast(1);assert.equal(h.x,x);assert.equal(g.beast.x,end);assert(g.decoy)}]
]
for(const [name,job,play] of chains)test(name,()=>{
 const f=field(job);play(f)
 assert(f.log.some(([k,v])=>k==='link'&&v.name===name))
})
function simulate(tag,seconds,worker){
 const {Adventure,saveBase,Clock}=engine(tag),s=saveBase()
 let cuts=0
 const count=g=>{const cast=g.skill;g.skill=function(i,...args){if(i===0)cuts++;return cast.call(this,i,...args)}}
 const start=performance.now()
 if(worker){
  const script=read('idle.js',tag),self={postMessage:()=>{}}
  class Offline extends Adventure{constructor(s){super(s);count(this)}}
  new Function('Adventure','BattleClock','self','importScripts',script)(Offline,Clock,self,()=>{})
  self.onmessage({data:{state:s,seconds,mode:1}})
 }else{
  const g=new Adventure(s)
  count(g);g.auto=1
  if(tag)for(let n=0;n<seconds*60;n++)g.update(1/60)
  else{
   const clock=new Clock()
   for(let n=0;n<seconds*60;n++)clock.advance(1/60,dt=>g.update(dt))
  }
 }
 assert(Math.abs(s.seconds-seconds)<.001)
 return {cuts,k:s.k,ms:Math.round(performance.now()-start)}
}
test('one hour auto kills ±10%, no slower, online/offline attacks differ by less than 1%',()=>{
 const before=simulate('v18.0',3600,false),after=simulate(null,3600,false),offline=simulate(null,3600,true)
 console.log({before,after,offline})
 assert(Math.abs(after.k/before.k-1)<=.10)
 assert(after.cuts>=before.cuts)
 assert(Math.abs(after.cuts/offline.cuts-1)<.01)
})
test('eight hour worker ≤2.5× V18.0',()=>{
 const old=simulate('v18.0',28800,true),now=simulate(null,28800,true)
 console.log({old,now});assert(now.ms<=2.5*old.ms)
})

test('an impact between ticks is timed at contact, including the dash shadow',()=>{
 for(const [i,window] of [[1,.30],[4,.24]])for(const offset of [.008,.023,.041])for(const delta of [-.005,.005]){
  const {g,h,m}=field()
  g.zone(h,1,100,offset+window+delta,0,m)
  g.manualSkill(i,null,offset)
  while(g.zones.length){
   g.clock+=.05;g.resolveZones(.05,h)
  }
  assert.equal(g.counterUntil>g.clock,delta<0)
 }
})
test('slide ends cleanly after death and a new map never inherits a combo',()=>{
 const {g,m}=field()
 g.impulse(m,0,13,50,true)
 g.hit(m,m.life,true)
 assert(!m.slide)
 g.linkFrom(4);g.resetEdge()
 assert.equal(g.linkName(2),'')
})
test('no cooldown bypass on an immediate second charged strike',()=>{
 const {g,m}=field()
 g.charge(.9,0);const life=m.life;g.charge(.9,0)
 assert.equal(m.life,life)
})

for(const job of [0,1,2])test('main strikes apply 12 posture per target for job '+job,()=>{
 const {m,g,cast}=field(job)
 g.chain=2;g.chainUntil=1
 cast(2)
 g.classTick(.05)
 assert.equal(m.posture,12)
 g.classTick(.9)
 assert.equal(m.posture,12)
})
test('charged counter consumes the same one-shot riposte as a basic hit',()=>{
 const {m,g,cast}=field()
 cast(4);g.harm(150,m)
 m.x=g.hero.x+1
 g.charge(1,0)
 assert.equal(m.posture,95)
 assert.equal(m.max-m.life,Math.round(54800*g.atk*g.factor(0)*2.45))
 assert(g.counterUntil<g.clock)
})
test('red warning still lands when posture breaks',()=>{
 const {g,h,m}=field()
 const red=g.zone(h,1,400,.22,1,m)
 g.stagger(m,100)
 assert(!red.interruptible&&g.zones.includes(red))
})
test('a lane attack crosses the position vacated by a dodge before the end of the lane',()=>{
 const {g,h,m,cast}=field()
 Object.assign(m,{boss:true,id:1,x:1,y:5,track:{forecast:()=>({x:5,y:5}),note(){}}})
 g.joy={x:0,y:1};g.leaderStrike(m)
 const z=g.zones[0]
 assert.equal(z.path.action,'lane')
 for(let i=1;i<=28;i++){
  const prev={...h}
  if(i===23)cast(4)
  g.clock=i*.05;g.dt=.05;g.resolveZones(.05,prev)
 }
 assert(g.counterUntil>g.clock)
})
