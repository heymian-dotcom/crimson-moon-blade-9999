'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')

const opts={level:790,n:35,job:0,rank:64,power:810,grade:5,seed:790}
function veteran(away=false,job=0){
 const s=character({...opts,job},(s,E,g)=>{
  s.build='24.2.2';s.hasSeenForms=true;s.company.visited=true;s.gold=10000;s.jade=700
  s.mode=2;s.wear=true
  g.growth.huntSlot=0
  if(away){
   s.bag=Array.from({length:40},(_,i)=>E.identify(s,{slot:i%6,set:1,grade:3,rank:25,power:200+i,mod:1,job,lock:true}))
  }
 })
 if(away)s.away={mode:2,time:Date.now()-950000}
 return s
}
async function session(t,extra={}){
 const run=await open({size:'i15',dsf:3,save:veteran(),...extra})
 t.after(async()=>{
  const faults=await run.page.evaluate(()=>Rescue.log)
  await run.close()
  assert.deepEqual(faults,[])
  assert.deepEqual(run.errors,[])
  assert.deepEqual(run.missing,[])
 })
 return run.page
}
const click=(p,op,scope='#panel')=>p.locator(scope+' [data-op="'+op+'"]:visible').first().tap({timeout:7000})
const tab=(p,i)=>click(p,'hall:'+i,'#hallRail')
test('the single entry switches all six tabs in the same touch viewport and the squad controls affect real teammates',async t=>{
 const p=await session(t)
 const initial=await p.evaluate(()=>{
  if(menu)close();G.cancel()
  window.sameWorld=G
  return [G.hero.x,G.hero.y,S.n,S.k]
 })
 assert.equal(await p.locator('#shortcuts button:visible').count(),0)
 await p.locator('#settings').tap()
 for(const [width,height] of [[393,659],[844,390],[320,568]]){
  await p.setViewportSize({width,height})
  for(const i of [0,1,2,3,4,5]){
   await tab(p,i)
   const v=await p.evaluate(()=>{
    const rail=$('hallRail'),panel=$('panel'),active=rail.querySelector('[aria-current=page]')
    const r=rail.getBoundingClientRect(),a=panel.getBoundingClientRect()
    return [active?.textContent,Math.ceil(r.bottom)<=innerHeight+1,(innerWidth>innerHeight?a.right<=r.left+1:a.bottom<=r.top+1)&&
     r.left>=-1&&r.right<=innerWidth+1&&a.left>=-1&&a.right<=innerWidth+1,
     panel.scrollWidth<=panel.clientWidth+1,rail.scrollWidth<=rail.clientWidth+1,
     [...rail.children].every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)]
   })
   assert.deepEqual(v,[['總覽','裝備','掛機','隊伍','世界','設定'][i],true,true,true,true,true],width+'x'+height+' · '+i)
  }
 }
 await tab(p,3)
 await click(p,'hFill')
 const ids=await p.evaluate(()=>G.social.data.team)
 assert.equal(ids.length,4)
 await click(p,'hOrder:1')
 await click(p,'member:'+ids[1])
 assert.deepEqual(await p.evaluate(()=>[G.social.data.team.length,G.social.data.order]),[3,1])
 await click(p,'member:'+ids[1])
 assert.equal(await p.evaluate(()=>G.social.list.filter(v=>v.side===1).length),4)
 await tab(p,1)
 await click(p,'bag')
 await tab(p,2)
 await click(p,'focusLoot:3')
 await click(p,'huntMode:1')
 assert.deepEqual(await p.evaluate(()=>[G===sameWorld,G.growth.huntSlot,S.mode,G.hero.x,G.hero.y,S.n,S.k]),[true,3,1,...initial])
 await click(p,'close')
 assert.equal(await p.evaluate(()=>!menu&&$('shade').hidden),true)
})
test('forging and tempering from the dashboard increase combat strength and keep an exact 24.2.2 backup',async t=>{
 const source=load({commit:'9401145',seed:790})
 const {s}=hero(source,opts)
 const save=JSON.stringify({...s,gold:40000,jade:400,build:'24.2.2',muted:true,hasSeenForms:true})
 const p=await session(t,{save})
 assert.equal(await p.evaluate(()=>localStorage.getItem(key+'-up-24.2.2')),save)
 const base=await p.evaluate(()=>{
  if(menu)close()
  G.cancel()
  return {rating:G.rating,forge:S.forge[0],gold:S.gold,blade:S.equipped[0].uid}
 })
 await p.locator('#settings').tap()
 await click(p,'bladeForge')
 assert(await p.evaluate(a=>G.rating>a.rating&&S.forge[0]===a.forge+1&&S.gold<a.gold&&S.equipped[0].uid===a.blade,base))
 assert(await p.locator('[data-op=hone]').isDisabled())
 await tab(p,2);await click(p,'focusLoot:0');await click(p,'huntMode:2');await click(p,'hallRun')
 await p.waitForFunction(()=>G.auto===2&&!menu)
 // Acceleration advances the live combat engine without awarding any drops directly.
 const report=await p.evaluate(()=>{
  for(let i=0;i<36000&&(G.growth.idleDivine||0)<2;i++)G.update(.05)
  return [G.growth.bladeKills,G.growth.idleDivine,G.atk,G.kit.power]
 })
 assert(report[0]>=30&&report[1]>=2,JSON.stringify(report))
 await p.locator('#auto').tap()
 await p.locator('#settings').tap()
 await click(p,'hone')
 assert(await p.evaluate(([,,atk,power])=>G.atk>atk&&G.kit.power>power&&G.growth.temper===1,report))
 await click(p,'close')
 await p.reload()
 await p.waitForFunction(()=>typeof ready!=='undefined'&&ready)
 assert.deepEqual(await p.evaluate(()=>[G.growth.temper,S.forge[0],G.growth.huntSlot,S.equipped[0].uid]),[1,base.forge+1,0,base.blade])
})
for(const fallback of [false,true])test((fallback?'main-thread fallback':'idle worker')+' credits targeted physical items once with a full locked bag, including recovery after a reload',async t=>{
 const job=fallback?2:1,save=veteran(true,job)
 const p=await session(t,{save,record:p=>p.addInitScript(fallback=>{
  const Native=Worker
  window.createdWorker=false
  window.Worker=class extends Native{
   constructor(...args){
    window.createdWorker=true
    if(fallback)throw Error('Worker unavailable')
    super(...args)
   }
  }
  let s=790
  Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/2**32)
 },fallback)})
 assert.equal(await p.evaluate(()=>menu),'away')
 await click(p,'settle')
 await p.waitForFunction(()=>menu==='reward',null,{timeout:60000})
 const a=await p.evaluate(async()=>{
  const p=G.growth,items=divineStock(S),ids=items.map(v=>v.uid),backup=await HeroArchive.pack(snapshot())
  const s=HeroArchive.validate(await HeroArchive.unpack(backup))
  const copy=new Adventure(s)
  return {worker:window.createdWorker,k:S.k,idle:(p.idleDivine||0)+(p.idleSupreme||0),bag:S.bag.filter(v=>v.lock).length,ids,
   right:items.every(v=>v.job===S.job&&(v.uid<=6||v.slot===0)),same:JSON.stringify(items)===JSON.stringify(divineStock(copy.s))}
 })
 assert(a.worker&&a.k>=save.k+150&&a.idle>=1&&a.right&&a.same,JSON.stringify(a))
 assert.equal(a.ids.length,6+a.idle)
 assert.equal(a.bag,40)
 assert.match(await p.locator('#panel').innerText(),/神裝 \+\d+.*至尊 \+\d+/)
 await click(p,'stock')
 const uid=a.ids[0]
 await click(p,'hPick:'+uid);await click(p,'hLock:'+uid)
 assert(await p.evaluate(id=>divineStock(S).some(v=>v.uid===id&&v.lock),uid))
 await tab(p,2);await click(p,'hRecent:'+uid)
 assert.equal(await p.locator('#panel .stockList .picked').getAttribute('data-op'),'hPick:'+uid)
 assert.equal(await p.locator('[data-op="hLock:'+uid+'"]').innerText(),'解鎖')
 await tab(p,2);await click(p,'hallRun')
 await p.reload()
 await p.waitForFunction(()=>typeof ready!=='undefined'&&ready)
 assert.deepEqual(await p.evaluate(()=>[G.auto,G.growth.huntSlot,divineStock(S).map(v=>v.uid),!!divineStock(S)[0].lock]),[0,0,a.ids,true])
})
test('a stock item can be worn, locked, sold only after explicit confirmation, and recovered with the same ID',async t=>{
 const save=veteran()
 const samples=[{slot:0,uid:88,power:120},{slot:4,uid:89,power:101}].map(v=>({grade:4,set:1,rank:30,job:0,mod:4,...v}))
 save.vaultGear=samples;save.gearSeq=89
 const p=await session(t,{save})
 await p.evaluate(()=>{if(menu)close();G.cancel()})
 await p.locator('#settings').tap();await click(p,'stock')
 await click(p,'hPick:89');await click(p,'hLock:89')
 assert(await p.locator('[data-op="hSell:89"]').isDisabled())
 await click(p,'hLock:89')
 await click(p,'hSell:89')
 assert.equal(await p.evaluate(()=>S.gold),save.gold)
 await click(p,'hConfirm:89')
 assert.equal(await p.evaluate(()=>S.gold),save.gold+101)
 await click(p,'bag');await click(p,'recycleUndo')
 assert.deepEqual(await p.evaluate(()=>[S.gold,S.bag.some(v=>v.uid===89)]),[save.gold,true])
 await tab(p,1);await click(p,'stock');await click(p,'hPick:88');await click(p,'hEquip:88')
 assert.deepEqual(await p.evaluate(()=>[S.equipped[0].uid,S.vaultGear.length,divineStock(S).length]),[88,0,8])
})

