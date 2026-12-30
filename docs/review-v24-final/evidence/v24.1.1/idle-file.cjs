'use strict'
// Run from the repository root with a local offline HTML and a duration in seconds.
// The page uses a fixed seed. The real worker runs normally, so exact kill counts vary.
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const {character}=require('../browser/web.cjs')
const pw=require('playwright'),engine=process.env.WEBKIT==='1'?'webkit':'chromium'
const file=process.argv[2],seconds=+process.argv[3]
assert(file&&Number.isSafeInteger(seconds)&&seconds>=480,'node idle-file.cjs <offline.html> <seconds, at least 480>')
;(async()=>{
 const b=await pw[engine].launch(),p=await b.newPage({offline:true,viewport:{width:393,height:659},isMobile:true,hasTouch:true})
 try{
  const errs=[]
  p.on('pageerror',e=>errs.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errs.push(new URL(r.url()).hostname)})
  await p.goto(pathToFileURL(file).href,{timeout:65000})
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&menu==='classes',null,{timeout:50000})
  for(let job=0;job<3;job++){
   const s=character({level:790,n:35,power:810,rank:64,job,seed:790},state=>{state.xp=0;state.build='24.1.1';state.noCinema=true;state.hasSeenForms=true})
   const r=await p.evaluate(({state,job,seconds})=>new Promise((ok,bad)=>{
    let seed=790+job
    Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
    let first=state.k,prev=state.k,stalls=0,steps=0,events=[],nextLevel=790
    const worker=new Worker(window.trialWorker)
    worker.onerror=e=>{worker.terminate();bad(Error(e.message))}
    worker.onmessage=async({data:{state,done,elapsed,percent}})=>{
     try{
      if(state.k<=prev)stalls++
      prev=state.k
      steps++
      if(state.level>=nextLevel+10||steps===1||elapsed%3600===0||done){
       events.push([elapsed,state.level,state.k-first]);nextLevel=state.level
      }
      if(done){
       worker.terminate()
       // Match play.js finish(), including the final pickups still on the ground.
       const workerXp=state.xp,workerLevel=state.level
       const pending=state.pendingDrops.filter(o=>!o.claimed).map(o=>o.xp)
       const expected={level:workerLevel,xp:workerXp}
       for(const xp of pending){
        expected.xp+=xp*Math.max(1,Math.round(cost(expected.level)/(80+16*expected.level)))
        while(expected.xp>=cost(expected.level)){expected.xp-=cost(expected.level);expected.level++}
       }
       const finish=new Adventure(state)
       finish.improve()
       async function reopen(s){
        const packed=await HeroArchive.pack(JSON.stringify(storeProgress(s)))
        const back=new Adventure(HeroArchive.validate(await HeroArchive.unpack(packed))).s
        return {back,bytes:packed.length}
       }
       const {back,bytes}=await reopen(state)
       const second=(await reopen(back)).back
       // Force one outstanding ordinary drop on an isolated copy near a level boundary.
       const test=JSON.parse(JSON.stringify(state))
       test.xp=cost(test.level)-1
       test.pendingDrops=[{xp:61,gold:0,jade:0}]
       const onetime=61*Math.round(cost(test.level)/(80+16*test.level))-1
       const once=new Adventure(test).s
       const again=(await reopen(once)).back
       const final=(await reopen(again)).back
       const singleClaim=[once,again,final].every(s=>s.xp===onetime&&s.level===state.level+1&&!s.pendingDrops.length)
       const cleared=[state,back,second].every(s=>!s.pendingDrops.length)
       ok({job,seconds,steps,kills:state.k-first,stalls,workerLevel,workerXp,pending,expected,level:state.level,xp:state.xp,cost:cost(state.level),bytes,reopenLevel:back.level,reopenXp:back.xp,secondLevel:second.level,secondXp:second.xp,cleared,singleClaim,events})
      }
     }catch(e){worker.terminate();bad(e)}
    }
    worker.postMessage({state,seconds,mode:2})
   }),{state:s,job,seconds})
   console.log(JSON.stringify({engine,...r}))
   assert.deepEqual(r.expected,{level:r.level,xp:r.xp})
   assert(r.singleClaim&&r.cleared&&r.secondLevel===r.level&&r.secondXp===r.xp)
   assert(r.level>790&&r.steps===Math.ceil(seconds/200)&&!r.stalls&&r.reopenLevel===r.level&&r.reopenXp===r.xp)
  }
  assert.deepEqual(errs,[])
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,410));process.exitCode=1})
