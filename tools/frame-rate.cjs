// Serve the baseline checkout and the candidate on separate loopback ports.
// Lv.40 with the first chapter cleared: street fights and sieges need both.
// node tools/frame-rate.cjs 3120 3121 [rounds] [seconds] [lowest ratio]
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const [oldPort,newPort,rounds=3,seconds=6,limit=.97]=process.argv.slice(2).map(Number)
async function sample(browser,port,mode,seed){
 const p=await browser.newPage({viewport:{width:393,height:659},deviceScaleFactor:2,isMobile:true,hasTouch:true})
 try{
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  await p.addInitScript(s=>{Math.random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/2**32)},seed)
  await p.goto('http://127.0.0.1:'+port+'/')
  await p.waitForFunction(()=>{try{return ready}catch{return false}})
  await p.evaluate(mode=>{
   action('enterRole');S.level=40;if(S.journey)S.journey.chapter=Math.max(1,S.journey.chapter);S.muted=true;G.invul=1e6;S.hasSeenForms=true
   if(mode==='field')toggleAuto(1)
   if(mode==='red'){
    const r=G.social.street;r.arm()
    const v=G.nearest(G.social.list,G.hero,v=>r.hostile(v))
    Object.assign(v,G.land.closest({x:G.hero.x+2,y:G.hero.y}))
    r.engage(v)
    if(!r.battle)throw Error('PK did not start')
   }
   if(mode==='siege'){
    G.social.join(0);G.social.fill();G.social.siege(2,false)
    if(!G.social.war)throw Error('Siege did not start')
   }
   return preload()
  },mode)
  await p.waitForTimeout(1000)
  const fps=await p.evaluate(async seconds=>{
   const start=performance.now(),draw=P.draw
   let frames=0
   P.draw=function(...args){frames++;return draw.apply(this,args)}
   await new Promise(ok=>setTimeout(ok,seconds*1000))
   if(menu||Rescue.log.length)throw Error('Interrupted scene '+menu)
   return frames*1000/(performance.now()-start)
  },seconds)
  assert.deepEqual(errors,[])
  return +fps.toFixed(2)
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 try{
  for(const mode of ['field','red','siege']){
   const samples={[oldPort]:[],[newPort]:[]}
   for(let i=0;i<rounds;i++){
    const order=[oldPort,newPort]
    for(const port of (i%2?order.reverse():order)){
     const fps=await sample(browser,port,mode,181+i)
     samples[port].push(fps)
     console.log(mode,i,port,fps)
    }
   }
   const mean=a=>a.reduce((s,f)=>s+f,0)/a.length
   const before=mean(samples[oldPort]),after=mean(samples[newPort])
   console.log(mode,before.toFixed(2),'→',after.toFixed(2),((after/before-1)*100).toFixed(1)+'%')
   if(after<before*limit)process.exitCode=1
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
