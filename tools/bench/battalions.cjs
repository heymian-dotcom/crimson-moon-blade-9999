'use strict'
// 20 對 24，固定種子的第 36 張野外地圖，齊四位隊友。只發出操作，不修改戰鬥結果。
const {build}=require('./encirclement.cjs')
function clash(job,style,difficulty,defend,seed=825,gear='regular',singleGuard=false){
 const n=35,{E,g}=build(job,n,seed,gear)
 const f=g.social
 f.join(0);f.fill()
 if(defend)f.data.owner=0
 let result,tells=0,parries=0,life=0,hits=new Set(),swings=new Set(),guarded
 const swing=f.swing.bind(f),harm=g.harm.bind(g)
 f.swing=(v,t)=>{swings.add(v);swing(v,t)}
 g.harm=(d,v,...a)=>{if(v?.hunter)hits.add(v);harm(d,v,...a)}
 g.emit=(k,z)=>{if(k==='siegeResult')result=z;if(k==='windup')tells++;if(k==='revive')life++;if(k==='edge'&&z.kind==='破陣 · 滿怒')parries++}
 if(!f.siege(difficulty,defend,true))throw Error('start')
 const w=f.war,step=[]
 for(let i=0;i<5000&&!result;i++){
  const h=g.hero,t=w.squad?.tell
  step[w.stage]??=+(i*.05).toFixed(1)
  if(style==='auto')g.auto=1
  else if(style!=='stand'&&!g.stun){
   if(style==='counter'&&t&&t.left<=(singleGuard ? 0.17 : 0.2)&&t.left>.04&&(!singleGuard||guarded!==t)){
    guarded=t
    if(!g.cds[1])g.manualSkill(1)
    else if(!g.cds[4]){g.joy={x:0,y:-1};g.manualSkill(4);g.joy={x:0,y:0}}
   }
   if(i%4===0){
    const enemy=g.nearest(w.enemies,h,v=>!v.dead&&v.side===-1&&g.land.clear(h,v))
    if(!w.volley&&style==='counter'&&(enemy&&E.dist(enemy,h)<6||E.dist(h,f.waypoint)<8))f.volley(enemy&&E.dist(enemy,h)<5?enemy:null)
    if(style==='mash'&&g.hp/g.max<.68&&!g.cds[1])g.manualSkill(1)
    if(enemy&&E.dist(enemy,h)<=g.job.range||!defend&&w.stage===0&&E.dist(w.gate,h)<=g.job.range){
     if(g.rage>=100&&!g.cds[3])g.manualSkill(3)
     if(!g.cds[2])g.manualSkill(2)
     if(!g.divine.left)g.divine.cast()
     if(!g.cds[0])g.manualSkill(0)
    }
    let p=f.siegeGoal
    if(!defend&&(!w.stage||E.dist(h,f.waypoint)>2.6))p=f.waypoint
    if(p&&E.dist(p,h)>(p.life?g.job.range:1.6))g.tap(p,p.life?p:null)
    else if(p?.life&&!p.dead)g.target=p
   }
  }
  g.update(.05)
 }
 if(!result)throw Error('timeout')
 return {job,n,style,difficulty,defend,seed,gear,time:+result.time.toFixed(1),won:result.won,step,kills:w.kills,personal:w.personal,downs:w.downs,tells,parries,life,swings:swings.size,attackers:hits.size}
}
module.exports={clash}
const singleGuard=process.argv.includes('--single-guard')
if(require.main===module)for(const gear of ['regular','veteran'])for(const defend of [false,true])
 for(const style of singleGuard?['counter']:['stand','auto','mash','counter'])for(const level of [0,1,2])for(let job=0;job<3;job++){
  console.log(JSON.stringify(clash(job,style,level,defend,825,gear,singleGuard)))
 }
