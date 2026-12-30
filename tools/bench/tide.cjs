'use strict'
// Local, synthetic characters only. Counts actual canvas draws, independent of
// the fixed simulation clock. Run separately on Linux Chromium and WebKit.
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const assert=require('node:assert/strict')
;(async()=>{
 const ms=+(process.argv[2]||10000)
 assert(Number.isFinite(ms)&&ms>=1000)
 for(const job of (process.argv[3]||'012').split('').map(Number)){
  const save=character({job,level:790,n:35,power:810,grade:5,rank:80},s=>{s.noCinema=true;s.hasSeenForms=true})
  const token=await open({size:'i15',dsf:3,save}),p=token.page
  try{
   await p.evaluate(()=>{if(menu)close();G.cancel();action('red');action('redTide')})
   await p.waitForFunction(()=>tideGame?.phase==='ready')
   const result=await p.evaluate(ms=>new Promise(resolve=>{
    const game=tideGame
    game.opts.seed=33;game.restart(game.job)
    const {painter,g}=game
    const draw=painter.draw.bind(painter),actor=painter.actor.bind(painter)
    const times=[],drawMS=[],occupancy=[]
    let actors=0,n=0,last,first,min=Infinity,max=0,bursts=0,nextBurst=2
    painter.actor=(...args)=>{actors++;actor(...args)}
    game.select('auto')
    painter.draw=(...args)=>{
     const t=performance.now()
     actors=0;draw(...args);n++
     min=Math.min(min,actors);max=Math.max(max,g.fx.length)
     if(n%5===1){
      const cells=new Set()
      for(const e of g.enemies)cells.add(Math.floor((e.x/g.width+.5)*6)+6*Math.floor((e.y/g.height+.5)*10))
      occupancy.push(cells.size)
     }
     drawMS.push(performance.now()-t)
     if(!last)first=t
     else times.push(t-last)
     last=t
     if(g.elapsed>nextBurst&&g.command('burst')){bursts++;nextBurst+=5}
     if(g.threat?.left<.21)g.command('guard')
     if(t-first>=ms){
      painter.draw=draw;painter.actor=actor
      const avg=a=>a.reduce((s,v)=>s+v,0)/a.length
      const pct=(a,k)=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length*k)]
      resolve({fps:1000*(n-1)/(t-first),p95ms:pct(times,.95),drawMedian:pct(drawMS,.5),
       ratio:painter.scale,minActors:min,occupiedOf60:avg(occupancy),fewestOf60:Math.min(...occupancy),
       maxEffects:max,simSeconds:g.elapsed,bursts,parries:g.counters,kills:g.kills})
     }
    }
   }),ms)
   assert.deepEqual(token.errors,[]);assert.deepEqual(token.missing,[])
   assert.equal(result.minActors,160);assert(result.maxEffects<=180)
   console.log(JSON.stringify({browser:process.env.WEBKIT?'webkit':'chromium',job,...result},
    (k,v)=>typeof v==='number'?+v.toFixed(2):v))
  }finally{await token.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1})
