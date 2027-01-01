'use strict'
// Measure the same stick and skill centres before and during an encounter.
// CSS overrides stand in for device safe areas. These are not device tests.
// The walking and two-pointer path is in tests/accept/browser-24.3.cjs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const browser=process.env.WEBKIT?'webkit':'chromium'
const dsf=Number(process.env.DSF||1)
const out=path.join(process.env.MOON_OUT||'../evidence','field-layout',browser)
const viewports=[
 [320,460],[320,500],[320,548],[320,568],[360,512],[360,540],[360,560],[360,586],[360,628],
 [375,612],[375,667],[384,590],[390,640],[390,844],[393,628],[393,659],[412,670],[414,628],
 [414,896],[430,739],[432,663],[768,1024],[568,280],[568,320],[640,360],[667,325],[667,375],
 [694,346],[740,330],[800,360],[844,390],[846,395],[852,393],[915,370],[932,430],[1024,768],[1280,720],
 // width, height, top, bottom, side in CSS pixels
 [393,852,59,34],[375,812,44,34],[390,844,47,34],[430,932,59,34],[375,635,0,34],[393,730,59,34],
 [390,664,47,34],[414,724,44,34],[390,700,47,34],[852,393,0,21,59],[932,430,0,21,59],
 [844,390,0,21,47],[812,375,0,21,44],[733,390,0,21,44],[800,366,0,21,59],[780,360,0,21,47],
 [800,320,0,21,47],[750,328,0,21,44],[740,340,0,0,44],[768,1024,24,20],[1024,768,24,20]
]
const anchors=['joystick','hit','light','shield','dash','ult','awaken']
const controls=['trackKing','switchRival','grab','openPK','fieldStatus','settings','mini','fieldBoss']
async function measure(p,[width,height,top,bottom,side],mode){
 await p.setViewportSize({width,height})
 return p.evaluate(async({top,bottom,side,anchors,controls,mode})=>{
  const style=document.documentElement.style
  for(const [k,n] of Object.entries({top,bottom,side})){
   if(n)style.setProperty('--'+k,n+'px')
   else style.removeProperty('--'+k)
  }
  hud(0)
  await new Promise(resolve=>requestAnimationFrame(()=>resolve()))
  const rects={},issues=[]
  const read=el=>{
   const {left,top,width,height}=el.getBoundingClientRect()
   return [left,top,width,height]
  }
  const check=(el,id)=>{
   const [x,y,w,h]=read(el)
   if(w<44||h<44||x<0||y<0||x+w>innerWidth||y+h>innerHeight)issues.push(id+' size or clipping')
   if(!el.contains(document.elementFromPoint(x+w/2,y+h/2)))issues.push(id+' covered')
  }
  if(!mode)return Object.fromEntries(anchors.map(id=>[id,read($(id))]))
  const auto=mode==='sweep'
  if(auto!==!!$('auto').offsetWidth||auto!==!!G.contest.canAuto)issues.push('auto state')
  if(auto)controls.push('auto')
  if($('guildCall').offsetWidth)controls.push('guildCall')
  for(const id of [...anchors,...controls])check($(id),id)
  const boxes=[...anchors,'top','fieldHud',...controls.filter(id=>id!=='fieldBoss')]
  if(mode==='seal'){
   boxes.push('sealHud')
   const buttons=document.querySelectorAll('#sealHud button')
   if(buttons.length!==4)issues.push('missing seals')
   buttons.forEach((b,i)=>check(b,'seal '+i))
  }
  for(const id of boxes){
   const [x,y,w,h]=read($(id))
   for(const [other,[a,b,c,d]] of Object.entries(rects)){
    if(x<a+c&&a<x+w&&y<b+d&&b<y+h)issues.push(id+'/'+other)
   }
   rects[id]=[x,y,w,h]
  }
  return {rects,issues}
 },{top,bottom,side,anchors,controls,mode})
}
async function run(mode){
 const sweep=mode==='sweep',seal=mode==='seal'
 const stats=sweep?{level:790,rank:92,power:990,grade:5,set:5}:{level:40,power:200,grade:4}
 const save=character({job:0,n:seal?8:6,k:1500,seed:790,...stats},(s,E,g)=>{
  s.hasSeenForms=true;s.company.visited=true
  if(sweep){s.forge.fill(14);g.growth.soul.fill(23000)}
 })
 // Scene changes are paused. Keep the calendar paused too, or the other
 // guilds may legitimately finish this king while a slow device resizes.
 const epoch=save.time
 save.worldKings={epoch,salt:790,maps:{}}
 const ctx=await open({size:'i15',save,dsf,record:p=>p.addInitScript(now=>{
  Date.now=()=>now
  const raf=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf(fn)
 },epoch)})
 try{
  const p=ctx.page,before=[],rows=[]
  await p.evaluate(()=>document.fonts.ready)
  await p.evaluate(()=>{if(menu)close();G.auto=0})
  for(const view of viewports)before.push(await measure(p,view))
  const start=await p.evaluate(seal=>{
   if(seal){
    G.roads.grade()
    const gate=G.roads.exits.find(e=>e.out!=null)
    Object.assign(G.hero,{x:gate.x,y:gate.y})
    if(!G.roads.cross(gate))return false
    raiseSeal(G.contest)
    // Use a four-key seal, the widest field prompt.
    const s=G.expedition.seal
    Object.assign(s,{type:5,keys:s.order.slice(0,2),done:0,needed:2})
   }else{
    const now=lordNow(G),n=G.s.n
    // Check the same wave at both instants without changing the live map.
    if(now!==0||lordAt(G,n,now).gone||!lordAt(G,n,now+86).gone)throw Error('Unexpected roaming king timeline')
    if(!FieldHunt.start(G,false))throw Error('Could not approach the live king')
   }
   return {auto:G.contest.canAuto,n:S.n,expedition:!!G.expedition}
  },seal)
  assert.deepEqual(start,{auto:sweep,n:6,expedition:seal})
  for(const [i,view] of viewports.entries()){
   const {rects,issues}=await measure(p,view,mode)
   for(const id of anchors)if(!rects[id].every((n,j)=>n===before[i][id][j]))issues.push(id+' moved')
   if(issues.length||process.env.SHOTS){
    await p.evaluate(()=>P.draw(0))
    await p.screenshot({path:path.join(out,mode+'-'+view.join('-')+'.jpg'),quality:92})
   }
   rows.push({mode,dsf,view,rects,issues})
  }
  assert.deepEqual(ctx.errors,[]);assert.deepEqual(ctx.missing,[])
  fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(rows)+'\n')
  return rows
 }finally{await ctx.close()}
}
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const bad=[]
 for(const mode of ['manual','sweep','seal']){
  const rows=await run(mode)
  const failed=rows.filter(r=>r.issues.length)
  console.log(JSON.stringify({browser,dsf,mode,total:rows.length,failed:failed.length}))
  for(const {view,issues} of failed)bad.push({mode,view,issues})
 }
 assert.deepEqual(bad,[])
})().catch(e=>{console.error(e);process.exitCode=1})
