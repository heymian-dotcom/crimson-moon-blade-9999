'use strict'
// Real wall time and rAF. Keep heat below the next threshold only in this isolated density fixture.
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const assert=require('node:assert/strict')
// Linux WebKit has no CDP heap data. Report the resident bytes of our own
// WPE content process separately. Never combine this with JS heap figures.
function contentRSS(){
 if(!process.env.WEBKIT||process.platform!=='linux')return null
 const fs=require('node:fs'),matches=[]
 // Some kernels do not expose task/*/children. Walk the parent chain for
 // live content processes, and only accept a descendant of this benchmark.
 const info=pid=>fs.readFileSync('/proc/'+pid+'/status','utf8')
 for(const pid of fs.readdirSync('/proc')){
  if(!/^\d+$/.test(pid))continue
  try{
   if(fs.readFileSync('/proc/'+pid+'/comm','utf8').trim()!=='WPEWebProcess')continue
   const status=info(pid),rss=Number(status.match(/^VmRSS:\s*(\d+)/m)?.[1])*1024
   if(!rss)continue
   let s=status
   for(let depth=0;depth<12;depth++){
    const parent=Number(s.match(/^PPid:\s*(\d+)/m)?.[1])
    if(parent===process.pid){matches.push(rss);break}
    if(!parent||parent===1)break
    s=info(parent)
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
   G.roads.star(n);G.roads.fill()
   window.firstRoll=new Set(G.roads.army.map(v=>v.uid))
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
    roadSamples.push({t,alive,posted:w.roll.posted,lost:w.roll.lost,off:w.roll.rest.length,fighting,visible,k:w.d.total,heap:performance.memory?.usedJSHeapSize,clock:G.clock})
   }
  },[160,300,500,1000].indexOf(size)+4)
  assert.equal(await p.evaluate(()=>firstRoll.size),size)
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
   return {frames:a,unchanged:w.army.every(v=>firstRoll.has(v.uid)),lost:w.roll.lost,unique:new Set(w.army.map(v=>v.uid)).size,delay:window.delay,menu,faults:Rescue.log,stars:w.d.stars,scale:$('game').width/P.w}
  },seconds)
  const memory=[firstHeap,await midHeap,await heap()]
  processRSS.push(contentRSS())
  const a=data.frames;delete data.frames
  const b=a[0],z=a.at(-1),times=a.slice(1).map((x,i)=>x.t-a[i].t).sort((x,y)=>x-y)
  const mean=k=>+(a.reduce((v,t)=>v+t[k],0)/a.length).toFixed(2)
  const peak=k=>Math.max(...a.map(v=>v[k]))
  console.log(JSON.stringify({vm,dsf,seed,size,seconds,...data,frames:a.length,fps:+(1000*(a.length-1)/(z.t-b.t)).toFixed(2),p95:times[Math.ceil(.95*times.length)-1],alive:mean('alive'),peak:peak('alive'),visible:mean('visible'),visibleMax:peak('visible'),fighting:mean('fighting'),fightingMax:peak('fighting'),kills:z.k-b.k,simulated:z.clock-b.clock,memory,processRSS}))
  assert.deepEqual(run.errors,[]);assert.deepEqual(data.faults,[])
  assert.ok(!data.menu&&data.unchanged&&data.unique===z.alive&&a.every(q=>q.posted===size&&q.alive+q.lost+q.off===size)&&data.delay!=null)
 }finally{await run.close()}
}
module.exports={contentRSS}
if(require.main===module)(async()=>{for(const s of process.argv[3]?[Number(process.argv[3])]:[160,300,500,1000])await bench(s)})().catch(e=>{console.error(e);process.exitCode=1})