test('a small phone can close both books, recruit and equip without leaving the dashboard, and measure its own real frames',async t=>{
 const p=await session(t,{size:[320,568],dsf:2})
 await p.evaluate(()=>{if(menu)close();G.cancel()})
 await p.locator('#settings').tap()
 const seats=await p.locator('.hParty .chip').boundingBox()
 assert.ok(seats.width>=44&&seats.height>=44)
 await click(p,'hFill')
 await click(p,'best')
 assert.deepEqual(await p.evaluate(()=>[menu,document.querySelectorAll('.hParty img').length,$('hallRail').hidden]),['hall',4,false])
 assert.match(await p.locator('.hallNote').textContent(),/戰力/)
 for(const [width,height,name,idx] of [[320,568,'codex',1],[844,390,'bestiary',4]]){
  await p.setViewportSize({width,height})
  await tab(p,idx)
  await click(p,name)
  const close=p.locator('#panel .close'),box=await close.boundingBox()
  assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
  assert(box.width>=44&&box.height>=44)
  await close.tap()
  assert.equal(await p.evaluate(()=>menu),'')
  await p.locator('#settings').tap()
 }
 for(const [width,height] of [[320,568],[430,932],[768,1024],[393,659]]){
  await p.setViewportSize({width,height})
  const gap=await p.evaluate(()=>Math.min(...['auto','redDoor'].map(k=>$('joystick').getBoundingClientRect().top-$(k).getBoundingClientRect().bottom)))
  assert.ok(gap>=8,width+' · '+gap)
 }
 await tab(p,5);await click(p,'showRate')
 await click(p,'close')
 await p.locator('#auto').tap()
 await p.waitForFunction(()=>/FPS · P95 \d+ ms/.test($('frameStats').textContent))
 const result=await p.evaluate(()=>[FrameMeter.active,!$('frameStats').hidden,$('autoGrabs').textContent,!JSON.parse(snapshot()).frameStats])
 assert.deepEqual(result.slice(0,2),[true,true]);assert(result[3])
 assert.match(result[2],/保底 \d+\/150/)
 await p.locator('#auto').tap()
 await p.locator('#settings').tap()
 await tab(p,5);await click(p,'showRate')
 assert.deepEqual(await p.evaluate(()=>[FrameMeter.active,$('frameStats').hidden]),[false,true])
})

