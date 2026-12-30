'use strict'
// A king exists in map coordinates, even before anybody engages it. The field,
// nearby monsters, combat clock and Fellowship are shared for the entire hunt.
const fieldRegions=['dragon','wolf','serpent','phoenix','fox','emperor']
const fieldTokens=['焰爪','霜痕','潮印','火羽','狐火','雷刃']
const fieldRole=['破陣','獵手','奪寶','伏擊']
function fieldStats(s){
 return s.fieldKings??={kills:0,stolen:0,looted:0,pk:0,wins:{},record:[]}
}
function stockRoamer(g){
 if(g.expedition)return
 if(g.contest||g.social?.war||g.social?.duel)return
 const gate=g.kingReady
 if(g.s.raid&&!gate||g.leader?.throne){clearScouts(g);g.roamer=null;g.lordWatch=null;return}
 const world=lordSample(g,g.s.n,lordNow(g),gate)
 g.lordWatch={gate,poll:gate?2:.22,wave:world.wave,state:world}
 if(world.gone){if(g.roamer)clearScouts(g);g.roamer=null;return}
 if(g.roamer&&(g.roamer.gate!==gate||g.roamer.seed!==g.land.seed||g.roamer.world.wave!==world.wave)){
  clearScouts(g);g.roamer=null
 }
 if(!g.roamer)locateRoamer(g,gate)
 if(g.campKing)g.roamer.scouted=true
 g.campKing=null
 const m=g.roamer
 m.world=world;m.synced=g.clock;m.max=kingHealth(g,gate);m.life=Math.max(1,Math.round(m.max*world.hp))
 if(!gate)placeScouts(g,m,world)
}
function locateRoamer(g,gate){
 const L=g.land,region=g.region,id=KingIds[region],r=rng(19067+L.seed*41)
 let anchor=posePoint(L.gate)
 const spots=lordBook(g).spots??={}
 const parked=spots[g.s.n]
 if(!gate&&parked?.seed===L.seed&&L.pass(parked.x,parked.y)){
  anchor=posePoint(parked)
 }else if(!gate){
  // Choose a clearing in the existing navigable terrain. No walls are cut,
  // and neither the wild bounty nor the quest leader has to be displaced.
  let best=-Infinity
  for(let p of L.free){
   const d=dist(p,L.start)
   if(d<8||d>32||dist(p,L.gate)<10||g.wild&&dist(p,g.wild)<10)continue
   let room=0
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    if(L.clear(p,radialPoint(p,a,2.5)))room+=1.5
    if(L.clear(p,radialPoint(p,a,4.1)))room+=.65
   }
   const edge=Math.max(0,12-p.x,12+p.x-L.w,8-p.y,8+p.y-L.h)
   const extras=g.mobs.filter(m=>dist(p,m)<4.55).length
   const score=room+r()*1.25-Math.abs(d-18)*.14-(g.nodes.some(o=>dist(p,o)<4.35)?7:0)
    -Math.abs(extras-2)*1.65-edge*1.55
   if(score>best){anchor=posePoint(p);best=score}
  }
  spots[g.s.n]={...anchor,seed:L.seed}
 }
 g.roamer={...anchor,gate,seed:L.seed,origin:anchor,id,uid:900+id,name:Kings[id],face:-1,pose:-1,boss:true,
  life:1,max:1,elite:2,overlord:true,dormant:true,phase:r()*6}
}
function patrolFieldKing(g,dt){
 const m=g.roamer
 if(!m||g.contest||g.social.war||g.social.duel)return
 const d=dist(m,g.hero),look=d<4.85&&g.land.clear(m,g.hero)
 const busy=watchSkirmish(g,m,dt)
 if(look){
  encounter(g.s,m)
  m.moving=false;if(!busy)m.face=g.hero.x>=m.x?1:-1
  if(!g.auto&&!m.watching){
   g.emit('lordNear',m)
   m.watching=true
  }
  return
 }
 if(d>6){
  m.watching=false
  if(!g.goTo)m.scouted=false
 }
 if(m.gate||busy||d>18)return
 m.pose=-1;m.air=0
 m.phase+=dt*.46
 const a=m.phase,b=m.origin
 const p=point(b.x+Math.cos(a)*1.46,b.y+Math.sin(2*a)*.94)
 m.moving=g.land.clear(m,p)&&g.move(m,p.x-m.x,p.y-m.y,dt*.94)
}
// A manual strike can start the hunt just like tapping the monster. Passive
// pets, movement, an auto route and an unrelated nearby target do not.
function tryFieldStrike(g,skill,aim){
 const m=g.roamer
 if(!m||g.social.street?.battle||g.auto||g.hunting||g.stun||g.wait||g.social.war||g.social.duel)return false
 if(g.cds[skill]||![0,2,3].includes(skill)||skill===3&&g.rage<100)return false
 if(skill===2&&g.s.job===2)return false
 const range=skill===0?g.job.range:skill===2?g.s.job?5.6:cleaveReach(g.artLevel(2)):skillRange(g.s.job,g.artLevel(3))
 if(dist(m,g.hero)>range||!g.land.clear(m,g.hero))return false
 const victim=g.aim()
 if(aim?dist(aim,m)>1.27:victim&&(victim===g.target||dist(g.hero,victim)<dist(g.hero,m)))return false
 return FieldHunt.start(g,false)
}
// Footing is used by players, spell targets and loot. Prefer a clear ray,
// shorten near walls, and keep the true fractional position when possible.
function fieldFoot(L,src,angle,length){
 let out=posePoint(src)
 for(let d=.18;d<length+.18;d+=.18){
  const p=radialPoint(src,angle,Math.min(length,d))
  if(!L.pass(p.x,p.y)||!L.clear(out,p))break
  out=p
 }
 return out
}
function fieldExit(L,src,angle,length){
 let best=posePoint(src),score=-1
 for(let i=0;i<16;i++){
  const offset=i*Math.PI/8,c=fieldFoot(L,src,angle+offset,length)
  const value=dist(c,src)*(.87+.13*Math.cos(offset))
  if(value>score){score=value;best=c}
 }
 return best
}
function walkToRoamer(g){
 const m=g.roamer
 if(!m||g.contest||g.social.war||g.social.duel||g.wait||g.stun)return false
 // Stop to one side so the player still sees the king and can walk past.
 // Ordinary pathfinding, monsters, quests and ground pickups stay active.
 m.scouted=true
 g.tap(fieldExit(g.land,m.origin,-.46,2.45))
 return true
}
class FieldHunt{
 static start(g,warp=true,strike=!warp){
  if(g.contest||g.social.war||g.social.duel||g.wait||g.stun||!g.s.chosen)return false
  stockRoamer(g)
  if(!g.roamer)return false
  const red=g.social.street?.red&&!warp,pending=g.social.street?.battle?.pending
  if(g.social.street?.battle)g.social.street.end('轉戰爭王')
  g.social.street?.clear()
  if(!g.roads?.transit&&!g.roads?.active)g.resetEdge()
  g.contest=new FieldHunt(g,warp,strike)
  if(pending)g.contest.pendingQuest=true
  if(red)g.contest.togglePK()
  g.emit('huntBegins',g.contest)
  return true
 }
 constructor(g,warp,strike=!warp){
  const F=g.social,L=g.land,t=g.roamer
  this.g=g;this.F=F;this.expedition=g.expedition;this.gate=t.gate;this.region=g.region;this.map=g.title;this.anchor=posePoint(t)
  this.rule=bossNeed(kingMap(g.region),g.s.raid,g.s.hard)
  this.pk=false;this.pkUntil=0;this.guardAt=-10;this.kills=0;this.deaths=0
  this.time=0;this.mode='fight';this.timeline=[];this.rivals=[];this.taken=[];this.escaped=[];this.drops=[]
  this.personal=0;this.lastAttack=-10;this.serial=0;this.parries=0
  this.pursue=null;this.lootTime=0;this.seek=null;this.expire=165
  this.record=fieldStats(g.s)
  this.world=t.world;this.force=kingForce(g)
  if(g.roads?.onFoot&&!g.auto){
   this.event=g.expedition?'out-'+g.expedition.id+'-'+(++g.roads.d.id):'lord-'+g.s.n+'-'+(t.gate?'gate-'+g.gateRank+'-'+(F.data.gateAttempts||0):this.world.wave)
  }
  if(t.gate)F.data.gateAttempts=(F.data.gateAttempts||0)+1
  this.parade=this.world.upcoming.slice()
  this.reinforcements=[];this.onWay=[];this.rallied=this.world.rallied;this.order='boss'
  this.holdFire=!warp&&!strike
  this.replies={}
  this.calledAt=-100;this.callPoint=null
  const hp=t.max,w=this.world
  this.personal=Math.round(hp*w.personal)
  this.boss=Object.assign(g.spawn(posePoint(t),2),{id:t.id,name:t.name,life:t.life,max:hp,overlord:true,
   face:t.face,pose:-1,air:0,ours:Math.round(w.ours*hp),shares:{},alert:999})
  encounter(g.s,this.boss)
  if(!g.roads?.transit&&!g.roads?.active){g.cancel();g.manualUntil=-1}
  g.target=null;g.roamer=null
  if(warp){
   Object.assign(g.hero,fieldExit(L,t,Math.PI*.178,3.27))
   g.invul=Math.max(.9,g.invul)
   if(g.beast)Object.assign(g.beast,g.hero,{path:[]})
  }
  this.allies=F.list.filter(v=>v.side===1)
  for(let v of this.allies){
   Object.assign(v,fieldExit(L,g.hero,1.1+v.id*.82,1.6),{path:[],goal:null,think:0})
  }
  for(const slot of w.slots)if(slot.here&&!slot.dead)this.arrive(slot,true)
  clearScouts(g)
  this.skills=this.expedition?new OutlandArts(this):new FieldArts(this)
  g.target=this.boss
  if(strike)this.attackBoss()
  this.log(w.active?guildTag(g.s,w.leader)+' 已經開打 · '+t.name+' 餘 '+w.pct+'%':t.name+' 現身 · '+g.title)
 }
 get canAuto(){return !(this.gate&&this.g.needsSeal)&&!this.expedition&&!this.pk&&canSweep(this.g.kit,this.rule)}
 get standing(){return !this.g.stun||this.allies.some(v=>!v.dead)}
 get factions(){
  const groups=new Map()
  for(const slot of this.world.slots)if(slot.dead){
   let team=groups.get(slot.guild)
   if(!team)groups.set(slot.guild,team={guild:slot.guild,damage:0,count:0,members:[],captain:null})
   team.damage+=Math.round(slot.dealt*this.boss.max)
   team.members.push(this.F.list[slot.id])
  }
  for(let v of this.rivals){
   let party=groups.get(v.guild)
   if(!party)groups.set(v.guild,party={guild:v.guild,damage:0,count:0,members:[],captain:null})
   party.damage+=this.score(v);party.members.push(v)
   if(v.dead||v.fled)continue
   party.count++
   if(!party.captain||this.score(v)>this.score(party.captain))party.captain=v
  }
  return [...groups.values()].sort((a,b)=>Number(!a.count)-Number(!b.count)||b.damage-a.damage||b.count-a.count)
 }
 get winner(){
  const top=this.factions[0],damage=this.standing&&this.personal?this.boss.ours:0
  return top?.captain&&top.damage>damage?top.captain.id:-1
 }
 get guide(){return this.pursue||this.seek||(!this.boss.dead?this.boss:this.nearestDrop()||this.carrier())}
 get fighters(){return this.rivals.filter(v=>v.invader&&!v.dead&&!v.fled)}
 get alive(){return !this.boss.dead}
 get labels(){return this.rivals.slice().sort((a,b)=>this.score(b)-this.score(a))}
 score(v){return this.boss.shares[v.id]||0}
 get carriers(){return this.fighters.filter(v=>v.pack.length).sort((a,b)=>b.pack.length-a.pack.length||(a.escapeIn??Infinity)-(b.escapeIn??Infinity))}
 carrier(){return this.carriers[0]}
 log(text){
  this.timeline.unshift(text)
  if(this.timeline.length>32)this.timeline.pop()
  this.g.emit('fieldNews',text)
 }
 arrive(slot=this.parade[0],present=false){
  if(!slot)return null
  this.parade=this.parade.filter(q=>q!==slot)
  const {F,g,boss:m}=this,i=slot.role,v=F.list[slot.id]
  if(!v||v.side||v.invader||v.guild===F.clan||v.dead)return null
  const hp=Math.round((182000+i*7500)*this.force)
  v.beforeHunt={max:v.max,life:v.life,origin:v.origin}
  const onMap=!!v.outpost
  if(!onMap&&(dist(v,g.hero)>8.2||g.s.raid)){
   Object.assign(v,fieldExit(g.land,m,slot.angle,present?(v.job?3:1.48):6.3))
  }
  Object.assign(v,{life:Math.max(1,Math.round(hp*slot.life)),max:hp,invader:true,seat:slot.index,
   strikePower:((g.tier>=32||g.roads?.onFoot)&&!this.expedition&&!this.gate ? .24 : 1)*m.max*slot.power/this.world.plan.weight*(this.expedition ? .49 : 1),
   outpost:null,jobIndex:i,pack:[],path:[],goal:null,stolen:0,think:0,seek:0,attack:.24,
   cast:1.5+rnd(),stopped:0,hold:0,taking:null,poison:0,fled:false,turn:0,aggro:0,
   escape:null,flash:0,evade:null,interrupt:0,opponent:null,raidHunter:false})
  m.shares[v.id]=Math.round(slot.dealt*m.max)
  this.rivals.push(v)
  if(this.pk)this.arm(v)
  if(!present){
   this.log(guildTag(g.s,v.guild)+' · '+v.name+' 趕到搶王')
   this.say(v,['隻王我哋嘅！','睇下邊會快！','神裝留畀我！','趁佢殘血！'][i])
  }
  return v
 }
 say(v,label,duration=1.55){
  v.speech=label;v.talkUntil=this.g.clock+duration
 }
 arm(v){
  v.side=-1
  if(!this.g.mobs.includes(v))this.g.mobs.push(v)
 }
 peace(){
  const g=this.g
  this.pk=false;this.pkUntil=0;this.pursue=null;this.order='boss'
  g.mobs=g.mobs.filter(m=>!m.invader)
  if(g.target?.invader)g.target=null
  if(g.chasing?.invader)g.cancelNav()
  for(let v of this.rivals){
   v.side=0;v.aggro=0;v.aggroUnit=null;v.poison=0;v.attack=Math.max(.4,v.attack)
  }
 }
 togglePK(){
  const g=this.g
  if(g.stun)return
  if(this.pk){
   if(this.pkUntil>g.clock){this.log('交戰中 · 脫戰 4 秒可停手');return}
   this.peace();this.log('和平 · 已停止攻擊其他玩家')
   return
  }
  g.cancel();this.pk=true;this.order='clear'
  for(let v of this.fighters)this.arm(v)
  this.log('已開 PK · 畀對手擊敗會跌一件裝')
  this.pickRival(this.watching?.invader&&!this.watching.dead?this.watching:this.carrier()||this.F.list[this.winner])
 }
 pickRival(v){
  const g=this.g
  if(!this.pk){this.log('撳「開 PK」先可以打對手');return false}
  // When the button reads "截寶", cycle between actual couriers. Tapping
  // an individual on the map still overrides the shortcut.
  const carriers=this.carriers
  const options=!v&&carriers.length?carriers:this.fighters.sort((a,b)=>this.score(b)-this.score(a)||dist(a,g.hero)-dist(b,g.hero))
  if(!options.length){this.log('等對手入場，見紅名就可以出手');return false}
  const pick=v||options[(options.indexOf(g.target)+1)%options.length]
  if(!options.includes(pick))return false
  this.order='clear';this.seek=this.watching=null;this.pursue=pick;g.tap(pick,pick)
  return true
 }
 attackBoss(){
  if(!this.alive){
   this.seek=this.pursue=null;this.g.tap(this.boss)
   this.log('返回跌裝位置');return
  }
  this.order='boss';this.seek=this.pursue=null;this.g.tap(this.boss,this.boss)
 }
 pickupTarget(o=this.nearestDrop()){
  const g=this.g
  if(!o||o.claimed)return false
  g.cancel();g.target=null;this.pursue=null;this.seek=o;this.grabUntil=this.time+3;g.route(o)
  return true
 }
 nearestDrop(who=this.g.hero){
  let best=null,score=-Infinity
  const hero=who===this.g.hero
  for(const o of this.drops){
   if(o.claimed||o.lock>0&&o.owner!==(hero?-1:who.id)&&(hero||o.guild!==who.guild))continue
   if(!hero&&this.rivals.some(v=>v!==who&&!v.dead&&v.taking===o))continue
   const merit=(o.g.grade-4)*1.08-dist(who,o)+(hero&&o.returned?1.5:0)
   if(merit>score){score=merit;best=o}
  }
  return best
 }
 hit(m,d,crit,ally){
  const {g,boss:b}=this
  if(m.dead||m.fled||g.stun)return
  if(m===b){
   if(this.holdFire){
    if(!g.auto&&g.clock>g.manualUntil)return
    this.holdFire=false
   }
   if(!this.canAuto&&(g.auto||g.clock>g.manualUntil)){
    if(!ally&&g.clock>g.bossReminder){g.bossReminder=g.clock+2;g.emit('fieldNews','撳普攻或技能 · 手動破盾')}
    return
   }
   if(b.poison>0)d=Math.round(d*1.22)
   if(this.skills.breakTime>0)d=Math.round(d*1.45)
   d=this.expedition?sealDamage(this,d):Math.min(m.life,d)
   if(!d)return
   if(!ally){this.personal+=d;this.lastAttack=this.time}
   this.F.record(b,d)
  }else{
   if(!m.invader||!this.pk||m.side!==-1)return
   d=Math.min(m.life,Math.round(d*(m.poison>0?1.25:1)))
   const alert=m.aggro<=0
   m.aggro=4;m.hold=0;m.interrupt=.45
   m.aggroUnit=ally?.side===1?ally:g.hero
   if(alert&&d<m.life&&this.alive)this.cover(m)
   this.pkUntil=g.clock+4
  }
  m.life-=d;m.flash=.12
  if(!ally){
   const guard=this.expedition?.sentry
   if(!(guard&&!guard.dead&&this.expedition.id%3===2))g.hp=Math.min(g.max,g.hp+d*g.vamp)
   g.emit('damage',{m,d,crit,instant:false})
  }
  if(m.life<=0){
   if(m===b)this.fell(null)
   else this.down(m,'hero')
  }
 }
 // One nearby guildmate may answer a call for help. Luring a guard away
 // from the king slows that guild down. Bystanders never take sides.
 cover(v){
  if((this.replies[v.guild]||0)>this.time)return
  const ally=this.g.nearest(this.fighters,v,p=>p.guild===v.guild&&p!==v&&p.aggro<=0&&p.jobIndex!==2&&dist(v,p)<5.4)
  if(!ally)return
  this.replies[v.guild]=this.time+6.5
  ally.aggro=3.35;ally.aggroUnit=v.aggroUnit
  this.say(ally,'掩護同門！',1.1)
 }
 rivalStrike(v,damage){
  const m=this.boss
  if(!this.alive)return
  const dealt=this.expedition?sealDamage(this,damage):Math.min(damage,m.life)
  if(!dealt)return
  m.shares[v.id]=(m.shares[v.id]||0)+dealt
  m.life-=dealt;m.flash=.085
  if(m.life<=0)this.fell(v)
 }
 wound(v,amount,source){
  if(v.dead||v.fled)return
  v.life=Math.max(0,v.life-amount);v.flash=.13
  if(!v.life)this.down(v,source)
 }
 down(v,source){
  const g=this.g,D=this.F.data
  v.dead=999;v.life=0;v.stopped=0;v.taking=null;v.moving=false
  g.emit('peerDown',v)
  if(g.chasing===v)g.cancelNav()
  if(g.target===v)g.target=null
  if(this.pursue===v)this.pursue=null
  if(!v.invader){
   this.log('同門 '+v.name+' 倒地');return
  }
  const hero=source==='hero'
  for(const o of v.pack){
   this.scatter(o.g,v,hero?-1:null,hero?3.2:0,true)
  }
  const recovered=v.pack.length
  v.pack=[]
  if(hero){
   D.pk++;this.kills++
   if(this.F.clan>=0)D.marks[this.F.clan]+=6
   this.scatter(this.newGear((v.id+2)%6,4),v,-1,2.2,false,true)
   const lost=D.loot.findIndex(q=>q.id===v.id&&q.job===g.s.job)
   if(lost!==-1)this.F.reclaim(lost,true)
   const back=this.F.recoverParcel(v)
   this.log('擊倒 '+v.name+(recovered?' · 奪回 '+recovered+' 件，快執！':back.length?' · 追回舊戰利品':' · 爆出神裝'))
  }else this.log((source===this.boss?this.boss.name:source.name)+' 擊倒 '+v.name+(recovered?' · 神裝再落地':''))
  if(this.mode==='loot')this.lootTime=Math.max(5,this.lootTime)
 }
 knockout(m){
  this.deaths++
  const {g,F}=this
  if(this.pk&&m?.invader){
   F.data.loss++;F.data.roster[m.id].pk++
   const gear=F.loseTo(m)
   this.log(m.name+' 擊倒你'+(gear?' · 奪走 '+itemLabel(gear):' · 冇裝備損失'))
   if(gear)g.emit('fieldLoss',gear)
  }else this.log('倒地 · 3 秒後返戰場')
  this.peace();g.cancel();g.hp=0;g.target=null
  this.seek=null
  if(this.expedition?this.deaths>=2:this.deaths>=3&&this.time-this.lastAttack>14)this.retired=true
 }
 respawn(){
  const p=this.carrier()||this.boss
  return fieldExit(this.g.land,p,1.77,3.7)
 }
 act(v,dt){
  const {g,F,boss:m}=this,h=g.hero
  v.aggro=Math.max(0,(v.aggro||0)-dt)
  v.interrupt=Math.max(0,(v.interrupt||0)-dt)
  if(!v.invader){guildAllyStep(this,v,dt);return}
  if(v.evade&&v.evadeUntil>this.time){
   F.walk(v,v.evade,.35,dt,4.2)
   return
  }
  if(v.escape){
   v.escapeIn-=dt
   if(v.escapeIn<=0){this.flee(v);return}
   if(v.aggro>0&&v.attack<=0&&dist(v,h)<(v.job?4:1.85))this.retaliate(v)
   if(F.walk(v,v.escape,.4,dt,1.24)&&v.escapeIn>1.1)v.escape=fieldExit(g.land,v,v.id*1.84,3.1)
   return
  }
  if(this.mode==='loot'&&(!v.aggro||v.jobIndex===2||dist(v,h)>3.3)){
   this.scavenge(v,dt);return
  }
  const retaliation=this.pk&&!g.stun&&(v.aggro>.1||v.jobIndex===3&&dist(v,h)<4.25&&this.time>17)
  if(retaliation){
   const mark=v.aggro>0&&v.aggroUnit&&!v.aggroUnit.dead?v.aggroUnit:h
   if(F.walk(v,mark,v.job?3.55:1.46,dt,3.57)&&v.attack<=0)this.retaliate(v,mark)
   return
  }
  if(!this.alive)return
  // Even in peace mode rival guilds can fight one another over the kill.
  if(v.think<=0){
   v.think=.55+rnd()*.5
   v.opponent=null
   const target=F.list[this.winner]
   if(target?.invader&&!target.dead&&v.guild!==target.guild&&dist(v,target)<4.25&&v.jobIndex!==2&&
     (v.jobIndex===3||m.life/m.max<.41)&&v.turn%3!==1)v.opponent=target
  }
  const enemy=v.opponent&&!v.opponent.dead?v.opponent:m
  if(!F.walk(v,enemy,v.job?3.28+.23*v.jobIndex:1.53,dt,v.jobIndex===3?3.39:2.93))return
  if(v.attack>0)return
  F.swing(v,enemy);v.turn++
  const heavy=v.cast<=0
  if(heavy){v.cast=4.7+rnd()*1.5;g.emit('fieldCast',{v,target:enemy})}
  if(enemy===m){
   // Keep the same damage budget as the map simulation. Active skills
   // and the king's last phase can speed it up, regardless of party size.
   this.rivalStrike(v,Math.ceil(v.strikePower*(heavy?1.9:1)*(m.life<m.max*.23?1.3:1)))
  }else this.wound(enemy,v.max*(heavy?.22:.105),v)
 }
 retaliate(v,target=this.g.hero){
  const {g,F}=this
  if(g.stun||!this.pk||!g.land.clear(v,target))return
  F.swing(v,target)
  const power=v.cast<=0
  if(power){v.cast=5.1;g.emit('fieldCast',{v,target})}
  if(target===g.hero)g.harm(g.max*(power?.134:.076)*(1+v.jobIndex*.05),v)
  else this.wound(target,Math.round(target.max*(power?.20:.105)),v)
  if(this.pk)this.pkUntil=g.clock+4
 }
 scavenge(v,dt){
  const {g,F}=this
  if(v.taking&&(v.taking.claimed||v.taking.lock>0&&v.taking.owner!==v.id&&v.taking.guild!==v.guild)){
   v.taking=null;v.hold=0
  }
  if(v.think<=0||!v.taking){
   v.think=.62
   const candidate=this.nearestDrop(v)
   if(!v.taking&&candidate){v.taking=candidate;v.hold=0}
  }
  const o=v.taking
  if(!o){
   v.moving=false
   if(v.pack.length){v.escape=fieldExit(g.land,v,aimAngle(g.hero,v),6);v.escapeIn=8}
   return
  }
  if(!F.walk(v,o,.79,dt,v.jobIndex===2?3.65:2.55)||v.interrupt>0){
   v.hold=0;return
  }
  if(o.age<1.23)return
  v.hold+=dt/(v.jobIndex===2?.88:1.28)
  if(v.hold<1)return
  o.claimed=true;v.taking=null;v.hold=0
  v.pack.push(o);v.stolen++
  this.log(v.name+' 搶走 '+itemLabel(o.g)+' · 可以截殺')
  this.say(v,'寶物到手！')
  this.g.emit('fieldSnatch',{v,o})
  if(v.pack.length>=(v.jobIndex===2?2:1)||!this.nearestDrop(v)){
   v.escape=fieldExit(g.land,v,aimAngle(g.hero,v),6)
   v.escapeIn=v.jobIndex===2?9.5:11.2
  }
 }
 flee(v){
  if(!v.pack.length||v.fled)return
  const {g,F}=this,items=v.pack.map(o=>o.g)
  this.escaped.push({name:v.name,id:v.id,items})
  F.data.spoils[g.s.job+':'+v.id]={boss:this.boss.name,items}
  this.log(v.name+' 帶走 '+items.length+' 件 · 行會可以追討')
  this.record.stolen+=items.length
  v.fled=true;v.pack=[];v.dead=999;v.moving=false
  if(g.chasing===v)g.cancelNav()
  if(g.target===v)g.target=null
  if(this.pursue===v)this.pursue=null
 }
 newGear(slot,grade){
  const {g,region}=this
  const rank=g.tier+2+rand(4)+(grade===5?2:0)
  return {job:g.s.job,set:region,grade,slot,rank,mod:rand(6),power:Math.round((rank*8+23+rand(10))*(.68+grade*.13))}
 }
 scatter(item,origin,owner=null,lock=0,returned=false,pk=false){
  const {g}=this,idx=this.serial++
  const angle=.28+idx*2.39996
  let spot=posePoint(origin),best=-1e9
  for(let i=0;i<12;i++){
   const a=angle+i*Math.PI/6,p=fieldFoot(g.land,origin,a,(pk||returned?1.32:2.24)+.42*Math.sin(i*2+idx))
   const gap=Math.min(2.25,...this.drops.filter(q=>!q.claimed).map(o=>dist(p,o)))
   const value=gap*2.4+dist(p,origin)*.35+Math.cos(a-angle)*.93
   if(value>best){spot=p;best=value}
  }
  this.drops.push({...spot,from:posePoint(origin),id:idx,age:0,g:identify(this.g.s,item),owner,lock,pk,returned,claimed:false})
 }
 fell(killer){
  const {g,F,boss:m}=this
  if(!this.alive)return
  const winner=this.winner,ours=winner===-1&&this.personal>0&&this.standing
  // Freeze priority now. Fights over scattered gear cannot alter ownership
  // or retroactively eliminate a contender from the damage board.
  this.outAtKill=new Set(this.rivals.filter(v=>v.dead).map(v=>v.id))
  if(!this.standing)this.outAtKill.add(-1)
  this.mode='loot';this.won=ours;this.lootTime=20
  this.winningGuild=ours?-1:winner!==-1?F.list[winner].guild:null
  this.top=ours?'我方':winner!==-1?guildTag(g.s,this.winningGuild):'無人'
  this.finalGroups=this.factions.map(q=>({guild:q.guild,count:q.count,damage:q.damage,icon:q.captain?.icon??q.members[0].icon}))
  m.dead=999;m.life=0;g.cancelStrike(m);this.skills.cancel()
  if(this.expedition?.sentry)this.expedition.sentry.dead=999
  this.lastBlow=killer?killer.name:'我方'
  if(g.chasing===m)g.cancelNav()
  if(g.target===m)g.target=null
  if(g.auto&&!this.canAuto)g.cancel()
  g.emit('down',m)
  if(this.event){
   const book=g.roads.d.issued
   if(book[this.event]){
    this.drops=[];this.log('本輪首領已結算');saveLord(this);return
   }
   book[this.event]=huntDay(Date.now())
  }
  if(ours){
   encounter(g.s,m,true)
   g.s.boss++;g.s.k++;g.s.jobKills++
   if(F.clan>=0)F.data.marks[F.clan]+=15
   this.record.kills++
   if(g.bonuses)Relics.victory(g)
   if(this.expedition)rewardOutland(this)
   else this.record.wins[g.s.n]=(this.record.wins[g.s.n]||0)+1
   // Only a real kill in the matching, unfinished map may resolve the gate.
   // Record it now, before the loot rush, so a refresh cannot double-pay.
   if(this.gate&&g.kingReady&&(this.canAuto||this.personal>=m.max*.16)){
    if(!g.auto)g.breakthrough(g.region)
    g.q.count=1;g.q.wins++;g.q.done=true
    if(g.s.raid&&g.s.relic===-1)g.s.relic=g.region
    g.s.gold+=5000+100*g.tier;g.s.jade+=60
    this.cleared=true
   }
  }else if(winner!==-1){
   F.data.roster[winner].kills++;F.data.roster[winner].score+=100
  }
  const start=rand(6)
  for(let i=0;i<6;i++){
   const prize=i===0&&this.expedition?.credit?forgeRelic(this,rand(6)):this.newGear((i+start)%6,i<2||i===4&&this.parries?5:4)
   const protectedItem=i<2&&(ours||winner!==-1)
   this.scatter(prize,m,protectedItem?winner:null,protectedItem?3.55:0)
   if(protectedItem&&!ours)this.drops[this.drops.length-1].guild=this.winningGuild
  }
  this.log(this.top==='無人'?'神裝落地 · 鬥快去執':this.top+' 奪王 · 兩件至尊優先 3 秒')
  for(let v of this.rivals){v.opponent=null;v.aggro=0;v.taking=null;v.think=0}
  saveLord(this)
  g.emit('fieldFell',{m,ours})
 }
 take(o){
  if(o.claimed||o.lock>0&&o.owner!==-1||o.age<.54)return
  o.claimed=true
  const {g}=this
  if(this.event&&!g.roads.collect({event:this.event+'-item-'+o.id}))return
  this.taken.push(o.g);this.record.looted++
  g.collect({g:o.g,pk:true,xp:80+g.tier,gold:260+g.tier*12,jade:9})
  this.log('執到 '+Qual[o.g.grade]+' · '+itemLabel(o.g))
  g.emit('fieldPickup',o)
  if(this.seek===o){this.seek=null;g.cancelNav()}
 }
 tick(dt,prev,step=dt){
  const {g,boss:m}=this
  this.time+=dt
  if(this.onWay.length)tickGuildCall(this)
  if(this.retired){this.end('retired');return}
  if(this.pursue&&g.chasing!==this.pursue)this.pursue=null
  if(this.seek&&(this.seek.claimed||g.goTo!==this.seek)){
   if(this.seek.claimed&&g.goTo===this.seek)g.cancelNav()
   this.seek=null
  }
  if(this.mode==='fight'){
   while(this.parade.length&&this.parade[0].start<=this.world.age+this.time)this.arrive()
   this.skills.tick(dt,prev,step)
   if(this.time>=this.expire){this.end('timeout');return}
  }else{
   this.lootTime-=dt
   if(this.lootTime<=0){this.end('time');return}
  }
  for(const o of this.drops){
   if(o.claimed)continue
   o.age+=dt;o.lock=Math.max(0,o.lock-dt)
   if(!g.stun&&(this.personal||this.kills||this.seek||this.time<this.grabUntil||g.moving||this.canAuto)&&dist(o,g.hero)<1.03&&g.land.clear(g.hero,o))this.take(o)
  }
  this.drops=this.drops.filter(o=>!o.claimed)
  if(!this.alive&&!this.drops.length&&!this.carrier()){
   this.wrap=(this.wrap??1.1)-dt
   if(this.wrap<=0)this.end('clear')
  }
 }
 end(reason){
  const {g,F,boss:m}=this
  if(g.contest!==this)return
  this.reason=reason
  saveLord(this)
  dismissGuild(this)
  this.finalScores=this.labels.map(v=>({id:v.id,name:v.name,icon:v.icon,damage:this.score(v)}))
  for(const v of this.rivals)this.flee(v)
  this.peace()
  const continuous=g.roads?.active||this.expedition?.walked||g.roads?.d.walked
  if(!continuous){g.cancel();g.resetEdge()}
  for(const v of this.rivals){
   if(v.fled)Object.assign(v,g.randPoint(9,g.hero))
   Object.assign(v,v.beforeHunt,{invader:false,seat:null,life:v.beforeHunt.max,dead:v.dead&&!v.fled?12:0,fled:false,pack:null,escape:null,
    goal:null,path:[],taking:null,opponent:null,poison:0,think:0,talkUntil:0,attack:1,cast:3,stopped:0})
   delete v.beforeHunt
  }
  for(const v of this.allies)Object.assign(v,{goal:null,think:0,dead:v.dead?3:0,life:v.max,cast:3,stopped:0})
  m.dead=999;g.mobs=g.mobs.filter(v=>v!==m)
  g.contest=null;g.target=null
  if(g.stun){g.hero=this.respawn();g.stun=0;g.hp=g.max;g.invul=3}
  this.record.pk+=this.kills
  const summary=this.map+' · '+(this.won?'我方擒王':this.top?this.top+' 奪王':'未斬王')+' · 執到 '+this.taken.length+' 件 · PK '+this.kills+' 殺'
  this.record.record.unshift(summary);this.record.record.length=Math.min(10,this.record.record.length)
  F.log(summary,false)
  // Finish nearby monster objectives now. The result dialog pauses the world
  // clock, so leaving a transition timer here would swallow "fight again".
  if(this.pendingQuest)g.finish()
  if(this.expedition?.walked){if(reason==='retired')g.roads.back();else g.roads.say('沿北面回程路口離開異境')}
  else if(this.expedition)leaveOutland(g)
  else stockRoamer(g)
  g.emit('huntEnds',this)
 }
}
