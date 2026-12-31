'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')

async function mobile(t){
 const save=character({level:790,n:35,job:0,rank:64,power:810,grade:5,seed:790},s=>{s.hasSeenForms=true;s.company.visited=true})
 const run=await open({save,size:'i15',dsf:3})
 t.after(async()=>{await run.close();assert.deepEqual(run.errors,[]);assert.deepEqual(run.missing,[])})
 await run.page.evaluate(()=>{if(menu)close();G.cancel()})
 return run.page
}
test('the first frame of a siege or eight-general ambush keeps the field caches and limits physical pixels',async t=>{
 const p=await mobile(t)
 for(const mode of ['field','hunt','siege']){
  const result=await p.evaluate(mode=>{
   const f=G.social
   if(mode==='siege'){f.join(0);f.fill();f.siege(2,false,true)}
   if(mode==='hunt')f.street.surround()
   crowdResolution(.016)
   const c=$('game')
   const before=[P.busy,$('play').classList.contains('roadBusy'),c.width<=P.w&&c.height<=P.h,!!f.squad]
   P.draw(0)
   const tile=P.tileStamp
   for(let i=0;i<90;i++)crowdResolution(1/60)
   return [...before,!!tile&&P.tileStamp===tile]
  },mode)
  assert.deepEqual(result,[true,true,true,mode!=='field',true],mode)
  if(mode==='hunt'){
   await p.reload()
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready)
   await p.evaluate(()=>{if(menu)close();G.cancel()})
  }
 }
})
test('moving fighters reuse cropped pose tiles without sharing a facing, costume or stale sheet',async t=>{
 const p=await mobile(t)
 const values=await p.evaluate(async()=>{
  await loadAsset('stride')
  const img=art.stride
  const get=(size,id,left=false,image=img)=>RoadPaint.sprite(P,image,size,left,allyPoses.stride[id],id)
  const a=get(40,0),results=[a===get(40,0),a!==get(40,1),a!==get(40,0,true),a!==get(40,0,false,art.hero1)]
  for(let size=30;size<105;size++)get(size,0)
  return [...results,P.armyArt.get(img).size<=54]
 })
 assert.deepEqual(values,[true,true,true,true,true])
})
test('160 enemies, active warning and controls survive switching display quality mid-combo',async t=>{
 const p=await mobile(t)
 await p.evaluate(()=>{action('red');action('redTide')})
 await p.waitForFunction(()=>tideGame?.phase==='ready')
 const initial=await p.evaluate(()=>{
  const a=tideGame,r=a.painter
  const board=r.board,sprites=r.sprites
  a.fit();a.restart(0)
  return [r.canvas.width<=r.width,r.board===board,r.sprites===sprites,a.node.classList.contains('tdLite')]
 })
 assert.deepEqual(initial,[true,true,true,true])
 await p.locator('[data-td=auto]').tap()
 await p.waitForFunction(()=>tideGame.g.kills>0)
 await p.locator('[data-td=pause]').tap()
 const snapshot=()=>p.evaluate(()=>{
  const a=tideGame,g=a.g,b=a.ui.skills[0].getBoundingClientRect()
  return [a.phase,g.elapsed,g.kills,g.combo,g.hp,g.enemies.length,g.threat?.left,g.threat?.radius,g.fx.length,b.x,b.y,b.width,b.height,JSON.stringify(S)]
 })
 await p.evaluate(()=>{
  const g=tideGame.g
  g.threat={source:g.enemies.at(-1),x:g.hero.x,y:g.hero.y,duration:1,left:.31,radius:2.6}
  tideGame.hud()
 })
 const before=await snapshot()
 assert.equal(before[5],160)
 const swap=p.locator('[data-td=display]')
 await swap.tap({timeout:4000})
 assert.deepEqual(await snapshot(),before)
 assert.equal(await p.evaluate(()=>tideGame.painter.fast&&tideGame.painter.canvas.width<tideGame.painter.width&&tideGame.ui.Danger.classList.contains('now')),true)
 await swap.tap()
 assert.deepEqual(await snapshot(),before)
 await p.locator('[data-td=resume]').tap()
 await p.waitForFunction(n=>tideGame.g.elapsed>n,before[1])
 assert.equal(await p.evaluate(()=>tideGame.g.enemies.length),160)
})
test('the settings switch leaves the world camera, controls and archive alone',async t=>{
 const p=await mobile(t)
 await p.evaluate(()=>action('settings'))
 const state=()=>p.evaluate(()=>{
  const box=$('hit').getBoundingClientRect()
  return [P.w,P.h,P.u,P.v,G.hero.x,G.hero.y,box.x,box.y,box.width,box.height,JSON.stringify(S)]
 })
 const before=await state()
 const button=p.locator('[data-op="fastDisplay"]')
 await button.tap({timeout:10000})
 assert.match(await button.innerText(),/極速/)
 assert.equal(await p.evaluate(()=>$('game').width<P.w&&P.busy),true)
 assert.deepEqual(await state(),before)
 await button.tap()
 assert.match(await button.innerText(),/自動/)
 assert.deepEqual(await state(),before)
})
