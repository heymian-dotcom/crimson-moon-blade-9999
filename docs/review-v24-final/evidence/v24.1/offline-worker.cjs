'use strict'
const {serve}=require('../browser/web.cjs')
const {load}=require('../lib.cjs')
const assert=require('node:assert/strict')
const seconds=+(process.argv[2]||28800),name=process.argv[3]||'local',job=+(process.argv[4]||0)
const rootURL={pages:'https://heymian-dotcom.github.io/crimson-moon-blade-9999/',netlify:'https://crimson-moon-blade-9999.netlify.app/'}
assert.ok(name==='local'||Object.hasOwn(rootURL,name))
assert.ok([0,1,2].includes(job)&&Number.isInteger(seconds)&&seconds>0&&seconds<=28800)
const E=load({seed:3,now:Date.UTC(2026,11,28,1,5)})
const s={...E.saveBase(),job,level:40,chosen:true,time:Date.now(),muted:true}
for(let n=0;n<36;n++)s.quests['f'+n]=n%6===5?{...E.newQuest(),step:6}:{...E.newQuest(),wins:1,done:true,step:6,count:1}
s.forge=Array(6).fill(40)
s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:slot%3,grade:4,rank:40,power:520,mod:slot}))
s.n=4
const g=new E.Adventure(s)
E.startJourney(s)
assert.equal(s.journey.chapter,0)
assert.ok(E.waitingKings(s).some(gate=>E.canSweepGate(g.kit,gate)))
;(async()=>{
 const app=name==='local'?await serve():null,root=app?.url||rootURL[name]
 const proxy=!app&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined
 const b=await require('playwright').chromium.launch({proxy})
 try{
  const p=await b.newPage({serviceWorkers:'block'})
  // A same-origin static text file hosts this isolated test. No user save is loaded.
  const response=await p.goto(root+'style.css?v=24.1')
  assert.equal(response.status(),200)
  const r=await p.evaluate(({state,seconds})=>new Promise((resolve,reject)=>{
   const before=state.k,worker=new Worker('idle.js?v=24.1'),t=performance.now()
   const ended=()=>worker.terminate()
   worker.onerror=e=>{ended();reject(new Error('idle worker '+e.message))}
   const timeout=setTimeout(()=>{ended();reject(new Error('idle worker timed out'))},300000)
   let checkpoints=0,prior=0,k=before,increment=Infinity
   worker.onmessage=e=>{
    const {state:s,elapsed,percent,done}=e.data
    if(!elapsed||elapsed<=prior||s.k<k||!Number.isFinite(s.gold)){ended();reject(new Error('invalid offline tick'));return}
    const gained=s.k-k;increment=Math.min(increment,gained)
    k=s.k;prior=elapsed;checkpoints++
    if(done){
     clearTimeout(timeout);ended()
     resolve({simulated:elapsed,ms:Math.round(performance.now()-t),checkpoints,percent,kills:s.k-before,smallestCheckpointIncrease:increment,chapter:s.journey.chapter,level:s.level})
    }
   }
   worker.postMessage({state,seconds,mode:1})
  }),{state:s,seconds})
  console.log(JSON.stringify({name,job,...r}))
  assert.equal(r.simulated,seconds)
  assert.equal(r.percent,100)
  assert.equal(r.chapter,0)
  assert.equal(r.checkpoints,Math.ceil(seconds/200))
  assert.ok(r.kills>seconds/3)
  if(seconds>=3600)assert.ok(r.smallestCheckpointIncrease>0)
 }finally{await b.close();app?.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
