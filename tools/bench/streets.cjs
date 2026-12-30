'use strict'
// Real wall time and rAF. Keep heat below the next threshold only in this isolated density fixture.
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const assert=require('node:assert/strict')
// Linux WebKit has no CDP heap data. Report the resident bytes of our own
// WPE content process separately. Never combine this with JS heap figures.
function contentRSS(){
 if(!process.env.WEBKIT||process.platform!=='linux')return null
 const fs=require('node:fs'),pending=[process.pid],seen=new Set(),matches=[]
 while(pending.length){
  const pid=pending.pop()
  if(seen.has(pid))continue
  seen.add(pid)
  try{
   const get=path=>fs.readFileSync('/proc/'+pid+'/'+path,'utf8')
   const s=get('status')
   if(/^Name:\s*WPEWebProcess$/m.test(s)){
    const resident=Number(s.match(/^VmRSS:\s*(\d+)/m)?.[1])*1024
    if(resident)matches.push(resident)
   }
   for(const tid of fs.readdirSync('/proc/'+pid+'/task')){
    try{pending.push(...get('task/'+tid+'/children').split(' ').map(Number).filter(Boolean))}catch{}
   }
  }catch{}
 }
 return matches.length===1?matches[0]:null
}
const seconds=Number(process.argv[2]||10),dsf=Number(process.env.DSF||3)
async function bench(size){
 const seed=790,vm=process.env.WEBKIT?'WebKit':'Chromium'
 const save=character({level:790,n:35,job:0,rank:64,power:810,grade:5,seed},s=>{s.hasSeenForms=true})
 const run=await open({save,size:'i15',dsf,record:p=>p.addInitScript(s=>{
  Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/2**32)
 },seed)})
 const p=run.page
 try{
  await p.evaluate(n=>{
   if(menu)close()
   G.cancel()
   Object.assign(G.hero,{x:-15,y:41})
   Pursuit.heat.fill(Infinity,1)
   G.roads.draw(G.roads.civilians[0])
   G.roads.star(n)
   const draw=P.draw
   window.roadSamples=[]
   let pressed
   addEventListener('keydown',e=>{if(e.code==='Space')pressed=performance.now()},{capture:true})
   P.draw=function(...args){
    draw.apply(this,args)
    const t=performance.now(),w=G.roads
    if(pressed&&G.press&&w.cadence>window.lastAtk){
     window.delay=t-pressed;pressed=0
    }
    let alive=0,fighting=0,visible=0
    for(const v of w.army)if(!v.dead&&v.life>0){
     alive++
     if(G.clock-v.engaged<=1)fighting++
     const x=this.x+v.x*this.u,y=this.y+v.y*this.v
     if(x>=0&&x<this.w&&y>=0&&y<this.h)visible++
    }
    roadSamples.push({t,alive,fighting,visible,k:w.d.total,heap:performance.memory?.usedJSHeapSize,clock:G.clock})
   }
  },[160,300,500,1000].indexOf(size)+4)
  await p.waitForFunction(s=>G.roads.army.length===s,size)
  await p.waitForTimeout(850)
  await p.evaluate(()=>{window.lastAtk=G.roads.cadence})
  await p.keyboard.down('Space')
  await p.waitForTimeout(750)
  const heap=async()=>run.cdp?(await run.cdp.send('Runtime.getHeapUsage')).usedSize:null
  const processRSS=[contentRSS()]
  const firstHeap=await heap()
  const midHeap=new Promise(ok=>setTimeout(()=>{processRSS.push(contentRSS());ok(heap())},seconds*500))
  const data=await p.evaluate(async sec=>{
   roadSamples.length=0
   await new Promise(done=>setTimeout(done,sec*1000))
   const w=G.roads,a=roadSamples
   return {frames:a,unique:new Set(w.army.map(v=>v.uid)).size,delay:window.delay,menu,faults:Rescue.log,stars:w.d.stars,scale:$('game').width/P.w}
  },seconds)
  const memory=[firstHeap,await midHeap,await heap()]
  processRSS.push(contentRSS())
  const a=data.frames;delete data.frames
  const b=a[0],z=a.at(-1),times=a.slice(1).map((x,i)=>x.t-a[i].t).sort((x,y)=>x-y)
  const mean=k=>+(a.reduce((v,t)=>v+t[k],0)/a.length).toFixed(2)
  const peak=k=>Math.max(...a.map(v=>v[k]))
  console.log(JSON.stringify({vm,dsf,seed,size,seconds,...data,frames:a.length,fps:+(1000*(a.length-1)/(z.t-b.t)).toFixed(2),p95:times[Math.ceil(.95*times.length)-1],alive:mean('alive'),peak:peak('alive'),visible:mean('visible'),visibleMax:peak('visible'),fighting:mean('fighting'),fightingMax:peak('fighting'),kills:z.k-b.k,simulated:z.clock-b.clock,memory,processRSS}))
  assert.deepEqual(run.errors,[]);assert.deepEqual(data.faults,[])
  assert.ok(!data.menu&&data.unique===size&&a.every(q=>q.alive===size)&&data.delay!=null)
 }finally{await run.close()}
}
;(async()=>{for(const s of process.argv[3]?[Number(process.argv[3])]:[160,300,500,1000])await bench(s)})().catch(e=>{console.error(e);process.exitCode=1})
