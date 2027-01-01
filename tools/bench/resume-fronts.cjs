'use strict'
// Reload the exact post-coronation save emitted by FRONT_MARCH=1.
// Freeze rAF before boot. This exposes the first frame and the pagehide
// record without moving any units between the save and the comparisons.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const vm=process.env.WEBKIT?'webkit':'chromium'
const url=process.env.URL||'http://127.0.0.1:3121/'
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))
const raw=fs.readFileSync(process.argv[2],'utf8'),start=JSON.parse(raw)
const out=path.resolve(process.env.MOON_OUT||'../evidence','front-resume',vm)
fs.mkdirSync(out,{recursive:true})
const events=[]
const troops=f=>[f.region,f.n,f.remaining,f.age,f.order,f.morale,f.next,f.column.map(a=>[a.uid,a.life,a.x,a.y])]
function verify(data,s){
 const r=s.roads,z=r.state
 assert.equal(data.menu,'')
 assert.deepEqual(data.errors,[])
 assert.deepEqual(data.build,[s.job,s.level,s.equipped.map(v=>v?.uid)])
 assert.deepEqual(data.pose,[z.x,z.y,z.hp,z.clock,z.rage,z.cds])
 assert.deepEqual(data.receipts,Object.keys(r.paid).sort())
 assert.deepEqual(data.fronts,Object.values(r.city.fronts).map(troops))
 assert.deepEqual(data.guard,z.civilians.filter(a=>a.province!=null&&!a.dead).map(a=>[a.uid,a.province,a.life,a.x,a.y]))
 assert(data.king&&data.seal)
 assert(!data.idle&&!data.offline)
}
;(async()=>{
 assert.equal(start.away.mode,0)
 assert.equal(Object.keys(start.roads.city.fronts).length,6)
 const b=await require('playwright')[vm].launch()
 try{
 const p=await b.newPage({viewport:{width:393,height:659},isMobile:true,hasTouch:true,deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.addInitScript(raw=>{
  const slot='crimson-six-v2'
  if(!localStorage.getItem(slot))localStorage.setItem(slot,raw)
  const old=JSON.parse(localStorage.getItem(slot)),t=old.away.time+3600000
  const frame=requestAnimationFrame.bind(window)
  let tick,ms=0
  window.requestAnimationFrame=f=>{if(f.name==='frame'){tick=f;return 0}return frame(f)}
  Date.now=()=>t+ms
  performance.now=()=>ms
  window.renderTicks=n=>{for(let j=0;j<n;j++)tick(ms+=50)}
 },raw)
 const ready=()=>p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&typeof G!=='undefined'&&!!G.roads)
 const sample=()=>p.evaluate(()=>{
  const r=G.roads,d=r.d
  return {
   pose:[G.hero.x,G.hero.y,G.hp,G.clock,G.rage,G.cds],
   build:[S.job,S.level,S.equipped.map(v=>v?.uid)],
   king:d.crowned,seal:d.seal,menu:menu||'',idle:G.auto,offline:!!owed,errors:Rescue.log,
   receipts:Object.keys(d.paid).sort(),
   fronts:r.theatres.map(f=>[f.region,f.n,f.remaining,f.age,f.order,f.morale,f.next,f.column.map(a=>[a.uid,a.life,a.x,a.y])]),
   guard:r.civilians.filter(a=>a.province!=null&&!a.dead).map(a=>[a.uid,a.province,a.life,a.x,a.y]),
  }
 })
 await p.goto(url)
 await ready()
 const initial=await sample()
 events.push(initial)
 verify(initial,start)
 await p.evaluate(()=>renderTicks(3))
 await p.locator('#dailyDoor').tap()
 await p.evaluate(()=>renderTicks(45))
 const ordered=await sample()
 events.push(ordered)
 assert.equal(ordered.fronts.length,6)
 assert(ordered.fronts.every((v,i)=>v[3]>=initial.fronts[i][3]+2))
 assert(ordered.fronts.some(v=>v[4]===1))
 assert.deepEqual(ordered.receipts,initial.receipts)
 await p.screenshot({path:path.join(out,'after.jpg'),quality:90})
 await p.reload()
 await ready()
 const last=await sample()
 events.push(last)
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('crimson-six-v2')))
 verify(last,saved)
 assert.deepEqual(last.fronts,ordered.fronts)
 assert.deepEqual(last.guard,ordered.guard)
 assert.deepEqual(last.pose,ordered.pose)
 assert.deepEqual(last.receipts,ordered.receipts)
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({vm,job:start.job,level:start.level,delay:3600,loads:2,
  guards:last.guard.length,force:last.fronts.map(a=>a[7].length),
  orders:last.fronts.map(a=>a[4]),age:last.fronts.map(a=>a[3]),paid:last.receipts.length,passed:true}))
 }finally{
 fs.writeFileSync(path.join(out,'samples.json'),JSON.stringify(events))
 await b.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
