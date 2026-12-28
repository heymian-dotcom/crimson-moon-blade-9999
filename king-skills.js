'use strict'
// One attack model for the hero, the team and unaligned players on the map.
// Everything including telegraphs, cover and moving projectiles is world-space.
const fieldArtNames={
 rain:'碎星墜',wheel:'萬刃輪',pincer:'兩翼夾殺',train:'三軍衝鋒',
 fire:'撼地飛撲',lane:'追身突襲',fan:'裂空齊射',tide:'冥海巨浪',eggs:'浴火鳳卵',
 mirage:'九尾幻殺',sword:'斬天雷劍',claw:'裂地橫掃'
}
const fieldSignature=['fire','lane','tide','eggs','mirage','sword']
const fieldArtTip={
 rain:'避開落石',wheel:'穿過刃隙',pincer:'避開交叉點',train:'走入空隙',
 fire:'離開爪印',lane:'打橫閃',fan:'避開射線',tide:'走入「生」字陣',eggs:'點鳳卵扑火',
 mirage:'避開三路狐火',sword:'劍停低就閃',claw:'繞背或退後'
}
class FieldArts{
 constructor(hunt){
  this.f=hunt;this.g=hunt.g;this.b=hunt.boss
  this.track=new HunterTrack(this.g.hero)
  this.cool=.82;this.turn=0;this.breakTime=0;this.cue=null;this.rage=false;this.previous=''
  this.b.path=[];this.b.seek=0
 }
 cancel(){this.cue=this.b.assault=null;this.b.air=0;this.b.pose=-1;this.b.moving=false}
 get fighters(){
  const {f,g}=this
  return [...(g.stun?[]:[g.hero]),...f.rivals.filter(v=>!v.dead&&!v.fled),...f.allies.filter(v=>!v.dead)]
 }
 target(){
  const {g,f,b}=this,leader=f.F.list[f.winner]
  if(f.world?.active&&f.lastAttack<0&&leader?.invader&&!leader.dead&&dist(leader,b)<8)return leader
  if(!g.stun&&dist(g.hero,b)<8.7&&(this.turn<2||this.turn%3!==2&&!g.auto))return g.hero
  if(leader?.invader&&!leader.dead&&dist(leader,b)<7)return leader
  const contenders=f.fighters.filter(v=>dist(v,b)<6.7)
  if(contenders.length&&(!this.turn||this.turn%3===2||g.stun))return contenders.sort((a,c)=>f.score(c)-f.score(a))[0]
  return g.stun?g.nearest(this.fighters,b):g.hero
 }
 choice(p){
  const {g,b,f,track:t}=this,d=dist(b,p),id=f.region
  if(!this.turn||this.turn%3===0)return fieldSignature[id]
  if(id===0&&this.turn%3===1||id===3&&this.turn%3===1)return 'fan'
  if(this.turn===1&&id===1)return 'lane'
  const trapped=g.walls.some(w=>w.segments.some(z=>dist(z,b)<w.radius))
  if(trapped||d>4.65||t.kiting>.7)return this.previous==='lane'?'fire':'lane'
  if(t.streak>=2&&this.previous!=='fan')return 'fan'
  if(d<2.8&&this.previous!=='claw'||t.pressure>1.1&&d<3.5)return 'claw'
  return this.previous==='fire'?'fan':'fire'
 }
 ray(start,to,angle=0,reach=7.2){
  const a=aimAngle(start,to)+angle,end=fieldFoot(this.g.land,start,a,reach)
  return {start:posePoint(start),end,angle:a,len:dist(start,end)}
 }
 warn(target){
  const {g,f,b,track}=this,k=this.choice(target),L=g.land
  const threat=target===g.hero?track.forecast(target,k==='fire'?.92:.56):target
  const to=L.clear(b,threat)?posePoint(threat):posePoint(target)
  const pace=(this.rage?.86:1)*(1-.06*g.gateRank)
  const c=this.cue={k,origin:posePoint(b),mark:to,read:posePoint(target),target,charge:0,progress:0,age:0,face:target.x>b.x?1:-1,
   radius:1.9,rays:[],hits:new Set(),last:new Map(),power:.286,wind:1.1,flight:.77}
  if(k==='rain'){
   const a=aimAngle(b,to)
   c.zones=[to,...[0,1,2,3].map(i=>fieldFoot(L,to,a+i*Math.PI/2,2.55))]
   c.radius=1.21;c.wind=1.15;c.flight=.78;c.power=.37
  }else if(k==='wheel'){
   const count=this.rage?12:9
   for(let i=0;i<count;i++)c.rays.push(this.ray(b,to,i*Math.PI*2/count,7))
   c.radius=.39;c.wind=1.29;c.flight=1.38
  }else if(k==='pincer'){
   c.rays=[-1,1].map(s=>this.ray(fieldFoot(L,b,aimAngle(b,to)+s*1.54,3.48),to,0,8))
   c.wind=1.1;c.flight=1.16;c.power=.34;c.radius=.66
  }else if(k==='train'){
   const a=aimAngle(b,to)
   for(const side of [-1,0,1]){
    const src=fieldFoot(L,b,a+Math.PI/2*side,side?2.52:0)
    c.rays.push(this.ray(src,radialPoint(src,a,7),0,7))
   }
   c.radius=.74;c.wind=1.37;c.flight=1.18;c.power=.35
  }else if(k==='fire'){
   c.radius=this.rage?2.24:1.94;c.power=.36;c.wind=.95;c.flight=.85
  }else if(k==='lane'){
   c.rays=[this.ray(b,to,0,Math.min(7,dist(b,to)+2.5))]
   c.mark=c.rays[0].end;c.wind=1.12;c.flight=.73;c.radius=.96;c.power=.32
  }else if(k==='claw'){
   c.axis=aimAngle(b,to);c.arc=1.37;c.radius=3.48;c.edge=.24;c.direction=this.turn%2?1:-1
   c.wind=.91;c.flight=.76;c.power=.26
  }else if(k==='fan'||k==='mirage'){
   c.wind=1.32;c.flight=1.22
   c.power=.286;c.radius=k==='mirage'?.61:.405
   if(k==='mirage'){
    c.clones=[-1,1].map(side=>fieldFoot(L,b,aimAngle(b,target)+side*1.53,2.48))
    c.rays=[...c.clones,b].map((p,i)=>this.ray(p,to,(i-1)*.025))
   }else{
    const n=this.rage?7:5
    for(let i=0;i<n;i++)c.rays.push(this.ray(b,to,(i-(n-1)/2)*.34))
   }
  }else if(k==='tide'){
   c.wind=1.53;c.flight=1.16;c.radius=1.47;c.power=.39
   c.mark=fieldExit(L,target,aimAngle(target,b)+1.14,2.73)
  }else if(k==='eggs'){
   c.wind=1.87;c.flight=.68;c.radius=2.16
   c.eggs=[0,1,2].map((n)=>({...fieldExit(L,target,2.094*n+.45,n===0?.92:2),out:false}))
  }else if(k==='sword'){
   c.wind=1.56;c.flight=.66;c.radius=1.88;c.power=.408
  }
  if(f.expedition){
   const level=f.expedition.depth-1
   c.wind*=1-Math.min(.26,level*.033)
   c.power*=1.18+Math.min(1,level*.075)
  }
  c.wind*=pace;c.flight*=pace;c.total=c.wind+c.flight
  for(let a of this.fighters)c.last.set(a,posePoint(a))
  b.assault={action:k==='lane'||k==='fire'?k:'shot',from:c.origin,to:c.mark,progress:0,charge:0}
  b.face=c.face;b.pose=0;b.moving=false
  this.turn++;c.interruptible=this.turn%3===0;this.previous=k
  g.emit('huntCue',c)
  for(const v of this.fighters){
   if(v===g.hero||this.clear(c,v)>0||(v.id+this.turn)%4<2)continue
   const dir=aimAngle(b,v)+(k==='lane'||k==='fan'||k==='mirage'?Math.PI/2:0)
   v.evade=k==='tide'?c.mark:fieldExit(L,v,dir,2.27)
   v.evadeUntil=f.time+Math.min(1.45,c.total*.64)
  }
 }
 clear(c,p){
  if(c.zones)return Math.min(...c.zones.map(mark=>dist(mark,p)-c.radius))
  if(c.k==='tide')return Math.max(c.radius-dist(c.mark,p),dist(c.origin,p)-7.3)
  if(c.k==='eggs')return Math.min(...c.eggs.filter(e=>!e.out).map(e=>dist(e,p)-c.radius))
  if(c.k==='claw')return sweepMargin(c,p,c.progress,1)
  if(c.rays.length)return Math.min(...c.rays.map(r=>pathDistance(p,between(r.start,r.end,c.progress),r.end)-c.radius))
  return dist(c.mark,p)-c.radius
 }
 get counter(){
  const c=this.cue,h=this.g.hero
  if(!c||c.hits.has(h)||this.g.cds[1]>0||this.clear(c,h)>0)return false
  const left=c.total-c.age
  if(c.rays.length)return c.rays.some(ray=>{
   const p=between(ray.start,ray.end,c.progress)
   return pathDistance(h,p,ray.end)<=c.radius&&Math.max(c.wind-c.age,0)+Math.max(0,dist(p,h)-c.radius)*c.flight/(ray.len||.1)<=GuardTime.shield
  })
  if(c.k==='claw'){
   const at=.5+sweepBearing(c,h)/(2*c.arc)
   return c.wind+clamp(at,0,1)*c.flight-c.age<=GuardTime.shield
  }
  return left<=GuardTime.shield
 }
 egg(p){
  const c=this.cue
  if(!c?.eggs)return false
  const v=this.g.nearest(c.eggs,p,e=>!e.out&&dist(point(e.x,e.y-.42),p)<1.08)
  if(!v)return false
  v.out=true;this.g.manualAttack();this.g.emit('eggOut',v)
  if(c.eggs.every(e=>e.out))this.reflect()
  return true
 }
 reflect(){
  const {f,g,b}=this
  this.breakTime=Math.max(this.breakTime,2.22);f.parries++;g.rage=100
  this.cancel();this.cool=.33;b.pose=3
  g.emit('fieldParry',b)
  f.log('反震破防 · 傷害 +45%')
  f.hit(b,Math.round(g.atk*25000),true,false)
 }
 impact(p,c,when=this.g.clock){
  const {g,b,f}=this
  if(c.hits.has(p))return
  c.hits.add(p)
  const a=aimAngle(c.origin,p)
  if(p===g.hero){
   if(g.perfect(b,when)){if(!g.dodging)this.reflect();return}
   const solid=g.invul<=0&&g.guard<=0
   const bonus=1+(this.rage?.21:0)+g.gateRank*.065
   const armor=clamp(.88+(.11*(g.region+1))/g.atk,.6,1.18)
   g.harm(g.max*c.power*bonus*armor,b,when)
   if(solid&&!g.stun)for(let i=0;i<4;i++)g.move(p,Math.cos(a),Math.sin(a),.21)
  }else{
   f.wound(p,Math.round(p.max*c.power*.54),b)
   if(!p.dead){
    p.stopped=.25;p.hold=0
    for(let i=0;i<3;i++)g.move(p,Math.cos(a),Math.sin(a),.19)
   }
  }
  g.emit('fieldSmash',{at:posePoint(p),quick:true,hit:p===g.hero,m:b})
 }
 advance(c,dt,prev){
  const {b,g,f}=this,old=c.progress
  c.age+=dt
  c.charge=clamp(c.age/c.wind,0,1);c.progress=clamp((c.age-c.wind)/c.flight,0,1)
  if(c.k==='sword'&&c.charge<.58&&!c.target.dead&&dist(c.target,b)<7)Object.assign(c.mark,posePoint(c.target))
  const p=c.progress
  Object.assign(b.assault,{progress:p,charge:c.charge})
  if(!old&&p>0)g.emit('huntLaunch',c)
  if((c.k==='lane'||c.k==='fire')&&p>0){
   const pos=lungePose(c.origin,c.mark,p,c.k,c.face)
   if(g.land.pass(pos.x,pos.y))Object.assign(b,pos)
  }else{
   b.pose=c.charge<.51?0:!p?1:p<.78?2:3
   b.air=Math.sin(Math.PI*c.age/c.total)*(['sword','eggs','tide'].includes(c.k)?.66:.21)
   if(c.k==='claw'&&p)b.face=Math.cos(sweepAngle(c,p))>0?1:-1
  }
  for(let soul of this.fighters){
   const before=soul===g.hero?prev:c.last.get(soul)||soul
   if(p&&!c.hits.has(soul)){
    const contact=(from,to)=>{
     if(c.rays.length)return Math.min(...c.rays.map(ray=>projectileFraction(ray,old,p,from,to,c.radius)))
     if(c.k==='claw'){
      if(g.land.clear(c.origin,to))for(let i=0;i<5;i++){
       if(sweepMargin(c,to,old+(p-old)*i/5,old+(p-old)*(i+1)/5)<=0)return (i+.5)/5
      }
      return Infinity
     }
     return p===1&&this.clear(c,to)<=0?1-(c.age-c.total)/dt:Infinity
    }
    const time=t=>g.clock-(1-t)*(g.dt||dt)
    const hit=contact(before,soul)
    if(hit<=1)this.impact(soul,c,time(hit))
    else if(soul===g.hero&&g.dodging&&g.parryUntil>=g.clock-(g.dt||dt)){
     const echo=contact(g.shadowAt,g.shadowAt)
     if(echo<=1)g.perfect(b,time(echo))
    }
    if(this.cue!==c)return
   }
   c.last.set(soul,posePoint(soul))
  }
  if(p<1)return
  if(c.target===g.hero&&!c.hits.has(g.hero))this.track.note(c.read,g.hero)
  const bursts=c.zones?c.zones:c.eggs?c.eggs.filter(v=>!v.out):c.rays.length?c.rays.map(r=>r.end):[c.k==='tide'||c.k==='claw'?c.origin:c.mark]
  for(let [i,at] of bursts.entries())g.emit('fieldSmash',{at,m:b,quick:bursts.length>1,quiet:i>0,hit:false})
  this.cancel();b.pose=3
  this.cool=f.region===1&&c.k==='lane'&&this.turn%3===1?.31:this.rage?.58:1.04
  b.attacking=.28
 }
 tick(dt,prev){
  const {f,b,g}=this
  if(!f.alive)return
  g.recoverStance(b,dt)
  if(b.slide){g.slide(b,dt);return}
  b.flash=Math.max(0,b.flash-dt);b.attacking=Math.max(0,b.attacking-dt)
  this.track.follow(g.hero,dt,dist(b,g.hero))
  if(!this.rage&&b.life<=b.max*.5){this.rage=true;f.log(b.name+' 狂暴！');g.emit('fieldRage',b)}
  if(this.breakTime>0){this.breakTime-=dt;if(!this.cue)return}
  if(this.cue){this.advance(this.cue,dt,prev);return}
  b.stopped=Math.max(0,b.stopped-dt)
  if(b.stopped>0)return
  this.cool-=dt
  const target=this.target()
  if(!target)return
  const d=dist(target,b)
  if(this.cool<=0&&d<6.29&&g.land.clear(b,target)){
   this.warn(target);return
  }
  if(!b.attacking)b.pose=-1
  const burn=g.walls.some(w=>w.segments.some(p=>dist(p,b)<w.radius+.2))
  const flank=d<3.62&&this.cool>0&&this.turn>0&&(burn||this.track.pressure>.48||f.region===1)
  if(flank){
   const a=aimAngle(target,b)+(this.turn%2?1.32:-1.32)
   const foot=fieldFoot(g.land,target,a,burn?3.54:2.46)
   if(g.land.clear(b,foot))b.moving=g.move(b,foot.x-b.x,foot.y-b.y,dt*3.27)
  }else b.moving=!f.F.walk(b,target,2.35,dt,this.rage?3.43:2.73)
  if(Math.abs(target.x-b.x)>.1)b.face=Math.sign(target.x-b.x)
 }
}
