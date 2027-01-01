'use strict'
// Independent wall-clock companion to campaign.cjs. Use the normal clock,
// rAF, timers, loaded character and hit-testable controls. No combat hooks.
// WebKit cannot dispatch two hardware contacts through Playwright, so the
// steering here uses two numbered, synthetic touch pointers in both engines.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {serve}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const hero=require('../../docs/review-v24-final/evidence/data/natural/0-2h.json')
const vm=process.env.WEBKIT?'webkit':'chromium',capture=process.env.CAPTURE==='1'
const seed=790,viewport={width:393,height:659}
const dir=path.resolve(process.env.MOON_OUT||'../evidence','realtime',vm+(capture?'-film':''))
function control(){
 const world=G,hero=G.hero,painter=P,r=G.roads,started=performance.now(),origin=G.clock
 const inputs=[],samples=[],events=[],marks=[],points=new Map()
 let prev=started,last=0,phase=0,long=0,shot=false,facing=0,finished=false,failed=null
 function dispatch(id,type,el,x,y){
  if(type!=='up'&&!el.contains(document.elementFromPoint(x,y)))throw Error('covered '+el.id)
  inputs.push({frame:samples.length,at:performance.now()-started,id,type,el:el.id,x,y})
  if(type==='up')points.delete(id)
  else points.set(id,{el,x,y})
  el.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,cancelable:true,pointerType:'touch',
   pointerId:id,isPrimary:id===31,button:type==='move'?-1:0,buttons:type==='up'?0:1,clientX:x,clientY:y}))
 }
 function up(id){
  const p=points.get(id)
  if(p)dispatch(id,'up',p.el,p.x,p.y)
 }
 function down(id,name,dx=0,dy=0){
  const el=document.getElementById(name),b=el.getBoundingClientRect(),len=Math.hypot(dx,dy)||1
  if(!b.width||!b.height)throw Error('hidden '+name)
  const x=b.x+b.width*(.5+.31*dx/len),y=b.y+b.height*(.5+.31*dy/len)
  dispatch(id,points.has(id)?'move':'down',el,x,y)
 }
 function tap(name){up(32);down(32,name);up(32)}
 function hold(){if(!points.has(32))down(32,'hit')}
 function move(dx,dy){
  const dir=3*dx+dy
  if(facing===dir)return
  facing=dir
  if(!dir)up(31)
  else down(31,'joystick',dx,dy)
 }
 const steer=(d,t=.26)=>Math.abs(d)<t?0:Math.sign(d)
 const go=(x,y,t)=>move(steer(x-hero.x,t),steer(y-hero.y,t))
 function decide(at){
  const d=r.d,{x,y}=hero
  if(phase===0){
   if(x>-15)return move(-1,0)
   move(0,0)
   const el=document.getElementById('game'),b=el.getBoundingClientRect()
   const v=G.nearest(r.civilians,hero,v=>!v.dead&&!v.friend&&r.here(v)&&v.role==='rival'&&dist(v,hero)<3)
   if(!v)throw Error('rival out of range')
   dispatch(32,'down',el,b.x+(P.x+v.x*P.u)*b.width/P.w,b.y+(P.y+(v.y-.6)*P.v)*b.height/P.h)
   phase=-1;long=at
  }else if(phase===-1){
   if(at-long<520)return
   up(32)
   if(!d.red)throw Error('long press missed')
   hold();phase=1
  }else if(phase===1){
   if(x<2.4)return move(1,0)
   if(d.stars<3){
    move(steer(3.5-x,.2),0)
    if(!G.cds[2]){tap('light');hold()}
   }else phase=2
  }else if(phase===2){
   if(x>-15)return move(-1,0)
   phase=3
  }else if(d.crowned){
   const prize=G.pickups.find(o=>o.event===(d.seal?'first-crown':'jade-seal'))
   if(prize)return go(prize.x,prize.y,.35)
   up(32)
   if(y>=40&&d.seal){move(0,0);finished=true;return}
   move(steer(-15-x),1)
  }else{
   if(d.stars===7){
    if(!d.war?.flag&&!shot&&y<=32){tap('fieldDoor');shot=true}
    if(!d.war?.flag)go(-15,20)
    else if(r.king.life)go(r.king.x,r.king.y)
    else go(-15,10)
   }else go(-15,41)
   if(r.tell?.left<=.24&&!G.cds[1])tap('shield')
   if(d.stars>=4&&(d.stars<7?d.counters:y>22)&&G.rage===100&&!G.cds[3])tap('ult')
   if(d.stars===7&&!G.cds[2])tap('light')
   hold()
  }
 }
 function step(){
  const now=performance.now(),ms=now-started,d=r.d
  try{
   if(G!==world||G.hero!==hero||P!==painter||r!==G.roads||!FrameMeter.active||menu||tideGame||
     d.cuffs||Rescue.log.length||G.social.data.team.length!==4)throw Error('world interrupted')
   let live=0,visible=0,fighting=0
   for(const v of r.army)if(!v.dead&&v.life>0){
    live++
    if(G.clock-v.engaged<=1)fighting++
    const x=P.x+v.x*P.u,y=P.y+v.y*P.v
    if(x>=0&&y>=0&&x<P.w&&y<P.h)visible++
   }
   const row={ms,dt:now-prev,sim:G.clock-origin,x:hero.x,y:hero.y,hp:G.hp,
    stars:d.stars,scale:P.detail,live,visible,fighting,kills:d.total,counters:d.counters,flag:!!d.war?.flag,seal:!!d.seal,
    crowned:!!d.crowned,area:r.place(),hands:points.size,meter:document.getElementById('frameStats').textContent}
   samples.push(row);prev=now
   for(const e of r.events)if(e.seq>last){
    events.push({ms,seq:e.seq,type:e.type,stars:e.stars,id:e.id})
    last=e.seq
   }
   if(!marks.length||marks.at(-1).stars!==d.stars||marks.at(-1).area!==row.area||ms-marks.at(-1).ms>=5000){
    marks.push(row)
    console.log('real-time',Math.round(ms/1000),row.area,d.stars,row.kills,Math.round(row.x),Math.round(row.y),row.meter)
   }
   if(ms>175000)throw Error('return timeout')
   decide(ms)
  }catch(e){failed=String(e)+"\n"+(e.stack||"")}
  if(!finished&&!failed)requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
 window.observeRoute=()=>finished||failed?{failed,finished,inputs,samples,marks,events}:null
}

