'use strict'
// Walk the full network west/east across every realm, come back along
// the same roads and return to the market street. One synthetic thumb,
// no steering by the engine, teleport, healing, map selection or reset.
// Use the campaign clock at 20 Hz. Memory and joins only, never claim FPS.
const assert=require('node:assert/strict')
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const {contentRSS}=require('./streets.cjs')
const seed=790,engine=process.env.WEBKIT?'WebKit':'Chromium'
const dsf=3
async function run(){
 const save=character({seed,n:35,job:0,level:790,grade:5,power:810,rank:64},s=>{
  s.hasSeenForms=true;s.company.visited=true;s.mode=0;s.muted=true
 })
 const test=await open({size:'i15',dsf,save,record:p=>p.addInitScript(seed=>{
  const now=Date.now(),request=requestAnimationFrame.bind(window)
  let time=0,frame
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Date.now=()=>now+time;performance.now=()=>time
  requestAnimationFrame=fn=>fn.name==='frame'?(frame=fn,0):request(fn)
  window.nextTick=()=>frame(time+=50)
 },seed)})
 const p=test.page,records=[]
 const sample=async row=>{
  row.memory=test.cdp?(await test.cdp.send('Runtime.getHeapUsage')).usedSize:contentRSS()
  assert(row.memory>0)
  records.push(row)
  if(!(records.length%6))console.error(records.length,row.n,row.zone,row.time.toFixed(1),Math.round(row.memory/1048576)+' MiB')
 }
 try{
  await p.waitForFunction(()=>ready&&!menu&&P.assets.streetstone?.width&&P.assets['t'+G.land.theme]?.width)
  const first=await p.evaluate(()=>{
   const world=G,h=G.hero,r=G.roads,screen=P,slot=S,number=r.d.crossed
   const joy=$('joystick'),history=[],contacts=[]
   let facing=null,frames=0
   function send(dx,dy){
    const key=dx*3+dy
    if(key===facing)return
    const type=!key?'up':facing?'move':'down'
    const b=joy.getBoundingClientRect(),scale=.3*b.width/(Math.hypot(dx,dy)||1)
    const x=b.x+b.width/2+dx*scale,y=b.y+b.height/2+dy*scale
    if(!joy.contains(document.elementFromPoint(x,y)))throw Error('covered joystick')
    joy.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,cancelable:true,clientX:x,clientY:y,
     pointerType:'touch',pointerId:41,isPrimary:true,button:type==='move'?-1:0,buttons:key?1:0}))
    contacts.push([frames,type,x,y]);facing=key
   }
   function step(){
    const clock=G.clock
    window.nextTick();frames++
    if(G!==world||G.hero!==h||G.roads!==r||P!==screen||slot!==S||menu||tideGame||G.expedition||G.auto||!G.hp||
       S.raid||r.d.stars||Rescue.log.length||G.clock<clock||G.clock-clock>.051)
     throw Error('interruption '+JSON.stringify({n:S.n,hp:G.hp,clock,now:G.clock,menu,err:Rescue.log}))
   }
   const summary=()=>({n:S.n,zone:G.title,frames,time:G.clock,x:h.x,y:h.y,hp:G.hp,scale:P.detail,
    held:joyId===41,visits:r.parked.size,adjacent:P.adjacent?.size||0,events:r.d.crossed-number,
    images:Object.keys(art).length,pixels:Object.values(art).reduce((sum,img)=>sum+img.width*img.height,0)})
   const sprite=m=>m.player?'hero'+m.icon:m.sprite||(m.wild?'w':m.boss?'b':'m')+m.id
   const textures=a=>[...new Set(a.mobs.filter(m=>!m.dead&&!m.structure).map(sprite))]
   const dir=n=>Math.abs(n)>.24?Math.sign(n):0
   // Yield while walking so image loads and decodes complete on the
   // normal browser event loop, independently of the simulated clock.
   window.walkRoute=async(points,side)=>{
    const from=S.n,start=frames
    for(const [x,y] of points){
     while(dir(x-h.x)||dir(y-h.y)){
      send(dir(x-h.x),dir(y-h.y));step()
      if(frames%6===0)await new Promise(requestAnimationFrame)
      if(S.n!==from||frames-start>850)throw Error('approach '+JSON.stringify({from,x,y,...summary()}))
     }
    }
    if(!side)return summary()
    const exit=r.exits.find(v=>v.side===side)
    if(!exit||exit.locked)throw Error('exit '+from+side)
    while(S.n===from){
     if(frames-start>950)throw Error('stuck '+JSON.stringify({from,side,...summary()}))
     const land=r.pendingTiles.get(exit),terrain=land&&art['t'+land.theme]
     const before={x:h.x,y:h.y,hp:G.hp,time:G.clock}
     const near=Math.hypot(exit.x-h.x,exit.y-h.y)<1.6&&land
     const front=near&&textures(r.adjacent(exit,land))
     const incoming=near&&P.adjacent?.get(land)?.stamp?.canvas,outgoing=near&&P.tileStamp?.canvas
     const loaded=near&&new Map(textures(G).filter(k=>art[k]?.width).map(k=>[k,art[k]]))
     send(dir(exit.x-h.x),dir(exit.y-h.y));step()
     if(frames%6===0)await new Promise(requestAnimationFrame)
     if(S.n!==from){
      if(S.n!==exit.n||!land||G.land!==land||!terrain?.width||!joyId)throw Error('seam '+JSON.stringify({from,side,tile:!!land,texture:!!terrain?.width,...summary()}))
      const door=r.exits.find(v=>v.n===from&&v.side!=='D')
      const other=r.pendingTiles.get(door),old=r.adjacent(door,other)
      const behind=textures(old).filter(k=>loaded.has(k))
      const vanished=behind.filter(k=>!cache.has(k)||art[k]!==loaded.get(k))
      const missing=front.filter(k=>!art[k]?.width)
      if(!P.adjacent.has(other)||!behind.length||vanished.length)
       throw Error('return view '+JSON.stringify({side,from,vanished,...summary()}))
      const exchanged=!!incoming&&!!outgoing&&P.tileStamp.canvas===incoming&&P.adjacent.get(other).stamp.canvas===outgoing
      if(!exchanged)throw Error('floor replaced '+JSON.stringify({from,side,preview:!!incoming,...summary()}))
      const row={from,side,before,exchanged,behind:behind.length,front:front.length,missing,...summary()}
      history.push(row)
      if(row.events!==history.length)throw Error('repeat crossing')
      return row
     }
    }
   }
   window.completeTrip=()=>{
    send(0,0);step()
    return {history,contacts,final:summary(),errors:Rescue.log}
   }
   return summary()
  })
  assert.equal(first.n,35);await sample(first)
  const walk=(points,way)=>p.evaluate(([points,way])=>window.walkRoute(points,way),[points,way])
  // Open the real approach from the market side without drawing a weapon.
  const market=await walk([[-12,41]])
  assert(market.x<0)
  await walk([[7,41],[7,45],[12,45],[12,32]])
  const out=Array.from({length:6},(_,i)=>Array(5).fill(i%2?'E':'W').concat('N')).flat()
  const back=out.slice().reverse().map(k=>({E:'W',W:'E',N:'S'})[k])
  const limit=+(process.argv[2]||72)
  assert(limit>=1&&limit<=72)
  for(const side of [...out,...back].slice(0,limit)){
   const row=await walk([[12,32]],side)
   assert(row.held&&row.adjacent<=4&&row.visits<=35)
   await sample(row)
  }
  if(limit===72){
   assert.equal(records.at(-1).n,35)
   await walk([[12,32],[12,45],[7,45],[7,41],[-12,41]])
  }
  const {history,contacts,final,errors}=await p.evaluate(()=>completeTrip())
  console.log(JSON.stringify({engine,seed,dsf,records,contacts,market,final}))
  assert.deepEqual(test.errors,[]);assert.deepEqual(test.missing,[]);assert.deepEqual(errors,[])
  assert.equal(history.length,limit)
  assert(history.every(z=>z.front>0&&z.behind>0))
  assert.equal(contacts.filter(a=>a[1]==='down').length,1)
  assert.equal(contacts.filter(a=>a[1]==='up').length,1)
  if(limit===72){
   const ids=records.map(a=>a.n)
   assert.equal(new Set(ids.slice(0,36)).size,36)
   assert.deepEqual(ids.slice(36),ids.slice(0,37).reverse())
   assert(!final.held&&final.x<0&&final.n===35)
  }
  assert.deepEqual(history.filter(r=>r.missing.length),[])
 }finally{await test.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
