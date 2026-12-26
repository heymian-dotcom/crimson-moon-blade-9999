'use strict'
// A war call borrows actual members of this map's Fellowship. These visitors
// never occupy a party slot and cannot end up in the player's saved team.
function availableBanners(f){
 const enemies=new Set(f.world.plan.slots.map(s=>s.guild))
 return [0,1,2].filter(n=>!enemies.has(n))
}
function rallyPool(f,guild=f.F.clan){
 const {g,F}=f
 const candidates=F.list.filter(v=>!v.side&&!v.invader&&!v.dead&&!v.outpost&&v.guild===guild)
 candidates.sort((a,b)=>dist(g.hero,a)-dist(g.hero,b)||b.lv-a.lv)
 const result=[]
 const rank=Math.min(4,Math.floor((F.data.marks[guild]||0)/100))
 for(let job of [0,1,2,0].slice(0,rank>=2?4:3)){
  const v=candidates.find(v=>v.job===job&&!result.includes(v))||candidates.find(v=>!result.includes(v))
  if(v)result.push(v)
 }
 return result
}
function signalGuild(f,guild=f.F.clan){
 const {F,g}=f
 if(!g.contest||f!==g.contest||f.rallied||g.stun||guild<0)return false
 if(F.clan<0){
  if(!availableBanners(f).includes(guild))return false
 }else if(guild!==F.clan)return false
 const people=rallyPool(f,guild)
 if(!people.length){f.log('同門都已經喺隊內或復活緊');return false}
 if(F.clan<0){
  F.data.guild=guild
  F.log('加入 '+guildTag(g.s,guild)+' · 發出行會令',false)
 }
 f.rallied=true;f.calledAt=f.time;f.callPoint=posePoint(g.hero)
 f.onWay=people.map((v,i)=>({v,due:f.time+.78+i*.69,angle:[2.84,-.71,1.97,.42][i]}))
 f.record.calls=(f.record.calls||0)+1
 f.order=f.pk?'clear':f.holdFire?'guard':'boss'
 f.log(guildTag(g.s,guild)+' 接令 · '+people.length+' 位同門趕緊嚟')
 g.emit('guildSignal',f)
 saveLord(f)
 return true
}
function tickGuildCall(f){
 const {g,F}=f
 while(f.onWay.length&&f.onWay[0].due<=f.time){
  const {v,angle}=f.onWay.shift()
  if(v.invader||v.side||v.dead||v.guild!==F.clan)continue
  const from=fieldExit(g.land,f.callPoint,angle,5.45)
  v.priorDuty={max:v.max,life:v.life,origin:v.origin}
  if(dist(v,g.hero)>7||g.s.raid)Object.assign(v,from)
  const hp=Math.round((v.job===0?185000:142000)*f.force*F.bonus)
  Object.assign(v,{reinforcement:true,side:1,life:hp,max:hp,attack:.08,cast:.72,think:0,seek:0,
   path:[],goal:null,evade:null,evadeUntil:0,stopped:0,attacking:0,poison:0,raidHunter:false,called:f.time})
  f.reinforcements.push(v);f.allies.push(v)
  f.say(v,['兄弟，頂住！','我嚟封路！','我幫你補血！'][v.job],1.8)
  f.log(v.name+' 到場 · '+(v.job===0?'戰士突進':v.job===1?'法師遠攻':'道士支援'))
  g.emit('guildArrived',v)
 }
}
function dismissGuild(f){
 f.onWay=[]
 for(const v of f.reinforcements){
  Object.assign(v,v.priorDuty,{reinforcement:false,side:0,path:[],goal:null,stopped:0,evade:null,
   destination:null,poison:0,attack:.6,cast:2,think:0,talkUntil:0,dead:v.dead?8:0,flash:0})
  delete v.priorDuty
 }
 f.allies=f.allies.filter(v=>!f.reinforcements.includes(v))
}
function rallyTarget(f){
 const {g,F}=f
 if(!f.pk||f.order!=='clear'||g.stun)return null
 const focus=g.target?.invader&&!g.target.dead?g.target:null
 return focus||f.carrier()||F.list[f.winner]||f.labels.find(v=>!v.dead&&!v.fled)
}
function guildOrder(f,order){
 const {g}=f
 if(g.stun||g.contest!==f)return
 if(order==='clear'){
  if(!f.pk)f.togglePK()
  f.order='clear'
  const next=rallyTarget(f)
  if(next)f.pickRival(next)
  f.log(next?'全隊集火 '+next.name:'清場戒備 · 敵會到場先出手')
 }else if(order==='guard'){
  f.order='guard'
  if(g.chasing?.invader){g.cancelNav();g.target=null;f.pursue=null}
  f.log('護主 · 同門留喺你身邊')
 }else{
  f.order='boss'
  if(f.alive)f.attackBoss()
  else f.pickupTarget()
  f.log(f.alive?'全隊集火 '+f.boss.name:'同門護送 · 快執神裝')
 }
}
function guildAllyStep(f,v,dt){
 const {F,g,boss:m}=f,h=g.hero
 const backup=!!v.reinforcement
 if(v.job===2&&v.cast<=0&&!g.stun&&g.hp<g.max*(f.order==='guard'?.88:.65)&&dist(h,v)<6){
  const boosted=f.order==='guard'
  g.hp=Math.min(g.max,g.hp+g.max*(boosted?.16:.10))
  v.cast=boosted?6:10;g.emit('heal')
  if(backup)f.say(v,'回春符！',.95)
 }
 if(v.evade&&v.evadeUntil>f.time){
  F.walk(v,v.evade,.3,dt,4.8);return
 }
 if(g.stun||f.order==='guard'||dist(v,h)>9){
  const defend=f.pk&&f.order==='guard'&&!g.stun&&g.clock<=g.manualUntil?g.nearest(f.fighters,h,q=>q.aggro>0&&dist(q,h)<3.2):null
  if(defend&&F.walk(v,defend,v.job?3.25:1.72,dt,4)&&v.attack<=0){
   F.swing(v,defend);g.hit(defend,Math.round(6200*g.atk*F.bonus),false,false,v)
  }else if(!defend)F.walk(v,h,1.8,dt,4.65)
  return
 }
 const enemy=rallyTarget(f)
 const target=enemy||m
 if(target.dead||(!backup&&F.data.order===2&&dist(h,target)>4)||target.invader&&g.clock>g.manualUntil){
  F.walk(v,h,1.7,dt,5);return
 }
 if(!F.walk(v,target,v.job?3.38:1.75,dt,backup?4.9:4.55)||v.attack>0)return
 F.swing(v,target)
 const special=backup&&v.job!==2&&v.cast<=0
 const power=(backup?[7350,6720,4760][v.job]:3950)*(target.invader?1.38:1)
 if(special){
  v.cast=4.8;g.emit('fieldCast',{v,target})
  if(v.job===0&&target.invader)target.stopped=.62
  if(v.job===1&&target.invader){
   for(let p of f.fighters)if(p!==target&&dist(p,target)<2.2&&g.land.clear(v,p)){
    g.hit(p,Math.round(5400*g.atk*F.bonus),false,false,v)
   }
  }
 }
 g.hit(target,Math.round(power*g.atk*F.bonus*(special?1.7:1)),false,false,v)
}
