'use strict'
// Chromium's touch compositor (no game writes). The steering code gives
// intents, and this adapter only ever places at most two contacts on screen.
// Finger 1 is the joystick. Finger 2 leaves "attack" to tap another skill.
const assert=require('node:assert/strict')
module.exports=async function touchInput(page,trace){
 // Screen capture can take longer than a real frame. Advance the browser
 // timeout queue on the same timeline as rAF so long presses, cancellations
 // and the pressed-button animation stay in sync through every frame.
 await page.evaluate(()=>{
  // Chromium can acknowledge touchMove while pointermove is still queued
  // for the compositor. Observe the real trusted event before stepping the
  // capture clock. The listener never edits the joystick or the game.
  const stick=document.getElementById('joystick')
  const seen=e=>{
   if(e.isTrusted&&e.pointerType==='touch')window.replayStickPoint=[e.clientX,e.clientY]
  }
  stick.addEventListener('pointerdown',seen)
  stick.addEventListener('pointermove',seen)
  const pending=new Map(),advance=window.advanceMovie,clear=window.clearTimeout.bind(window)
  let id=0
  window.setTimeout=(fn,delay,...args)=>{
   pending.set(--id,{fn,args,at:performance.now()+(Number(delay)||0)})
   return id
  }
  window.clearTimeout=i=>i<0?pending.delete(i):clear(i)
  window.advanceMovie=dt=>{
   const now=performance.now()+dt
   for(const [i,a] of [...pending].sort((a,b)=>a[1].at-b[1].at)){
    if(a.at<=now&&pending.delete(i))a.fn.apply(window,a.args)
   }
   advance(dt)
  }
 })
 const cdp=await page.context().newCDPSession(page)
 const contacts=new Map(),held=new Set()
 const hot={q:'#shield',e:'#light',r:'#ult',t:'#fieldDoor',c:'#dailyDoor',h:'#mission',Space:'#hit'}
 let f=0
 async function dispatch(type,points,label){
  assert.ok(points.length>=1&&points.length<=2)
  await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points})
  if(label==='#joystick'&&type==='Move'){
   const expected=points.find(v=>v.id===1)
   await page.waitForFunction(({x,y})=>{
    const last=window.replayStickPoint
    return last&&Math.abs(last[0]-x)<1&&Math.abs(last[1]-y)<1
   },expected,{timeout:3000})
  }
  trace.push({f,type,label,points})
 }
 async function up(id){
  if(!contacts.has(id))return
  const {point,label}=contacts.get(id)
  contacts.delete(id)
  await dispatch('End',[point],label)
 }
 async function down(id,label,x,y){
  const move=contacts.has(id)
  if(move)assert.equal(contacts.get(id).label,label)
  const point={x,y,id}
  contacts.set(id,{point,label})
  await dispatch(move?'Move':'Start',Array.from(contacts.values(),a=>a.point),label)
 }
 async function button(sel,dx=0,dy=0){
  const p=await page.evaluate(({sel,dx,dy})=>{
   const el=document.querySelector(sel)
   const b=el.getBoundingClientRect(),len=Math.hypot(dx,dy)||1
   const x=b.x+b.width*(.5+dx/len*.31),y=b.y+b.height*(.5+dy/len*.31)
   if(!b.width||!b.height||!el.contains(document.elementFromPoint(x,y)))return null
   return {x,y}
  },{sel,dx,dy})
  assert.ok(p,'touch control covered or missing at frame '+f+' '+sel)
  await down(sel==='#joystick'?1:2,sel,p.x,p.y)
 }
 async function rival(){
  const pt=await page.evaluate(()=>{
   const b=$('game').getBoundingClientRect(),r=G.roads
   const target=G.nearest(r.civilians,G.hero,v=>!v.dead&&!v.friend&&r.here(v)&&v.role==='rival'&&dist(v,G.hero)<3)
   if(!target)return null
   const x=b.x+(P.x+target.x*P.u)*b.width/P.w
   const y=b.y+(P.y+(target.y-.6)*P.v)*b.height/P.h
   if(document.elementFromPoint(x,y)!==$('game'))return null
   return {x,y}
  })
  assert.ok(pt,'no visible rival under the finger')
  await down(2,'#game',pt.x,pt.y)
 }
 return async(k,on,frame)=>{
  f=frame
  if(on)held.add(k);else held.delete(k)
  if(k.length===1&&'wasd'.includes(k)){
   const x=+held.has('d')-held.has('a'),y=+held.has('s')-held.has('w')
   if(!x&&!y)return up(1)
   return button('#joystick',x,y)
  }
  if(on){
   await up(2)
   if(k==='z')return rival()
   assert(hot[k])
   return button(hot[k])
  }
  if(k==='z')assert(await page.evaluate(()=>G.roads.d.red),'long press did not draw the blade')
  await up(2)
  if(held.has('Space'))await button('#hit')
 }
}
