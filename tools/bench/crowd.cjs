'use strict'
// 另測新增的重負載場景。原本 tools/frame-rate.cjs 的三個場景和門檻保持不變。
const {serve,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
async function measure(b,url,mode,seed){
 const p=await b.newPage({viewport:{width:393,height:659},deviceScaleFactor:2,isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 try{
  const save=character({level:790,n:35,rank:80,power:810,grade:5},s=>{s.hasSeenForms=true;s.company.visited=true})
  await p.addInitScript(({save,seed})=>{
   localStorage.setItem('crimson-six-v2',JSON.stringify(save))
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
  },{save,seed})
  await p.goto(url)
  await p.waitForFunction(()=>{try{return ready}catch{return false}})
  const result=await p.evaluate(async mode=>{
   if(menu)close()
   G.cancel()
   const F=G.social
   if(mode==='hunt')F.street.surround()
   else{F.join(0);F.fill();F.siege(2,false,true)}
   await preload();await Promise.all(['stride','swing','sprint'].map(loadAsset))
   if(!F.squad)throw Error('encounter did not start')
   if(F.war)G.tap(F.war.gate,F.war.gate)
   G.press=true
   await new Promise(ok=>setTimeout(ok,1000))
   const samples=[],start=performance.now(),draw=P.draw
   let prev=start
   P.draw=function(...args){
    const t=performance.now();samples.push(t-prev);prev=t
    return draw.apply(this,args)
   }
   await new Promise(ok=>setTimeout(ok,6000))
   if(menu||Rescue.log.length||!G.social.squad)throw Error('fight interrupted '+menu)
   const fps=samples.length*1000/(performance.now()-start)
   samples.sort((a,b)=>a-b)
   return {fps:+fps.toFixed(2),p95ms:+samples[Math.floor(.95*samples.length)].toFixed(1)}
  },mode)
  assert.deepEqual(errors,[])
  return result
 }finally{await p.close()}
}
;(async()=>{
 const server=await serve(),b=await (process.env.WEBKIT?webkit:chromium).launch()
 try{
  for(let i=0;i<5;i++)for(const mode of i%2?['war','hunt']:['hunt','war']){
   console.log(JSON.stringify({mode,seed:181+i,...await measure(b,server.url,mode,181+i)}))
  }
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
