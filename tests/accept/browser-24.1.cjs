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

test('upgrade retains three exact originals, handles full storage and never duplicates on reload',async t=>{
 const key='crimson-six-v2',raw=JSON.stringify({...character({level:60}),build:'old'},null,2)
 const page=await battle(t,{save:raw})
 const copies=()=>page.evaluate(k=>Object.keys(localStorage).filter(n=>n.startsWith(k+'-up-')).sort(),key)
 const reload=async()=>{
  await page.reload()
  await page.waitForFunction(()=>{try{return ready}catch{return false}})
  assert.equal(await page.evaluate(()=>S.level),60)
 }
 assert.equal(await page.evaluate(k=>localStorage.getItem(k+'-up-old'),key),raw)
 await reload()
 assert.deepEqual(await copies(),[key+'-up-old'])
 for(const v of ['A','B','C','D']){
  await page.evaluate(v=>{S.build=v;save(true)},v)
  await reload()
 }
 assert.deepEqual(await copies(),['B','C','D'].map(v=>key+'-up-'+v))
 await page.evaluate(()=>{S.build='earlier';save(true)})
 await page.addInitScript(()=>{
  const set=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){
   if(k.startsWith('crimson-six-v2-up-'))throw new DOMException('full','QuotaExceededError')
   return set.call(this,k,v)
  }
 })
 await reload()
})

test('joystick clears the left edge and controls in six viewports',async t=>{
 const page=await battle(t)
 for(const [width,height] of Object.values(sizes)){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(300)
  const {left,overlap}=await page.evaluate(()=>{
   const j=document.querySelector('#joystick').getBoundingClientRect()
   const overlap=[...document.querySelectorAll('#play button')].filter(b=>{
    if(!b.offsetParent||getComputedStyle(b).visibility==='hidden'||getComputedStyle(b).pointerEvents==='none')return false
    const r=b.getBoundingClientRect()
    return r.right>j.left&&r.left<j.right&&r.top<j.bottom&&r.bottom>j.top
   }).map(b=>b.id)
   return {left:j.left,overlap}
  })
  assert.ok(left>=32,width+' left '+left);assert.deepEqual(overlap,[])
 }
})
