'use strict'
// Each pack ends in a counter window. A "hunt" is decided when it starts, based on
// the last few seconds of play. Signatures remain learnable on the first attempt.
const CrownLords=[
 {bg:'bg',tile:0,color:'#ff773c',art:'焚天龍息',line:'龍王跳起就走開，爪落地會震裂石板。佢識截路，避完記得轉方向。',final:'龍息熄滅，鏡碎裏面傳來一陣敲門聲。',chains:['fire','lane salvo','hunt fire','sweep hunt cross'],extra:['hunt fire salvo','cross hunt fire'],salvo:'熔岩龍息'},
 {bg:'bg1',tile:2,color:'#8be6ff',art:'霜牙獵陣',line:'狼神會繞背再撲，打橫避開冰爪。十字爪要斜走，留意佢回頭再咬。',final:'狼神鬆開牙關，雪地上留下六個失蹤獵人嘅名字。',chains:['lane','hunt cross','salvo hunt','lane sweep lane'],extra:['hunt lane cross','lane hunt salvo'],salvo:'冰牙齊射'},
 {bg:'bg2',tile:7,color:'#6cffe1',art:'幽海引魂',line:'潮水會淹沒全場。搵到青色「生」字，行入去等潮退，小心蛟龍追咬。',final:'引魂燈漂到對岸，有個女仔第一次見到自己嘅影。',chains:['haven','hunt salvo','fire haven','haven hunt cross'],extra:['hunt haven fire','cross hunt haven'],salvo:'碎骨潮'},
 {bg:'bg3',tile:4,color:'#ffbd4b',art:'浴火鳳卵',line:'快手逐粒點熄鳳卵。朱雀會追到你頭頂俯衝，展翅嗰刻仲會射出火羽。',final:'最後一粒鳳卵化成爐火，守住沙漠唯一一口井。',chains:['eggs','salvo hunt','fire eggs','hunt salvo fire'],extra:['hunt fire eggs','eggs hunt cross'],salvo:'焚空火羽'},
 {bg:'bg2',tile:5,color:'#ffa0df',art:'千面幻境',line:'三個分身入面，得一個腳下有金色「真」字。揀錯會中招，揀中都要防佢追擊。',final:'狐后摘下面具，將你失落嘅名字寫返入族譜。',chains:['mirror','hunt mirror','salvo haven','mirror hunt cross'],extra:['hunt mirror haven','cross hunt mirror'],salvo:'九尾妖焰'},
 {bg:'bg4',tile:3,color:'#ffda76',art:'九霄天罰',line:'天帝識晒前五王嘅招。天劍落嚟之前，等防技掣亮金光先撳。',final:'天帝嘅劍跌落雲海。通往人間嘅橋，又一次有人敢行。',chains:['guard','hunt cross','eggs haven','mirror hunt salvo','sweep fire guard'],extra:['guard hunt cross','haven hunt guard'],salvo:'萬劍穿心'}
]
const CrownRanks=['試煉','修羅','煉獄']
const CrownSeals=[
 {name:'護心',text:'多一條命',lives:4},
 {name:'破軍',text:'反擊多 1 秒',lives:3},
 {name:'貪狼',text:'多爆兩件',lives:2}
]
const CrownMoves={
 fire:{name:'撼地',order:'離開落點',tip:'見佢飛起，點爪印外嘅空地。記得換方向，佢識預判走位。'},
 lane:{name:'飛撲',order:'橫移避撲擊',tip:'打橫走出爪痕。沿住條路直跑會畀佢追到。'},
 sweep:{name:'橫掃',order:'退後或繞背',tip:'橫掃只打面前。可以退到刀尖以外，或者衝到佢背後，刀鋒掃過嘅位置就安全。'},
 salvo:{name:'連射',order:'避開飛彈',tip:'避開發光嘅射線，可以繞到王背後，或者等飛彈飛過先切返入去。'},
 cross:{name:'十字斬',order:'斜走避十字斬',tip:'搵兩道爪痕之間嘅空地，斜向走出去。'},
 haven:{name:'海嘯',order:'走入「生」字陣',tip:'直接點青色「生」字，留喺陣內直至浪退。'},
 eggs:{name:'鳳卵',order:'點熄全部鳳卵',tip:'直接點每粒著火嘅鳳卵，唔使行過去。電腦用數字鍵 1 至 3。'},
 mirror:{name:'狐影',order:'點金色「真」身',tip:'睇清楚腳下嘅字，淨係點金色「真」身。電腦用數字鍵 1 至 3。'},
 guard:{name:'天劍',order:'等金光再擋',tip:'防技掣亮起金光先撳一次。太早撳會擋唔住。'}
}
const ringCenter=point(12,12),ringRadius=4.15
function inRing(p,r=ringRadius){
 const k=Math.min(1,r/(dist(p,ringCenter)||1))
 return point(12+(p.x-12)*k,12+(p.y-12)*k)
}
function crownRecord(s,region,rank){return s.crown?.records[region*3+rank]}
function crownStars(record){return record?1+Number(record.clean)+Number(record.swift):0}
function crownTotal(s){return Object.values(s.crown?.records||{}).reduce((a,r)=>a+crownStars(r),0)}
const rushOrder=[0,0,0,1,1,2]
const swiftGoal=(region,rank)=>[8,10,11][rank]*(CrownLords[region].chains.length+rank)
function crownUnlocked(s,region,rank){
 return rank===0||!!crownRecord(s,region,rank-1)
}
function crownSchedule(region,rank,random){
 const lord=CrownLords[region]
 return lord.chains.concat(lord.extra.slice(0,rank)).map((moves,index)=>{
  const chain=moves.split(' ')
  if(rank&&chain.length===1)chain.push('hunt')
  if(rank===2&&index>0)chain.splice(1,0,random()<.5?'hunt':'salvo')
  return chain
 })
}
// A ray stops at the arena wall. Clipping the path instead of clamping each
// sample keeps the charge straight even when the player hugs the edge.
function crownRay(start,angle,limit=ringRadius){
 const dx=start.x-12,dy=start.y-12,k=dx*Math.cos(angle)+dy*Math.sin(angle)
 const len=Math.max(0,Math.sqrt(Math.max(0,k*k+limit*limit-dx*dx-dy*dy))-k)
 return {start:posePoint(start),end:radialPoint(start,angle,len),angle,len}
}
function sweepBearing(c,p){
 const a=aimAngle(c.origin,p)-c.axis
 return c.direction*Math.atan2(Math.sin(a),Math.cos(a))
}
function sweepAngle(c,t){return c.axis+c.direction*c.arc*(t*2-1)}
// Signed distance to the part of the blade's sector that has yet to pass.
function sweepMargin(c,p,from,to){
 const radius=dist(c.origin,p),rel=sweepBearing(c,p)
 const a=c.arc*(from*2-1),b=c.arc*(to*2-1)
 if(rel>=a&&rel<=b){
  const edge=Math.sin(Math.min(Math.PI/2,rel-a,b-rel))*radius
  return Math.max(radius-c.radius,-edge)-c.edge
 }
 return Math.min(...[from,to].map(t=>pathDistance(p,c.origin,radialPoint(c.origin,sweepAngle(c,t),c.radius))))-c.edge
}
function crownClearance(c,p,progress=c.progress||0){
 if(c.kind==='fire')return dist(c,p)-c.radius
 if(c.kind==='sweep')return sweepMargin(c,p,progress,1)
 if(c.kind==='haven')return c.radius-dist(c,p)
 if(c.rays)return Math.min(...c.rays.map(ray=>pathDistance(p,between(ray.start,ray.end,progress),ray.end)))-c.radius
 if(c.angles)return Math.min(...c.angles.map(a=>Math.abs((p.x-c.x)*Math.sin(a)-(p.y-c.y)*Math.cos(a))))-c.radius
 return Infinity
}
// A private combatant shares the character's real skills, gear and proficiency.
// No world updates, companions from the guild or idle automation enter the ring.
class CrownBattle{
 constructor(world,options,random=rnd){
  const {region,rank=0,seal=1,mode='single'}=options
  this.region=region;this.rank=rank;this.seal=seal;this.mode=mode
  this.lord=CrownLords[region];this.random=random
  this.chains=crownSchedule(region,rank,random)
  this.hearts=mode==='rush'?world.s.crown.run.hearts:CrownSeals[seal].lives
  this.startHearts=this.hearts
  this.segment=0;this.step=0;this.broken=0;this.combo=0;this.perfect=0
  this.elapsed=0;this.limit=mode==='drill'?60:[95,140,180][rank];this.result=null
  this.cue=null;this.lastMiss=null;this.destination=null
  this.phase='ready';this.duration=this.left=.94
  this.notice=()=>{}
  const snapshot=JSON.parse(JSON.stringify(world.s))
  snapshot.pendingDrops=[]
  const g=this.g=new Adventure(snapshot)
  g.mobs=[];g.walls=[];g.zones=[];g.beast=null;g.pickups=[];g.wait=0
  g.auto=0;g.hero=point(12,14.35);g.face=1;g.invul=0;g.rage=0;g.speed=clamp(g.speed*1.24,4.4,5.65)
  g.land.grid.fill(0);g.land.theme=this.lord.tile
  const boss=this.boss=g.spawn(point(13.89,9.62),2)
  boss.id=KingIds[region];boss.name=Kings[boss.id]
  this.segmentHP=Math.round([105000,235000,410000][rank]*(1+region*.048))
  this.track=new HunterTrack(g.hero)
  this.motion={from:posePoint(boss),to:point(12.82,11.14),hold:0,high:.53}
  this.intent='迎戰';boss.pose=-1;boss.air=0
  boss.max=boss.life=this.segmentHP*this.chains.length
  g.target=boss
  g.hit=(m,damage,critical)=>this.damage(m,damage,critical)
 }
 get active(){return !this.result}
 get chain(){return this.chains[this.segment]}
 get mark(){return this.cue?.kind}
 get remaining(){return Math.max(0,this.limit-this.elapsed)}
 get warning(){return this.phase==='tell'}
 get enraged(){return this.segment*2>=this.chains.length}
 get canParry(){
  const c=this.cue
  if(!this.warning||c.blocked||c.early||this.g.cds[1]>0)return false
  if(c.kind==='guard')return this.left<=Math.min(GuardTime.shield,c.window)
  if(c.rays||c.kind==='sweep')return !this.safe&&this.nextHit<=GuardTime.shield
  return !!c.window&&!this.safe&&this.left<=Math.min(GuardTime.shield,c.window)
 }
 get nextHit(){
  const c=this.cue
  if(c?.kind==='sweep'){
   const h=this.g.hero,offset=Math.asin(Math.min(1,c.edge/(dist(c.origin,h)||.01)))
   const at=clamp(.5+(sweepBearing(c,h)-offset)/(2*c.arc),0,1)
   return Math.max(0,this.left-c.flight*(1-at))
  }
  if(!c?.rays)return this.left
  let first=this.left
  for(const r of c.rays){
   const h=this.g.hero,dx=h.x-r.start.x,dy=h.y-r.start.y
   const off=dx*Math.sin(r.angle)-dy*Math.cos(r.angle)
   if(Math.abs(off)>c.radius)continue
   const d=dx*Math.cos(r.angle)+dy*Math.sin(r.angle)-Math.sqrt(c.radius*c.radius-off*off)
   if(d+c.radius*2<r.len*c.progress)continue
   first=Math.min(first,this.left-c.flight*(1-clamp(d/(r.len||.001),0,1)))
  }
  return Math.max(0,first)
 }
 get safe(){
  const c=this.cue,h=this.g.hero
  if(!this.warning||c.blocked)return true
  if(c.kind==='guard')return false
  if(c.kind==='eggs')return c.targets.every(p=>p.hit)
  if(c.kind==='mirror')return !!c.right
  return crownClearance(c,h)>0
 }
 change(phase,seconds){
  this.phase=phase;this.duration=this.left=seconds
  if(phase!=='tell')this.cue=null
 }
 // Pick a real foothold for a flank. Prefer the open side of the arena, avoid
 // a mage's fire wall and the beast, and cut off a repeated escape direction.
 foothold(range,side){
  const {boss:b,g,track:t}=this,h=g.hero
  const dir=aimAngle(h,b)
  let best,score=-Infinity
  for(let i=0;i<16;i++){
   const a=dir+i*Math.PI/8,at=inRing(radialPoint(h,a,range),3.21)
   const turn=Math.cos(a-dir-side),read=t.streak>=2?Math.cos(a)*t.side.x+Math.sin(a)*t.side.y:0
   const burn=g.walls.some(w=>w.segments.some(s=>dist(s,at)<=w.radius+.15))
   const risk=burn?6:g.beast&&dist(g.beast,at)<1.42?1.8:0
   const merit=turn*2.3+read*1.6-risk-Math.abs(range-dist(h,at))*1.42-dist(at,b)*.13
   if(merit>score){best=at;score=merit}
  }
  return best
 }
 regroup(phase,seconds){
  const {g,boss,track:t}=this,h=g.hero
  let turn=(this.random()>.5?1:-1)*(this.region===1?1.77:1.12)
  const trapped=g.walls.some(w=>w.segments.some(p=>dist(p,boss)<w.radius+.1))
  const kite=this.region!==1&&(t.pressure>.58||trapped||this.chain[this.step]==='salvo')
  const gap=kite?4.2:t.kiting>.5?2.06:3.1
  const to=this.foothold(gap,turn)
  const hold=phase==='link'?.12:.22
  this.intent=trapped?'避火繞側':kite?'後撤反擊':dist(boss,h)>4.3?'追身截擊':turn>0?'左翼包抄':'右翼包抄'
  this.motion={from:posePoint(boss),to,hold,high:Math.min(.98,dist(boss,to)*.23)}
  this.change(phase,seconds)
  g.chasing=null;this.queued=null
 }
 reposition(){
  const {g,boss:b,motion:m}=this,age=this.duration-this.left
  if(!m)return
  const p=clamp((age-m.hold)/(this.duration-m.hold),0,1)
  const a=easeStep(p)
  Object.assign(b,between(m.from,m.to,a))
  b.air=4*p*(1-p)*m.high
  b.pose=p===0?3:p<.19?0:p<.39?1:p<.87?2:-1
  if(Math.abs(g.hero.x-b.x)>.12)b.face=Math.sign(g.hero.x-b.x)
 }
 // A hunt is an actual decision. Named attacks still use the same motion model.
 decide(){
  const {g,track:t,boss:b}=this,h=g.hero,d=dist(h,b),last=this.previous
  const choreographed=this.chain[this.step]
  if(this.retry){const k=this.retry;this.retry=null;return k}
  if(choreographed!=='hunt')return choreographed
  const wall=g.walls.some(w=>w.segments.some(p=>dist(p,b)<=w.radius+.6))
  const choices=[
   ['fire',2+(d>4.7?5:0)+(wall?5:0)+(t.streak>=2?1:0)],
   ['lane',2+(this.region===1?3:0)+(t.kiting>.38?5:0)+(d>3.8?1:0)],
   ['salvo',2+(t.streak>=2?5:0)+(dist(h,ringCenter)>3.42?3:0)+(this.region===3?2:0)],
   ['sweep',1+(d<2.68?5:0)+(t.pressure>.52?6:0)+(g.beast&&dist(g.beast,b)<2?2:0)],
   ['cross',1+(d<3.4?1:0)+(dist(h,ringCenter)>3.46?3:0)]
  ]
  let best=-Infinity,move
  for(const [kind,weight] of choices){
   const score=weight+this.random()*3.3-(kind===last?8:0)-(this.chain[this.step+1]===kind?4:0)
   if(score>best){move=kind;best=score}
  }
  return move
 }
 warn(){
  const {g,boss:b,rank,track:t}=this,h=g.hero,k=this.decide()
  const rage=this.enraged,pace=[1,.9,.81][rank]*(rage?.9:1)
  const aim=inRing(t.forecast(h,k==='salvo'?.29:k==='lane'?.7:1.12))
  const c=this.cue={kind:k,...aim,from:posePoint(b),origin:posePoint(b),read:posePoint(h),
   window:0,flight:0,progress:0,locked:dist(aim,h)>.18,face:aim.x>b.x?1:-1}
  this.previous=k
  let duration=1.95*pace
  this.intent=c.locked?(t.streak>=2?'封你退路':'預判走位'):rage?'狂暴追擊':this.step?'乘勢追擊':'蓄勢'
  g.cds[4]=g.cds[1]=g.guard=0;g.chasing=null;this.queued=null
  if(k==='fire'||k==='lane'||k==='cross'||k==='salvo'||k==='sweep'){
   c.window=.30
   const spread=k==='salvo'
   if(k==='fire'){
    c.radius=1.83+rank*.16+(rage?.13:0)
    duration=(this.region===0&&this.segment===0&&!rank?2.06:1.84)*pace
    c.flight=.92*pace
   }else if(k==='sweep'){
    if(dist(aim,b)>2.9)c.origin=inRing(radialPoint(h,aimAngle(h,b),2.34),3.28)
    c.axis=aimAngle(c.origin,aim);c.arc=1.19+.088*rank
    c.radius=3.37+.15*rank;c.edge=.16
    const side=t.side&&Math.cos(c.axis)*t.side.y-Math.sin(c.axis)*t.side.x
    c.direction=side&&Math.abs(side)>.3?-Math.sign(side):this.random()<.5?-1:1
    c.flight=.94*pace
    duration=1.52*pace+c.flight
    this.intent='近身反制'
   }else if(k==='cross'){
    const a=aimAngle(b,aim)+(this.random()-.5)*.84
    c.angles=[a,a+Math.PI/2]
    c.radius=.77+rank*.064
    c.flight=.66*pace
    duration=2.11*pace
   }else{
    // Backstep out of point-blank range before launching, never teleport.
    if(dist(aim,b)<(spread?3.3:2.36))c.origin=this.foothold(spread?4.24:3.14,.69)
    const angle=aimAngle(c.origin,aim)
    c.face=Math.cos(angle)>=0?1:-1
    const n=spread?(rank===2||rage?5:3):1,fan=n===5?.35:.48
    c.radius=spread?.33+.018*rank:.86+.095*rank
    const start=spread?inRing(radialPoint(c.origin,angle,.6),3.6):c.origin
    c.rays=Array.from({length:n},(_,i)=>crownRay(start,angle+fan*(i-(n-1)*.5),spread?4.56:3.95))
    c.flight=(spread?1.12:.69)*pace
    duration=(spread?1.45:1.36)*pace+c.flight
    c.angles=c.rays.map(r=>r.angle)
   }
  }else if(k==='haven'){
   const a=aimAngle(h,ringCenter)+(this.random()-.5)*1.55
   const reach=Math.min(5.5,dist(ringCenter,h)+2.9)
   Object.assign(c,inRing(radialPoint(h,a,reach),3.08))
   c.radius=1.19-rank*.10
   duration=dist(c,h)/g.speed+[1.52,1.13,.9][rank]
   c.flight=.83*pace
  }else if(k==='guard'){
   c.window=[.88,.67,.54][rank]
   duration=c.window+.84+this.random()*.94;c.flight=c.window
  }else if(k==='mirror'){
   c.real=Math.floor(this.random()*3)
   c.targets=[point(9.4,12.4),point(12,12.4),point(14.6,12.4)]
   duration=[3.18,2.52,1.97][rank]
  }else if(k==='eggs'){
   const n=rank===0?2:3,a=this.random()*Math.PI*2
   c.targets=Array.from({length:n},(_,i)=>radialPoint(ringCenter,a+i*2*Math.PI/n,2.56))
   duration=[3.42,3.04,2.52][rank]
  }
  this.change('tell',duration)
  this.attackPose()
  this.notice('warn',c)
 }
 attackPose(){
  const {g,boss:b,cue:c,left,duration}=this
  const age=duration-left,launch=duration-c.flight
  const back=clamp(age/Math.max(.01,launch*.53),0,1)
  const charge=clamp(age/launch,0,1)
  c.progress=c.flight?clamp(1-left/c.flight,0,1):0
  const p=c.progress
  if(c.kind==='fire'&&p>0)Object.assign(b,lungePose(c.origin,c,p,'fire',c.face))
  else if(c.kind==='lane'&&p>0)Object.assign(b,lungePose(c.origin,c.rays[0].end,p,'lane',c.face))
  else{
   const pull=c.rays?.length===1?.22:.13
   const lift=dist(c.from,c.origin)>.8?.7:0
   const at=between(c.from,c.origin,easeStep(back))
   const windup=Math.sin(charge*Math.PI)
   Object.assign(b,inRing(radialPoint(at,aimAngle(c.origin,c.read),-pull*windup)),{
    face:c.face,pose:charge<.12?-1:charge<.56?0:p===0?1:p<.58?2:3,
    air:lift*4*back*(1-back)+(!c.rays&&c.kind!=='fire'?.36*Math.sin(age/duration*Math.PI):0)
   })
   if(c.kind==='guard')Object.assign(c,posePoint(g.hero))
   if(c.kind==='sweep'&&p>0){
    b.face=Math.cos(sweepAngle(c,p))>0?1:-1
    b.air=.17*Math.sin(p*Math.PI)
    b.pose=p<.13?1:p<.78?2:3
   }
  }
 }
 tap(p){
  if(!this.active)return
  const {g,boss,cue}=this
  if(this.warning&&cue.targets){
   let best=Infinity,index=-1
   cue.targets.forEach((t,i)=>{
    const mirror=cue.kind==='mirror'
    const d=Math.hypot((p.x-t.x)/(mirror?1.26:1.03),(p.y-t.y+(mirror?.78:0))/(mirror?1.82:1.25))
    if(d<=1&&d<best){best=d;index=i}
   })
   if(index>=0)this.select(index)
   return
  }
  g.chasing=null;this.queued=null
  if(this.phase==='open'&&Math.abs(p.x-boss.x)<1.56&&p.y>boss.y-3.5&&p.y<boss.y+.48){
   g.chasing=boss;this.destination=null;return
  }
  this.destination=inRing(p)
 }
 select(i){
  const c=this.cue
  if(!this.warning||!c.targets?.[i]||c.targets[i].hit)return
  if(c.kind==='mirror'){
   c.right=i===c.real
   if(c.right)Object.assign(this.boss,c.targets[i],{pose:3,air:0})
   c.selected=i
   this.resolve(c.right)
  }else{
   c.targets[i].hit=true
   this.notice('extinguish',c.targets[i])
   if(this.safe)this.resolve(true)
  }
 }
 cast(i,at=null){
  const {g,cue}=this
  if(!this.active||g.cds[i]>0)return
  if(i===4){
   this.destination=null;g.chasing=null;this.queued=null
   const wasSafe=this.safe,contact=this.nextHit
   const joy=g.joy,h=g.hero
   if(!wasSafe&&!joy.x&&!joy.y&&cue.rays){
    const a=cue.rays[Math.floor(cue.rays.length*.5)].angle+Math.PI/2
    const side=dist(radialPoint(h,a,3),ringCenter)<dist(radialPoint(h,a,-3),ringCenter)?1:-1
    g.joy=point(Math.cos(a)*side,Math.sin(a)*side)
   }else if(!wasSafe&&!joy.x&&!joy.y&&cue.kind==='fire'){
    g.joy=point(h.x>=12?-1:1,0)
   }
   g.skill(4);g.joy=joy
   Object.assign(g.hero,inRing(g.hero))
   if(g.beast)Object.assign(g.beast,g.hero)
   if(!wasSafe&&this.safe&&contact<=GuardTime.dash)cue.perfect=true
   return
  }
  if(i===1){
   if(this.warning&&this.mark==='guard'){
    if(!this.canParry){if(!cue.blocked){cue.early=true;this.resolve(false)}return}
    cue.blocked=true;cue.perfect=this.left<=GuardTime.shield
   }else if(this.canParry){
    // A tap just before contact reflects the active blow. A held shield cannot.
    cue.blocked=cue.perfect=true
    g.skill(1);return
   }
   g.skill(1);return
  }
  if(this.phase!=='open'&&!(this.warning&&!cue.targets&&i!==3))return
  if(i===0||i===3&&g.rage===100){this.destination=null;g.chasing=this.boss}
  // During a tell a skill can chip armour. Movement always cancels a queued chase.
  const reach=i===0?g.job.range:i===2?(g.s.job===2?Infinity:5.45):g.s.job?g.job.range:skillRange(0,g.artLevel(3))
  if(!at&&dist(g.hero,this.boss)>reach-.04){
   this.queued=i;this.destination=null;g.chasing=this.boss;return
  }
  this.queued=null
  g.skill(i,at)
 }
 walk(dt){
  const {g,boss}=this,h=g.hero
  let dest=this.destination
  if(this.recoil){
   const r=this.recoil,t=clamp((r.age+=dt)/.265,0,1)
   Object.assign(h,between(r.from,r.to,1-(1-t)**3))
   if(t>=1)this.recoil=null
   g.moving=false;return
  }
  const manual=g.joy.x||g.joy.y
  const combat=this.phase==='open'||this.warning&&!this.cue.targets
  if(manual){
   this.destination=null;g.chasing=null;this.queued=null
   dest=point(h.x+g.joy.x,h.y+g.joy.y)
  }else if(combat&&(g.chasing||g.press&&this.phase==='open')&&!dest){
   if(dist(h,boss)>g.job.range-.45)dest=boss
   else if(this.queued!=null)this.cast(this.queued)
  }
  g.moving=false
  if(dest){
   const before=posePoint(h)
   g.move(h,dest.x-h.x,dest.y-h.y,g.speed*dt)
   Object.assign(h,inRing(h))
   g.moving=dist(before,h)>.001;g.face=h.face||g.face
   if(dest===this.destination&&dist(h,dest)<.025)this.destination=null
  }
  if(!g.moving&&Math.abs(boss.x-h.x)>.08)g.face=Math.sign(boss.x-h.x)
  if(combat&&(g.chasing||g.press)&&!g.cds[0]&&g.aim())g.skill(0)
 }
 resolve(ok){
  const {g,boss:b,cue:c}=this
  if(!this.warning)return
  const h=g.hero
  if(c.kind==='fire'&&!c.blocked)Object.assign(b,posePoint(c))
  const at=c.blocked||!ok||c.targets?posePoint(h):c.kind==='lane'?posePoint(b):
   c.kind==='sweep'?inRing(radialPoint(c.origin,sweepAngle(c,c.progress),c.radius)):posePoint(c)
  this.notice('impact',{...c,ok,at,hero:posePoint(h),actor:posePoint(b)})
  b.pose=3;b.air=0;g.chasing=null;this.queued=null
  if(!ok){
   if(this.mode!=='drill')this.hearts--
   this.combo=0
   this.lastMiss={kind:c.kind,early:!!c.early}
   const angle=c.kind==='sweep'?sweepAngle(c,c.progress):c.rays?c.rays[c.contact??Math.floor(c.rays.length*.5)].angle:aimAngle(c.from,h)
   this.recoil={age:0,from:posePoint(h),to:inRing(radialPoint(h,angle,1.13))}
   this.destination=null
   if(this.step===0)this.retry=c.kind
   this.step=0
   if(!this.hearts){this.finish(false,'fallen');return}
   this.regroup('wound',1.31)
   return
  }
  if(!c.targets&&c.kind!=='guard'&&c.kind!=='haven')this.track.note(c.read,h)
  this.combo++
  if(c.perfect){this.perfect++;this.riposte=true}
  if(++this.step<this.chain.length){
   this.regroup('link',this.enraged?.46:.61)
   return
  }
  this.broken++
  this.step=0
  g.rage=100;g.cds.fill(0);g.target=b;g.strike=0
  this.change('open',[4.9,4.15,3.58][this.rank]+(this.seal===1?1:0))
  this.notice('break',b)
 }
 damage(m,d,critical){
  if(m!==this.boss||!this.active)return
  const minHP=(this.chains.length-this.segment-1)*this.segmentHP
  if(this.warning){
   // Harass a grounded lord to strip at most 35% per bar. The signature and
   // its follow-ups must still be answered even with endgame equipment.
   if(this.cue.targets||m.air>.61)return
   const limit=minHP+Math.ceil(this.segmentHP*.65)
   const amount=Math.min(Math.max(0,m.life-limit),Math.round(d*.34))
   if(!amount)return
   m.life-=amount;m.flash=.1
   this.g.emit('damage',{m,d:amount,crit:false})
   return
  }
  if(this.phase!=='open')return
  const mult=1+Math.min(5,this.combo)*.12+(this.seal===1?.25:0)+(this.riposte?.45:0)
  const damage=Math.round(d*mult*(m.poison>0?1.22:1))
  m.life=Math.max(minHP,m.life-damage);m.flash=.14
  this.g.emit('damage',{m,d:damage,crit:critical||this.combo>=3})
  if(m.life>minHP)return
  const wasRaging=this.enraged
  this.segment++
  if(m.life===0&&this.mode==='drill'){
   this.segment=0;this.step=0;m.life=m.max
   this.chains=crownSchedule(this.region,this.rank,this.random)
   this.recover(true)
  }else if(m.life===0)this.finish(true,'won')
  else{
   this.recover(true)
   if(!wasRaging&&this.enraged)this.notice('enrage',m)
  }
 }
 recover(cleared){
  this.queued=null;this.g.chasing=null;this.g.rage=0;this.riposte=false
  this.regroup(cleared?'shatter':'missed',cleared?1.12:1.16)
  if(cleared)this.notice('shatter',this.boss)
 }
 finish(won,reason){
  if(!this.active)return
  this.result={won,reason,clean:this.hearts===this.startHearts,swift:this.elapsed<=swiftGoal(this.region,this.rank),time:this.elapsed}
  this.change('end',.9)
  this.notice(won?'won':'lost',this.boss)
 }
 tick(dt){
  if(!this.active)return
  const {g,boss:b}=this,prev=posePoint(g.hero)
  g.clock+=dt;this.elapsed+=dt
  if(!this.remaining){this.finish(false,'timeout');return}
  b.flash=Math.max(0,b.flash-dt)
  for(const key of ['strike','guard','invul'])g[key]=Math.max(0,g[key]-dt)
  for(let i=0;i<5;i++)g.cds[i]=Math.max(0,g.cds[i]-dt)
  this.walk(dt)
  this.track.follow(g.hero,dt,dist(g.hero,b))
  g.classTick(dt)
  if(!this.active)return
  this.left-=dt
  if(this.warning){
   const c=this.cue,old=c.progress
   this.attackPose()
   if(c.progress>0&&!old)this.notice('launch',c)
   if(c.progress>0){
    if(c.rays){
     const times=c.rays.map(ray=>flightContact(ray,old,c.progress,prev,g.hero,c.radius,this.left,c.flight,dt))
     const earliest=Math.min(...times),first=earliest<=1?times.indexOf(earliest):-1
     if(first!==-1){c.contact=first;this.resolve(!!c.blocked);return}
    }else if(c.kind==='sweep'){
     // Continuous angular motion with a moving target. Clear behind the blade.
     for(let i=0;i<3;i++){
      const t=old+(c.progress-old)*i/3
      if(sweepMargin(c,between(prev,g.hero,(i+.5)/3),t,t+(c.progress-old)/3)<=0){
       this.resolve(!!c.blocked);return
      }
     }
    }
   }
   if(this.left<=0)this.resolve(c.rays||c.kind==='sweep'?true:this.safe)
   return
  }
  if(this.phase==='open'){
   b.pose=this.duration-this.left<.42?3:-1
   if(this.left<=0)this.recover(false)
   return
  }
  this.reposition()
  if(this.left<=0)this.warn()
 }
}

