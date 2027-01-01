'use strict'
// Deterministic browser input replay. Only the initial local save, time source,
// frame scheduler and PRNG are installed before boot. No game commands or writes.
const {chromium,webkit}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const job=Number(process.argv[2]||0),out=process.env.MOON_OUT||'../evidence',seed=Number(process.env.SEED||790)
const dir=out+'/campaign-'+job,rate=Number(process.env.RATE||10)
const effects=process.env.FX_TRACK,url=process.env.URL||'http://127.0.0.1:3121/'
const party=process.env.PARTY==='1',phone=process.env.PHONE==='1'
const touch=process.env.TOUCH==='1',touches=[]
if(touch)assert(phone&&!process.env.WEBKIT,'TOUCH=1 uses Chromium with PHONE=1')
const keys=new Set(),log=[],inputs=[],events=[]
const inputFile=process.env.REPLAY&&JSON.parse(fs.readFileSync(process.env.REPLAY))
const hero=process.env.SAVE?JSON.parse(JSON.parse(fs.readFileSync(process.env.SAVE)).state):require('../../docs/review-v24-final/evidence/data/natural/'+job+'-2h.json')
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await (process.env.WEBKIT?webkit:chromium).launch()
 try{
 const p=await b.newPage({viewport:phone?{width:393,height:659}:{width:490,height:800},deviceScaleFactor:phone?2:1,isMobile:phone,hasTouch:phone})
 p.on('pageerror',e=>console.log('error',e.message))
 if(effects)await require('./effects-track.cjs').install(p,rate,url)
 await p.addInitScript(({hero,seed,muted})=>{
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  localStorage.setItem('crimson-six-v2',JSON.stringify({...hero,hasSeenForms:true,muted}))
  const real=window.requestAnimationFrame.bind(window)
  let frame,ms=0
  window.requestAnimationFrame=cb=>{if(cb.name==='frame'){frame=cb;return 0}return real(cb)}
  window.advanceMovie=dt=>{ms+=dt;frame(ms)}
  performance.now=()=>ms
  Date.now=()=>1798430400000+ms
 },{hero,seed,muted:!effects})
 await p.goto(url)
 await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!menu,null,{timeout:15000})
 await p.evaluate(()=>document.fonts.ready)
 const world=await p.evaluateHandle(()=>[G,G.hero,P])
 const setup=[]
 if(party){
  // Form the party before frame zero, using the same buttons as a player.
  for(const selector of ['#settings','#hallRail [data-op="hall:3"]','#panel [data-op=hFill]','#panel [data-op=close]']){
   const b=p.locator(selector)
   await (phone?b.tap():b.click())
   setup.push(selector)
  }
  assert.equal(await p.evaluate(()=>G.social.data.team.length),4)
 }
 fs.writeFileSync(dir+'/config.json',JSON.stringify({rate,seed,job,party,phone,...(touch?{touch:true}:{}),setup,engine:process.env.WEBKIT?'webkit':'chromium'}))
 const finger=touch&&await require('./touch-input.cjs')(p,touches)
 let phase=0,f=0,paused=0,pressedAt=0
 const key=async(k,on)=>{
  if(keys.has(k)===on)return
  inputs.push({f,k,on})
  if(finger)await finger(k,on,f)
  else await p.keyboard[on?'down':'up'](k)
  if(on)keys.add(k);else keys.delete(k)
 }
 const tap=async k=>{await key(k,true);await key(k,false)}
 const move=async(x,y)=>{
  for(const [k,on] of [['a',x<0],['d',x>0],['w',y<0],['s',y>0]])await key(k,on)
 }
 let last=0,catapult=false
 for(;f<110*rate;f++){
  const a=await p.evaluate(({dt,last,world})=>{
   advanceMovie(dt)
   const w=G.roads,d=w.d,h=G.hero,m=w.king,army=w.army.filter(v=>!v.dead&&v.life>0)
   let visible=0,fighting=0
   for(const v of army){
    const x=P.x+v.x*P.u,y=P.y+v.y*P.v
    if(x>=0&&x<P.w&&y>=0&&y<P.h)visible++
    if(G.clock-v.engaged<=1)fighting++
   }
   return {time:G.clock,same:world[0]===G&&world[1]===G.hero&&world[2]===P,
    party:G.social.data.team.map(id=>{const v=G.social.list[id];return [id,v.x,v.y,v.face,v.attacking,v.moving,v.life]}),
    player:'job'+S.job,position:{...h},area:w.place(),seed:G.land.seed,menu,fail:faults,
    camera:[P.x,P.y,P.u,P.v],size:[P.w,P.h],input:[G.joy.x,G.joy.y,G.press],hp:G.hp,max:G.max,cds:G.cds,rage:G.rage,
    stars:d.stars,alive:army.length,visible,fighting,roster:{posted:w.roll.posted,lost:w.roll.lost,off:w.roll.off||0,rest:w.roll.rest.length},
    generals:army.filter(v=>v.rank>=0).map(v=>[v.uid,v.rank,v.name]),level:S.level,power:G.rating,atk:G.atk,invul:G.invul,gear:S.equipped.map(v=>v?.uid),pursuers:army.map(v=>v.uid),kills:d.total,best:d.best,
    palace:w.civilians.filter(v=>v.battle).map(v=>[v.uid,v.captain,v.life,w.targetable(v),w.here(v),v.x,v.y,v.max,v.engaged]),
    flag:d.war?.flag,king:[m.x,m.y,m.life],seal:d.seal,crowned:d.crowned,cuffs:d.cuffs,held:d.war?.hold,
    counters:d.counters,tell:w.tell?.left,loot:G.pickups.map(o=>[o.event,o.x,o.y]),tide:!!tideGame,events:w.events.filter(e=>e.seq>last)}
  },{dt:1000/rate,last,world})
  if(a.events.length)last=a.events.at(-1).seq
  for(let e of a.events){if(!['damage','drop','loot','break','burst'].includes(e.type))console.log(f,e.type,e.stars??e.to??'');events.push(e)}
  log.push(a)
  if(!a.same||a.menu||a.fail||a.cuffs||a.tide)throw Error(JSON.stringify({...a,pursuers:null,loot:null,events:null}))
  if(process.env.CAPTURE)await p.screenshot({path:dir+'/'+String(f).padStart(5,'0')+'.jpg',quality:93})
  const {x,y}=a.position,steer=(diff,t=.26)=>Math.abs(diff)<t?0:Math.sign(diff)
  if(a.crowned&&y>=40&&a.seal)break
  if(inputFile){for(const i of inputFile.filter(v=>v.f===f))await key(i.k,i.on);continue}
  if(phase===0){
   if(x>-15){await move(-1,0);continue}
   await move(0,0)
   if(touch){await key('z',true);phase=-1;pressedAt=f;continue}
   await tap('z');await key('Space',true);phase=1
  }else if(phase===-1){
   if(f-pressedAt<Math.ceil(.45*rate))continue
   await key('z',false);await key('Space',true);phase=1
  }else if(phase===1){
   if(x<2.4)await move(1,0)
   else if(a.stars<3){
    await move(steer(3.5-x,.2),0)
    if(!a.cds[2])await tap('e')
   }else phase=2
  }else if(phase===2){
   if(x>-15)await move(-1,0)
   else phase=3
  }else if(a.crowned){
   if(!a.seal){
    const loot=a.loot.find(o=>o[0]==='jade-seal')
    if(loot){await move(steer(loot[1]-x),steer(loot[2]-y));continue}
   }
   await key('Space',false)
   const prize=a.loot.find(o=>o[0]==='first-crown')
   if(prize){await move(steer(prize[1]-x,.4),steer(prize[2]-y,.4));continue}
   await move(steer(-15-x),1)
  }else if(a.stars===7){
   if(!a.flag&&!catapult&&y<=32){await tap('t');catapult=true}
   const dest=!a.flag?[-15,20]:a.king[2]?a.king:[-15,10]
   await move(steer(dest[0]-x),steer(dest[1]-y))
  }else await move(steer(-15-x),steer(41-y))
  if(process.env.WAIT_PARRY&&a.stars===4)await key('Space',!!a.counters)
  if(a.tell<=.24&&!a.cds[1])await tap('q')
  if(a.stars>=4&&a.counters&&a.rage===100&&!a.cds[3]&&a.stars<7||a.stars===7&&a.rage===100&&!a.cds[3]&&y>22)await tap('r')
  if(a.stars>=7&&!a.cds[2])await tap('e')
  if(++paused%100===0)console.log(f,x.toFixed(1),y.toFixed(1),a.stars,a.kills,a.hp,a.counters)
 }
 const end=log.at(-1)
 if(party){
  assert.ok(events.some(e=>e.type==='pincer'))
  assert.ok(log.every(v=>v.party.length===4))
 }
 assert.ok(end.crowned&&end.seal&&end.position.y>=40&&end.counters>0)
 assert.deepEqual(events.filter(e=>e.type==='stars').map(e=>e.stars),[1,2,3,4,5,6,7,0])
 for(const type of ['flag','emperor','crown'])assert.equal(events.filter(e=>e.type===type).length,1)
 assert.ok(log.some(a=>a.stars===4&&a.alive===160))
 assert.ok(log.some(a=>a.stars===4&&a.alive===160&&new Set(a.generals.map(v=>v[1])).size===8))
 assert.ok(events.some(e=>e.type==='break'&&e.name==='木門'))
 assert.ok(events.some(e=>e.type==='break'&&e.name==='皇城門'))
 assert.ok(events.some(e=>e.type==='burst'))
 assert.deepEqual(await p.evaluate(()=>Rescue.log),[])
 assert.ok(events.some(e=>e.type==='loot'&&e.id==='first-crown'))
 // Optional handoff for the city permanence test. Only the isolated fixture is stored.
 if(process.env.POST_SAVE)fs.writeFileSync(process.env.POST_SAVE,await p.evaluate(()=>snapshot()))
 if(effects)await require('./effects-track.cjs').write(p,log.length,effects)
 console.log('PASS',f,end.time,end.kills)
 }finally{
  for(const [name,data] of Object.entries({inputs,log,events,...(touch?{touches}:{})}))fs.writeFileSync(dir+'/'+name+'.json',JSON.stringify(data))
  await b.close()
 }
})()
