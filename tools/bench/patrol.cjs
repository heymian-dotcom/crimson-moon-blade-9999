'use strict'
// Continuous wall-time stress with finite troops. Only initial placement,
// alert and the ceiling for the fixture are supplied. Once it starts the
// runner sends pointer events. It cannot replenish, heal or move any unit.
// For sustained pressure, circle the market and attack at intervals. Pair
// this with streets.cjs (constant attack) and campaign.cjs (natural alerts).
// With ASSAULT=1, push across the square while holding attack, countering
// and spending rage until the roster is clear. Stop counting immediately
// on the last casualty. Empty street frames cannot raise the result.
const assert=require('node:assert/strict')
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const {contentRSS}=require('./streets.cjs')
const seed=790,seconds=+(process.argv[2]||1200),dsf=+(process.env.DSF||3)
const assault=process.env.ASSAULT==='1'
const sizes=[160,300,500,1000]
async function patrol(size){
 const stars=sizes.indexOf(size)+4
 assert(stars>=4&&seconds>=5)
 const save=character({level:790,n:35,job:0,rank:64,power:810,grade:5,seed},s=>{s.hasSeenForms=true;s.company.visited=true;s.muted=true})
 const run=await open({save,size:'i15',dsf,record:p=>p.addInitScript(s=>{
  Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 },seed)})
 const p=run.page,rows=[],memory=[],samples=[]
 const heap=async()=>run.cdp?(await run.cdp.send('Runtime.getHeapUsage')).usedSize:null
 const sample=async at=>memory.push({at,rss:contentRSS(),heap:await heap()})
 const interval=assault?0:({160:115,300:79,500:57,1000:41})[size]
 try{
  await p.evaluate(({stars,interval,size})=>{
   if(menu)close()
   G.cancel()
   const h=G.hero,r=G.roads,d=r.d
   Object.assign(h,{x:-15,y:41})
   Pursuit.heat.fill(Infinity,1);r.draw(r.civilians[0]);r.star(stars);r.fill();hud(0)
   const ids=new Set(r.army.map(a=>a.uid))
   if(ids.size!==size)throw Error('initial muster')
   const route=[[-16,29],[-10,29],[-10,42],[-17,42]]
   let stopped=false,side=-1,held=false,slot=0,facing=null,turns=0,next=2.2,pressed,baseline,sim=G.clock
   const start=performance.now(),initial=d.total
   let last=start,elapsed=0,damage=0,error=null
   const gaps=[],inputs=[],draw=P.draw,emit=G.emit
   G.emit=function(type,value){
    if(type==='hurt')damage+=value
    return emit.apply(this,arguments)
   }
   const fresh=()=>({count:0,sum:0,max:0,min:Infinity})
   const add=(a,n)=>{a.count++;a.sum+=n;a.max=Math.max(a.max,n);a.min=Math.min(a.min,n)}
   const unpack=a=>({mean:+(a.sum/a.count).toFixed(2),min:a.min,max:a.max})
   let live=fresh(),visible=fresh(),fighting=fresh()
   function send(id,type,finger,dx=0,dy=0){
    const el=$(id),box=el.getBoundingClientRect(),u=Math.hypot(dx,dy)||1
    if(!box.width||!box.height)throw Error('hidden control '+id)
    const x=box.x+box.width*(.5+.31*dx/u),y=box.y+box.height*(.5+.31*dy/u)
    el.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,cancelable:true,pointerId:finger,pointerType:'touch',
     button:0,buttons:type==='up'?0:1,clientX:x,clientY:y}))
   }
   function assaultStreet(){
    if(h.x<-16)side=1
    if(h.x>-14)side=-1
    if(facing!==side){
     send('joystick',facing===null?'down':'move',21,side,0)
     facing=side;turns++
    }
    const skill=r.tell?.left<=.20&&!G.cds[1]?'shield':G.rage===100&&!G.cds[3]?'ult':''
    if(skill){
     if(held)send('hit','up',22)
     held=false
     send(skill,'down',22);send(skill,'up',22)
    }
    // The opening NPC interaction has its own cooldown. Start measuring
    // only on the first frame where a separate attack can actually fire.
    if(!held&&!G.cds[0]){
     baseline=r.cadence;pressed=performance.now()
     send('hit','down',22);held=true
    }
   }
   const steer=()=>{
    if(!interval)return assaultStreet()
    let dx=route[slot][0]-h.x,dy=route[slot][1]-h.y
    if(Math.abs(dx)<.5&&Math.abs(dy)<.5){
     slot=(slot+1)%route.length;turns++
     dx=route[slot][0]-h.x;dy=route[slot][1]-h.y
    }
    const x=Math.abs(dx)>.39?Math.sign(dx):0,y=Math.abs(dy)>.39?Math.sign(dy):0,dir=x*3+y
    if(facing!==dir){send('joystick',facing===null?'down':'move',21,x,y);facing=dir}
    if(G.clock-sim>=next&&!G.cds[0]){
     next+=interval;baseline=r.cadence;pressed=performance.now()
     send('hit','down',22);send('hit','up',22)
    }
   }
   P.draw=function(){
    draw.apply(this,arguments)
    if(stopped)return
    const t=performance.now()
    if(t>last)gaps.push(t-last)
    last=t;elapsed=t-start
    if(pressed!=null&&r.cadence>baseline){inputs.push(t-pressed);pressed=null}
    let n=0,v=0,b=0
    for(const a of r.army)if(!a.dead&&a.life>0){
     n++
     if(G.clock-a.engaged<=1)b++
     const x=this.x+a.x*this.u,y=this.y+a.y*this.v
     if(x>=0&&x<this.w&&y>=0&&y<this.h)v++
    }
    add(live,n);add(visible,v);add(fighting,b)
    if(n+r.roll.lost+r.roll.rest.length!==size||interval&&d.stars!==stars||d.cuffs||h!==G.hero||r!==G.roads||tideGame||menu)error='world changed'
    if(!interval&&(r.roll.lost===size||d.cuffs||!d.stars||error)){
     stopped=window.patrolEnded=true
     return
    }
    steer()
   }
   steer()
   window.readPatrol=()=>{
    const alive=new Set(r.army.map(a=>a.uid))
    if(alive.size!==r.army.length||r.army.some(a=>!ids.has(a.uid)))error='identity changed'
    const row={stopped,actualStars:d.stars,elapsed:Math.round(elapsed),sim:+(G.clock-sim).toFixed(2),turns,damage,stars:d.stars,kills:d.total-initial,
     lost:r.roll.lost,live:unpack(live),visible:unpack(visible),fighting:unpack(fighting),scale:$('game').width/P.w,
     inputs:inputs.splice(0),gaps:gaps.splice(0),error,faults:Rescue.log,menu}
    live=fresh();visible=fresh();fighting=fresh()
    return row
   }
  },{size,stars,interval})
  const stats=g=>{
   const a=g.slice().sort((x,y)=>x-y)
   return {frames:g.length,fps:+(g.length*1000/g.reduce((s,v)=>s+v,0)).toFixed(2),
    p95:+a[Math.ceil(.95*g.length)-1].toFixed(2),max:+a.at(-1).toFixed(2),over100:g.filter(n=>n>100).length}
  }
  await sample(0)
  for(let n=0;n<seconds;){
   const block=Math.min(seconds-n,60);n+=block
   if(assault){
    await p.waitForFunction(()=>window.patrolEnded,null,{polling:250,timeout:block*1000})
     .catch(e=>{if(e.name!=='TimeoutError')throw e})
   }else await p.waitForTimeout(block*1000)
   const row=await p.evaluate(()=>readPatrol()),gaps=row.gaps
   if(assault&&row.stopped&&!gaps.length)break
   await sample(row.elapsed)
   assert(!row.error&&!row.menu,JSON.stringify({...row,gaps:undefined}))
   assert.deepEqual(row.faults,[]);assert(gaps.length)
   samples.push(...gaps);delete row.gaps
   Object.assign(row,stats(gaps));rows.push(row)
   console.error(size,Math.round(row.elapsed/1000),'s',row.fps,'fps',row.p95,'ms',row.live.min,'live',row.visible.mean,'visible',row.turns,'corners',row.kills,'kills')
   if(row.stopped)break
  }
  const total=stats(samples),last=rows.at(-1)
  const average=k=>+(rows.reduce((t,r)=>t+r.frames*r[k].mean,0)/samples.length).toFixed(2)
  const max=k=>Math.max(...rows.map(r=>r[k].max))
  const inputs=rows.flatMap(r=>r.inputs)
  console.log(JSON.stringify({vm:process.env.WEBKIT?'WebKit':'Chromium',seed,dsf,size,assault,interval,seconds,...total,elapsed:last.elapsed,
   simulated:last.sim,kills:last.kills,lost:last.lost,turns:last.turns,alive:average('live'),peak:max('live'),visible:average('visible'),
   visibleMax:max('visible'),fighting:average('fighting'),fightingMax:max('fighting'),inputs,memory,rows}))
  assert.deepEqual(run.errors,[]);assert.deepEqual(run.missing,[])
  if(assault){
   assert(inputs.length>0&&last.turns>=2)
   assert(last.stopped&&last.lost===size&&last.kills>=size)
   assert(rows.every(r=>r.visible.max>0&&r.error===null))
  }else{
   assert(inputs.length>0&&last.elapsed>=seconds*1000-300&&last.turns>=Math.floor(seconds/5))
   assert(rows.every(r=>r.live.min>0&&r.visible.max>0))
  }
 }finally{await run.close()}
}
;(async()=>{for(const size of process.argv[3]?[+process.argv[3]]:sizes)await patrol(size)})().catch(e=>{console.error(e);process.exitCode=1})
