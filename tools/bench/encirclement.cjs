'use strict'
// 固定戰鬥亂數。790 級虛構角色各試站立、長按、技能一好即放、睇紅光反擊。
// veteran 只借用覆核時掛機十小時養成的裝備、鍛造及技能，位置和等級沿用測試角色。
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const now=1798430400000
function build(job,n,seed,gear){
 const E=load({now,seed}),g=hero(E,{level:790,n,job,grade:5,power:810,rank:80})
 if(gear==='veteran'){
  const sample=structuredClone(require('../../docs/review-v24-final/evidence/data/natural/'+job+'-10h.json'))
  Object.assign(g.s,{forge:sample.forge,practice:sample.practice,growth:sample.growth,studies:sample.studies,equipped:sample.equipped})
  g.rerate()
 }
 return {E,g}
}
function match(job,n,style,seed,gear='regular',singleGuard=false){
 const {E,g}=build(job,n,seed,gear),r=g.social.street
 let parry=0,tells=0,result,guarded
 g.emit=(k,z)=>{if(k==='edge'&&z.kind==='破陣 · 滿怒')parry++;if(k==='windup')tells++;if(k==='streetEnd')result=z.reason}
 if(!r.surround())throw Error('cannot start')
 const b=r.battle
 for(let i=0;i<2200&&r.battle;i++){
  if(!g.stun&&style!=='stand'){
   const t=b.squad.tell
   let a=r.enemies.filter(v=>g.land.clear(v,g.hero)).sort((a,b)=>a.life-b.life)
   let v=a.find(v=>E.dist(v,g.hero)<g.job.range)||a[0]||r.enemies[0]
   // --single-guard 模擬每次預告只撳一次，唔會按完防禦再補身法。
   if(style==='counter'&&t&&t.left<=(singleGuard ? 0.17 : 0.2)&&t.left>.04&&(!singleGuard||guarded!==t)){
    guarded=t
    if(!g.cds[1])g.manualSkill(1)
    else if(!g.cds[4]){
     g.joy={x:Math.cos(i*.02),y:Math.sin(i*.02)};g.manualSkill(4);g.joy={x:0,y:0}
    }
   }
   if(style!=='hold'&&i%3===0){
    if(v&&g.target!==v)g.target=v
    if(v&&job===0&&E.dist(v,g.hero)>2.55&&g.chasing!==v)g.tap(v,v)
    if(style==='mash'&&!g.cds[1]&&g.hp/g.max<.7)g.manualSkill(1)
    if(style==='counter'&&g.hp/g.max<.36)r.drink()
    if(!g.cds[3]&&g.rage>=100&&i>24)g.manualSkill(3)
    if(!g.cds[2]&&i>20)g.manualSkill(2)
    if(g.divine.left<=0&&i>31)g.divine.cast()
   }
   g.press=true
  }
  g.update(.05)
 }
 return {job,n,style,seed,gear,time:+g.clock.toFixed(1),kills:b.kills,assists:b.helps,streak:b.best,result,tells,parry,rise:!!b.usedRise,hp:Math.round(g.hp*100/g.max)}
}
module.exports={match,build}
const singleGuard=process.argv.includes('--single-guard')
if(require.main===module)for(const gear of ['regular','veteran'])for(let job of [0,1,2])
 for(let style of singleGuard?['counter']:['stand','hold','mash','counter'])for(const n of [0,16,35]){
 const a=match(job,n,style,790+n,gear,singleGuard)
 console.log(JSON.stringify(a))
}