test('a phone reuses the scenery atlas after walking past many near-identical tree widths',async t=>{
 const p=await session(t)
 const result=await p.evaluate(()=>{
  if(menu)close()
  G.cancel()
  const sizes=new Set(),list=Array.from({length:140},(_,n)=>({kind:0,x:n%14+G.hero.x-7,y:Math.floor(n/14)+G.hero.y-5,w:1.52+1.039*n/139,flip:!!(n%2)}))
  const original=JSON.stringify(list),draw=Object.create(P)
  let made=0
  const create=document.createElement
  document.createElement=function(tag,...args){
   if(tag==='canvas')made++
   return create.call(this,tag,...args)
  }
  try{
   draw.busy=true;draw.armyArt=new WeakMap()
   const batch=()=>{
    for(const o of list){
     const w=draw.sceneryWidth(o)
     sizes.add(w)
     draw.img('a0',-44,-44,w,o.flip)
    }
   }
   batch()
   const cold=made
   for(let i=0;i<8;i++)batch()
   draw.busy=false
   return {widths:sizes.size,cold,warm:made-cold,unchanged:original===JSON.stringify(list)&&list.every(v=>draw.sceneryWidth(v)===v.w*P.u)}
  }finally{document.createElement=create}
 })
 assert.deepEqual(result,{widths:4,cold:8,warm:0,unchanged:true})
})

