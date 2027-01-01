'use strict'
// Continuous wall-clock test on a phone viewport. No clock override, offline
// rewards, clicks via action(), internal game commands or writes after boot.
const {serve,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const vm=process.env.WEBKIT?'webkit':'chromium',capture=process.env.CAPTURE==='1'
const dir=path.resolve(process.env.MOON_OUT||'../evidence','foreground',vm)
const seed=790
async function run(){
 const save=character({level:790,n:35,job:0,power:810,grade:5,rank:64,seed},(s,E)=>{
  s.build='24.2.2';s.hasSeenForms=true;s.company.visited=true
  s.gold=9000;s.jade=200;s.muted=true;s.wear=false
  s.bag=Array.from({length:40},(_,i)=>E.identify(s,{job:0,slot:i%6,set:1,grade:3,rank:25,power:200+i,mod:1,lock:true}))
 })
 fs.mkdirSync(dir,{recursive:true})
 const browser=await require('playwright')[vm].launch()
 const app=await serve()
 const viewport={width:393,height:659}
 const context=await browser.newContext({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true,
  recordVideo:capture?{dir,size:{width:786,height:1318}}:undefined})
 await context.addInitScript(({data,seed})=>{
  if(!localStorage.getItem('crimson-six-v2'))localStorage.setItem('crimson-six-v2',data)
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32)
 },{seed,data:JSON.stringify(save)})
 const p=await context.newPage(),errors=[],events=[]
 const start=performance.now(),now=()=>Math.round(performance.now()-start)
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 const wait=n=>p.waitForTimeout(capture?n:220)
 const at=async label=>{
  const state=await p.evaluate(()=>({
   level:S.level,role:S.job,clock:G.clock,menu,mode:G.auto,focus:G.growth.huntSlot,n:S.n,
   forge:S.forge[0],temper:G.growth.temper||0,weapon:S.equipped[0]?.uid,atk:G.atk,rating:G.rating,
   blade:G.growth.bladeKills||0,divine:G.growth.idleDivine||0,supreme:G.growth.idleSupreme||0,
   dry:G.growth.idleDry||0,
   stock:divineStock(S).map(v=>[v.uid,v.slot,v.grade,!!v.lock]),locks:S.bag.filter(v=>v.lock).map(v=>v.uid),
   team:G.social.data.team,kills:S.k,errors:Rescue.log,build:appBuild
  }))
  events.push({ms:now(),label,...state})
  console.error(label,events.at(-1).ms,state.blade,state.stock.length,state.rating)
  assert.deepEqual(errors,[])
  assert.deepEqual(state.errors,[])
  return state
 }
 const tap=async sel=>{
  const target=p.locator(sel).first()
  await target.scrollIntoViewIfNeeded({timeout:15000})
  const b=await target.boundingBox()
  assert(b&&b.width&&b.height,sel)
  events.push({ms:now(),tap:sel,x:b.x+b.width/2,y:b.y+b.height/2})
  await target.tap({timeout:10000})
  await wait(1230)
 }
 const op=(id,scope='#panel')=>tap(scope+' [data-op="'+id+'"]:visible')
 const tab=i=>op('hall:'+i,'#hallRail')
 try{
  await p.goto(app.url)
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!menu)
  await p.evaluate(()=>document.fonts.ready)
  await wait(1200)
  await tap('#settings')
  const before=await at('overview')
  assert.equal(before.locks.length,40)
  assert.equal(before.blade,0)
  await op('hFill');await tab(3)
  const squad=await at('team')
  assert.equal(squad.team.length,4)
  await tab(2);await op('focusLoot:0');await op('huntMode:2')
  await at('target')
  await op('hallRun')
  const opening=await at('start')
  assert.equal(opening.focus,0);assert.equal(opening.mode,2)
  const first=()=>G.growth.bladeKills>=30&&(G.growth.idleDivine||G.growth.idleSupreme)
  const until=now()+540000
  while(now()<until){
   try{await p.waitForFunction(first,null,{timeout:30000,polling:250});break}
   catch(e){
    if(e.name!=='TimeoutError')throw e
    const frame=await at('farming')
    assert(!frame.menu&&frame.mode===2)
   }
  }
  assert(await p.evaluate(first),'no foreground loot in nine minutes')
  // Collection, opening the panel, and generating the drop can all fall
  // on different kills. The dry counter resets when the prize is rolled.
  const collected=await at('collected')
  const awardedAt=collected.kills-before.kills-collected.dry
  assert(collected.mode===2&&collected.stock.length>before.stock.length)
  if(collected.divine+collected.supreme===1)assert(awardedAt>0&&awardedAt<=150)
  await wait(1750)
  await tap('#settings');await tab(2)
  const loot=await at('loot'),gains=loot.stock.filter(([id])=>!before.stock.some(v=>v[0]===id))
  assert.equal(loot.n,opening.n)
  assert.equal(loot.mode,2)
  assert.equal(gains.length,loot.divine+loot.supreme)
  assert(gains.length>0&&gains.every(v=>v[1]===0))
  assert.deepEqual(loot.locks,before.locks)
  const id=gains.at(-1)[0]
  await op('hRecent:'+id)
  await at('inspect')
  await op('hLock:'+id)
  const item=await at('lock')
  assert(item.stock.some(v=>v[0]===id&&v[3]))
  await tab(1)
  const weapon=await at('weapon')
  await op('bladeForge')
  const forged=await at('forge')
  assert.equal(forged.forge,weapon.forge+1);assert(forged.rating>weapon.rating)
  await op('hone')
  const honed=await at('temper')
  assert.equal(honed.temper,1)
  assert(honed.rating>forged.rating&&honed.atk>forged.atk)
  assert.equal(honed.weapon,before.weapon)
  await tab(0);await at('overview-again')
  await op('hallRun')
  if(await p.evaluate(()=>!!menu))await tap('#panel .close')
  const stop=await at('stop')
  assert(!stop.mode)
  await p.reload()
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!menu)
  await tap('#settings')
  await op('stock')
  await op('hPick:'+id)
  const end=await at('reload')
  assert(end.stock.some(v=>v[0]===id&&v[3]))
  assert.equal(end.forge,honed.forge);assert.equal(end.temper,1)
  assert.deepEqual(end.team,squad.team)
  assert.deepEqual(end.locks,before.locks)
  await wait(1500)
  console.log(JSON.stringify({vm,seed,capture,from:save.build,seconds:now()/1000,viewport,
   secondsFarming:loot.clock-before.clock,kills:loot.kills-before.kills,awardedAt,
   collectedAt:collected.kills-before.kills,locked:id,gains,
   attack:[weapon.atk,forged.atk,honed.atk],rating:[weapon.rating,forged.rating,honed.rating],
   taps:events.filter(v=>v.tap).length,passed:true}))
 }finally{
  fs.writeFileSync(path.join(dir,'events.json'),JSON.stringify(events,null,1))
  await context.close()
  if(capture)await p.video().saveAs(path.join(dir,'live.webm'))
  await browser.close()
  app.close()
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
