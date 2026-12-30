'use strict'
// Uses isolated local browser profiles. Verify the lock, manual mode, and
// handover to another tab while large numbers of enemies are being defeated.
const {open,character}=require('../browser/web.cjs')
const assert=require('node:assert/strict')
const session=level=>open({save:character({job:1,level,n:0,power:170,rank:15,grade:3},s=>{
 s.hasSeenForms=true;s.noCinema=true;s.saveHint=true;s.company.visited=true
})})
const summary={engine:process.env.WEBKIT?'webkit':'chromium'}
;(async()=>{
 const low=await session(39)
 try{
  const p=low.page
  await p.evaluate(()=>{if(menu)close();G.cancel()})
  await p.locator('#redDoor').tap()
  assert.equal(await p.locator('[data-op=redTide]').count(),0)
  summary.below40=await p.evaluate(()=>{action('redTide');return [S.level,!!tideGame]})
  assert.deepEqual(summary.below40,[39,false])
  assert.deepEqual(low.errors,[])
 }finally{await low.close()}
 const token=await session(40),p=token.page
 try{
  await p.evaluate(()=>{if(menu)close();G.cancel();G.auto=1;action('red')})
  const disk=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('crimson-six-v2')))
  const before=await disk()
  assert.equal(before.away.mode,1)
  await p.locator('[data-op=redTide]').tap()
  await p.waitForFunction(()=>tideGame?.phase==='ready')
  await p.locator('[data-td=auto]').tap()
  await p.waitForFunction(()=>tideGame.g.kills>=100)
  summary.inside=await p.evaluate(()=>[S.level,tideGame.g.job,tideGame.g.enemies.length,JSON.parse(snapshot()).away.mode])
  assert.deepEqual(summary.inside,[40,1,160,0])
  const during=await disk()
  assert.equal(during.away.mode,0)
  assert(!('tide' in during)&&!('tideGame' in during))
  for(const k of ['level','job','xp','k','gold','equipped','bag','company','n','pos','pendingDrops'])assert.deepEqual(during[k],before[k],k)
  await p.keyboard.press('Escape')
  await p.locator('[data-td=exit]').tap()
  summary.back=(await disk()).away.mode
  assert.equal(summary.back,1)
  await p.locator('[data-op=redTide]').tap()
  await p.waitForFunction(()=>tideGame?.phase==='ready')
  await p.keyboard.press('f')
  await p.waitForFunction(()=>tideGame.g.kills>0)
  const other=await token.ctx.newPage()
  other.on('pageerror',e=>token.errors.push(e.message))
  await other.goto(token.url)
  await other.waitForFunction(()=>typeof ready!=='undefined'&&ready)
  await p.waitForFunction(()=>SaveDesk.locked)
  assert(await p.locator('#tabLock').isVisible())
  const state=await other.evaluate(()=>{if(menu)close();G.cancel();return [S.level,S.job,S.gold,S.xp,S.k,!!tideGame,menu]})
  assert.deepEqual(state,[before.level,before.job,before.gold,before.xp,before.k,false,''])
  summary.secondTab=state
  const stalled=await p.evaluate(()=>tideGame.g.elapsed)
  await p.evaluate(()=>{tideGame.press('rush');save(true)})
  await p.waitForTimeout(140)
  assert.equal(await p.evaluate(()=>tideGame.g.elapsed),stalled)
  assert.equal(await other.evaluate(()=>SaveDesk.ownsTab()),true)
  assert.deepEqual(token.errors,[])
  assert.deepEqual(token.missing,[])
  summary.locked=true
  console.log(JSON.stringify(summary))
 }finally{await token.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
