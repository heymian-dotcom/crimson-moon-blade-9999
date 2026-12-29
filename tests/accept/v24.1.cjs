'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const now=Date.UTC(2026,11,28,1,5)
for(const job of [0,1,2])test('sealed chapters keep farming for five minutes, job '+job,()=>{
 const E=load({seed:3,now})
 const s={...E.saveBase(),chosen:true,job,level:40,time:now,n:4}
 for(let n=0;n<36;n++)s.quests['f'+n]={...E.newQuest(),step:6,...(n%6===5?{}:{wins:1,done:true,count:1})}
 s.forge=Array(6).fill(40)
 s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:slot%3,grade:4,rank:40,power:520,mod:slot}))
 const g=new E.Adventure(s)
 E.startJourney(g.s)
 assert.ok(E.waitingKings(g.s).some(q=>E.canSweepGate(g.kit,q)))
 let enters=0
 g.emit=k=>{if(k==='enter')enters++}
 g.auto=2
 g.waitForGear=true
 g.rerate()
 assert.equal(g.auto,2)
 g.auto=1 // idle.js resumes progression when waiting for gear
 const start=g.s.k
 for(let t=0;t<6000;t++)g.update(.05)
 assert.ok(enters<=20&&g.s.k-start>=150,JSON.stringify({enters,kills:g.s.k-start}))
})
