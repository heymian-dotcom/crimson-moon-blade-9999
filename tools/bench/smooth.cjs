'use strict'
// Real frames, starting with the first rendered frame after the command.
// Run the same observer with MOON_ROOT pointing to either revision.
// Optional FILE points to the standalone training HTML (measured offline).
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const assert=require('node:assert/strict')
const engine=process.env.WEBKIT?'webkit':'chromium',file=process.env.FILE
const size=(process.env.VIEW||'393x659').split('x').map(Number),dsf=+(process.env.DSF||3)
const ms=+(process.argv[2]||8000),seed=790
const modes=file?['tide']:(process.argv[3]||'tide,field,hunt,war,seven').split(',')
async function watch(mode){
 const save=character({level:790,n:35,job:0,rank:64,power:810,grade:5,seed},s=>{s.hasSeenForms=true;s.company.visited=true})
 const init=p=>p.addInitScript(s=>{Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/2**32)},seed)
 let run
 if(file){
  const b=await require('playwright')[engine].launch()
  const p=await b.newPage({viewport:{width:size[0],height:size[1]},deviceScaleFactor:dsf,offline:true,isMobile:true,hasTouch:true})
  const errors=[]
  run={page:p,close:()=>b.close(),errors,missing:[]}
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 }else run=await open({size,dsf,save,record:init})
 const p=run.page
 try{
  if(file){await init(p);await p.goto(pathToFileURL(path.resolve(file)).href)}
  else await p.evaluate(mode=>{
   if(menu)close()
   G.cancel()
   const F=G.social
   if(mode==='tide'){action('red');action('redTide')}
   if(mode==='war'){F.join(0);F.fill();F.siege(2,false,true);G.tap(F.war.gate,F.war.gate)}
   if(mode==='hunt')F.street.surround()
   if(mode==='seven'||mode==='four'){
    Object.assign(G.hero,{x:-15,y:41})
    Pursuit.heat.fill(Infinity,1)
    G.roads.draw(G.roads.civilians[0]);G.roads.star(mode==='seven'?7:4);G.roads.fill()
   }
  },mode)
  if(mode==='tide')await p.waitForFunction(()=>tideGame?.phase==='ready')
  const details=await p.evaluate(({mode,ms})=>new Promise((resolve,reject)=>{
   const arena=mode==='tide'?tideGame:null
   if(arena){
    arena.muted=true
    arena.opts.seed=33
    arena.restart(0)
   }
   const scene=arena?arena.painter:P,g=arena?arena.g:G
   const clock=()=>arena?g.elapsed:g.clock
   let start,sim,first,last,n=0,initial=0,max=0,actors=Infinity,next=1.7
   const gaps=[],jobs=[]
   const draw=scene.draw
   const timeout=setTimeout(()=>reject(Error('No visible fight for '+mode)),ms+12000)
   scene.draw=function(...args){
    const now=performance.now()
    draw.apply(this,args)
    const end=performance.now()
    jobs.push(end-now)
    if(arena){
     actors=Math.min(actors,g.enemies.length)
     if(g.elapsed>=next&&g.command('burst'))next+=5
     if(g.threat?.left<=.23)g.command('guard')
    }
    if(!first)first=end
    const interval=end-(last||start)
    gaps.push(interval);n++
    if(end-start<=1000)initial++
    max=Math.max(max,interval)
    last=end
    if(end-start>=ms){
     clearTimeout(timeout);scene.draw=draw
     const pct=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.ceil(q*a.length)-1]
     const canvas=arena?scene.canvas:$('game')
     resolve({frames:n,fps:n*1000/(end-start),firstSecond:initial,firstDrawMs:first-start,p95ms:pct(gaps,.95),maxMs:max,
      over100:gaps.filter(v=>v>100).length,draw95:pct(jobs,.95),sim:clock()-sim,pixels:canvas.width*canvas.height,
      active:arena?arena.phase==='running':!menu&&!Rescue.log.length&&(mode==='field'||(mode==='seven'||mode==='four'?!!G.roads.d.stars:!!G.social.squad)),
      ...(arena?{minActors:actors,kills:g.kills}:{}),title:document.title})
    }
   }
   start=performance.now();sim=clock()
   if(mode==='field')toggleAuto(1)
   else window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true,cancelable:true}))
  }),{mode,ms})
  console.log(JSON.stringify({engine,mode,file:!!file,size,dsf,ms,...details},(_,v)=>typeof v==='number'?+v.toFixed(2):v))
  assert(details.active)
  if(mode==='tide'){assert.equal(details.minActors,160);assert(details.kills>0)}
  assert.deepEqual(run.errors,[]);assert.deepEqual(run.missing,[])
 }finally{await run.close()}
}
;(async()=>{for(const m of modes)await watch(m)})().catch(e=>{console.error(e);process.exitCode=1})