test('sharper high-density mobile characters use the same feet, camera, controls and world state',async t=>{
 const p=await session(t)
 await p.locator('#settings').tap()
 await p.waitForFunction(()=>P.assets.companions?.width&&P.assets.imperial?.width)
 const data=await p.evaluate(()=>{
  const state=()=>{
   const box=$('hit').getBoundingClientRect()
   return [P.w,P.h,P.u,P.v,G.hero.x,G.hero.y,box.left,box.top,box.width,box.height,G.clock,JSON.stringify(S)]
  }
  P.budget=new TravelBudget();fit()
  const before=state(),a=March.tile(P,'companions',2,78),width=$('game').width
  for(let i=0;i<220;i++)crowdResolution(1/60)
  const high=$('game').width,b=March.tile(P,'companions',2,78)
  P.draw(0)
  const promoted=state(),stamp=P.actorLayer?.width
  for(let i=0;i<40;i++)crowdResolution(1/35)
  P.draw(0)
  return {before,promoted,after:state(),width,high,normal:$('game').width,stamp,base:P.actorLayer?.width,ah:a.height,bh:b.height,raw:b.source?.height}
 })
 assert.equal(data.width,data.normal)
 assert.equal(data.high,Math.round(data.width*1.5))
 assert.deepEqual(data.before,data.promoted)
 assert.deepEqual(data.before,data.after)
 assert.ok(data.stamp>data.base)
 assert.equal(data.ah,data.bh)
 assert.equal(data.raw,Math.round(data.ah*1.5))
})

test('the same overview button keeps phone performance controls usable even during a locked guild siege',async t=>{
 const p=await session(t)
 await p.evaluate(()=>{
  const F=G.social
  F.join(0);F.fill();F.siege(2,false,true)
  hud(0)
 })
 await p.locator('#settings').tap()
 const state=()=>p.evaluate(()=>[G.clock,!!G.social.war,G.hp,G.hero.x,G.hero.y,JSON.stringify(S),menu])
 const before=await state()
 assert(before[1]&&before[6])
 await click(p,'fastDisplay')
 assert.equal(await p.evaluate(()=>$('game').width<P.w),true)
 await click(p,'showRate')
 assert.equal(await p.locator('#frameStats').getAttribute('hidden'),null)
 assert.equal(await p.locator('[data-op="bladeForge"]').count(),0)
 await click(p,'fastDisplay')
 await click(p,'showRate')
 assert.deepEqual(await state(),before)
 await p.locator('#panel .close').tap()
 await p.waitForFunction(t=>G.clock>t&&!!G.social.war,before[0])
})

test('the six-front report leaves the hero and phone controls clear after rotating at the drum',async t=>{
 const save=character({...opts,n:0},(s,E,g)=>{
  s.hasSeenForms=true
  // Position from the north approach at frame 2309 of the phone recording.
  Object.assign(g.hero,{x:g.roads.drum.x+.26,y:g.roads.drum.y-.65})
  Object.assign(g.roads.d,{walked:true,crowned:true,owner:'赤月義軍',nextRaid:180})
  s.roads=g.roads.save()
 })
 const p=await session(t,{size:[667,375],save})
 await p.waitForFunction(()=>ready&&!menu)
 await p.evaluate(()=>{
  const label=P.label
  P.label=function(text,x,y,...args){
   if(text==='戰鼓')this.drumLabel={w:this.w,y}
   if(text===G.job.hero)this.nameLabel={w:this.w,y}
   return label.call(this,text,x,y,...args)
  }
 })
 await p.locator('#mission').tap()
 for(const [width,height] of [[667,375],[393,659],[568,320],[320,568]]){
  await p.setViewportSize({width,height})
  await p.waitForFunction(([w,h])=>P.reportBox?.w===w&&P.reportBox.h===h&&G.roads.theatres.length===6,[width,height])
  const report=await p.evaluate(()=>{
   const {x,y,width,boxHeight,rail}=P.reportBox
   const a=P.screen(G.hero),u=P.u
   const left=x-width*.5,right=x+width*.5,bottom=y+boxHeight
   const covers=(l,t,r,b)=>left<r&&right>l&&y<b&&bottom>t
   const b=$('game').getBoundingClientRect(),dx=P.w/b.width,dy=P.h/b.height
   const over=['identity','mission','dailyDoor','fieldDoor','settings','auto','joystick','hit'].filter(id=>{
    const r=$(id).getBoundingClientRect()
    return r.width&&covers((r.left-b.left)*dx,(r.top-b.top)*dy,(r.right-b.left)*dx,(r.bottom-b.top)*dy)
   })
   if(covers(a.x-1.2*u,a.y-1.85*u,a.x+1.2*u,a.y+.25*u))over.push('hero')
   if(P.nameLabel?.w!==P.w||P.drumLabel?.w!==P.w||P.nameLabel.y-P.drumLabel.y<1.4*P.font)over.push('name')
   return {rail,over,order:!$('dailyDoor').hidden,inside:left>=0&&right<=P.w&&y>=0&&bottom<=P.h&&width>0&&boxHeight>0}
  })
  assert.deepEqual(report,{rail:width<height,over:[],order:true,inside:true})
 }
})

