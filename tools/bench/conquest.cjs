'use strict'
// Start at the last market frame of the six-front recording, then walk
// through legal exits to each garrison. After the initial import the only
// controls are normal key or touch events. The driver reads passable squares,
// never moves a character or issues engine commands.
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs')
const path=require('node:path'),assert=require('node:assert/strict')
const vm=process.env.WEBKIT?'webkit':'chromium'
const defend=process.env.DEFEND==='1',touch=process.env.TOUCH==='1',capture=process.env.CAPTURE==='1'
const fps=Number(process.env.RATE||10)
const input=process.env.CONQUEST_REPLAY
const tape=input?JSON.parse(readFileSync(input,'utf8')):null
assert([10,20,30].includes(fps))
if(touch)assert.equal(vm,'chromium','Touch capture requires Chromium')
const url=process.env.URL||'http://127.0.0.1:3121/'
assert(['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname))
const dir=path.resolve(process.env.MOON_OUT||'../evidence','conquest',vm)
mkdirSync(dir,{recursive:true})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// Independent breadth-first walk. Do not alter the game's navigation caches.
function step(grid,hero,goal){
 const H=grid.length,W=grid[0].length,inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&grid[y][x]
 const start=Math.round(hero.x)+Math.round(hero.y)*W,target=Math.round(goal.x)+Math.round(goal.y)*W
 if(start===target)return goal
 const parent=new Int32Array(W*H).fill(-1),q=[start];parent[start]=start
 for(let i=0;i<q.length&&parent[target]<0;i++){
  const xy=q[i],x=xy%W,y=Math.floor(xy/W)
  for(const [a,b] of [[1,0],[0,-1],[-1,0],[0,1],[1,1],[-1,-1],[-1,1],[1,-1]]){
   const next=xy+a+b*W
   if(!inside(x+a,y+b)||parent[next]>=0||a*b&&(!inside(x+a,y)||!inside(x,y+b)))continue
   q.push(next);parent[next]=xy
  }
 }
 if(parent[target]<0)return goal
 let cur=target
 while(parent[cur]!==start)cur=parent[cur]
 return {x:cur%W,y:Math.floor(cur/W)}
}
async function run(session){
 // A linked run takes over the actual page, RAF, joystick contacts, PRNG
 // and held keys on the market frame. It never imports or reloads a hero.
 const raw=session?null:readFileSync(process.argv[2],'utf8')
 const s=raw?JSON.parse(raw):null
 if(s){
  assert(s.roads.crowned&&s.n===9&&s.away.mode===0&&!s.raid)
  assert.deepEqual(Object.values(s.roads.city.fronts).map(f=>f.n),[0,6,12,18,24,30])
 }
 const base=session?.frame||0
 const browser=session?null:await require('playwright')[vm].launch()
 const p=session?.p||await browser.newPage({viewport:{width:393,height:659},deviceScaleFactor:capture?2:1,hasTouch:true,isMobile:true})
 const errors=[],trace=[],commands=[],touches=session?.touches||[],held=new Set(session?.keys)
 const startContact=touches.length
 const unchanged=async()=>assert(await p.evaluate(world=>G===world[0]&&G.hero===world[1]&&P===world[2],session.world))
 const photo=name=>p.screenshot({path:path.join(dir,name+'.jpg'),quality:90})
 p.on('pageerror',e=>errors.push(String(e)))
 try{
  if(!session)await p.addInitScript(raw=>{
   const slot='crimson-six-v2'
   if(!localStorage.getItem(slot))localStorage.setItem(slot,raw)
   let seed=790,tick,ms=0
   const real=requestAnimationFrame.bind(window)
   const base=JSON.parse(localStorage.getItem(slot)).away.time+1000
   Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32)
   Date.now=()=>base+ms
   performance.now=()=>ms
   window.requestAnimationFrame=fn=>{if(fn.name==='frame'){tick=fn;return 0}return real(fn)}
   window.advanceMovie=dt=>tick(ms+=dt)
  },raw)
  const ready=()=>p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&typeof G!=='undefined'&&!!G.roads)
  if(!session){await p.goto(url);await ready()}else await unchanged()
  const thumb=session?.finger||(touch?await require('./touch-input.cjs')(p,touches):null)
  const sample=advance=>p.evaluate(dt=>{
   if(dt)advanceMovie(dt)
   window.initialAdventure??=G
   window.initialBody??=G.hero
   window.initialLens??=P
   const g=G,r=g.roads,d=r.d,c=d.city,f=r.front
   return {
    clock:g.clock,n:S.n,hp:g.hp,hero:{x:g.hero.x,y:g.hero.y},gate:g.land.gate,area:g.title,
    jade:S.jade,spent:S.autoGrow.jade,forged:S.autoGrow.forged,stars:d.stars,crowned:d.crowned,won:g.q.wins,red:!!d.red,auto:g.auto,
    ...(d.crowned&&c.regions.length===6?{
     owner:d.owner,why:d.why,sent:!!r.roll.counterSent,
     ...(d.war?{raidId:d.war.id,defence:d.war.defend,flag:d.war.flag,hold:d.war.hold,cannon:d.war.cannon,
      invaders:r.civilians.filter(v=>v.battle&&!v.dead).map(v=>({uid:v.uid,life:v.life,x:v.x,y:v.y})),
      reinforcements:r.friends.filter(v=>v.world&&v.battle===d.war.id&&v.life>0).length}:{}),
    }:{}),
    same:window.initialAdventure===G&&window.initialBody===g.hero&&window.initialLens===P,raid:S.raid,
    regions:c.regions,provinces:c.provinces.map(v=>[v.defeats,v.loyalty,v.garrison,v.losses||0]),
    fronts:r.theatres.map(a=>[a.region,a.remaining,a.column.length]),
    here:f?[f.region,f.remaining,f.column.length,f.next<=d.seconds]:null,
    guards:r.civilians.filter(v=>v.role==='provinceGuard'&&r.here(v)&&!v.dead).map(v=>({x:v.x,y:v.y,uid:v.uid,life:v.life})),
    skill:g.rage===100&&!g.cds[3],way:r.exits.filter(v=>['N','W'].includes(v.side)).map(v=>({x:v.x,y:v.y,side:v.side,n:v.n})),
    err:Rescue.log,blocked:!!(menu||g.expedition||g.contest||tideGame||d.cuffs||SaveDesk.locked||owed),
    receipt:Object.keys(d.paid).length
   }
  },advance?1000/fps:0)
  let last=-1,stage=0,grid,jade,here,previous,annexed=[]
  const change=async(keys,tap,frame)=>{
   frame+=base
   // The movie and bundle replay send the captured commands. Check the
   // independent route at each frame, including those with no input.
   const proposed=[]
   for(const k of held)if(!keys.includes(k))proposed.push([frame,'up',k])
   for(const k of keys)if(!held.has(k))proposed.push([frame,'down',k])
   if(tap)proposed.push([frame,'press',tap])
   let send=proposed
   if(tape){
    send=[]
    while(tape[commands.length+send.length]?.[0]===frame)send.push(tape[commands.length+send.length])
    assert.deepEqual(send,proposed,'Route diverged at '+frame)
   }
   for(const [f,action,k] of send){
    if(touch){
     await thumb(k,action!=='up',f)
     if(action==='press')await thumb(k,false,f)
    }else await p.keyboard[action](k)
    if(action==='up')held.delete(k)
    else if(action==='down')held.add(k)
    commands.push([f,action,k])
   }
  }
  const travel=[6,12,18,24,30,0]
  const seen=[],joined=[]
  let home=0,defence=null
  for(let i=0;i<660*fps;i++){
   const z=await sample(i>0),h=z.hero
   if(capture&&(!session||i>0)){
    const pathName=path.join(session?.dir||dir,String(base+i).padStart(5,'0')+'.jpg')
    await p.screenshot({path:pathName,quality:93})
   }
   trace.push(z);here=z
   assert(!z.blocked&&z.same&&!z.raid&&!z.auto&&z.crowned&&z.hp>0&&!z.stars,JSON.stringify(z))
   assert.deepEqual(z.err,[])
   if(!i){
    jade=z.jade
    assert.equal(z.fronts.length,6)
    assert.equal(z.hp,session?session.end.hp:s.roads.state.hp)
    assert.equal(z.clock,session?session.end.time:s.roads.state.clock)
    if(session){
     assert.equal(z.n,9)
     assert.equal(z.hero.x,session.end.position.x)
     assert.equal(z.hero.y,session.end.position.y)
    }
   }else assert(z.clock>=previous.clock&&z.clock<previous.clock+.101)
   if(z.n!==last){
    console.error(i,z.n,h.x.toFixed(1),h.y.toFixed(1),'fields',z.fronts.length,z.regions)
    seen.push(z.n);last=z.n;grid=null
   }
   if(i%(25*fps)===0)console.error('at',i,z.n,h.x.toFixed(2),h.y.toFixed(2),z.here,z.guards.length)
   if(z.regions.length>annexed.length){
    assert.equal(z.regions.length,annexed.length+1)
    const r=z.regions.at(-1)
    assert.equal(r,travel[annexed.length]/6)
    assert(z.jade+z.spent>=previous.jade+previous.spent+80)
    assert(z.provinces[r][2]>=4&&z.provinces[r][1]===80&&z.provinces[r][0]===1)
    assert(!z.here)
    annexed.push(r)
    joined.push({frame:i,region:r,n:z.n,jade:z.jade,spent:z.spent,clock:z.clock})
    console.error('held',i,z.n,z.jade)
    await photo('region-'+r)
   }
   const dest=travel[z.regions.length]
   let to=null,tap=null,swing=false
   if(z.regions.length===6){
    if(!defend)break
    assert.equal(z.n,0)
    if(z.raidId){
     assert(z.defence)
     if(!defence){
      assert.equal(z.invaders.length,24)
      assert.equal(new Set(z.invaders.map(m=>m.uid)).size,24)
      assert.equal(z.reinforcements,19)
      defence={id:z.raidId,initial:i,peak:z.invaders.length,relief:z.reinforcements,cannons:0}
      console.error('attack',i,z.raidId,z.invaders.length)
      await photo('attack')
     }
     assert.equal(z.raidId,defence.id)
     if(z.cannon<=0&&z.invaders.some(v=>dist(v,{x:-15,y:20})<=5)){
      tap='t'
     }
    }else if(defence){
     assert(z.sent&&z.why==='守城成功')
     defence.end=i;defence.reason=z.why
     await photo('defended')
     if(z.red){await change([],'z',i);continue}
     break
    }
    const stops=[{x:12,y:32},{x:12,y:45},{x:7,y:45},{x:7,y:41},{x:-15,y:41}]
    if(home<stops.length&&dist(h,stops[home])<.58)home++
    if(home<stops.length)to=stops[home]
    else{
     assert(z.raidId)
     // A final hit can clear the invaders just before the next battle
     // tick awards the defence. Release both controls for that interval.
     if(!z.invaders.length){
      await change([],null,i);previous=z;continue
     }
     const aim=z.invaders.sort((a,b)=>dist(h,a)-dist(h,b))[0]
     if(h.y>28.5&&dist(h,aim)>3)to={x:-15,y:25}
     else if(dist(h,aim)>1.4)to=aim
     swing=dist(h,aim)<4.5
     if(!tap&&swing&&z.skill)tap='r'
    }
   }else if(z.n===9&&stage<4){
    const stops=[{x:7,y:41},{x:7,y:45},{x:12,y:45},{x:12,y:32}]
    if(dist(stops[stage],h)<.55)stage++
    if(stage<4)to=stops[stage]
   }
   if(!to&&z.regions.length<6&&z.n!==dest){
    const side=z.n%6?'W':'N'
    to=z.way.find(e=>e.side===side)
    assert(to)
   }
   if(!to&&z.regions.length<6){
    assert(z.won&&z.n===dest)
    if(!z.here||!z.here[1]||!z.red){
     if(dist(h,z.gate)<2.37)tap='h'
     else to=z.gate
    }else{
     assert.equal(z.guards.length,z.here[1])
     const aim=z.guards.sort((a,b)=>dist(h,a)-dist(h,b))[0]
     assert(aim)
     if(dist(h,aim)>1.38)to=dist(h,z.gate)>8?z.gate:aim
     if(dist(h,aim)<4.5){
      swing=true
      if(z.skill)tap='r'
     }
     if(z.here[3]&&!z.here[2])tap='c'
    }
   }
   const keys=[]
   if(to){
    if(!grid&&stage===4)grid=await p.evaluate(()=>{
     const l=G.land
     return Array.from({length:l.h},(_,y)=>Array.from({length:l.w},(_,x)=>Number(l.pass(x,y))))
    })
    if(grid&&home<4&&dist(h,to)>1.14)to=step(grid,h,to)
    const x=to.x-h.x,y=to.y-h.y
    if(Math.abs(x)>.32)keys.push(x<0?'a':'d')
    if(Math.abs(y)>.32)keys.push(y<0?'w':'s')
   }
   if(swing)keys.push('Space')
   await change(keys,tap,i)
   if(tap==='t'){
    assert.equal((await sample(false)).cannon,8,'Catapult did not fire on contact')
    defence.cannons++
   }
   if(tap==='h'&&z.here?.[1]===0){
    // Read the award before the next 20 Hz tick can auto-forge with it.
    const accepted=await sample(false)
    assert.equal(accepted.clock,z.clock)
    assert.equal(accepted.jade,z.jade+80)
    assert.equal(accepted.regions.length,z.regions.length+1)
   }
   previous=z
   if(i>13*fps){
    const old=trace[i-13*fps]
    // The walk to the last garrison and back crosses the same square twice.
    if(old.n===z.n&&old.clock<z.clock-10&&z.guards.length===old.guards.length&&!swing&&
       trace.slice(-13*fps).every(v=>v.n===z.n&&dist(h,v.hero)<.32))
     throw Error('blocked '+JSON.stringify({to,z,keys}))
   }
  }
  assert.deepEqual(here.regions,[1,2,3,4,5,0])
  assert(!here.red&&here.fronts.length===0&&here.jade+here.spent>=jade+trace[0].spent+480)
  if(defend)assert(defence?.end&&defence.end>defence.initial&&here.sent)
  assert.deepEqual(seen,[9,8,7,6,12,18,24,30,0])
  await change([],null,trace.length)
  if(tape)assert.deepEqual(commands,tape)
  if(session)await unchanged()
  else{
   await p.reload();await ready()
   const reopened=await sample(false)
   assert.deepEqual(reopened.regions,here.regions)
   assert.deepEqual(reopened.provinces,here.provinces)
   assert.equal(reopened.jade,here.jade)
   assert.equal(reopened.receipt,here.receipt)
   assert.equal(reopened.spent,here.spent)
   if(defend){
    assert(reopened.sent&&!reopened.raidId&&reopened.owner===here.owner)
    const later=await sample(true)
    assert(later.crowned&&later.sent&&!later.raidId)
   }
   assert(reopened.crowned&&!reopened.blocked&&!reopened.fronts.length)
   await photo('reopened')
  }
  assert.deepEqual(errors,[])
  if(defend)assert(defence.cannons>0,'Failed to operate the catapult')
  const contacts=touches.slice(startContact)
  if(touch){
   assert(contacts.some(e=>e.points.length===2))
   for(const name of ['#mission','#joystick','#hit'])assert(contacts.some(e=>e.label===name))
  }
  const result={vm,seed:790,fps,touch,contacts:contacts.length,frames:trace.length,maps:seen,joined,regions:here.regions,
   continuous:!!session,base,total:base+trace.length,
   commands:commands.length,seconds:here.clock-trace[0].clock,jade:[jade,here.jade],spent:here.spent-trace[0].spent,forged:here.forged-trace[0].forged,fronts:here.fronts.length,defence,reopened:!session}
  writeFileSync(path.join(dir,'result.json'),JSON.stringify(result))
  console.log(JSON.stringify(result))
  return result
 }catch(e){await photo('failure');throw e}
 finally{
  if(touch)writeFileSync(path.join(dir,'touches.json'),JSON.stringify(touches.splice(startContact)))
  writeFileSync(path.join(dir,'trace.json'),JSON.stringify(trace))
  writeFileSync(path.join(dir,'commands.json'),JSON.stringify(commands))
  if(browser)await browser.close()
 }
}
module.exports=run
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
