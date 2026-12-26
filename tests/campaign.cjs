// Optional full-length balance check. Run with node tests/campaign.cjs 0 [team].
const fs=require('node:fs')
const assert=require('node:assert/strict')
const src=['lands','clans','field'].map(n=>fs.readFileSync(__dirname+'/../'+n+'.js','utf8')).join('\n')
const job=Number(process.argv[2]||0),party=process.argv.includes('team')
const math=Object.create(Math)
let seed=123456+job+(party?8:0)
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const {Adventure,saveBase,waitingKings,canSweepGate}=new Function('Math',src+'\nreturn {Adventure,saveBase,waitingKings,canSweepGate}')(math)
const s=saveBase(),game=new Adventure(s)
game.changeJob(job)
if(party){game.social.join(1);game.social.fill()}
game.auto=1
let count=0,deaths=0,last='',stale=0
game.emit=ev=>{
 if(ev==='revive')deaths++
 if(ev==='kingArrived')assert(game.sweepBoss)
 if(ev==='clear')assert(game.sweepBoss)
 if(ev==='clear'&&++count%12===0)console.log(count,Math.round(s.seconds),s.k,deaths)
}
const dt=party?.05:.1
for(let t=0;t<140000&&game.auto===1;t+=dt){
 game.update(dt)
 const now=[s.n,s.raid,s.hard,game.q.step,game.q.count,game.q.sub].join(':')
 if(last!==now){last=now;stale=0}
 stale+=dt
 assert(stale<270,'No progress at '+now)
}
console.log({job,party,clears:count,deaths,hours:s.seconds/3600,kills:s.k,queued:waitingKings(s).map(g=>g.n+'/'+g.rank),kit:game.kit})
assert.equal(game.auto,2)
assert(waitingKings(s).length>0)
assert(waitingKings(s).every(k=>!canSweepGate(game.kit,k)))
assert.equal(count+waitingKings(s).length,108)
const kills=s.k
for(let t=0;t<90;t+=dt)game.update(dt)
assert(s.k>kills)
assert.equal(count+waitingKings(s).length,108)