test('fractional rage fits the phone ultimate without rounding up a premature cast',async t=>{
 const p=await session(t,{size:[320,568]})
 const rows=await p.evaluate(()=>[0,56.800000000000004,99.99999999999999,100].map(rage=>{
  const player=Object.assign(Object.create(G),{rage,cds:G.cds.map(()=>0)})
  const el=$('ult')
  skillHUD(player)
  return [el.dataset.left,el.classList.contains('ready'),player.rage===rage]
 }))
 assert.deepEqual(rows,[['0%',false,true],['56%',false,true],['99%',false,true],['',true,true]])
})

test('a second thumb can strike the drum, change orders and fire once without letting go of the stick',async t=>{
 const save=character({...opts,n:0},(s,E,g)=>{
  s.hasSeenForms=true
  Object.assign(g.hero,g.roads.drum)
  Object.assign(g.roads.d,{walked:true,crowned:true,owner:'赤月義軍',nextRaid:180})
  s.roads=g.roads.save()
 })
 const p=await session(t,{save})
 await p.waitForFunction(()=>ready&&!menu)
 const cdp=process.env.WEBKIT?null:await p.context().newCDPSession(p)
 const point=async(selector,id)=>{
  const box=await p.locator(selector).boundingBox()
  assert(box,selector)
  return {x:box.x+box.width/2,y:box.y+box.height/2,id}
 }
 const stick=await point('#joystick',1)
 // CDP sends concurrent, trusted contacts. WebKit supports only a single
 // native tap through Playwright, so exercise its pointer path separately.
 const send=async(type,pnt,selector)=>{
  if(cdp){
   const both=type==='Start'&&pnt.id===2
   return cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:both?[stick,pnt]:[pnt]})
  }
  await p.evaluate(({type,pnt,selector})=>{
   const b=document.querySelector(selector)
   b.dispatchEvent(new PointerEvent(type==='Start'?'pointerdown':'pointerup',{
    pointerType:'touch',isPrimary:pnt.id===1,pointerId:pnt.id,clientX:pnt.x,clientY:pnt.y,
    bubbles:true,cancelable:true,button:0,buttons:type==='Start'?1:0}))
  },{type,pnt,selector})
 }
 const tap=async selector=>{
  const pt=await point(selector,2)
  await send('Start',pt,selector)
  await send('End',pt,selector)
  assert(await p.evaluate(()=>joyId!==null&&!menu))
 }
 await send('Start',stick,'#joystick')
 await tap('#mission')
 assert.equal(await p.evaluate(()=>G.roads.theatres.length),6)
 await p.locator('#dailyDoor').waitFor({state:'visible'})
 await tap('#dailyDoor')
 assert.deepEqual(await p.evaluate(()=>G.roads.theatres.map(v=>v.order)),[1,1,1,1,1,1])
 await p.evaluate(()=>{
  G.roads.startWar(true)
  const stone=G.roads.stone
  window.shots=0
  G.roads.stone=function(){window.shots++;return stone.call(this)}
 })
 await p.locator('#fieldDoor').waitFor({state:'visible'})
 await tap('#fieldDoor')
 assert.deepEqual(await p.evaluate(()=>[shots,G.roads.siege.cannon>0]),[1,true])
 // A synthesized compatibility click must not submit a second order.
 await p.evaluate(()=>$('fieldDoor').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})))
 await send('End',stick,'#joystick')
 await p.locator('#dailyDoor').tap()
 assert.deepEqual(await p.evaluate(()=>[joyId,G.roads.siege.order,shots,menu]),[null,1,1,''])
 // Losing a pointer, slipping off the button or hiding the window cancels.
 const orders=await p.evaluate(()=>{
  const b=$('dailyDoor'),r=b.getBoundingClientRect(),log=[]
  const fire=(type,x=r.left+8)=>b.dispatchEvent(new PointerEvent(type,{
   pointerType:'touch',isPrimary:false,pointerId:42,clientX:x,clientY:r.top+10,
   bubbles:true,cancelable:true,button:0,buttons:type==='pointerdown'?1:0}))
  for(const type of ['pointercancel','lostpointercapture','outside','blur']){
   fire('pointerdown')
   if(type==='blur')window.dispatchEvent(new Event(type))
   else if(type!=='outside')fire(type)
   fire('pointerup',type==='outside'?1:undefined)
   log.push(G.roads.siege.order)
  }
  b.click() // keyboard-style activation after cancellation
  return [...log,G.roads.siege.order]
 })
 assert.deepEqual(orders,[1,1,1,1,2])
})

