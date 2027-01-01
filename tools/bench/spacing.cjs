'use strict'
// Matched visibility probe, independent of the unmodified campaign and of
// real-time performance measurements. Use MOON_ROOT to compare revisions.
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const size=[393,659],seed=790,stars=+(process.argv[2]||7),out=process.env.MOON_SHOTS||'../spacing'
const steps=process.argv.slice(3).length?process.argv.slice(3).map(Number):[8,20,40,75,110]
async function measure(){
 fs.mkdirSync(out,{recursive:true})
 const save=character({level:790,n:35,job:0,rank:64,power:810,grade:5,seed},s=>{s.hasSeenForms=true;s.muted=true})
 const run=await open({size,dsf:3,save,record:p=>p.addInitScript(seed=>{
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const next=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=cb=>cb.name==='frame'?0:next(cb)
 },seed)})
 const p=run.page
 try{
  await p.evaluate(stars=>{
   if(menu)close()
   const h=G.hero,r=G.roads,route=[[-16,29],[-10,29],[-10,42],[-17,42]]
   G.cancel()
   Object.assign(h,{x:-15,y:41})
   Pursuit.heat.fill(Infinity,1);r.draw(r.civilians[0]);r.star(stars);r.fill()
   let tick=0,slot=0
   const initial=r.army.length
   window.sampleStreet=seconds=>{
    while(tick<seconds*20){
     const dx=route[slot][0]-h.x,dy=route[slot][1]-h.y
     if(Math.abs(dx)<.45&&Math.abs(dy)<.45)slot=(slot+1)%route.length
     G.joy.x=Math.abs(dx)>.4?Math.sign(dx):0;G.joy.y=Math.abs(dy)>.4?Math.sign(dy):0
     G.press=tick%1140===44
     G.update(.05)
     if(++tick%4===0){crowdResolution(.05);P.draw(.2)}
    }
    hud(0)
    const living=r.army.filter(a=>!a.dead&&a.life>0)
    const visible=living.filter(a=>{
     const {x,y}=P.screen(a)
     return x>=0&&x<P.w&&y>=0&&y<P.h
    })
    const near=visible.map(a=>Math.min(...visible.filter(b=>b!==a).map(b=>Math.hypot(a.x-b.x,(a.y-b.y)*P.v/P.u)))).sort((a,b)=>a-b)
    return {version:document.title,seed:790,stars,seconds,initial,alive:living.length,allIds:new Set(living.map(m=>m.uid)).size,
     visible:visible.length,underHalf:near.filter(d=>d<.5).length,median:near[near.length>>1],units:P.u,
     center:[h.x,h.y],lost:r.roll?.lost,attacking:living.filter(a=>G.clock-a.engaged<=1).length}
   }
  },stars)
  for(const seconds of steps){
   const row=await p.evaluate(n=>window.sampleStreet(n),seconds)
   assert.equal(row.initial,[160,300,500,1000][stars-4])
   assert.equal(row.alive,row.allIds)
   if(row.lost!=null)assert.equal(row.alive+row.lost,row.initial)
   console.log(JSON.stringify(row))
   await p.screenshot({path:path.join(out,stars+'-'+seconds+'.png'),scale:'css'})
  }
  assert.deepEqual(run.errors,[])
  assert.deepEqual(run.missing,[])
 }finally{await run.close()}
}
measure().catch(e=>{console.error(e);process.exitCode=1})
