'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {open,character,sizes,serve}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
async function battle(t,opts={}){
 const session=await open({save:character({level:40,n:8}),...opts})
 t.after(async()=>{await session.close();assert.deepEqual(session.errors,[])})
 await session.page.evaluate(()=>{if(menu)close();G.invul=1e6;G.auto=0})
 return session.page
}
test('20 taps, pulls and returns measure charging from the edge',async t=>{
 const page=await battle(t)
 const result=await page.evaluate(()=>{
  const b=document.querySelector('#hit'),r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
  let charges=0
  G.charge=()=>{charges++}
  const send=(type,d)=>b.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y+d,pointerId:11,pointerType:'touch',button:0}))
  return [[22],[-r.width/2-50],[-r.width/2-50,0]].map(path=>{
   charges=0
   for(let n=0;n<20;n++){
    send('pointerdown',0)
    for(const d of path)send('pointermove',d)
    send('pointerup',path.at(-1))
   }
   return [charges,!!G.press,b.classList.contains('charging')]
  })
 })
 assert.deepEqual(result,[[0,false,false],[20,false,false],[0,false,false]])
})

test('first entry shows progress and loads the hero and nearby monsters',async t=>{
 const app=await serve()
 t.after(()=>app.close())
 const browser=await require('playwright')[process.env.WEBKIT?'webkit':'chromium'].launch()
 t.after(()=>browser.close())
 const page=await browser.newPage({viewport:{width:393,height:659},isMobile:true,hasTouch:true})
 if(!process.env.WEBKIT){
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:375000,uploadThroughput:120000})
 }
 await page.goto(app.url,{waitUntil:'commit'})
 await page.waitForFunction(()=>window.document.querySelector('#enterRole'))
 const start=await page.evaluate(()=>{
  action('select:2');action('enterRole')
  return {text:document.querySelector('#enterRole')?.textContent||'',time:performance.now()}
 })
 assert.match(start.text,/\d+%/)
 await page.waitForFunction(()=>menu!=='classes',null,{timeout:6000})
 assert.ok(await page.evaluate(time=>performance.now()-time<=6000,start.time))
 await page.waitForFunction(()=>art['form'+atlasFor(G.costume)]&&G.mobs.filter(m=>!m.dead)
  .sort((a,b)=>dist(a,G.hero)-dist(b,G.hero)).slice(0,3).every(m=>art[m.sprite||'m'+m.id]),null,{timeout:1000})
})