test('walking through the southern outland gate keeps both thumbs and the charge gesture on the same buttons',async t=>{
 const save=character({job:0,level:40,n:8,grade:4,power:200,k:1500,journey:true},(s,E,g)=>{
  s.hasSeenForms=true;s.company.visited=true
  const r=g.roads
  r.grade()
  const e=r.exits.find(v=>v.out!=null)
  Object.assign(g.hero,{x:e.x,y:e.y-1.24})
  r.d.walked=true
  s.roads=r.save()
 })
 // Hold the same amount of game time across viewport changes and in CI.
 const p=await session(t,{save,dsf:1,record:p=>p.addInitScript(()=>{
  const real=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'?(window.nextBattleFrame=fn,0):real(fn)
 })})
 await p.waitForFunction(()=>typeof nextBattleFrame==='function'&&ready&&!menu)
 const measure=()=>p.evaluate(()=>{
  const points={}
  for(const id of ['joystick','hit','shield','light','ult','dash','awaken']){
   const r=$(id).getBoundingClientRect()
   points[id]=[r.x+r.width/2,r.y+r.height/2,r.width,r.height]
  }
  return points
 })
 const screens=[[320,460],[360,540],[320,568],[568,320],[844,390],[800,366,59],[852,393,59],[393,659]],boxes=[]
 const resize=async(width,height,inset)=>{
  await p.setViewportSize({width,height})
  await p.evaluate(n=>{
   const style=document.documentElement.style
   if(n){style.setProperty('--side',n+'px');style.setProperty('--bottom','21px')}
   else{style.removeProperty('--side');style.removeProperty('--bottom')}
  },inset)
 }
 for(const screen of screens){
  await resize(...screen)
  boxes.push(await measure())
 }
 const cdp=process.env.WEBKIT?null:await p.context().newCDPSession(p)
 const send=async(kind,points)=>{
  if(cdp)return cdp.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints:points})
  await p.evaluate(({kind,points})=>{
   const {id,x,y}=points.at(-1)
   const type={Start:'pointerdown',Move:'pointermove',End:'pointerup'}[kind]
   const target=document.elementFromPoint(x,y)
   target.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,button:kind==='Move'?-1:0,
    buttons:kind==='End'?0:1,pointerType:'touch',isPrimary:id===1,pointerId:id,clientX:x,clientY:y}))
  },{kind,points})
 }
 const {joystick:[jx,jy,w],hit:[x,y,r]}=boxes.at(-1)
 const left={id:1,x:jx,y:jy+w*.32},right={id:2,x,y}
 await send('Start',[left])
 const state=await p.evaluate(()=>{
  const h=G.hero,g=G,id=joyId
  for(let i=0;i<14;i++)nextBattleFrame(last+50)
  const charge=G.charge.bind(G)
  window.pulls=0
  G.charge=(...args)=>{window.pulls++;return charge(...args)}
  return [!!G.expedition,!!G.contest,G===g,h===G.hero,id!==null&&id===joyId,G.joy.y>.8,menu]
 })
 assert.deepEqual(state,[true,true,true,true,true,true,''])
 assert.deepEqual(await measure(),boxes.at(-1))
 await send('Start',[left,right])
 const top={id:2,x,y:y-r/2-50}
 for(const d of [.25,.5,.75,1])await send('Move',[left,{...top,y:y-(r/2+50)*d}])
 await p.waitForFunction(()=>$('hit').classList.contains('charging'))
 await send('End',[top])
 const touch=async selector=>{
  const box=await p.locator(selector).boundingBox()
  assert(box,selector)
  const pt={id:2,x:box.x+box.width/2,y:box.y+box.height/2}
  await send('Start',[left,pt])
  await send('End',[pt])
 }
 await p.evaluate(()=>{
  const f=G.contest,track=f.attackBoss.bind(f)
  window.trackCalls=0
  f.attackBoss=()=>{trackCalls++;track()}
 })
 await touch('#trackKing')
 assert.deepEqual(await p.evaluate(()=>[trackCalls,G.contest.order,joyId!==null]),[1,'boss',true])
 // This outland's first seal is a sequence. Each press replaces its keys.
 await p.evaluate(()=>{raiseSeal(G.contest);sealHud(G.contest)})
 for(const key of [2,1]){
  await touch('#sealHud [data-op="seal:'+key+'"]')
  assert.equal(await p.evaluate(()=>G.expedition.seal.done),3-key)
 }
 await send('End',[left])
 assert.deepEqual(await p.evaluate(()=>[pulls,joyId,downId,menu]),[1,null,null,''])
 for(const [i,[width,height,inset]] of screens.entries()){
  await resize(width,height,inset)
  assert.deepEqual(await measure(),boxes[i])
  const issues=await p.evaluate(()=>{
   const bad=[],btn=[...document.querySelectorAll('#fightBelt button,#sealHud button,#guildCall:not([hidden]),#settings')]
   const seal=$('sealHud').getBoundingClientRect()
   const field=$('fieldHud').getBoundingClientRect()
   const overlaps=(a,b)=>a.width&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
   for(const id of ['top','settings','guildCall']){
    const r=$(id).getBoundingClientRect()
    if(overlaps(r,seal))bad.push('seal/'+id)
    if(overlaps(r,field))bad.push('field/'+id)
   }
   if(overlaps(field,seal))bad.push('field/seal')
   for(const b of btn){
    const a=b.getBoundingClientRect()
    if(a.width<44||a.height<44||!b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))bad.push(b.id)
    for(const key of ['joystick','hit','shield','light','ult','dash','awaken']){
     const c=$(key).getBoundingClientRect()
     if(overlaps(c,a))bad.push(b.id+'/'+key)
    }
   }
   return bad
  })
  assert.deepEqual(issues,[],width+'x'+height)
 }
})

