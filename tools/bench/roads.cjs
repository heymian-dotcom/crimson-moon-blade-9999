'use strict'
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const assert=require('node:assert/strict')
const now=1798430400000
function fight(job,type,seed,map){
 const E=load({seed,now}),s=JSON.parse(JSON.stringify(require('../../docs/review-v24-final/evidence/data/natural/'+job+'-2h.json')))
 s.n=map??15;s.raid=s.hard=false
 // Standalone timing across all terrain. Only open the measured map for this
 // fixture. The role, items, practice, forge and skills come from a natural save.
 if(map!=null)s.quests['f'+map]={...E.newQuest(),wins:1,done:true,step:6,count:1}
 const g=new E.Adventure(s)
 g.cancel()
 if(map!=null)g.roads.d.walked=true
 else if(type!==0)g.roads.cross(g.roads.exits.find(e=>e.side==='E'))
 g.lordTime=()=>120-E.lordRound(g,s.n,0).age+g.clock
 // Each duel starts within reach on clear ground. Only one opponent and no friendly or hostile parties.
 // Keep the real timers, AI, armour, health, passives and loot. A world king uses the live contest instead.
 g.wait=0;g.invul=0;if(type!==5){g.social.list=[];g.social.tick=()=>{};g.mobs=[];g.nodes=[];g.leader=g.wild=g.legend=null}
 g.q={...E.newQuest(),done:true};g.type=9
 if(type===0)g.enter(0)
 if(type===4){s.raid=s.hard=true;g.scale=1+E.tier(s.n,true,true)*.096}
 let m
 if(type===5){
  E.stockRoamer(g)
  if(!g.roamer)return {unavailable:true}
  E.FieldHunt.start(g)
  if(!g.contest)return {unavailable:true}
  m=g.contest.boss
 }else{
  m=g.spawn({x:g.hero.x+1,y:g.hero.y},type<2?0:type===2?1:2,1)
 }
 let first,death,seals=0,attacks=0
 const hit=g.hit.bind(g)
 g.hit=(o,...args)=>{
  if(m===o&&!m.dead){first??=g.clock;attacks++}
  hit(o,...args)
  if(o===m&&m.dead)death??=g.clock
 }
 g.target=m;g.press=true
 const hp=m.life
 for(let i=0;i<3600&&!m.dead&&!g.stun;i++){
  if(g.contest?.expedition?.seal)seals+=.05
  if(m.dead)break
  g.manualAttack()
  if(type>=2){
   if(!g.cds[2])g.manualSkill(2)
   if(!g.cds[3]&&g.rage===100)g.manualSkill(3)
   if(g.divine.active&&!g.divine.left)g.divine.cast()
   if(!g.cds[1]&&g.hp<g.max*.55)g.manualSkill(1)
  }
  if(!m.dead)g.update(.05)
  if(m.dead&&type===5)death=g.clock
 }
 return {hp,map:s.n,won:g.contest?.won,ttk:death==null?null:+Math.max(.05,death).toFixed(2),first,attacks,seals,defeat:g.stun>0}
}
function matrix(){
 const results=[]
 for(let job=0;job<3;job++)for(let type=0;type<6;type++){
  const seeds=[7,33,790,999,2026],rows=seeds.map(seed=>fight(job,type,seed))
  const times=rows.map(a=>a.ttk).filter(Number.isFinite).sort((a,b)=>a-b)
  const p=q=>times[Math.ceil(times.length*q)-1]??null
  results.push({job,type,seeds,rows,median:p(.5),p90:p(.9)})
 }
 console.log(JSON.stringify(results))
}
function endurance(size=160,seconds=1200,job=0){
 const E=load({seed:790,now,patch:s=>s+'\nPursuit.heat.fill(Infinity,1)'})
 const g=hero(E,{job,n:35,level:790,power:810,grade:5,rank:64}),w=g.roads,d=w.d
 Object.assign(g.hero,{x:-15,y:41})
 w.draw(w.civilians[0]);w.star([160,300,500,1000].indexOf(size)+4);g.press=true
 const timings=[],memory=[],before={level:g.s.level,gold:g.s.gold,xp:g.s.xp}
 const earnings={xp:0,gold:0,divine:0,supreme:0,artifact:0}
 const collect=g.collect.bind(g)
 g.collect=o=>{
  if(!o.claimed&&!d.paid[o.event]){
   earnings.xp+=o.xp*g.xpRate;earnings.gold+=o.gold
   if(o.g?.grade===4)earnings.divine++
   if(o.g?.grade===5)earnings.supreme++
   if(o.artifact)earnings.artifact++
  }
  collect(o)
 }
 let full=0,accounted=0,max=0,engaged=0,ten,peak=0
 for(let i=0;i<seconds*20;i++){
  const start=performance.now()
  if(w.tell?.left<=.2&&!g.cds[1])g.manualSkill(1)
  if(g.rage===100&&!g.cds[3])g.manualSkill(3)
  if(g.hero.x<-16)g.joy.x=1;else if(g.hero.x>-14)g.joy.x=-1
  g.update(.05)
  timings.push(performance.now()-start)
  let n=0,f=0
  for(const v of w.army)if(!v.dead&&v.life>0){n++;if(g.clock-v.engaged<=1)f++}
  if(n===size)full++
  if(w.roll.posted===size&&n+w.roll.lost+w.roll.rest.length===size)accounted++
  max=Math.max(n,max);peak=Math.max(peak,f);engaged+=f
  if(i===11999)ten={...earnings}
  if(i%1200===0||i===seconds*20-1){
   memory.push({at:i/20,heap:process.memoryUsage().heapUsed,rss:process.memoryUsage().rss,kills:d.total})
   assert.equal(new Set(w.army.map(v=>v.uid)).size,n)
  }
  if(d.cuffs)break
 }
 timings.sort((a,b)=>a-b)
 console.log(JSON.stringify({size,seconds,job,before,full,accounted,lost:w.roll.lost,max,meanEngaged:engaged/timings.length,peak,ten,kills:d.total,best:d.best,over:d.cuffs,steps:timings.length,stepP95:timings[Math.floor(.95*timings.length)],memory}))
 assert.equal(max,size);assert.equal(accounted,seconds*20)
}
if(process.argv[2]==='maps'){
 const seed=Number(process.argv[3]||790)
 for(let map=0;map<36;map++)for(let job=0;job<3;job++){
  const rows=[1,2,3,4,5].map(type=>fight(job,type,seed,map))
  console.log(JSON.stringify({map,job,seed,rows}))
 }
}else if(process.argv[2]==='ttk')matrix()
else endurance(...process.argv.slice(2).map(Number))
