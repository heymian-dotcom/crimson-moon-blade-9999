'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {open}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')

function oldSave(){
 const E=load({seed:790,commit:'f579ea6'})
 const s=hero(E,{n:35,job:0,level:790,rank:64,power:810,grade:5}).s
 return JSON.stringify({...s,muted:true,hasSeenForms:true,build:'24.1.2'})
}

test('existing 24.1.2 slot gets a raw backup and a portable wanted snapshot without offline rewards',async()=>{
 const save=oldSave(),r=await open({save,size:'i15'}),p=r.page
 try{
  const a=await p.evaluate(async()=>{
   if(menu)close()
   G.cancel()
   Object.assign(G.hero,{x:-15,y:41})
   G.roads.draw(G.roads.civilians[0])
   G.update(.05)
   const raw=snapshot(),file=await HeroArchive.pack(raw)
   const restored=new Adventure(HeroArchive.validate(await HeroArchive.unpack(file)))
   return {backup:localStorage.getItem(key+'-up-24.1.2'),raw,version:restored.s.build,level:restored.s.level,
    hp:restored.hp,cds:restored.cds,stars:restored.roads.d.stars,x:restored.hero.x,
    ids:restored.roads.army.map(m=>m.uid),mode:restored.s.away.mode,tide:!!tideGame}
  })
  assert.equal(a.backup,save);assert.equal(a.version,'24.2.2');assert.equal(a.level,790)
  assert.equal(a.mode,0);assert.equal(a.stars,1);assert.equal(a.tide,false)
  const data=JSON.parse(a.raw),s=data.roads.state
  assert.equal(a.hp,s.hp);assert.equal(a.x,s.x);assert.deepEqual(a.cds,s.cds)
  assert.deepEqual(a.ids,s.army.map(row=>row[0]))
  const original=load({commit:'f579ea6'}).HeroArchive.validate(a.backup)
  assert.deepEqual(original.equipped.map(v=>v.uid),data.equipped.map(v=>v.uid))
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.missing,[])
 }finally{await r.close()}
})

test('Chromium portrait and landscape hold stick plus attack in the main world, drag, cancel and release',{skip:!!process.env.WEBKIT},async()=>{
 const r=await open({save:oldSave(),size:'i15',dsf:2}),p=r.page
 try{
  const touch=(type,...touchPoints)=>r.cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
  const at=async (sel,id,k=.5)=>{
   const b=await p.locator(sel).boundingBox()
   return {x:Math.round(b.x+b.width*k),y:Math.round(b.y+b.height*.5),id}
  }
  for(const [width,height] of [[393,659],[852,393]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(250)
   await p.evaluate(()=>{
    if(menu)close()
    Object.assign(G.hero,{x:-15,y:41})
    if(!G.roads.d.red)G.roads.draw(G.roads.civilians[0])
    window.lastStroke=G.roads.cadence
   })
   const a=await at('#joystick',1),b=await at('#joystick',1,.89),h=await at('#hit',2)
   await touch('Start',a);await touch('Start',a,h);await touch('Move',b,h)
   await p.waitForFunction(()=>G.joy.x>.8&&G.press&&G.hero.x>-14.9&&G.roads.cadence>lastStroke&&G.roads.d.stars&&!tideGame)
   await touch('Move',b,{...h,x:h.x-26})
   await p.waitForFunction(()=>G.sweepAngle!=null&&G.press)
   await touch('Cancel')
   await p.waitForFunction(()=>!G.joy.x&&!G.press&&joyId===null&&downId===null)
  }
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.missing,[])
 }finally{await r.close()}
})

test('neighbour and city render in the main camera before and after crossing the west junction',async()=>{
 const run=await open({size:'i15',save:oldSave()}),p=run.page
 try{
  const result=await p.evaluate(()=>{
   if(menu)close()
   G.cancel()
   const w=G.roads,old=G.land,e=w.exits.find(v=>v.side==='W')
   w.grade();w.warm(e)
   Object.assign(G.hero,{x:2,y:32})
   const left=w.pendingTiles.get(e)
   P.draw(.05)
   const before=P.adjacent?.has(left)
   G.joy.x=-1
   for(let i=0;i<16&&G.land===old;i++)G.update(.05)
   P.draw(.05)
   const after=P.adjacent?.has(old)
   G.joy.x=0
   Object.assign(G.hero,w.jail);P.draw(.05);P.map($('radar'),true)
   w.capture();G.update(.05);P.draw(.05)
   return [before,after,G.land===left,w.place(),w.d.escort,!!tideGame]
  })
  assert.deepEqual(result,[true,true,true,'大牢',2,false])
  assert.deepEqual(run.errors,[])
 }finally{await run.close()}
})