function describe(rows){
 assert(rows.length>0)
 const gaps=rows.map(r=>r.dt).sort((a,b)=>a-b)
 const span=gaps.reduce((s,n)=>s+n,0),num=n=>+n.toFixed(2)
 const max=k=>Math.max(...rows.map(r=>r[k]))
 return {frames:rows.length,seconds:num(span/1000),fps:num(rows.length*1000/span),p95:num(gaps[Math.ceil(rows.length*.95)-1]),
  longest:num(gaps.at(-1)),over100:gaps.filter(n=>n>100).length,peak:max('live'),seen:max('visible'),engaged:max('fighting'),
  two:rows.filter(r=>r.hands===2).length}
}
async function main(){
 fs.mkdirSync(dir,{recursive:true})
 const browser=await require('playwright')[vm].launch(),app=await serve()
 const c=await browser.newContext({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true,
  recordVideo:capture?{dir,size:{width:512,height:858}}:undefined})
 const p=await c.newPage(),errors=[],setup=[]
 const start=performance.now(),time=()=>Math.round(performance.now()-start)
 p.on('console',m=>{if(m.text().startsWith('real-time'))console.error(m.text())})
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 await p.addInitScript(({save,seed})=>{
  localStorage.setItem('crimson-six-v2',JSON.stringify({...save,hasSeenForms:true,muted:true}))
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32)
 },{save:hero,seed})
 try{
  await p.goto(app.url)
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!menu,null,{timeout:20000})
  await p.evaluate(()=>document.fonts.ready)
  for(const sel of ['#settings','#panel [data-op="hFill"]','#hallRail [data-op="hall:5"]',
      '#panel [data-op="showRate"]','#panel [data-op="close"]']){
   setup.push([time(),sel])
   await p.locator(sel).first().tap({timeout:6000})
   await p.waitForTimeout(600)
  }
  const initial=await p.evaluate(()=>[S.job,S.level,G.social.data.team.length,FrameMeter.active,!!menu])
  assert.deepEqual(initial,[0,hero.level,4,true,false])
  const offset=time()
  await p.evaluate(control)
  const handle=await p.waitForFunction(()=>window.observeRoute(),null,{polling:250,timeout:210000})
  const data=await handle.jsonValue(),rows=data.samples
  fs.writeFileSync(path.join(dir,'trace.json'),JSON.stringify({vm,capture,seed,viewport,initial,setup,offset,errors,...data}))
  assert.deepEqual(errors,[])
  assert(!data.failed&&data.finished,data.failed)
  const events=kind=>data.events.filter(e=>e.type===kind).length
  const last=rows.at(-1),stars=Array.from(new Set(rows.map(r=>r.stars)))
  assert.deepEqual(stars,[0,1,2,3,4,5,6,7])
  assert(last.crowned&&last.seal&&!last.stars&&last.counters&&last.y>=40)
  assert.equal(data.events.filter(e=>e.type==='loot'&&e.id==='jade-seal').length,1)
  assert(events('pincer')>0&&rows.some(r=>r.flag)&&rows.some(r=>r.hands===2))
  const all=describe(rows),alert=describe(rows.filter(r=>r.stars>=4))
  const tiers=[4,5,6,7].map(s=>describe(rows.filter(r=>r.stars===s)))
  assert.deepEqual(tiers.map(r=>r.peak),[160,300,500,1000])
  console.log(JSON.stringify({passed:true,vm,seed,viewport,capture,offset,level:hero.level,stars,all,alert,tiers,
   counters:last.counters,kills:last.kills,pincers:events('pincer'),sim:last.sim,crowned:last.crowned,seal:last.seal}))
  await p.waitForTimeout(900)
 }finally{
  await c.close()
  if(capture){
   const dest=path.join(dir,'combat.webm')
   await p.video().saveAs(dest)
   await p.video().delete()
  }
  await browser.close()
  app.close()
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
