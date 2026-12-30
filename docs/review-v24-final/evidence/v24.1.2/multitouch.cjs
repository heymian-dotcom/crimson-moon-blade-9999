'use strict'
// Chromium's touch input protocol lets two real pointer captures overlap.
const assert=require('node:assert/strict')
const {open,character}=require('../browser/web.cjs')
;(async()=>{
 const save=character({level:790,n:35,job:0,rank:80,power:810,grade:5},s=>{s.noCinema=true;s.hasSeenForms=true})
 const session=await open({save,size:'i15',dsf:2}),p=session.page
 try{
  p.setDefaultTimeout(14000)
  await p.evaluate(()=>{if(menu)close();G.cancel()})
  await p.locator('#redDoor').tap()
  await p.locator('[data-op="redTide"]').tap()
  await p.waitForFunction(()=>tideGame?.phase==='ready')
  const at=async (sel,id,k=.5)=>{
   const b=await p.locator(sel).boundingBox()
   return {x:Math.round(b.x+b.width*k),y:Math.round(b.y+b.height*.5),id}
  }
  const touch=(type,...touchPoints)=>session.cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
  const h=await at('[data-fire=hit]',1),c=await at('.tdPad',2),right=await at('.tdPad',2,.89)
  await touch('Start',h)
  await touch('Start',h,c)
  await touch('Move',h,right)
  await p.waitForFunction(()=>tideGame.g.hero.x>1&&tideGame.g.attacks>=2)
  const read=()=>p.evaluate(()=>{
   const a=tideGame,g=a.g
   return {x:g.hero.x,dir:g.mx,held:g.held,pointers:a.held.size,kills:g.kills,attacks:g.attacks,stick:a.stick!=null}
  })
  const both=await read()
  assert(both.dir>.999,'rounded touch point should steer right');assert(both.stick&&both.held)
  await touch('End',right)
  await p.waitForFunction(()=>!tideGame.g.mx&&tideGame.g.attacks>=4)
  const single=await read()
  assert(!single.stick&&single.held&&single.pointers===1&&single.attacks>both.attacks)
  await touch('Move',{...h,x:7,y:190})
  await touch('Cancel')
  await p.waitForFunction(()=>!tideGame.g.held)
  const done=await read()
  assert.equal(done.pointers,0);assert(!done.stick&&!done.held)
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.missing,[])
  console.log(JSON.stringify({both,single,done}))
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
