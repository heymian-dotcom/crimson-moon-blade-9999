'use strict'
const assert = require('node:assert/strict')
const {serve,SHOTS}=require('../browser/web.cjs')
const {join}=require('node:path')
const {load,hero}=require('../lib.cjs')
const browserType=process.env.WEBKIT?'webkit':'chromium'
const name=process.argv[2]||'local'
const sites={pages:'https://heymian-dotcom.github.io/crimson-moon-blade-9999/',netlify:'https://crimson-moon-blade-9999.netlify.app/'}
assert.ok(name==='local'||Object.hasOwn(sites,name))
const shot=kind=>join(SHOTS,name+'-'+browserType+'-'+kind+'.jpg')
;(async()=>{
 const app=name==='local'?await serve():null,root=app?.url||sites[name]
 const base=new URL(root)
 const proxy=!app&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined
 const b=await require('playwright')[browserType].launch({proxy})
 let result={name,browserType}
 try{
  const errs=[],missing=[],api=[],sockets=[]
  const open=async raw=>{
   const ctx=await b.newContext({viewport:{width:393,height:659},isMobile:true,hasTouch:true,serviceWorkers:'block'})
   // Each character gets a fresh browser profile. Only same-origin static GETs are allowed.
   const p=await ctx.newPage()
   p.setDefaultTimeout(35000)
   p.on('pageerror',e=>errs.push(e.message))
   p.on('response',r=>{if(r.status()>=400)missing.push([r.status(),new URL(r.url()).pathname])})
   p.on('websocket',w=>sockets.push(w.url()))
   await ctx.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url())
    if(['data:','blob:'].includes(url.protocol))return route.continue()
    if(url.origin!==base.origin||url.pathname.includes('/api/')||req.method()!=='GET'){
     api.push(url.pathname);return route.abort()
    }
    if(/\.(mp3|mp4|wav|ogg|webm)$/.test(url.pathname))return route.abort()
    return route.continue()
   })
   if(raw)await p.addInitScript(s=>{if(!localStorage.getItem('crimson-six-v2'))localStorage.setItem('crimson-six-v2',s)},raw)
   await p.goto(root+'?v=24.1',{waitUntil:'domcontentloaded',timeout:65000})
   assert.equal(await p.title(),'赤月斬魂 · V24.1')
   await p.waitForFunction(()=>{try{return ready===true}catch{return false}})
   assert.equal(await p.evaluate(()=>appBuild),'24.1')
   return p
  }
  const p=await open()
  await p.waitForSelector('#enterRole')
  await p.evaluate(()=>{S.muted=true})
  await p.locator('button[data-op="select:0"]').tap()
  await p.locator('#enterRole').tap()
  await p.waitForFunction(()=>S.chosen&&!menu&&art['form'+atlasFor(G.costume)]&&art['t'+G.land.theme])
  result.first=await p.evaluate(()=>({job:S.job,level:S.level,hero:!!art['form'+atlasFor(G.costume)],floor:!!art['t'+G.land.theme],progress:G.s.k}))
  await p.locator('#redDoor').tap()
  await p.waitForFunction(()=>menu==='red')
  const panel=await p.locator('#panel').innerText()
  assert.match(panel,/開紅要 Lv\.40/)
  assert.equal(await p.locator('[data-op^="redStart"]').count(),0)
  result.red='locked to Lv.40'
  await p.screenshot({path:shot('red'),quality:83})
  await p.locator('#panel button.close').first().tap()
  // Play through the input handlers without replacing combat or charge.
  const box=await p.locator('#hit').boundingBox()
  const x=box.x+box.width/2,y=box.y+box.height/2
  const cdp=browserType==='chromium'?await p.context().newCDPSession(p):null
  const pointer=async (type,dy=0)=>{
   // The rendering loop can coalesce two movements in the same frame.
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   if(cdp)return cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y:y+dy,id:12}]})
   await p.mouse.move(x,y+dy)
   if(type==='Start')await p.mouse.down()
   if(type==='End')await p.mouse.up()
  }
  const read=()=>p.evaluate(async()=>{await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())));return [G.press,!!document.querySelector('#hit.charging'),G.chargedUntil>G.clock]})
  const far=-box.width/2-52
  await pointer('Start')
  await pointer('Move',-19)
  assert.deepEqual(await read(),[true,false,false])
  await pointer('Move',far)
  assert.deepEqual(await read(),[false,true,false])
  await pointer('Move',0)
  await pointer('End')
  assert.deepEqual(await read(),[false,false,false])
  await pointer('Start')
  await pointer('Move',far)
  await p.waitForTimeout(250)
  await pointer('End',far)
  assert.deepEqual(await read(),[false,false,true])
  result.drag=cdp?'chromium touch':'webkit mouse'
  await p.locator('#auto').tap()
  await p.waitForFunction(()=>!menu&&G.auto!==0&&S.k>=1)
  result.farming=await p.evaluate(()=>{save(true);return {mode:G.auto,kills:S.k,stored:JSON.parse(localStorage.getItem('crimson-six-v2')).build}})
  await p.screenshot({path:shot('game'),quality:83})
  await p.reload({waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>{try{return ready&&S.chosen&&S.k>0}catch{return false}})
  result.reload=await p.evaluate(()=>S.k)
  await p.context().close()
  for(const [rev,version] of [['e830d08','V18.0'],['1f9cb84','V18.1']]){
   const E=load({commit:rev,seed:5}),g=hero(E,{job:1,level:64,k:3101,n:8})
   const raw=JSON.stringify({...g.s,muted:true,hasSeenForms:true,time:Date.now()})
   E.HeroArchive.validate(raw)
   const q=await open(raw)
   const check=await q.evaluate(s=>{const orig=JSON.parse(s),up='crimson-six-v2-up-'+(orig.build||'old');return {exact:localStorage.getItem(up)===s,level:S.level,k:S.k,gear:S.equipped.map(i=>i.power),build:S.build}},raw)
   assert.equal(check.exact,true);assert.equal(check.level,64);assert.equal(check.k,3101);assert.equal(check.build,'24.1')
   assert.deepEqual(check.gear,g.s.equipped.map(i=>i.power))
   result[version]=check
   if(version==='V18.1'){
    // In a disposable synthetic character, reproduce the first sealed gate.
    const current=await q.evaluate(()=>{
     S.quests.f5={...newQuest(),step:6}
     S.journey.chapter=0
     S.forge.fill(40)
     S.equipped.forEach(item=>item.power=520)
     G.rerate()
     return S.n
    })
    await q.locator('#kingDoor').tap()
    const auto=q.locator('#panel [data-op="kingAuto"]')
    assert.equal(await auto.innerText(),'繼續推圖')
    assert.match(await q.locator('#panel .gearCheck strong').innerText(),/親手突破/)
    await q.locator('#panel [data-op="kingBook"]').tap()
    const gate=q.locator('#panel [data-op="kingGate:0:0"]')
    assert.match(await gate.innerText(),/親手突破/)
    await gate.tap()
    await q.screenshot({path:shot('gate'),quality:83})
    // Read after the click handler but before the next progress update
    // can legitimately send this hero to the earliest unfinished map.
    await q.evaluate(()=>window.addEventListener('click',()=>{
     window.gateOutcome={mode:G.auto,map:S.n,chapter:S.journey.chapter,menu:!!menu}
    },{once:true}))
    await auto.tap()
    const outcome=await q.evaluate(()=>window.gateOutcome)
    assert.deepEqual(outcome,{mode:1,map:current,chapter:0,menu:false})
    result.gate=outcome
   }
   await q.context().close()
  }
  const n=await b.newPage({serviceWorkers:'block'})
  await n.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url())
   if(url.origin===base.origin&&req.method()==='GET'&&!url.pathname.includes('/api/'))return route.continue()
   api.push(url.pathname);return route.abort()
  })
  n.on('pageerror',e=>errs.push(e.message))
  n.on('response',r=>{if(r.status()>=400)missing.push([r.status(),new URL(r.url()).pathname])})
  n.on('websocket',w=>sockets.push(w.url()))
  await n.goto(root+'net/index.html?v=24.1')
  assert.equal(await n.locator('#login').isVisible(),!!app)
  assert.equal(await n.locator('#localOnly').isVisible(),!app)
  result.multiplayerLogin=await n.locator('#login').isVisible()
  Object.assign(result,{errs,missing,api,sockets})
  for(const row of [errs,missing,api,sockets])assert.deepEqual(row,[])
  result.ok=true
 }finally{
  console.log(JSON.stringify(result));await b.close();app?.close()
 }
})().catch(e=>{console.error(String(e.stack).slice(0,840));process.exit(1)})
