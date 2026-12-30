'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
async function veteran(t,opts={}){
 const save=character({level:790,n:35,rank:80,power:810,grade:5},s=>{s.hasSeenForms=true;s.noCinema=true})
 const session=await open({save,...opts})
 t.after(async()=>{await session.close();assert.deepEqual(session.errors,[]);assert.deepEqual(session.missing,[])})
 await session.page.evaluate(()=>{if(menu)close();G.cancel()})
 return session.page
}
test('the character and journey show the real Lv.790 target and idle.js crosses it',async t=>{
 const p=await veteran(t)
 for(const op of ['info','journey']){
  const hint=await p.evaluate(k=>{action(k);const text=$('panel').textContent;close();return text},op)
  assert.match(hint,/209 隻本區普通怪升到 Lv.791/)
 }
 const result=await p.evaluate(()=>new Promise((resolve,reject)=>{
  const w=new Worker('idle.js?v='+appBuild)
  w.onerror=e=>{w.terminate();reject(Error(e.message))}
  w.onmessage=({data:{state,done}})=>{
   if(done){w.terminate();resolve({level:state.level,xp:state.xp,k:state.k-S.k})}
  }
  w.postMessage({state:JSON.parse(JSON.stringify(S)),seconds:480,mode:2})
 }))
 assert.ok(result.level>790&&result.xp>=0&&result.k>150,JSON.stringify(result))
})
test('touching 開紅 starts the safe hunt, changing target, calling support and retreating all work',async t=>{
 const p=await veteran(t)
 const tap=key=>p.locator('[data-op="'+key+'"]:visible').first().tap({timeout:4500})
 await p.locator('#redDoor').tap()
 const intro=p.locator('[data-op="redHunt"]')
 await intro.waitFor({state:'visible',timeout:2500})
 assert.match(await p.locator('#panel').innerText(),/唔跌裝/)
 await intro.tap()
 await p.waitForFunction(()=>!!G.social.squad?.tell,null,{timeout:12000})
 assert.equal(await p.evaluate(()=>G.social.street.enemies.length),8)
 await tap('redNext')
 assert.ok(await p.evaluate(()=>!!G.target?.hunter))
 await tap('redCall')
 assert.ok(await p.evaluate(()=>G.social.street.battle.called))
 await tap('redReport')
 assert.match(await p.locator('#panel').innerText(),/八將/)
 assert.ok(await p.evaluate(()=>!JSON.parse(snapshot()).away.mode))
 await p.locator('#panel [data-op="redOff"]').tap()
 await p.waitForFunction(()=>!G.social.street.battle,null,{timeout:15000})
 assert.deepEqual(await p.evaluate(()=>[G.social.street.red,G.mobs.some(m=>m.hunter),S.company.loot.length,Rescue.log.length]),[false,false,0,0])
})
test('the two siege sizes, charge, orders and return to the field work via touch controls',async t=>{
 const p=await veteran(t)
 const tap=key=>p.locator('[data-op="'+key+'"]:visible').last().tap({timeout:6000})
 await p.evaluate(()=>{G.social.join(0);G.social.fill();action('guild')})
 await tap('siege')
 assert.match(await p.locator('#panel').innerText(),/20 對 24/)
 await tap('mass:0')
 assert.match(await p.locator('#panel').innerText(),/我方 10 人對敵方 11 人/)
 await tap('mass:1');await tap('beginSiege')
 await p.waitForFunction(()=>G.social.war?.large)
 assert.deepEqual(await p.evaluate(()=>[G.social.list.length,G.social.squad.members.length,JSON.parse(snapshot()).company.roster.length]),[43,4,24])
 await tap('guild')
 assert.match(await p.locator('#panel').innerText(),/先鋒/)
 await tap('order:2');assert.equal(await p.evaluate(()=>G.social.war.command),2)
 await tap('guild');await tap('fireNow')
 assert.equal(await p.evaluate(()=>G.social.war.fired),1)
 await tap('guild');await tap('retreat');await tap('quitWar')
 await p.waitForFunction(()=>!G.social.war)
 assert.deepEqual(await p.evaluate(()=>[S.n,S.company.loot.length,G.social.list.length,Rescue.log.length]),[35,0,24,0])
})
test('repeated crowd shadows and glows reuse their gradients without changing colour or footprint',async t=>{
 const p=await veteran(t)
 const result=await p.evaluate(()=>{
  const make=()=>{
   const a=document.createElement('canvas')
   a.width=320;a.height=150
   const c=a.getContext('2d')
   c.fillStyle='#412739';c.fillRect(0,0,320,150)
   return c
  }
  const actual=make(),reference=make(),renderer=new Painter(G,actual,art)
  const proto=CanvasRenderingContext2D.prototype,create=proto.createRadialGradient
  let count=0
  try{
   proto.createRadialGradient=function(...a){count++;return create.apply(this,a)}
   for(let i=0;i<50;i++){
    renderer.shadow(72,75,65)
    renderer.light(240,75,60,'#ff4812')
    if(i<49){actual.fillStyle='#412739';actual.fillRect(0,0,320,150)}
   }
  }finally{proto.createRadialGradient=create}
  const c=reference
  c.save();c.translate(72,75);c.scale(1,.33)
  const sh=c.createRadialGradient(0,0,0,0,0,65)
  sh.addColorStop(0,'#060309d9');sh.addColorStop(.66,'#05040976');sh.addColorStop(1,'#09071100')
  c.fillStyle=sh;c.beginPath();c.arc(0,0,65,0,2*Math.PI);c.fill();c.restore()
  c.globalCompositeOperation='lighter'
  const glow=c.createRadialGradient(240,75,0,240,75,60)
  glow.addColorStop(0,'#ff481274');glow.addColorStop(1,'#ff481200')
  c.fillStyle=glow;c.fillRect(180,15,120,120)
  const from=c.getImageData(0,0,320,150).data,to=actual.getImageData(0,0,320,150).data
  let error=0,max=0
  for(let i=0;i<from.length;i++){
   const d=Math.abs(from[i]-to[i]);error+=d;max=Math.max(max,d)
  }
  return {count,mean:error/from.length,max,composite:actual.globalCompositeOperation}
 })
 assert.ok(result.count<=2,JSON.stringify(result))
 assert.ok(result.mean<1&&result.max<12,JSON.stringify(result))
 assert.equal(result.composite,'source-over')
})
test('only slow high-DPI fights reduce canvas pixels and leaving restores them without moving touch controls',async t=>{
 const p=await veteran(t,{dsf:2})
 const out=await p.evaluate(()=>{
  const r=G.social.street,canvas=$('game'),record=()=>{
   const {x,y,width,height}=$('hit').getBoundingClientRect()
   const h=P.screen(G.hero),at=P.world(h.x,h.y)
   return {pixels:canvas.width,css:canvas.clientWidth,controls:[x,y,width,height],world:[P.w,P.h,P.u,P.v],offset:dist(at,G.hero)}
  }
  const initial=record()
  r.surround()
  for(let i=0;i<85;i++)step(last+16.7)
  const fast=record()
  for(let i=0;i<44;i++)step(last+50)
  const slow=record()
  r.end('退戰');step(last+16)
  return {initial,fast,slow,exit:record(),errors:Rescue.log}
 })
 assert.deepEqual(out.errors,[])
 assert.equal(out.fast.pixels,2*out.initial.css)
 assert.equal(out.slow.pixels,Math.round(1.6*out.initial.css))
 assert.equal(out.slow.css,out.initial.css)
 assert.deepEqual(out.fast.controls,out.slow.controls)
 assert.deepEqual(out.fast.world,out.slow.world)
 assert.ok(out.slow.offset<.01)
 assert.equal(out.exit.pixels,out.initial.pixels)
})
test('Lv.790 saves survive V18, V18.1 and V24.1 without runaway levels, rounding loss or double credit',async t=>{
 const p=await veteran(t)
 const {load}=require('../../docs/review-v24-final/evidence/lib.cjs')
 const {raw,xp,rate,need}=await p.evaluate(()=>{
  S.xp=0
  for(let i=0;i<100;i++)G.collect({xp:61,gold:0,jade:0})
  return {raw:snapshot(),xp:S.xp,rate:G.xpRate,need:cost(S.level)}
 })
 const E=load({seed:790})
 const back=text=>new E.Adventure(E.HeroArchive.validate(text))
 assert.equal(back(raw).s.xp,xp)
 for(const commit of ['e830d08','1f9cb84','80ba674']){
  const old=load({seed:790,commit})
  const g=new old.Adventure(old.HeroArchive.validate(raw))
  assert.equal(g.s.level,790);assert.ok(g.s.xp<old.cost(g.s.level),commit+' has an unspent level')
  if(commit==='80ba674')g.s.build='24.1'
  for(let i=0;i<10;i++)g.collect({xp:61,gold:0,jade:0})
  assert.equal(g.s.level,790,commit+' advanced too early')
  const current=back(JSON.stringify(g.s))
  assert.equal(current.s.level,790)
  const expected=xp+(commit==='80ba674'?610:610*rate)
  assert.ok(Math.abs(current.s.xp-expected)<rate,commit+' rewards exactly ten more monsters')
  if(commit!=='80ba674'){
   for(let i=0;i<100;i++)g.collect({xp:61,gold:0,jade:0})
   assert.equal(g.s.level,791)
   const next=back(JSON.stringify(g.s))
   assert.equal(next.s.level,791)
   assert.ok(Math.abs(next.s.xp/E.cost(791)-g.s.xp/old.cost(791))<.00001)
  }
 }
 assert.ok(xp>need*.47&&xp<need*.49)
 const unchanged=await p.evaluate(()=>{
  const before=S.xp,points=[1,1234,before,cost(790)-1]
  const result=points.map(value=>{
   S.xp=value
   let state
   for(let n=0;n<10;n++){
    state=new Adventure(HeroArchive.validate(snapshot()))
    S.xp=state.s.xp
   }
   return value===S.xp
  })
  S.xp=before
  return result
 })
 assert.ok(unchanged.every(Boolean))
})