test('the phone caches both halves of the frontier at the active scale without moving the hero, controls or army',async t=>{
 const p=await session(t)
 await p.locator('#settings').tap()
 await p.waitForFunction(()=>P.assets.streetstone?.width&&P.assets.imperial?.width)
 const data=await p.evaluate(()=>{
  G.cancel()
  Object.assign(G.hero,{x:-1,y:41})
  const r=G.roads
  r.draw(r.civilians[0]);r.star(4);r.fill()
  const results=[]
  for(const fast of [false,true,false]){
   BattleDisplay.fast=fast
   crowdResolution(0);P.draw(0)
   const {townStamp:town,tileStamp:field,w,h,u,v,detail}=P
   const controls=['hit','joystick'].flatMap(id=>{
    const a=$(id).getBoundingClientRect()
    return [a.left,a.top,a.width,a.height]
   })
   P.draw(0)
   results.push({
    state:[P.x,P.y,w,h,u,v,G.hero.x,G.hero.y,G.hp,G.clock,controls,JSON.stringify(S),r.army.map(a=>[a.uid,a.x,a.y,a.life])],
    scale:[detail,town.low,field.low],
    cached:town===P.townStamp&&field===P.tileStamp&&field.direct,
    controls:$('play').classList.contains('raster')===rasterCanvas,
    correct:town.canvas.width===Math.ceil((w+2*Math.ceil(3*u))*detail)&&
     field.canvas.width===Math.ceil(field.width*detail)&&field.canvas.height===Math.ceil(field.height*detail)&&
     P.pavingTile.width===Math.ceil(8.5*u*detail)&&Math.abs(P.c.getTransform().a-detail)<1e-6
   })
  }
  return results
 })
 assert.equal(data[0].state.at(-1).length,160)
 for(const [i,r] of data.entries()){
  assert.deepEqual(r.scale,Array(3).fill(i===1?.8:1))
  assert.ok(r.cached&&r.controls&&r.correct)
  assert.deepEqual(r.state,data[0].state)
 }
})

