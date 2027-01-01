'use strict'
// One phone session. Skip only the wall clock spent away from the page.
// A real Worker must simulate all the elapsed fights. Touch events perform
// all upgrades, collection choices, lock operations and team changes.
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const out=path.join(process.env.MOON_OUT||'../evidence','hall-touch')
fs.mkdirSync(out,{recursive:true})
async function run(){
 const seed=790,seconds=3600
 const save=character({level:790,n:35,job:0,power:810,grade:5,rank:64,seed},(s,E)=>{
  s.hasSeenForms=true;s.company.visited=true
  s.gold=9000;s.jade=200;s.muted=true;s.wear=true
  s.bag=Array.from({length:40},(_,i)=>E.identify(s,{job:0,slot:i%6,set:1,grade:3,rank:25,power:200+i,mod:1,lock:true}))
 })
 const r=await open({size:'i15',dsf:2,save,record:p=>p.addInitScript(seed=>{
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32)
  const WorkerClass=window.Worker
  window.Worker=class extends WorkerClass{
   constructor(...args){super(...args);this.addEventListener('message',e=>{if(e.data?.done)window.simulated=e.data.elapsed})}
  }
 },seed)})
 try{
  const p=r.page
  const at=()=>p.evaluate(()=>({
   level:S.level,job:S.job,n:S.n,team:G.social.data.team,weapon:S.equipped[0]?.uid,temper:G.growth.temper||0,forge:S.forge[0],
   atk:G.atk,rating:G.rating,mode:G.auto,focus:G.growth.huntSlot,blade:G.growth.bladeKills,streak:G.growth.idleStreak,
   divine:G.growth.idleDivine||0,supreme:G.growth.idleSupreme||0,stock:divineStock(S).map(v=>[v.uid,v.slot,v.grade,!!v.lock]),
   overflow:S.vaultGear?.length||0,bag:S.bag.length,bagLocks:S.bag.filter(v=>v.lock).length,kills:S.k,
   worker:window.simulated,errors:Rescue.log,menu,version:appBuild
  }))
  const history=[]
  const photo=async label=>{
   await p.evaluate(()=>document.fonts.ready)
   await p.waitForTimeout(230)
   const row=await at()
   history.push({label,...row})
   await p.screenshot({path:path.join(out,label+'.jpg'),quality:92})
   fs.writeFileSync(path.join(out,'tour.json'),JSON.stringify(history,null,1))
   return row
  }
  const tap=async sel=>p.locator(sel).first().tap({timeout:16000})
  const op=(id,root='#panel')=>tap(root+' [data-op="'+id+'"]:visible')
  const tab=n=>op('hall:'+n,'#hallRail')
  await tap('#settings')
  const initial=await photo('01-overview')
  await op('hFill');await tab(3)
  const team=await photo('02-team')
  assert.equal(team.team.length,4)
  await tab(2);await op('focusLoot:0');await op('huntMode:2')
  await photo('03-weapon')
  await op('hallRun')
  await p.waitForFunction(()=>!menu&&G.auto===2&&S.k>5002)
  const start=await photo('04-auto')
  assert.equal(start.focus,0)
  // Normal pagehide saves at the old time, then the same origin reopens.
  await p.goto('about:blank')
  await p.clock.setFixedTime(new Date(Date.now()+seconds*1000))
  await p.goto(r.url)
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&menu==='away',null,{timeout:30000})
  await photo('05-away')
  await op('settle')
  await p.waitForFunction(()=>menu==='reward',null,{timeout:120000})
  const reward=await photo('06-reward')
  assert(reward.worker>=seconds-2&&reward.kills>start.kills+750)
  assert.equal(reward.supreme,Math.floor((reward.divine+reward.supreme)/5))
  const count=reward.divine+reward.supreme
  assert.equal(reward.bagLocks,40)
  assert.equal(reward.stock.length,initial.stock.length+count)
  const previous=new Set(initial.stock.map(x=>x[0]))
  const awards=reward.stock.filter(a=>!previous.has(a[0]))
  assert(awards.length>=5&&awards.every(([,slot])=>slot===0))
  await op('stock')
  const id=awards.slice(0,8).find(a=>a[2]===5)[0]
  await op('hPick:'+id)
  await op('hLock:'+id)
  const locked=await photo('07-stock')
  assert(locked.stock.some(a=>a[0]===id&&a[3]))
  await tab(1)
  const before=await photo('08-armory')
  await op('hone')
  const after=await photo('09-temper')
  assert(after.temper===1&&after.rating>before.rating&&after.atk>before.atk)
  await tab(2);await photo('10-hunt')
  if(await p.evaluate(()=>!!G.auto))await op('hallRun')
  if(await p.evaluate(()=>!!menu))await tap('#panel .close')
  await p.reload()
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!menu)
  await tap('#settings')
  const saved=await photo('11-reload')
  assert(saved.stock.some(v=>v[0]===id&&v[3]))
  assert.equal(saved.temper,1)
  assert.deepEqual(saved.team,team.team)
  assert.equal(saved.bagLocks,40)
  assert.deepEqual(r.missing,[]);assert.deepEqual(r.errors,[])
  assert(history.every(a=>a.errors.length===0))
  console.log(JSON.stringify({vm:process.env.WEBKIT?'webkit':'chromium',seed,seconds:reward.worker,kills:reward.kills-start.kills,
   divine:reward.divine,supreme:reward.supreme,locks:saved.bagLocks,overflow:reward.overflow,locked:id,atk:[before.atk,after.atk],rating:[before.rating,after.rating],team:saved.team,ok:true}))
 }finally{await r.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
