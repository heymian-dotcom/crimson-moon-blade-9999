'use strict'
// Reproducible post-coronation scenario. Prepare a cleared character before boot,
// then interact only through keyboard events. CAPTURE=1 outputs consecutive JPGs.
const {character,open}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
const dir=(process.env.MOON_OUT||'../evidence')+'/fronts'
const inputs={9:'h',48:'c',86:'c',131:'c'}
async function run(){
 const save=character({level:790,n:0,job:0,rank:64,power:810,grade:5,seed:790},(s,E,g)=>{
  s.hasSeenForms=true
  Object.assign(g.hero,g.roads.drum)
  Object.assign(g.roads.d,{walked:true,crowned:true,owner:'赤月義軍',nextRaid:180})
  s.roads=g.roads.save()
 })
 fs.mkdirSync(dir,{recursive:true})
 const log=[]
 const r=await open({root:process.env.RETAIL,size:[490,800],save,record:p=>p.addInitScript(()=>{
  let seed=790,ms=0,cb
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>{if(fn.name==='frame'){cb=fn;return 0}return raf(fn)}
  performance.now=()=>ms
  window.stepMovie=()=>cb(ms+=100)
 })})
 try{
  const p=r.page
  await p.waitForFunction(()=>ready&&!menu)
  await p.evaluate(()=>document.fonts.ready)
  for(let frame=0;frame<190;frame++){
   if(inputs[frame])await p.keyboard.press(inputs[frame])
   const data=await p.evaluate(()=>{
    stepMovie()
    return {time:G.clock,menu,tide:!!tideGame,hero:{...G.hero},fronts:G.roads.theatres.map(a=>({
     n:a.n,order:a.order,remaining:a.remaining,morale:a.morale,age:a.age,
     soldiers:a.column.map(v=>[v.uid,v.life,v.x,v.y]),
     guards:G.roads.civilians.filter(v=>v.province===a.region&&!v.dead).map(v=>[v.uid,v.life])
    }))}
   })
   assert(!data.menu&&!data.tide)
   log.push({...data,frame,key:inputs[frame]})
   if(process.env.CAPTURE)await p.screenshot({path:dir+'/'+String(frame).padStart(5,'0')+'.jpg',quality:88})
  }
  const lines=log[10].fronts
  assert.equal(lines.length,6)
  assert.equal(new Set(lines.flatMap(a=>a.soldiers.map(v=>v[0]))).size,30)
  for(let i=0;i<6;i++){
   assert.equal(log[49].fronts[i].order,1)
   assert.equal(log[87].fronts[i].order,2)
   assert.equal(log[132].fronts[i].order,0)
   const end=log.at(-1).fronts[i]
   assert(end.remaining<lines[i].remaining||end.soldiers.length<lines[i].soldiers.length)
   assert(end.age>17)
  }
  if(process.env.LAYOUT)for(const [width,height] of [[375,667],[393,659],[852,393],[667,375],[490,800],[320,568],[1024,768],[320,480],[568,320],[390,844],[844,390],[360,640],[768,1024]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(300)
   const measured=await p.evaluate(()=>{
    stepMovie()
    const {w,h,x,y,width,height,size,boxHeight=4.35*height,rail}=P.reportBox
    const box=id=>document.getElementById(id).getBoundingClientRect()
    const base=box('game'),dx=base.width/w,dy=base.height/h
    const overlap=['identity','mission','kingDoor','dailyDoor','fieldDoor','auto','redDoor','joystick','hit','settings','mini','ult','shield','light'].filter(id=>{
     const b=box(id)
     return b.width&&b.left<base.left+(x+width/2)*dx&&b.right>base.left+(x-width/2)*dx&&b.top<base.top+(y+boxHeight)*dy&&b.bottom>base.top+y*dy
    })
    const a=P.screen(G.hero),u=P.u
    if(x-width/2<a.x+1.2*u&&x+width/2>a.x-1.2*u&&y<a.y+.25*u&&y+boxHeight>a.y-1.85*u)overlap.push('hero')
    return {w,h,x,y,width,size,boxHeight,rail,overlap}
   })
   console.log(JSON.stringify(measured))
   await p.screenshot({path:dir+'/layout-'+width+'x'+height+'.jpg'})
   assert.deepEqual(measured.overlap,[])
  }
  assert.deepEqual(r.errors,[])
  for(const i of [10,49,87,132,189])console.log(i,JSON.stringify(log[i].fronts.map(f=>[f.order,f.remaining,f.soldiers.length,f.morale])))
 }finally{fs.writeFileSync(dir+'/log.json',JSON.stringify(log));await r.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
