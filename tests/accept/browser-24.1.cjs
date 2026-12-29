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
  const send=(type,d,target=b)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y+d,pointerId:11,pointerType:'touch',button:0}))
  // When pointer capture is unavailable, moves may land on another skill
  // or the canvas. Always measure the distance from the original attack.
  const far=-r.width/2-50,canvas=document.querySelector('#game'),other=document.querySelector('#shield')
  return [[22,b], [far,b], [far,b,true], [far,canvas], [far,other], [far,canvas,true]].map(([distance,target,back])=>{
   charges=0
   for(let n=0;n<20;n++){
    send('pointerdown',0)
    send('pointermove',distance,target)
    if(back)send('pointermove',0)
    send('pointerup',back?0:distance,back?b:target)
   }
   return [charges,!!G.press,!!document.querySelector('.charging')]
  })
 })
 assert.deepEqual(result.map(([n])=>n),[0,20,0,20,20,0])
 assert.ok(result.every(([,press,active])=>!press&&!active))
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

test('field and hunt render each profession’s execution with either effect setting',async t=>{
 const page=await battle(t)
 for(const job of [0,1,2])for(const hunt of [false,true])for(const short of [false,true]){
  const result=await page.evaluate(({job,hunt,short})=>{
   const g=new Adventure({...saveBase(),chosen:true,job,noCinema:short})
   const p=new Painter(g,C,art)
   p.resize(393,659)
   if(hunt&&!FieldHunt.start(g,true))throw Error('hunt unavailable')
   const m=hunt?g.contest.boss:g.spawn({...g.hero},1)
   g.mobs=[m];m.x=g.hero.x+1;m.y=g.hero.y;m.life=m.max*.1;m.broken=g.clock+1
   g.target=m;g.invul=0;g.rage=100;g.hp=g.max*.5;g.land.clear=()=>true
   let event
   g.emit=(k,z)=>{if(k==='finishMove'){event={job:z.job,seconds:z.seconds,hp:g.hp/g.max,rage:g.rage,invul:g.invul};p.event(k,z)}}
   g.manualSkill(3)
   const f=p.fx.find(f=>f.mode==='finisher')
   if(f){C.save();p.finale(f,.5);C.restore()}
   return {...event,render:f?.job}
  },{job,hunt,short})
  assert.equal(result.job,job);assert.equal(result.render,job)
  assert.equal(result.seconds,short?.18:.6);assert.ok(result.invul>=.6)
  assert.ok(Math.abs(result.hp-.62)<1e-6);assert.equal(result.rage,37)
 }
})

test('players see entry requirements and remaining rewards in the game menus',async t=>{
 const page=await battle(t)
 const labels=await page.evaluate(()=>{
  const panel=()=>document.getElementById('panel').textContent
  action('modes');const farm=panel();close()
  G.social.join(0);S.level=39
  action('red');const red=panel();close()
  action('siege');const siege=panel();close()
  S.level=40;S.journey.chapter=1
  const foe=G.social.list.find(v=>G.social.street.hostile(v))
  action('red:'+foe.id);const odds=panel();close()
  action('siege');const loot=panel();close()
  S.journey.tasks={day:huntDay(Date.now()),escort:3,war:3,next:0}
  action('border');const tasks=panel()
  return {farm,red,siege,odds,loot,tasks}
 })
 assert.match(labels.farm,/親手突破/);assert.match(labels.farm,/首 8 小時.*4 小時.*四成/)
 assert.match(labels.red,/開紅要 Lv.40/);assert.match(labels.siege,/攻城要 Lv.40/)
 assert.match(labels.odds,/掉落機率 \d+%/);assert.match(labels.loot,/手動不足三成/)
 assert.equal(labels.tasks.match(/今日三次已完成/g)?.length,2)
})

test('the multiplayer page only offers login on loopback, at either static site path',async t=>{
 const app=await serve()
 t.after(()=>app.close())
 const browser=await require('playwright')[process.env.WEBKIT?'webkit':'chromium'].launch()
 t.after(()=>browser.close())
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 page.on('websocket',()=>errors.push('unexpected multiplayer connection'))
 // All requests, including the simulated production origin, stay on loopback.
 for(const prefix of ['','game/']){
  const site='https://release.invalid/'+prefix
  await page.route('https://release.invalid/**',async route=>{
   const url=route.request().url()
   if(!url.startsWith(site))return route.fulfill({status:404})
   await route.fulfill({response:await page.request.get(app.url+url.slice(site.length))})
  })
  await page.goto(site+'net/index.html')
  assert.equal(await page.locator('#login').isVisible(),false)
  assert.equal(await page.locator('#localOnly').isVisible(),true)
  assert.deepEqual(errors,[])
  await page.unroute('https://release.invalid/**')
 }
 await page.goto(app.url+'net/index.html')
 assert.equal(await page.locator('#login').isVisible(),true)
 assert.equal(await page.locator('#localOnly').isVisible(),false)
 assert.deepEqual(errors,[])
})

test('the Six Kings record distinguishes sealed, eligible and under-equipped gates',async t=>{
 const page=await battle(t)
 const labels=await page.evaluate(()=>{
  const read=()=>{
   action('kings')
   const option=document.querySelector('#panel [data-op="kingAuto"]')?.textContent
   const tip=document.querySelector('#panel .gearCheck strong')?.textContent
   action('kingBook')
   const line=document.querySelector('#panel [data-op="kingGate:0:0"]')?.textContent
   close()
   return {line,option,tip}
  }
  S.quests.f5={...newQuest(),step:6}
  S.journey.chapter=0
  S.forge.fill(40)
  S.equipped.forEach(g=>g.power=520);G.rerate()
  const locked=read()
  const current=S.n
  action('kings')
  action('kingAuto')
  const continued=G.auto===1&&S.n===current&&!menu
  G.cancel()
  action('preview:5')
  const preview=document.querySelector('#panel .gearCheck strong')?.textContent
  close()
  S.journey.chapter=1
  const eligible=read()
  S.equipped.forEach(g=>g.power=1);G.rerate()
  return {locked,eligible,weak:read(),preview,continued}
 })
 assert.match(labels.locked.line,/要親手突破/)
 assert.match(labels.eligible.line,/可掛機/)
 assert.match(labels.weak.line,/裝備未夠/)
 assert.match(labels.locked.tip,/親手突破/)
 assert.match(labels.preview,/親手突破/)
 assert.equal(labels.locked.option,'繼續推圖')
 assert.ok(labels.continued)
 assert.equal(labels.eligible.option,'掛機打王')
 assert.equal(labels.weak.option,'先刷裝')
})
