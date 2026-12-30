'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const create=()=>character({n:16,job:1,level:790,rank:64,power:810,grade:5},s=>s.hasSeenForms=true)
test('both orientations dispatch two touch pointers through actual controls and cancel on hide',async()=>{
 const run=await open({save:create(),size:'i15'}),p=run.page
 try{
  for(const [width,height] of [[393,659],[852,393]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(200)
   const data=await p.evaluate(()=>{
    if(menu)close()
    const h=G.hero,w=G.roads
    if(!w.d.red){Object.assign(h,{x:-15,y:41});w.draw(w.civilians[0])}
    const fire=(key,id,kind,x,y)=>{
     const node=$(key),b=node.getBoundingClientRect()
     node.dispatchEvent(new PointerEvent('pointer'+kind,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',button:0,buttons:1,clientX:b.left+b.width*x,clientY:b.top+b.height*y}))
    }
    fire('joystick',1,'down',.92,.5);fire('hit',2,'down',.5,.5);fire('hit',2,'move',.14,.5)
    const both=G.joy.x>.75&&G.press&&G.sweepAngle!=null
    fire('hit',2,'move',-1.5,.5)
    const charging=!!chargeDrag?.at
    fire('hit',2,'move',.5,.5)
    const cancelled=G.press&&!chargeDrag.at
    fire('hit',2,'cancel',.5,.5)
    const independent=joyId===1&&G.joy.x>.75&&!G.press
    fire('hit',3,'down',.5,.5)
    const actual=G.hp
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
    const s=JSON.parse(localStorage.getItem(key)),safe=!active&&!downId&&!joyId&&!G.press&&!G.joy.x
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
    return {both,charging,cancelled,independent,safe,awake:active,stars:s.roads.stars,mode:s.away.mode,hp:s.roads.state.hp===actual}
   })
   assert.deepEqual(data,{both:true,charging:true,cancelled:true,independent:true,safe:true,awake:true,stars:1,mode:0,hp:true})
  }
  assert.deepEqual(run.errors,[])
 }finally{await run.close()}
})
test('same-browser rollback preserves caps, receipts, prior oaths and peer cooldowns, not other saves',async()=>{
 const r=await open({save:create(),size:'i15'}),p=r.page
 try{
  const result=await p.evaluate(()=>{
   if(menu)close()
   const old=snapshot(),d=G.roads.d,F=G.social
   Object.assign(d,{day:huntDay(Date.now()),coins:240,rare:12,firstCrown:true})
   G.collect({event:'test-claim',gold:8,jade:0,xp:0})
   d.city.provinces[4].defeats=2
   F.street.share({id:2});F.siegeLoot(2,false,true);save(true)
   const restored=new Adventure(HeroArchive.validate(old))
   localClaims.merge(restored)
   const a=restored.roads.d,gold=restored.s.gold
   restored.collect({event:'test-claim',gold:8,jade:0,xp:0})
   const other=new Adventure(JSON.parse(old));other.s.roadOwner='414-5579'
   localClaims.merge(other)
   return [a.coins,a.rare,a.firstCrown,a.city.provinces[4].defeats,restored.s.gold===gold,restored.social.data.roster[2].spoil.n,restored.social.data.sieges.first[2],!!other.roads.d.paid['test-claim']]
  })
  assert.deepEqual(result,[240,12,true,2,true,1,1,false])
  assert.deepEqual(r.errors,[])
 }finally{await r.close()}
})
test('normal, nightmare and outland show the actual other side before crossing and restore their mobile camera',async()=>{
 const r=await open({save:create()}),p=r.page
 try{
  const results=await p.evaluate(()=>{
   if(menu)close()
   const w=G.roads
   S.quests.d16={...newQuest(),wins:1};w.prepare(G.land);w.grade()
   return [0,1,2].map(i=>{
    const e=w.exits.find(a=>i===2?a.out!=null:a.raid&&!!a.hard===!!i)
    const old=G.land
    Object.assign(G.hero,{x:e.x,y:e.y-.5});w.warm(e)
    const L=w.pendingTiles.get(e)
    P.draw(.05)
    const prepared=P.adjacent?.has(L),units=L.population?.mobs.slice()
    w.cross(e);P.draw(.05)
    const beside=P.adjacent?.has(old),identity=G.mobs.includes(units[0]),hero=G.hero
    Object.assign(hero,w.exits[0])
    if(G.contest)G.contest.end('retired')
    else w.cross(w.exits[0])
    P.draw(.05)
    return [prepared,beside,identity,G.hero===hero,G.land===old]
   })
  })
  assert(results.flat().every(Boolean),JSON.stringify(results))
  assert.deepEqual(r.errors,[])
 }finally{await r.close()}
})
test('legacy short execution, disabled camera, real impact nodes and vibration preference',async()=>{
 const r=await open({save:create()}),p=r.page
 try{
  const a=await p.evaluate(()=>{
   if(menu)close()
   S.muted=false;initSound()
   const events=[],vibration=[]
   for(const type of ['createOscillator','createBufferSource']){
    const make=ac[type].bind(ac)
    ac[type]=()=>{const obj=make();events.push(obj);return obj}
   }
   const play=k=>{events.length=0;sound(k);return events.map(x=>x.type||'noise')}
   const hit=play('impact'),crit=play('crush'),ult=['earth','hail','spirit'].map(play)
   S.muted=true;music.pause()
   const muted=play('crush')
   Object.defineProperty(navigator,'vibrate',{configurable:true,value:ms=>vibration.push(ms)})
   for(const enabled of [true,false]){
    S.vibration=enabled;push('roadImpact',{pause:0,crit:true})
   }
   const effects=[]
   S.noCinema=S.hideCinema=false
   for(let i=0;i<3;i++){
    action('cinema')
    const old=P.fx.length
    P.event('finishMove',{m:G.hero,job:1,seconds:S.noCinema?.18:.6})
    effects.push([S.noCinema,S.hideCinema,P.fx.length-old])
   }
   return {hit,crit,ult,muted,vibration,effects}
  })
  assert.deepEqual(a.hit,['noise','triangle'])
  assert.deepEqual(a.crit,['noise','triangle','sine'])
  assert.deepEqual(a.ult,[['sine','noise'],['noise','sine'],['noise','triangle']])
  assert.deepEqual(a.muted,[]);assert.deepEqual(a.vibration,[24])
  assert.deepEqual(a.effects,[[true,false,1],[true,true,0],[false,false,1]])
  assert.deepEqual(r.errors,[])
 }finally{await r.close()}
})

test('walking outlands survive the end of combat, rendering, bounty lookup and the physical return',async()=>{
 const run=await open({save:create(),size:'i15'}),p=run.page
 try{
  const a=await p.evaluate(()=>{
   if(menu)close()
   G.cancel()
   const w=G.roads,n=S.n,h=G.hero,e=w.exits.find(o=>o.out!=null)
   Object.assign(h,{x:e.x,y:e.y})
   if(!w.cross(e))throw Error('outland entry')
   G.contest.end('timeout')
   P.draw(.05);hud(.05)
   action('bounty')
   const panel=$('panel').textContent,buttons=$('panel').querySelectorAll('[data-op=hunt]').length
   action('locate:'+wildIndex(S.n))
   close()
   const status=!!G.expedition?.walked&&!G.contest&&!G.wild
   const door=w.exits[0]
   G.tap(door)
   for(let i=0;i<600&&G.expedition;i++)G.update(.05)
   P.draw(.05)
   action('bounty')
   return {panel,buttons,status,back:S.n===n&&G.hero===h&&!G.expedition&&!!G.wild,
    hunt:!!$('panel').querySelector('[data-op=hunt]'),errors:Rescue.log.length}
  })
  assert.match(a.panel,/異境/);assert.equal(a.buttons,0)
  assert(a.status&&a.back&&a.hunt);assert.equal(a.errors,0);assert.deepEqual(run.errors,[])
 }finally{await run.close()}
})
test('the loaded build is visible and the market sign walks a new character to the actual street without red mode',async t=>{
 const r=await open({size:'i15',choose:false}),p=r.page
 t.after(async()=>{await r.close();assert.deepEqual(r.errors,[]);assert.deepEqual(r.missing,[])})
 const version=await p.evaluate(()=>appBuild)
 const stamp='V'+version+' · 六境戰線'
 assert.ok((await p.locator('#panel .brand').innerText()).includes(stamp))
 await p.locator('#enterRole').tap()
 await p.waitForFunction(()=>S.chosen&&!menu)
 await p.locator('#settings').tap()
 assert.ok((await p.locator('#panel').innerText()).includes(stamp))
 await p.locator('#panel .close').tap()
 await p.locator('#redDoor').tap()
 assert.match(await p.locator('#panel').innerText(),/Lv\.40/)
 assert.equal(await p.locator('[data-op^="redStart"]').count(),0)
 const market=p.locator('#panel button[data-op^="walk:"]').filter({hasText:'赤沙市集'})
 const walk=await market.getAttribute('data-op',{timeout:3000})
 await p.locator('#panel .close').tap()
 await p.locator('#mini').tap()
 assert.equal(await market.count(),1)
 assert.equal(await market.getAttribute('data-op'),walk)
 await market.tap()
 await p.waitForFunction(()=>G.hero.x<5)
 assert.equal(await p.evaluate(()=>G.hero.x>0&&!menu&&!G.roads.d.red),true)
 await p.waitForFunction(()=>G.roads.place()==='赤沙市集'&&G.hero.x<-13,null,{timeout:30000})
 assert.deepEqual(await p.evaluate(()=>[!!menu,!!G.roads.d.red,G.roads.d.stars,!!tideGame,G===G.roads.g]),[false,false,0,false,true])
})
