'use strict'
const {chromium,webkit}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
// Start with the isolated snapshot produced by POST_SAVE in campaign.cjs.
// Only mouse and keyboard events affect the game. The reload uses its own saved slot.
const out=(process.env.MOON_OUT||'../evidence')+'/clear'+(process.env.WEBKIT?'-wk':'')+(process.env.CAPTURE?'-film':'')
fs.mkdirSync(out,{recursive:true})
const raw=fs.readFileSync(process.env.POST_SAVE||process.argv[2],'utf8')
;(async()=>{
 const b=await (process.env.WEBKIT?webkit:chromium).launch(),errors=[]
 const p=await b.newPage({viewport:{width:490,height:800},deviceScaleFactor:1})
 p.on('pageerror',e=>{errors.push(String(e));console.log('error',e.message)})
 await p.addInitScript(raw=>{
  let seed=77
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  if(!localStorage.getItem('crimson-six-v2'))localStorage.setItem('crimson-six-v2',raw)
  const real=window.requestAnimationFrame.bind(window)
  let frame,ms=0
  window.requestAnimationFrame=cb=>{if(cb.name==='frame'){frame=cb;return 0}return real(cb)}
  window.advanceMovie=dt=>{ms+=dt;frame(ms)}
  performance.now=()=>ms
  Date.now=()=>1798430400000+ms
 },raw)
 let n=0
 const photo=async file=>p.screenshot({path:out+'/'+file+'.jpg',quality:93})
 const capture=async(count=1)=>{if(process.env.CAPTURE)for(let i=0;i<count;i++)await photo(String(n++).padStart(5,'0'))}
 const state=(uid,steps=1)=>p.evaluate(({uid,steps})=>{
  for(let i=0;i<steps;i++)advanceMovie(100)
  const R=G.roads,d=R.d,h=G.hero
  const people=R.living.slice().sort((a,b)=>dist(a,h)-dist(b,h))
  const m=uid?R.civilians.find(v=>v.uid===uid):people[0]
  let target=null
  if(m){
   const s=P.screen(m),b=$('game').getBoundingClientRect(),x=b.left+s.x*b.width/P.w,y=b.top+(s.y-P.v*.72)*b.height/P.h
   target={uid:m.uid,name:m.name,life:m.life,x,y,at:[m.x,m.y],range:dist(m,h),dead:m.dead,clear:G.land.clear(h,m),el:document.elementFromPoint(x,y)?.id}
  }
  return {t:G.clock,p:[h.x,h.y],crowned:d.crowned,red:d.red,star:d.stars,locals:R.locals.length,alive:people.length,army:R.army.length,
   king:R.king.dead,cleared:!!d.city.cleared,target,menu,way:G.way?.length,act:active,cd:G.cds[0],alerts:faults,roll:d.id,battle:R.civilians.filter(m=>m.battle&&!m.dead).length}
 },{uid,steps})
 const go=async()=>{await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!menu,null,{timeout:15000});await p.evaluate(()=>document.fonts.ready)}
 try{
 await p.goto(process.env.URL||'http://127.0.0.1:3121/')
 await go()
 let s=await state(null,5)
 console.log('start',JSON.stringify(s))
 assert(s.crowned&&s.king&&s.alive>0)
 await capture(5)
 for(let turn=1;turn<=32&&s.alive;turn++){
  const {name,uid}=s.target
  await p.locator('#mini').click({timeout:2500})
  const button=p.locator('[data-op="resident:'+uid+'"]')
  await button.scrollIntoViewIfNeeded({timeout:2500})
  if(turn===1)await photo('list')
  await capture(5)
  await button.click({timeout:3000})
  let x
  for(let i=0;i<125;i++){
   x=await state(uid);await capture()
   if(x.target.dead)break
   if(x.target.range<1.58&&x.target.clear&&x.target.el==='game'&&x.cd<=0)break
   if(!x.way&&i>15)break
  }
  console.log(turn,s.alive,name,x.target.range.toFixed(2),x.target.el,x.p.map(n=>n.toFixed(1)),x.target.at.map(n=>n.toFixed(1)))
  if(!x.target.dead){
   await photo('aim-'+turn)
   if(x.target.range>4.6||!x.target.clear||x.target.el!=='game')throw Error('no route '+JSON.stringify(x))
   const {x:px,y:py}=x.target
   await p.mouse.move(px,py);await p.mouse.down()
   if(!x.red){await capture(4);await p.waitForTimeout(448)}
   await p.mouse.up()
   await p.keyboard.down('Space')
   for(let i=0;i<34;i++){
    x=await state(uid);await capture()
    if(i>=3&&x.target.dead)break
   }
   await p.keyboard.up('Space')
   if(!x.target.dead)throw Error('unreached '+JSON.stringify(x))
  }
  s=await state();await capture()
  assert(!s.army&&!s.alerts)
 }
 console.log('clear',JSON.stringify(s))
 assert.equal(s.alive,0);assert(s.cleared&&s.king&&s.crowned&&!s.star&&!s.way)
 await state(null,13);await photo('empty');await capture(7)
 await p.locator('#mini').click()
 assert.equal(await p.locator('[data-op^="resident:"]').count(),0)
 await p.locator('.residents').scrollIntoViewIfNeeded()
 await photo('roster');await capture(9)
 await p.keyboard.press('Escape')
 await state(null,100)
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem(key)).roads?.city?.cleared,null,{timeout:3000})
 await p.reload();await go()
 await state(null,5);await capture(7)
 const after=await state(null,2300)
 console.log('after',JSON.stringify(after))
 assert.equal(after.alive,0);assert(after.cleared&&after.king&&after.crowned&&!after.army&&!after.battle&&!after.alerts)
 assert.deepEqual(after.p,s.p);assert.equal(after.roll,s.roll)
 assert.deepEqual(errors,[])
 await photo('after');await capture(10)
 // Optional continuation for the post-coronation endurance test. Read
 // the game's own persisted record, never a manually composed state.
 if(process.env.CLEARED_SAVE)fs.writeFileSync(process.env.CLEARED_SAVE,await p.evaluate(()=>localStorage.getItem(key)))
 fs.writeFileSync(out+'/result.json',JSON.stringify({s,after},null,2))
 }catch(e){await photo('failure');console.error(String(e).slice(0,675));process.exitCode=1}
 finally{await b.close()}
})()
