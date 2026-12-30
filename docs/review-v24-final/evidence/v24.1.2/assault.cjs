'use strict'
// A reproducible comparison with synthetic inputs. No live character or random matchmaking.
const assert=require('node:assert/strict')
const Battle=require('../../../../tide.js')
function simulate(job,seed,width,height,style,seconds=120){
 const g=new Battle({job,seed,width,height})
 g.held=style!=='tap'
 g.command('hit')
 let firstDown=null,firstHundred=null,maxBurst=0,bursts=0,full=0,peak=0,checks=0,coverage=0
 for(let n=0;n<seconds*30&&!g.over;n++){
  if(style==='timed'&&g.threat?.left<.23&&!g.guardCd&&!g.rising)g.command('guard')
  if((style==='burst'||style==='timed')&&!g.rising&&!g.burstCd&&g.rage===100){
   const k=g.kills
   if(g.command('burst')){maxBurst=Math.max(maxBurst,g.kills-k);bursts++}
  }
  g.step(1/30)
  if(g.risen&&firstDown===null)firstDown=g.elapsed
  if(g.kills>=100&&firstHundred===null)firstHundred=g.elapsed
  if(g.enemies.length===160)full++
  peak=Math.max(peak,g.fx.length)
  if(n%15===0){
   assert.equal(g.enemies.filter(e=>e.boss).length,8)
   const cells=new Set()
   for(const e of g.enemies){
    assert(e.hp>0&&Math.abs(e.x)<=g.width/2&&Math.abs(e.y)<=g.height/2)
    cells.add(Math.floor((e.x/g.width+.5)*6)+6*Math.floor((e.y/g.height+.5)*10))
   }
   coverage+=cells.size;checks++
  }
 }
 assert.equal(full,Math.round(g.elapsed*30))
 assert(peak<=180&&g.hp>=0&&g.hp<=100)
 assert.equal(g.serial,160+g.kills)
 const row={job,seed,width,height,style,limit:seconds,elapsed:g.elapsed,over:g.over,firstDown,firstHundred,kills:g.kills,
  chain:g.best,generals:g.generals,parries:g.counters,bursts,maxBurst,peakEffects:peak,fullSteps:full,occupiedOf60:coverage/checks}
 console.log(JSON.stringify(row,(k,v)=>typeof v==='number'?+v.toFixed(2):v))
}
for(const job of [0,1,2])for(const seed of [8,33,790,24012])for(const [w,h] of [[393,659],[852,393]]){
 for(const style of ['tap','hold','burst','timed'])simulate(job,seed,w,h,style)
}
simulate(0,33,393,659,'timed',1200)
