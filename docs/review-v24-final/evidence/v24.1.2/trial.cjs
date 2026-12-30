'use strict'
// Open the packaged standalone game in an offline context. No game storage is allowed.
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
const fs=require('node:fs')
const pw=require('playwright'),wk=process.env.WEBKIT==='1'
const output=process.env.MOON_SHOTS
;(async()=>{
 const b=await (wk?pw.webkit:pw.chromium).launch()
 const errors=[],reqs=[]
 try{
  const p=await b.newPage({viewport:{width:393,height:659},hasTouch:true,isMobile:true,deviceScaleFactor:2,offline:true})
  p.setDefaultTimeout(14000)
  p.on('pageerror',e=>errors.push(String(e).slice(0,200)))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))reqs.push(r.url().slice(0,120))})
  const tap=sel=>p.locator(sel).tap()
  const button=name=>tap('[data-td="'+name+'"]')
  const fire=name=>tap('[data-fire="'+name+'"]')
  const shot=async name=>{
   if(!output)return
   fs.mkdirSync(output,{recursive:true})
   await p.screenshot({path:path.join(output,(wk?'wk':'chr')+'-'+name+'.jpg'),type:'jpeg',quality:89})
  }
  const file=path.resolve(process.argv[2])
  await p.goto(pathToFileURL(file).href)
  await p.waitForFunction(()=>typeof tideGame!=='undefined'&&tideGame.phase==='ready')
  await shot('start')
  const read=()=>p.evaluate(()=>{
   const {g,phase,job,auto}=tideGame
   return {phase,job,auto,kills:g.kills,elapsed:g.elapsed,enemies:g.enemies.length,generals:g.enemies.filter(e=>e.boss).length}
  })
  const stats=[]
  for(let job=0;job<3;job++){
   if(job){await button('profile');await button('job'+job)}
   const before=await read()
   assert.deepEqual(before,{phase:'ready',job,auto:false,kills:0,elapsed:0,enemies:160,generals:8})
   await button('auto')
   await p.waitForFunction(()=>tideGame.g.kills>=40&&tideGame.g.rage===100)
   await fire('burst')
   await p.waitForFunction(()=>tideGame.g.burstCd>0)
   await shot('job'+job)
   await button('pause')
   const mid=await read()
   assert.equal(mid.phase,'paused');assert(mid.kills>40)
   await p.waitForTimeout(140)
   assert.deepEqual(await read(),mid)
   await button('resume');await button('auto')
   await button('audio')
   assert.equal(await p.evaluate(()=>tideGame.muted),true)
   await button('audio')
   stats.push(mid)
  }
  await p.setViewportSize({width:844,height:390})
  await p.waitForFunction(()=>tideGame.painter.width===844)
  await fire('rush')
  await p.waitForFunction(()=>tideGame.g.rushCd>0)
  await button('pause')
  await shot('landscape')
  await button('resume')
  await p.evaluate(()=>{
   const a=tideGame
   for(let n=0;n<1300&&a.phase!=='over';n++)a.frame(.12)
  })
  await p.waitForFunction(()=>tideGame.phase==='over')
  await shot('end')
  await button('restart')
  const fresh=await read()
  assert(fresh.phase==='ready'&&fresh.kills===0&&fresh.enemies===160&&!fresh.auto)
  const storage=await p.evaluate(()=>[window.localStorage.length,window.sessionStorage.length])
  assert.deepEqual(storage,[0,0]);assert.deepEqual(errors,[]);assert.deepEqual(reqs,[])
  console.log(JSON.stringify({browser:wk?'webkit':'chromium',title:await p.title(),stats,reset:fresh,storage,errors,reqs}))
 }catch(e){console.error(errors,reqs);throw e}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
