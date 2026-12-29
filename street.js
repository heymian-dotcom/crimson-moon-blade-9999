'use strict'
// A skirmish borrows actual members of the field roster. Only hostile
// fighters are added to the existing target list. Never swap out the map.
// 開紅獎勵表。同一對手兩小時內第一、二、三次擊倒，爆裝機率及金玉各為 100%、50%、20%，其後為 0；
// 對手弱過自己六成半同樣為 0。首領必定神裝，兩成至尊；其餘三成神裝、百分之三至尊，三連斬起加倍，否則是傳說。
const StreetLoot={level:40,share:[1,.5,.2,0],window:7200000,weak:1/.65,divine:.3,supreme:.03,captain:.2}
class StreetBattle{
 constructor(F){
  this.F=F;this.g=F.g;this.red=false;this.battle=null
 }
 get allowed(){
  const {F,g}=this
  return !g.s.raid&&!g.expedition&&!g.contest&&!F.war&&!F.duel&&!g.stun&&!g.wait&&g.s.chosen&&!this.lock
 }
 // 介面用同一個函數顯示「未能開紅」的原因。
 get lock(){return this.g.s.level<StreetLoot.level?'開紅要 Lv.'+StreetLoot.level:''}
 // 記錄在該名對手身上；spoil 欄位可選，舊存檔照讀，舊版本會略過。
 preview(v,claim=false){
  const p=this.F.data.roster[v.id],now=Date.now(),old=p.spoil
  const log=!old||now<old.at||now-old.at>=StreetLoot.window?{at:now,n:0}:old
  const share=StreetLoot.share[Math.min(3,log.n)]
  if(claim){log.n++;p.spoil=log}
  return this.g.atk>BotBrain.budget(this.g)*StreetLoot.weak?0:share
 }
 share(v){return this.preview(v,true)}
 quality(captain,streak){
  const x=rnd(),k=streak>=3?2:1
  return captain?x<StreetLoot.captain?5:4:x<StreetLoot.supreme*k?5:x<(StreetLoot.supreme+StreetLoot.divine)*k?4:3
 }
 get enemies(){return this.F.list.filter(v=>v.street&&v.side<0&&!v.dead)}
 get allies(){return this.F.list.filter(v=>v.street&&v.side>0&&!v.dead)}
 hostile(v){
  return !!v&&v.player&&!v.dead&&!v.invader&&v.guild!==this.F.clan&&v.side!==1&&!this.F.data.team.includes(v.id)
 }
 near(){
  return this.g.nearest(this.F.list,this.g.hero,v=>this.hostile(v)&&dist(v,this.g.hero)<10)
 }
 arm(){
  if(!this.allowed||this.battle)return false
  this.g.cancel();this.red=true;return true
 }
 say(text){
  this.F.log(text,false)
  this.g.emit('streetNews',text)
 }
 // Each opponent carries a particular piece. A streak can improve its
 // grade and power but never changes the advertised slot or skill.
 spoils(v){
  const {g}=this
  const seed=Math.floor(v.id/3)+v.guild*2+g.region+(g.s.company.roster[v.id].defeats||0)
  return {job:g.s.job,set:g.region,slot:seed%6,sigil:(v.id+v.job+v.guild)%6,mod:v.id%6}
 }
 tag(v,side,role=''){
  const {F,g}=this
  if(v.dead||v.street||side<0&&!this.hostile(v))return false
  v.street={side:v.side,role,oldMax:v.max}
  if(side<0)v.street.gear=this.spoils(v)
  v.side=side;v.outpost=null;v.stopped=0;v.poison=0;v.flash=0
  v.path=[];v.destination=v.goal=null;v.attack=.62;v.cast=1.2+(v.id%4)*.47
  v.max=v.life=Math.round(BotBrain.budget(g)*(side>0?148000:role==='首領'?329000:148000+12500*(v.id%6)))
  if(side<0&&!g.mobs.includes(v))g.mobs.push(v)
  return true
 }
 engage(v){
  const {F,g}=this
  if(!this.red||!this.allowed||!this.hostile(v)||dist(g.hero,v)>12)return false
  let b=this.battle
  if(!b){
   b=this.battle={elapsed:0,anchor:posePoint(g.hero),target:null,orders:0,kills:0,helps:0,downs:0,best:0,streak:0,last:-30,
    called:false,rival:v.guild,waves:[],answered:new Set(),captain:false,drops:[],lost:null,retreat:0,away:0}
   for(const mate of F.list)if(!mate.dead&&mate.side===1)this.tag(mate,1,'隊')
   g.resetEdge()
  }
  if(!v.street){
   if(this.enemies.length>=9){this.say('先解決追兵，再向其他人宣戰');return false}
   this.tag(v,-1,'仇')
  }
  b.target=v;b.retreat=0
  g.tap(v,v);g.face=v.x>g.hero.x?1:-1
  if(!b.answered.has(v.guild)){
   b.answered.add(v.guild)
   const n=this.dispatch(-1,v.guild,b.answered.size===1?3:2,1.65)
   this.say(v.name+' 呼援！'+guildTag(g.s,v.guild)+(n?' 派出 '+n+' 人':' 暫時無援兵'))
   g.emit('streetCall',v)
  }
  return true
 }
 // Allies and revenge parties approach in staggered groups. Pull distant
 // members up a walkable road, but never teleport a local bystander away.
 dispatch(side,guild,max,delay,role='援'){
  const {g,F,battle:b}=this
  const available=F.list.filter(v=>!v.street&&!v.dead&&!v.side&&!v.invader&&!v.outpost&&
   !b.waves.some(o=>o.v===v)&&(guild<0?b.rival!==v.guild&&!b.answered.has(v.guild):v.guild===guild))
  available.sort((a,c)=>dist(a,g.hero)-dist(c,g.hero))
  const jobs=[0,1,2,0]
  let n=0
  while(n<max&&available.length){
   const idx=available.findIndex(v=>v.job===jobs[n])
   const v=available.splice(Math.max(0,idx),1)[0]
   b.waves.push({v,side,role,at:b.elapsed+delay+n*.57})
   n++
  }
  return n
 }
 rally(){
  const b=this.battle
  if(!b||b.called||b.retreat)return false
  const n=this.dispatch(1,this.F.clan,this.F.clan<0?2:4,.64)
  if(!n){this.say('附近同伴都已參戰');return false}
  b.called=true;this.g.emit('streetCall',this.g.hero)
  this.say((this.F.clan<0?'散人義軍':guildTag(this.g.s,this.F.clan))+' · '+n+' 人趕嚟支援')
  return true
 }
 arrive(o){
  const {g,F}=this,{v,side,role}=o
  if(v.street||v.outpost||v.dead||!this.tag(v,side,role))return
  if(dist(v,g.hero)>8){
   const road=g.land.path(g.hero,v)
   const pos=road.find(a=>dist(a,g.hero)>=5.1)
   if(pos)Object.assign(v,pos)
  }
  g.emit('streetArrival',v)
  if(role==='首領')this.say(v.name+' 領軍復仇 · 有掉落必定神裝或以上，兩成機會至尊')
 }
 focus(){
  const b=this.battle,a=this.enemies
  return b?.target&&!b.target.dead?b.target:this.g.nearest(a,this.g.hero)
 }
 switchTarget(){
  const enemies=this.enemies
  if(!enemies.length){this.say('敵方援兵趕緊過嚟');return}
  this.engage(enemies[(enemies.indexOf(this.g.target)+1)%enemies.length])
 }
 withdraw(){
  const b=this.battle
  if(!b){this.clear();return}
  if(b.retreat)return
  b.retreat=4;b.orders=2;this.g.cancel()
  this.say('撤退 · 撐住 4 秒，出手追斬會取消撤退')
 }
 tick(dt){
  const {g,battle:b}=this
  if(this.red&&g.auto)g.cancel()
  if(!b)return
  b.elapsed+=dt
  if(b.retreat>0&&(b.retreat-=dt)<=0)return this.end('退戰')
  const due=b.waves.filter(o=>o.at<=b.elapsed)
  b.waves=b.waves.filter(o=>o.at>b.elapsed)
  for(const o of due)this.arrive(o)
  if(!this.enemies.length&&!b.waves.some(o=>o.side<0))return this.end(b.retreat?'退戰':'清場')
  const far=!this.enemies.some(v=>dist(v,g.hero)<12)
  b.away=far?b.away+dt:0
  if(b.elapsed>=75||b.away>=5)this.end('脫戰')
 }
 act(v,dt){
  const b=this.battle
  if(!b||!v.street||v.dead)return
  const {g,F}=this,ally=v.side===1,captain=v.street.role==='首領'
  const friends=ally?[g.hero,...this.allies]:this.enemies
  const foes=ally?this.enemies:[g.hero,...this.allies]
  if(v.job===2&&v.cast<=0){
   const weak=friends.filter(o=>dist(o,v)<5&&g.land.clear(o,v)&&(o===g.hero?g.hp/g.max:o.life/o.max)<.78)
    .sort((a,c)=>(a===g.hero?g.hp/g.max:a.life/a.max)-(c===g.hero?g.hp/g.max:c.life/c.max))[0]
   if(weak){
    if(weak===g.hero)g.hp=Math.min(g.max,g.hp+.12*g.max)
    else weak.life=Math.min(weak.max,weak.life+weak.max*.17)
    v.cast=6.5;g.emit('streetHeal',weak);return
   }
  }
  if(ally&&b.orders===2&&dist(v,g.hero)>2.4){
   F.walk(v,g.hero,1.55,dt,4.7);return
  }
  let mark=BotBrain.foe(g,foes,v)
  if(!mark)return
  if(ally&&b.orders===1)mark=this.focus()||mark
  if(!ally&&(captain||v.street.role==='仇')&&dist(v,g.hero)<7)mark=g.hero
  const tell=v.street.tell
  if(tell){
   if((tell.left-=dt)>0)return
   v.street.tell=null;v.attack=1.27;v.cast=captain?2.52:3.6
   if(!v.job)Object.assign(v,tell.lanes[0].b)
   g.emit('rivalArt',tell)
   for(const foe of foes){
    if(!this.battle||foe.dead)continue
    if(tell.lanes.some(l=>pathDistance(foe,l.a,l.b)<=l.r))this.deal(v,foe,(captain?2.9:2.05)*2.4)
   }
   return
  }
  if(!F.walk(v,mark,v.job?3.6:1.66,dt,captain?4.4:v.job?3.3:3.85))return
  if(!ally&&v.cast<=0&&!this.enemies.some(a=>a.street.tell)){
   const a=posePoint(v),p=posePoint(mark),lanes=[]
   if(v.job)lanes.push({a:p,b:p,r:v.job===1?1.8:2.1})
   else lanes.push({a,b:p,r:1.05})
   v.street.tell={job:v.job,left:1.1,total:1.1,lanes}
   v.moving=false;g.emit('windup',v.street.tell);return
  }
  if(v.attack>0)return
  F.swing(v,mark);this.deal(v,mark,captain?1.42:1)
 }
 drink(){
  const {g,battle:b}=this
  if(!b||b.drank||g.stun||g.hp>=g.max)return false
  b.drank=true;g.hp=Math.min(g.max,g.hp+.3*g.max);g.emit('heal');return true
 }
 deal(v,target,mult){
  const g=this.g
  if(target===g.hero){g.harm(13750*BotBrain.budget(g)*(v.job===2?.046:.069)*mult*1.27/BotBrain.ratio(g.max/(13750*BotBrain.budget(g))),v);return}
  const d=Math.round(BotBrain.budget(g)*mult*(v.side>0?8900*this.F.bonus:14000))
  if(target.side<0)g.hit(target,d,false,false,true)
  else{
   target.life-=d;target.flash=.11
   if(target.life<=0)this.down(target,false)
  }
 }
 down(v,personal){
  const {F,g,battle:b}=this
  if(!v.street||v.dead||!b)return
  v.life=0;v.dead=24;v.street.tell=null;v.moving=false
  g.emit('peerDown',v)
  if(g.target===v)g.target=null
  if(g.chasing===v)g.cancelNav()
  if(v.side===1){b.downs++;return}
  const d=F.data,s=g.s,captain=v.street.role==='首領'
  const record=d.street??={kills:0,clears:0,best:0}
  if(personal){
   if(typeof Realm!=='undefined')Realm.crime(g,v,false)
   record.kills++;d.pk++;b.kills++
   b.streak=g.clock-b.last<=7?b.streak+1:1;b.last=g.clock
   b.best=Math.max(b.best,b.streak);record.best=Math.max(record.best,b.best)
   if(b.streak>=2){
    g.cds[4]=0;g.rage=Math.min(100,g.rage+20)
    g.emit('edge',{target:v,kind:b.streak+' 連斬',strong:true})
   }
   const lost=d.loot.findIndex(x=>x.job===s.job&&x.id===v.id)
   if(lost>=0)F.reclaim(lost,true)
   b.drops.push(...F.recoverClaim(v,v.street.gear.slot),...F.recoverParcel(v))
  }else b.helps++
  if(F.clan>=0)d.marks[F.clan]+=personal?6:2
  const rank=Math.max(g.tier,Math.min(51,Math.floor(s.level/3)))+(captain?10:4+Math.min(4,b.streak)),share=this.share(v),grade=this.quality(captain,b.streak)
  const item=rnd()<share?{...v.street.gear,rank,grade,power:Math.round((rank*8+32)*(captain?1.65:grade===5?1.52:grade===4?1.32:1.15))}:null
  d.roster[v.id].defeats=(d.roster[v.id].defeats||0)+1
  g.pickups.push({x:v.x,y:v.y,age:0,g:item,gold:Math.round((captain?1600:400)*share),jade:Math.round((captain?18:4)*share),xp:40,pk:true,name:item?itemLabel(item):'金幣'})
  if(item){b.drops.push(item);this.say(v.name+' 爆出 '+Qual[grade]+' · '+gearTitle(item))}
  else this.say(v.name+(share?' 身上冇帶裝備':' 強弱懸殊或已達兩小時掉落上限'))
  if(!b.captain&&b.kills+b.helps>=2){
   b.captain=true
   if(this.dispatch(-1,b.rival,1,1.62,'首領'))this.say('復仇令 · '+guildTag(s,b.rival)+' 首領出動！')
  }
 }
 fell(v){
  const b=this.battle
  if(b&&v?.street&&v.side<0){
   const F=this.F
   if(typeof Realm!=='undefined')Realm.crime(this.g,v,true)
   b.lost=F.loseTo(v);F.data.loss++;F.data.roster[v.id].pk++
   b.killer=v.name
  }
  if(b)this.end('戰敗')
  else this.clear()
 }
 end(reason){
  const b=this.battle
  if(!b)return
  const {g,F}=this
  if(reason==='清場'){
   const d=F.data.street??={kills:0,clears:0,best:0}
   d.clears++
  }
  this.clear(reason==='清場')
  if(b.pending&&reason!=='轉戰爭王')g.wait=1.55
  const note=reason+' · '+b.kills+' 斬 '+b.helps+' 助攻 · 爆裝 '+b.drops.length+' 件'
  F.log(note,false)
  g.emit('streetEnd',{note,reason,b})
 }
 clear(keep=false){
  const {g,F}=this
  this.red=keep
  if(!this.battle)return
  if(g.target?.street)g.target=null
  if(g.chasing?.street)g.cancelNav()
  g.mobs=g.mobs.filter(m=>!m.street)
  for(const v of F.list)if(v.street){
   v.max=v.life=v.street.oldMax;v.side=v.street.side;v.poison=v.stopped=v.flash=0
   delete v.street
   v.goal=v.destination=null;v.path=[];v.think=0
  }
  g.resetEdge()
  this.battle=null
 }
}