function crownLedger(s){
 return s.crown??={records:{},run:null,best:0}
}
function startRush(s){
 const book=crownLedger(s)
 if(book.run||!crownTotal(s))return false
 // Final round always belongs to the emperor. The opening five change each run.
 let order=[0,1,2,3,4]
 for(let i=4;i>0;i--){let j=rand(i+1);[order[i],order[j]]=[order[j],order[i]]}
 book.run={order:[...order,5],index:0,hearts:3,pool:0,bonus:false}
 return true
}
function rushOptions(s){
 const r=s.crown.run
 return {region:r.order[r.index],rank:rushOrder[r.index],seal:1,mode:'rush'}
}
function prepareRush(s,risk){
 const run=s.crown?.run
 if(!run||!run.index||run.prepared)return false
 run.prepared=true
 run.bonus=!!risk
 if(!risk)run.hearts=Math.min(4,run.hearts+1)
 return true
}
function crownDrop(world,region,rank,supreme){
 const s=world.s
 world.drop(world.hero,2)
 const p=world.pickups.pop(),item=p.g
 item.set=region
 const empty=[0,1,2,3,4,5].filter(slot=>!s.library[region*6+slot])
 if(empty.length)item.slot=choose(empty)
 if(supreme)item.grade=5
 item.rank+=1+rank*3
 item.power=Math.round((item.rank*8+18+rand(12))*(.68+item.grade*.13))
 p.name=itemLabel(item)
 world.collect(p)
 return item
}
function cashRush(world){
 const book=crownLedger(world.s),run=book.run
 if(!run||!run.pool)return []
 book.run=null
 return Array.from({length:run.pool},(_,i)=>crownDrop(world,run.order[i%run.index],rushOrder[run.index-1],true))
}
function settleCrown(world,battle){
 if(!battle.result||battle.paid||battle.mode==='drill')return null
 const {region,rank,mode,result,seal,hearts}=battle,s=world.s
 const book=crownLedger(s),run=mode==='rush'?book.run:null
 if(mode==='gate'&&(!world.kingReady||world.region!==region||world.gateRank!==rank))return null
 if(mode==='rush'&&(!run||run.order[run.index]!==region))return null
 battle.paid=true
 encounter(s,{id:KingIds[region],boss:true},result.won)
 s.seconds+=battle.elapsed
 if(!result.won){
  if(run)book.run=null
  return {lost:run?.pool||0}
 }
 const key=region*3+rank
 const rec=book.records[key]??={wins:0,best:Infinity,clean:false,swift:false,jobs:[]}
 const first=rec.wins===0,beat=result.time<rec.best,prevStars=crownStars(rec)
 rec.best=Math.min(result.time,rec.best);rec.wins++
 rec.clean||=result.clean;rec.swift||=result.swift
 rec.jobs[s.job]=(rec.jobs[s.job]||0)+1
 s.k++;s.jobKills++;s.boss++
 s.practice=battle.g.s.practice.slice()
 const oldGold=s.gold,oldJade=s.jade,oldPower=world.rating
 s.jade+=8+rank*6+(first?25:0)
 const count=3+rank+(first?1:0)+(seal===2?2:0)
 const items=Array.from({length:count},(_,i)=>crownDrop(world,region,rank,i===0&&first))
 if(result.clean)items.push(crownDrop(world,region,rank,true))
 if(battle.perfect)items.push(crownDrop(world,region,rank,true))
 if(mode==='gate'){
  world.cancel()
  if(world.bonuses)Relics.victory(world)
  world.breakthrough(region)
  world.q.count=1
  world.finish()
 }
 let banked=0
 if(run){
  run.index++;run.hearts=hearts;run.prepared=false
  run.pool+=1+(run.bonus?2:0);run.bonus=false
  book.best=Math.max(book.best,run.index)
  if(run.index===6){
   run.pool+=4;banked=run.pool
   items.push(...cashRush(world))
  }
 }
 return {first,beat,rec,items,banked,prevStars:first?0:prevStars,stars:crownStars(rec),
  gold:s.gold-oldGold,jade:s.jade-oldJade,power:world.rating-oldPower}
}
