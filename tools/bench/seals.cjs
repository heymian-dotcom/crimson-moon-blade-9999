'use strict'
// Actual depth-one fights. Hit only with class skills and solve seals through strikeSeal.
// React after at least 250 ms per key. The mirror and counter must wait for their real windows.
const {load}=require('../../docs/review-v24-final/evidence/lib.cjs')
const fs=require('fs')
for(let job=0;job<3;job++)for(const seed of [7,33,790,999,2026]){
 const E=load({seed,now:1798430400000}),s=JSON.parse(fs.readFileSync(__dirname+'/../../docs/review-v24-final/evidence/data/natural/'+job+'-2h.json'))
 s.n=16;s.hard=s.raid=false
 const g=new E.Adventure(s),w=g.roads
 g.cancel();w.cross(w.exits.find(e=>e.out===6))
 const f=g.contest,r=g.expedition,types=[]
 let lock=0,last=-1,steps=0
 for(;steps<3300&&g.contest===f&&f.alive;steps++){
  const p=r.seal
  if(p){
   lock++
   if(!types.includes(p.type))types.push(p.type)
   const age=p.limit-p.time
   if(age>=.249&&g.clock-last>=.249&&!(p.type===2&&age%1.6<.7)&&!(p.type===5&&age<1.3)){
    E.strikeSeal(f,p.type===4?p.target:p.keys[p.done])
    last=g.clock
   }
  }else if(!g.stun){
   if(g.chasing!==f.boss)f.attackBoss()
   g.press=true
   if(E.dist(f.boss,g.hero)<g.job.range+.3){
    g.manualAttack()
    if(!g.cds[1]&&g.hp<g.max*.7)g.manualSkill(1)
    if(!g.cds[2])g.manualSkill(2)
    if(!g.cds[3]&&g.rage===100)g.manualSkill(3)
    if(g.divine.active&&!g.divine.left)g.divine.cast()
   }
  }
  g.update(.05)
 }
 console.log(JSON.stringify({job,seed,depth:r.depth,types,cleared:r.passed,misses:r.misses,deaths:f.deaths,dead:!!f.boss.dead,credit:!!r.credit,total:steps/20,seal:lock/20,other:(steps-lock)/20}))
}