test('turning at the frontier retains the loaded characters behind the hero, even when their map has been parked',async t=>{
 const p=await session(t)
 await p.locator('#settings').tap()
 const a=await p.evaluate(async()=>{
  G.cancel()
  const w=G.roads,old=G.land,h=G.hero,e=w.exits.find(v=>v.side==='N')
  const key=m=>m.sprite||(m.wild?'w':m.boss?'b':'m')+m.id
  Object.assign(h,{x:e.x,y:e.y+.5})
  w.grade();w.warm(e)
  const ready=w.pendingTiles.get(e),names=Array.from(new Set(G.mobs.filter(m=>!m.dead).map(key)))
  await Promise.all(names.map(n=>loadAsset(n)))
  const before=new Map(names.map(k=>[k,art[k]]))
  P.draw(0)
  const home=P.tileStamp.canvas,arrival=P.adjacent.get(ready).stamp.canvas
  const crossed=w.cross(e)
  P.draw(0)
  const swapped=home!==arrival&&P.tileStamp.canvas===arrival&&P.adjacent.get(old).stamp.canvas===home
  const back=w.exits.find(a=>a.side==='S'),behind=w.pendingTiles.get(back)
  const units=w.adjacent(back,behind).mobs.filter(m=>!m.dead)
  const carried=names.filter(k=>units.some(m=>key(m)===k))
  const visited=h===G.hero&&G.land===ready&&behind===old&&P.adjacent.has(old)
  const missing=carried.filter(k=>!art[k]?.width||art[k]!==before.get(k)||!cache.has(k))
  const next=w.exits.find(v=>v.side==='N')
  Object.assign(h,{x:next.x,y:next.y+.5})
  const deep=w.cross(next)
  return {crossed,visited,swapped,deep,count:carried.length,missing,retired:carried.filter(k=>!cache.has(k)).length}
 })
 assert(a.crossed&&a.visited&&a.swapped&&a.count>2&&a.deep,JSON.stringify(a))
 assert.deepEqual(a.missing,[])
 assert(a.retired>0)
})

test('walking toward a road requests the next landscape and actors without creating enemies, moving time or issuing rewards',async t=>{
 const p=await session(t)
 await p.locator('#settings').tap()
 const result=await p.evaluate(()=>{
  G.cancel()
  const r=G.roads,e=r.exits.find(v=>v.side==='N'),h=G.hero
  Object.assign(h,{x:e.x,y:e.y+18})
  r.grade()
  G.moving=true;G.joy.y=-1
  const signature=()=>JSON.stringify([G.clock,G.hp,S.n,G.serial,r.d.id,r.d.paid,r.d.total,G.mobs.map(o=>o.uid)])
  const before=signature(),unloaded=!cache.has('guard0')
  hud(.15)
  const assets=['guard0','guard1','guard2','m27','m32','m7','t'+Realms[0].terrain[5]]
  return [unloaded,assets.every(k=>cache.has(k)),!r.pendingTiles.has(e),before===signature()]
 })
 assert.deepEqual(result,[true,true,true,true])
})

test('a late outland seal cannot open the six kings, change a trial loadout or replace the equipment tab',async t=>{
 const p=await session(t,{dsf:1})
 const state=await p.evaluate(()=>{
  G.cancel()
  if(!enterOutland(G,0,1))throw Error('outland not ready')
  const f=G.contest
  raiseSeal(f);fieldHud(0)
  const hud=$('sealHud')
  const before=hud.querySelectorAll('button').length
  const old=hud.querySelector('button').dataset.op
  const initial=f.expedition.seal.done
  action('hall')
  action(old)
  const modal=[!!menu,hud.hidden,hud.childElementCount,f.expedition.seal.done===initial]
  close()
  const restored=!hud.hidden&&hud.querySelectorAll('button').length===before
  f.end('withdraw')
  action('hall:1')
  const saved=[$('panel').innerHTML,G.hero,G,kingSeal,S.gold,S.jade]
  // The last finger can lift after the outland is already gone, even
  // before a player has ever visited a trial. Puzzle key 3 has no trial.
  for(const op of [old,'seal:3','seal:1','kingSeal:2'])action(op)
  const safe=[menu,hud.hidden,hud.childElementCount,!G.contest,kingPick,
   saved.every((v,i)=>v===[$('panel').innerHTML,G.hero,G,kingSeal,S.gold,S.jade][i])]
  kingLobby(0)
  const keys=[...document.querySelectorAll('#panel .kingSeals [data-op]')].map(b=>b.dataset.op)
  action('seal:2');action('kingSeal:3')
  return {before,modal,restored,safe,keys,unchanged:kingSeal===saved[3]}
 })
 assert(state.before>0)
 assert.deepEqual(state.modal,[true,true,0,true])
 assert(state.restored)
 assert.deepEqual(state.safe,['hall',true,0,true,null,true])
 assert.deepEqual(state.keys,['kingSeal:0','kingSeal:1','kingSeal:2'])
 assert(state.unchanged)
 for(const i of [2,0,1]){
  await click(p,'kingSeal:'+i)
  assert.deepEqual(await p.evaluate(()=>[menu,kingPick,kingSeal]),['kingBoard',0,i])
 }
})
