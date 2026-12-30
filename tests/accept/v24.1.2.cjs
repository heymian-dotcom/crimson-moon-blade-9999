'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const TideBattle=require('../../tide.js')
function fight(job=0,seed=18){
 return new TideBattle({job,seed,width:393,height:659})
}
function run(g,seconds,action=()=>{}){
 for(let n=0;n<seconds*30&&!g.over;n++){action(g,n);g.step(1/30)}
}
function crowded(g){
 const list=g.enemies
 assert.equal(list.length,160)
 assert.equal(new Set(list).size,160)
 assert.equal(list.filter(e=>e.boss).length,8)
 const quadrants=[0,0,0,0]
 for(const e of list){
  assert(e.hp>0&&e.hp<=e.max)
  assert(Math.abs(e.x)<=g.width/2&&Math.abs(e.y)<=g.height/2)
  quadrants[+(e.x>0)+2*(e.y>0)]++
 }
 assert(Math.min(...quadrants)>=12,quadrants.join(','))
}
test('the arena starts full, with real targets on all four sides in both orientations',()=>{
 for(const [w,h] of [[320,568],[393,659],[844,390],[1280,720],[768,1024]]){
  const g=new TideBattle({job:0,width:w,height:h,seed:23})
  crowded(g)
  assert.equal(new Set(g.enemies.map(e=>e.x+','+e.y)).size,160)
  assert(Math.min(...g.enemies.filter(e=>e.boss).map(e=>e.hp))>=30)
  const before=new Map(g.enemies.map(e=>[e.id,{x:e.x,y:e.y}]))
  run(g,.45)
  assert(g.enemies.filter(e=>Math.hypot(e.x-before.get(e.id).x,e.y-before.get(e.id).y)>.025).length>=140)
 }
})
test('a held attack cleaves groups, keeps the field populated and builds an actual chain for each job',()=>{
 for(let job=0;job<3;job++){
  const g=fight(job)
  g.held=true
  run(g,.1)
  assert(g.kills>=3)
  const first=g.kills
  const swings=[]
  run(g,12,(g,n)=>{
   if(n%30===0)crowded(g)
   if(g.attacks>swings.length&&swings.length<6){
    const strike=g.fx.find(f=>f.which===g.attacks&&(f.kind==='cut'||f.kind==='spin'))
    swings.push(strike?.kind)
   }
  })
  assert.deepEqual(swings,['cut','cut','spin','cut','cut','spin'])
  assert(g.kills>=first+55&&g.best>=35&&g.rage===100,[job,g.kills,g.best,g.rage].join(','))
  assert(!g.over)
  assert(g.enemies.some(e=>e.id>160))
  const before=g.kills
  assert(g.command('burst'))
  assert(g.kills-before>=25)
  assert(!g.command('burst'))
  crowded(g)
 }
})
test('dash cuts along the path, cannot be spammed and preserves the crowd on rotation',()=>{
 const g=fight()
 g.move(1,0)
 assert(g.command('rush'))
 const k=g.kills
 assert(k>0&&g.hero.x>0)
 assert(!g.command('rush'))
 const f=g.enemies.map(e=>[e.id,e.hp])
 g.resize(822,390)
 crowded(g)
 assert.deepEqual(g.enemies.map(e=>[e.id,e.hp]),f)
 assert.equal(g.kills,k)
 assert(Math.abs(g.hero.x)<g.width/2)
})
test('a timed parry counters a real commander strike and grants a full special',()=>{
 const g=fight()
 run(g,8,(g,n)=>{
  if(g.threat&&g.threat.left<=.25&&!g.guardCd&&g.counters===0)assert(g.command('guard'))
 })
 assert.equal(g.counters,1)
 assert.equal(g.rage,100)
 assert(g.kills>0)
 // A large group of fallen soldiers can also fill the rage bar. Isolate
 // the counter bonus with high-HP generals who all survive the same parry.
 const bosses=fight()
 bosses.enemies=bosses.enemies.filter(e=>e.boss)
 run(bosses,4,g=>{if(g.threat?.left<=.25&&!g.guardCd)g.command('guard')})
 assert.equal(bosses.counters,1)
 assert.equal(bosses.kills,0)
 assert.equal(bosses.rage,100)
 assert(bosses.command('burst'))
})
test('an idle hero gets surrounded, rises once and loses, and the results stay frozen',()=>{
 const g=fight()
 run(g,90)
 assert(g.over&&g.risen&&g.hp===0)
 const final=JSON.stringify(g)
 for(const k of ['hit','guard','rush','burst'])assert(!g.command(k))
 g.step(.1)
 assert.equal(JSON.stringify(g),final)
})
test('the endless assault stays bounded after thousands of reinforcements',()=>{
 for(let job=0;job<3;job++){
  const g=fight(job,96)
  g.held=true
  run(g,180,(g,n)=>{
   if(g.threat&&g.threat.left<=.22)g.command(g.guardCd?'rush':'guard')
   if(g.rage>=100&&!g.burstCd)g.command('burst')
   if(n%45===0)g.move(Math.cos(n*.05),Math.sin(n*.05))
   if(n%300===0)crowded(g)
  })
  assert(g.kills>=700&&g.generals>0,[job,g.kills,g.generals,g.elapsed].join(','))
  assert(g.fx.length<=180)
  assert(Number.isFinite(g.hp)&&g.hp<=100)
 }
})
test('a guard on the green cue or a dash out of range can each answer the same heavy attack',()=>{
 for(const skill of ['guard','rush']){
  const g=fight()
  for(let i=0;i<180&&(!g.threat||g.threat.left>.35);i++)g.step(1/30)
  assert(g.threat&&g.threat.left<=.35)
  g.move(1,0)
  assert(g.command(skill));assert(!g.command(skill))
  g.move(0,0)
  if(skill==='rush')assert(Math.hypot(g.hero.x-g.threat.x,g.hero.y-g.threat.y)>g.threat.radius)
  run(g,.4)
  assert.equal(g.counters,1)
  assert.equal(g.rage,100)
  assert(g.cover>0)
 }
})
test('the first lethal blow powers a comeback and the next lethal blow ends the run',()=>{
 const g=fight()
 g.harm(100)
 assert(g.risen&&g.rising>0&&!g.over&&!g.command('hit'))
 run(g,.8)
 assert(g.cover>2.9&&g.hp>=80&&g.rage===100)
 assert(g.command('burst'))
 g.harm(200)
 assert(!g.over&&g.hp>=80)
 run(g,3.2)
 g.harm(200)
 assert(g.over&&g.hp===0)
})
test('a long break resets the current streak but preserves the best and total',()=>{
 const g=fight()
 g.held=true;run(g,2)
 g.held=false;const n=g.kills
 run(g,3.4)
 assert(n>0)
 assert.deepEqual([g.kills,g.best,g.combo],[n,n,0])
})
