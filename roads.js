'use strict'
// 赤沙西街同野外共用一套座標。舊 Terrain 嘅正數格、種子及任務位置不變。
// 戰事只由 Adventure.update 推進。所有時間以秒計，UI 唔參與結算。
const Pursuit={
 heat:[0,1,11,38,115,420,980,1900], strength:[0,7,30,80,160,300,500,1000],
 names:['太平','巡兵','六扇門','鐵騎','八將','禁軍封城','御駕親征','六境聯軍'],
 moves:['裂陣槍','赤炎劍','斷山斧','夜雨箭','狼牙衝','焚城','七星拳','冰河掌'],
 bonus:[50,100,300,500,1000,3000,10000], gifts:['疾風','刀氣','回轉','狂暴','無雙覺醒','震波','天下無敵']
}
const cityPoint=(x,y,name)=>({x,y,name})
const cityKey=(x,y)=>Math.round(x)+64+160*(Math.round(y)+4)
class Roads{
 constructor(g){
  this.g=g
  const saved=g.s.roads||{}
  this.d={version:1,id:0,stars:0,heat:0,red:false,seconds:0,chain:0,total:0,best:0,lifeKills:0,
   chainLeft:0,unseen:0,rise:false,starAge:0,counters:0,cuffs:0,why:'和平',broken:{},paid:{},...saved}
  this.army=[];this.pool=[];this.friends=[];this.civilians=[];this.shots=[];this.fx=[];this.events=[]
  this.blocks=new Map();this.props=[];this.bins=new Map();this.cadence=0;this.step=0;this.nextTell=0
  this.landmarks=[cityPoint(-8,41,'東城門'),cityPoint(-15,41,'赤沙市集'),cityPoint(-21,41,'醉月樓')]
  this.town()
  this.connect()
  if(saved.state){
   const p=saved.state
   if(p.seed===g.land.seed&&g.land.pass(p.x,p.y)){
    Object.assign(g.hero,posePoint(p))
    for(const k of Roads.vitals)if(p[k]!=null)g[k]=p[k]
    g.hp=Math.min(g.max,g.hp)
    g.divine.ready=p.ready||0;g.divine.until=p.until||0
    g.pickups.push(...p.drops)
    this.army=p.army;this.friends=p.friends;this.shots=p.shots
    this.civilians=p.civilians
    this.tell=p.tell;this.nextTell=p.nextTell
   }
  }
  delete this.d.state
 }
 static vitals=['clock','hp','rage','cds','guard','strike','healCd','rest','petCd','invul','stun','counterUntil','nextDodge','chargedUntil','combo','lastHit','blood','fire','cuts','blizzard','walls','beast']
 get active(){const d=this.d;return d.stars||d.red||d.cuffs||d.rising||d.war}
 get city(){return this.g.hero.x<0&&!this.g.s.raid&&!this.g.expedition}
 get enabled(){const g=this.g;return !g.social.war&&!g.social.duel&&!g.social.street?.red}
 get visible(){return this.enabled&&(this.active||this.city||this.g.hero.x<5)}
 save(){
  const g=this.g,d=this.d
  const data={...d}
  if(this.enabled&&(this.active||this.city||g.pickups.some(o=>o.event))){
   const state=data.state={...posePoint(g.hero),seed:g.land.seed,ready:g.divine.ready,until:g.divine.until,
    drops:g.pickups,army:this.army,friends:this.friends,shots:this.shots,civilians:this.civilians,tell:this.tell,nextTell:this.nextTell}
   for(const k of Roads.vitals)state[k]=g[k]
  }
  return data
 }
 log(type,details={}){
  const e={time:this.g.clock,type,...details}
  if(this.events.length>=128)this.events.splice(0,64)
  this.events.push(e);this.observe?.(e)
 }
 say(text){this.g.emit('message',text)}
 prop(x,y,name,hp=0){
  const o={x,y,name,max:hp,life:hp,key:cityKey(x,y),structure:true,world:true}
  const old=this.d.broken[o.key]
  if(old){o.life=old.life;o.dead=!o.life}
  this.props.push(o);this.blocks.set(o.key,o);return o
 }
 citizen(x,y,name,role,hp=12000,icon=3){
  const m={x,y,name,role,icon,world:true,home:point(x,y),face:1,max:hp,life:hp,uid:++this.d.id,cd:1}
  this.civilians.push(m);return m
 }
 town(){
  for(let y=2;y<=49;y++)if(Math.abs(y-41)>1&&y!==31)this.prop(-8,y,'城牆',960000)
  this.prop(-8,41,'東城門',420000)
  for(let y=38;y<=44;y++)this.prop(-19,y,y===41?'木門':'木牆',y===41?24000:170000)
  for(let x=-25;x<-19;x++)for(let y of [38,44])this.prop(x,y,'木牆',170000)
  this.prop(-22,42,'酒桌',16000);this.prop(-23,42,'木椅',6000)
  this.prop(-13,43,'貨攤',18000)
  this.citizen(-17,41,'赤鴉幫・狂刀','rival',76000,2)
  this.citizen(-13,42,'布商阿貞','merchant',18000,4)
  this.citizen(-12,40,'賣花娘','crowd')
  this.citizen(-10,42,'東門校尉','guard',165000,0)
  this.citizen(-21,40,'酒仙','master',264000,8)
 }
 connect(){
  const L=this.g.land
  if(!L||L.road===this)return
  L.road=this
  if(!this.g.s.raid&&!this.g.expedition){
   for(let y=40;y<=42;y++)for(let x=0;x<=3;x++)L.grid[x+y*L.w]=0
  }
 }
 block(x,y){
  const o=this.blocks.get(cityKey(x,y))
  if(!o||o.dead||o.name==='東城門'&&this.d.stars<5)return
  return o
 }
 pass(x,y){
  if(this.g.s.raid||this.g.expedition||x<-48||y<2||y>49)return false
  if(x===-8&&Math.abs(y-41)===1&&this.block(-8,41))return false
  return !this.block(x,y)
 }
 closest(p){
  for(let r=0;r<12;r++)for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++){
   if(Math.max(Math.abs(x),Math.abs(y))!==r)continue
   const a=Math.round(p.x)+x,b=Math.round(p.y)+y
   if(this.g.land.pass(a,b))return point(a,b)
  }
  return posePoint(this.g.hero)
 }
 // One reverse flood for the advancing formation. Path clicks use a separate scratch buffer.
 flood(p,field=new Int16Array(160*64)){
  const L=this.g.land,q=this.queue??=new Int16Array(field.length)
  field.fill(-1)
  let n=1;q[0]=cityKey(p.x,p.y);field[q[0]]=0
  for(let i=0;i<n;i++){
   const k=q[i],x=k%160-64,y=Math.floor(k/160)-4
   for(const [dx,dy] of V.slice(0,4)){
    const b=k+dx+dy*160
    if(field[b]===-1&&L.pass(x+dx,y+dy)){field[b]=field[k]+1;q[n++]=b}
   }
  }
  return field
 }
 toward(p,flow){
  let k=cityKey(p.x,p.y),v=flow[k],best=k
  if(v<=0)return null
  for(let n of [k+1,k-1,k+160,k-160])if(flow[n]>=0&&flow[n]<v){v=flow[n];best=n}
  return best===k?null:point(best%160-64,Math.floor(best/160)-4)
 }
 path(a,b){
  const dest=this.closest(b),flow=this.flood(dest),out=[]
  let p=a
  while((p=this.toward(p,flow))&&out.length<300)out.push(p)
  return out
 }
 crime(n,why){
  const {d,g}=this
  d.why=why;d.heat+=n;d.unseen=0;d.last=posePoint(g.hero)
  if(!d.stars)this.star(1)
 }
 star(n){
  const {d,g}=this
  d.stars=n;d.starAge=0
  if(!n){d.heat=0;d.red=false;d.unseen=0;d.chain=0;this.tell=null}
  this.flow=null
  this.log('stars',{stars:n,why:d.why})
  this.say((n?'★'.repeat(n)+' ':'')+Pursuit.names[n]+' · '+d.why)
 }
 targetable(m){return m&&!m.dead&&!m.friend&&(m.hostile||m===this.mark)}
 near(p,r){
  if(!this.d.red)return []
  const list=[]
  for(let m of this.army)if(!m.dead&&dist(m,p)<=r)list.push(m)
  for(let m of this.civilians)if(this.targetable(m)&&dist(m,p)<=r)list.push(m)
  return list
 }
 draw(m){
  const {g,d}=this
  if(!this.enabled||!m||m.dead||m.friend||g.stun||g.wait||d.cuffs||dist(g.hero,m)>4.6)return false
  if(g.s.level<40){this.say('開紅要 Lv.40');return false}
  if(m.player&&!m.world){
   if(!m.scout&&!g.social.street.hostile(m)){this.say('同門同隊受保護');return false}
   const peer=m
   m=this.citizen(m.x,m.y,m.name,m.scout?'guard':'peer',m.scout?360000:180000,m.icon)
   m.peer=peer.id;peer.dead=45
  }
  if(!d.stars){d.total=0;d.rise=false;d.counters=0;d.chain=0}
  const held=g.press;g.cancel();g.press=held
  d.red=true;this.mark=m
  if(!m.structure)m.hostile=true
  this.crime(m.role==='guard'?7:2,m.structure?'破壞':'拔刀')
  g.face=m.x>=g.hero.x?1:-1
  this.say('開紅 · PK 落敗有機會跌身上裝備！')
  if(!g.cds[0])g.manualSkill(0)
  else this.buffer=g.clock+.6
  return true
 }
 talk(m){
  if(m.structure)return this.say(m.name+' · 長按擊破')
  this.say(m.name+'：'+(this.d.stars?'快走呀！':'往西係酒樓，往北入皇城。'))
 }
 sheath(){
  this.d.red=false;this.mark=null;this.g.cancel()
  this.say('已收刀 · 追兵未散，離開視線')
 }
 smash(o,damage){
  if(!o||!o.max||o.dead)return
  o.life=Math.max(0,o.life-damage)
  this.d.broken[o.key]={life:o.life,until:this.d.seconds+120}
  if(!o.life){
   o.dead=true;this.flow=null
   this.fxAt(o,'wood',1)
   this.log('break',{name:o.name});this.crime(2,'撞破'+o.name)
  }
 }
 fxAt(p,kind,r=.6){
  if(this.fx.length<96)this.fx.push({...posePoint(p),kind,r,age:0})
 }
 hit(m,damage,ally=false){
  const {g,d}=this
  if(!m||m.dead||!d.red&&!ally)return
  if(m.structure)return this.smash(m,damage)
  if(m.armour&&m.broken<=g.clock){damage*=.55;m.armour=Math.max(0,m.armour-1);if(!m.armour)m.broken=g.clock+2}
  if(m.broken>g.clock||m.lift>0||m.down>0)damage*=1.48
  if(m.poison>0)damage*=1.21
  damage=Math.max(1,Math.round(damage))
  m.life-=damage;m.flash=.12;m.engaged=g.clock
  this.damage=(this.damage||0)+damage;this.struck=(this.struck||0)+1
  if(m.life>0)return
  m.life=0;m.dead=true
  if(m.home)m.recover=d.seconds+45
  if(ally)return
  d.total++;d.lifeKills++;d.chain++;d.chainLeft=8;d.best=Math.max(d.best,d.chain)
  if(d.chain===10000)d.invincible=true
  const index=Pursuit.bonus.indexOf(d.chain)
  if(index>=0){this.say(d.chain+' 連斬 · '+Pursuit.gifts[index]);g.emit('lightning',g.hero)}
  this.crime(m.rank>=0?5:m.home?3:1,m.rank>=0?'斬將':'斬殺')
  g.rage=Math.min(100,g.rage+2);g.divine.kill()
  this.reward(m)
 }
 reward(m){
  const {d,g}=this,F=g.social
  const day=huntDay(Date.now())
  if(d.day!==day){d.day=day;d.coins=0;d.rare=0}
  let share=1
  if(m.peer!=null&&F.data.roster[m.peer]){
   const v={id:m.peer};share=F.street.share(v)
   F.data.roster[m.peer].defeats=(F.data.roster[m.peer].defeats||0)+1
   const lost=F.data.loot.findIndex(x=>x.id===v.id&&x.job===g.s.job)
   if(lost>=0)F.reclaim(lost,true)
   F.log('街頭擊倒 '+m.name+' · 第 '+d.total+' 斬')
  }else if(m.rank>=0||m.home){
   if(d.rare>=12)return
   d.rare++
  }else{
   if(d.total%8||d.coins>=240)return
   d.coins++
  }
  if(!share)return
  g.drop(m,m.rank>=0?2:m.home?1:0)
  const o=g.pickups.at(-1)
  if(!m.home&&!(m.rank>=0)){o.g=null;o.xp=5;o.gold=12;o.jade=0;o.name='銅錢'}
  if(share<1){if(rnd()>=share)o.g=null;for(const k of ['gold','jade','xp'])o[k]=Math.floor(o[k]*share)}
  o.event='soldier-'+m.uid
  this.log('drop',{id:o.event})
 }
 collect(o){
  const d=this.d
  if(d.paid[o.event])return false
  d.paid[o.event]=1
  this.log('loot',{id:o.event})
  return true
 }
 knock(m,a,force){
  if(m.structure||m.armour>0)return
  m.vx=Math.cos(a)*force;m.vy=Math.sin(a)*force;m.air=force>8?.44:0
  if(m.dead&&this.fx.length<96)this.fx.push({...posePoint(m),kind:'body',icon:m.icon,vx:m.vx,vy:m.vy,age:0})
 }
 fly(m,dt){
  const x=m.x+m.vx*dt,y=m.y+m.vy*dt,L=this.g.land
  if(!L.pass(x,y)){
   this.smash(this.block(x,y),Math.round(this.g.atk*24000))
   m.vx=m.vy=0;m.broken=this.g.clock+1.5
   if(m.world&&!m.dead)this.hit(m,this.g.atk*4800)
   this.fxAt(m,'wood');return
  }
  const other=this.bins.get(cityKey(x,y))
  if(other&&other!==m&&!other.dead&&!other.vx&&!other.vy&&!other.armour){
   other.vx=m.vx*.58;other.vy=m.vy*.58;other.stopped=.23
  }
  m.x=x;m.y=y;m.vx*=.82;m.vy*=.82
  if(Math.abs(m.vx)+Math.abs(m.vy)<1)m.vx=m.vy=0
 }
 swing(i,mult,angle,charge=0){
  const {g,d}=this,h=g.hero,j=g.s.job
  if(!d.red||g.auto||i===1)return
  const sweep=!i&&++this.cadence%3===0,heavy=sweep||i===3||charge>0
  const r=(charge?4:i===3?8:i===2?5:i===4?2:sweep?4.6:[2.75,5,4.7][j])+(d.chain>=100?1:0)
  const m=this.mark&&!this.mark.dead?this.mark:g.nearest(this.near(h,r),h,()=>true)
  const a=angle??g.sweepAngle??(m?aimAngle(h,m):g.face>0?0:Math.PI)
  const power=(charge||[sweep?17600:[10600,9900,9280][j],0,27000,67500,12200][i])*g.atk*mult
  const crit=rnd()<.17+g.traits.crit+g.mods[4]*.04
  const scale=(crit?1.6:1)*(d.chain>=500?1.48:1)*(d.invincible?1.08:1)*(g.counterUntil>=g.clock?2.45:1)
  let hits=0
  for(const v of this.near(h,r)){
   if(!heavy&&!i&&Math.cos(aimAngle(h,v)-a)<-.14)continue
   if(!g.land.clear(h,v))continue
   let damage=power*scale
   if(g.bonuses)damage=Relics.strike(g,v,damage,crit,i)
   if(sweep&&v.life<=v.max*.18)damage=Math.max(damage,v.life*2)
   if(j===1&&i===2)v.stopped=1.25
   if(j===2){v.poison=4;v.dot=.3}
   this.hit(v,damage);hits++
   this.knock(v,aimAngle(h,v),heavy?14:i===2||v===this.mark?12:2)
  }
  for(const o of this.props)if(!o.dead&&dist(h,o)<Math.min(r,3.2)&&(o===this.mark||/門|貨攤|椅|桌/.test(o.name))){
   this.smash(o,power*scale);hits++
  }
  if(!i)g.cds[0]*=d.chain>=50?.6:.8
  if(d.chain>=300&&i)g.cds[i]*=.72
  if(i===3)g.cds[3]=Math.max(2.5,g.cds[3])
  if(!hits)return
  g.rage=Math.min(100,g.rage+8);g.strike=.24;g.combo++;g.lastHit=g.clock
  g.hp=Math.min(g.max,g.hp+Math.min(g.max*.032,power*g.vamp*hits))
  if(heavy)this.impact(i===3?7:r,crit)
  if(!i)g.emit('cut',h)
 }
 impact(r,crit){
  const g=this.g
  this.fxAt(g.hero,'crack',r)
  g.emit('roadImpact',{pause:g.freeze(.055),crit})
 }
 enlist(rank=-1){
  const {g,d}=this,h=g.hero,id=++d.id,leader=rank>=0
  const a=leader?rank*Math.PI/4:id*2.39996
  const r=leader?4.2:5.35+id%23*.13
  let p
  for(let i=0;i<18;i++){
   p=radialPoint(h,a+i*.58,r)
   if(g.land.pass(p.x,p.y)&&(!this.flow||this.flow[cityKey(p.x,p.y)]>0))break
   p=null
  }
  if(!p)p=this.closest(radialPoint(h,a,r))
  const role=leader?'general':d.stars>=3&&id%5===0?'bow':d.stars>=3&&id%4===0?'horse':'guard'
  const max=leader?880000+rank*40000:11000+6500*d.stars
  const m=this.pool.pop()||{}
  Object.assign(m,p,{uid:id,world:true,hostile:true,role,rank,icon:leader?rank:id%9,
   name:leader?PatrolNames[rank]:role==='bow'?'弓手':role==='horse'?'鐵騎':Pursuit.names[d.stars],
   face:1,dead:false,life:max,max,armour:leader?5:0,elite:leader,broken:0,
   cd:.55+id%31*.06,speed:(role==='horse'?5.6:leader?3.9:2.45+id%19*.077),
   flash:0,stopped:0,lift:0,air:0,down:0,poison:0,vx:0,vy:0,engaged:-10,attack:0})
  this.army.push(m);return m
 }
 fill(){
  const {d,army}=this
  let mask=0,count=0
  for(const m of army){
   if(m.dead||count>=Pursuit.strength[d.stars]){if(this.pool.length<1000)this.pool.push(m);continue}
   if(m.rank>=0)mask|=1<<m.rank
   army[count++]=m
  }
  army.length=count
  if(d.stars>=4)for(let i=0;i<8;i++)if(!(mask>>i&1))this.enlist(i)
  if(d.unseen<2)while(army.length<Pursuit.strength[d.stars])this.enlist()
 }
 cue(m){
  const {g}=this
  this.tell={...posePoint(g.hero),uid:m.uid,name:m.name+'・'+Pursuit.moves[m.rank],left:1.15,r:2.4+m.rank%3*.45}
 }
 resolve(dt){
  const {g,d}=this,t=this.tell
  if(!t)return
  const m=this.army.find(v=>v.uid===t.uid&&!v.dead)
  if(!m){this.tell=null;return}
  t.left-=dt
  if(t.left>1e-7)return
  this.tell=null;this.nextTell=g.clock+1.35
  const inside=p=>p&&dist(p,t)<t.r
  if((inside(g.hero)||g.dodge&&inside(g.departure))&&g.perfect(m,g.clock)){
   for(const v of this.near(g.hero,4)){
    v.broken=g.clock+2;v.armour=0
    this.hit(v,27000*g.atk);this.knock(v,aimAngle(g.hero,v),12)
   }
   g.rage=100;g.cds[3]=0;d.counters++
   this.log('counter',{uid:m.uid});this.say('破陣 · 滿怒！撳無雙')
  }else if(inside(g.hero))g.harm(13500+m.rank*1600,m)
 }
 unit(m,dt,target){
  const {g,d}=this,h=g.hero
  m.cd-=dt;m.flash-=dt;m.attack-=dt;m.stopped-=dt
  if(m.poison>0){
   m.poison-=dt;m.dot-=dt
   if(m.dot<=0){m.dot+=.75;this.hit(m,4880*g.atk*g.factor(3));if(m.dead)return}
  }
  if(m.air>0){
   m.air-=dt;m.lift=.95*Math.sin(Math.max(0,m.air)*Math.PI/.44)
   if(m.air<=0){m.down=.45;m.lift=0}
  }else if(m.down>0)m.down-=dt
  if(m.vx||m.vy){this.fly(m,dt);return}
  if(m.stopped>0||m.down>0||m.air>0||this.tell?.uid===m.uid)return
  const dx=target.x-m.x,dy=target.y-m.y,r=Math.sqrt(dx*dx+dy*dy)
  m.face=dx<0?-1:1
  const ranged=m.role==='bow',reach=ranged?5.4:1.06+(m.uid%5)*.14
  if(m.rank>=0&&r<4&&!this.tell&&this.nextTell<=g.clock&&g.land.clear(m,h))this.cue(m)
  if(r>reach||!g.land.clear(m,target)){
   const dest=this.flow&&r>2&&this.toward(m,this.flow)
   const step=(m.speed||3)*dt
   if(!dest||r<4&&g.land.clear(m,target))g.move(m,dx,dy,step)
   else g.move(m,dest.x-m.x,dest.y-m.y,step)
  }else if(m.cd<=0&&r<=reach&&target===h){
   m.engaged=g.clock;m.cd=1.45+m.uid%9*.11;m.attack=.24
   const damage=m.rank>=0?2450:390+55*d.stars
   if(ranged)this.shoot(m,h,damage)
   else g.harm(damage,m)
  }
  const key=cityKey(m.x,m.y),other=this.bins.get(key)
  if(other){
   const x=m.x-other.x,y=m.y-other.y
   if(x*x+y*y<.32)g.move(m,x||.02,y||-.02,.11)
  }
  this.bins.set(key,m)
 }
 shoot(m,h,damage){
  const a=aimAngle(m,h)
  this.shots.push({...posePoint(m),dx:Math.cos(a)*9,dy:Math.sin(a)*9,damage,ttl:1.2,uid:m.uid})
 }
 capture(m){
  const {g,d}=this
  if(d.cuffs||d.rising)return
  if(m&&d.stars>=4&&!d.rise){
   d.rise=true;d.rising=.85;g.hp=0;return
  }
  if(m&&(m.role==='rival'||m.role==='peer')&&g.s.equipped.some(Boolean)){
   const id=m.peer??17,item=g.social.loseTo({id})
   if(item)g.social.log(m.name+' 奪去 '+itemLabel(item))
  }
  d.cuffs=12;d.red=false;g.cancel();g.hp=Math.max(1,g.hp);d.why='被捕'
  this.star(0);this.say('被捕 · 服刑 12 秒或按突掙脫')
  g.s.gold-=Math.min(500,g.s.gold)
 }
 tick(dt){
  const {g,d}=this,h=g.hero
  d.seconds+=dt
  if(!this.enabled)return
  const area=this.place()
  if(area!==this.area){if(this.area)this.log('cross',{from:this.area,to:area});this.area=area}
  if(!this.active&&!this.city&&!this.army.length&&!this.fx.length)return
  if(this.buffer&&g.clock<=this.buffer&&!g.cds[0]){this.buffer=0;g.manualSkill(0)}
  if(d.chain&&(d.chainLeft-=dt)<=0)d.chain=0
  for(let i=this.fx.length-1;i>=0;i--){
   const o=this.fx[i];o.age+=dt
   if(o.vx||o.vy)this.fly(o,dt)
   if(o.age>(o.kind==='crack'?1.6:.42))this.fx.splice(i,1)
  }
  if(++this.step%20===0)for(const key in d.broken){
   const o=this.blocks.get(+key)
   if(o&&d.broken[key].until<=d.seconds&&dist(o,h)>2){
    o.life=o.max;o.dead=false;delete d.broken[key];this.flow=null
   }
  }
  for(const v of this.civilians){
   if(v.dead){
    if(v.recover<=d.seconds){Object.assign(v,v.home,{dead:false,life:v.max,hostile:false,vx:0,vy:0})}
    continue
   }
   if(v.hostile&&d.stars)this.unit(v,dt,h)
   else if(d.stars&&dist(v,h)<6&&g.land.clear(v,h)){
    if(!v.alarm){v.alarm=d.seconds+1.6;v.flee=true}
    if(v.alarm>0&&d.seconds>=v.alarm){this.crime(2,'目擊報官');v.alarm=-1}
    if(v.flee)g.move(v,v.x-h.x,v.y-h.y,dt*2.3)
   }else if(!d.stars){v.alarm=0;v.flee=false;v.hostile=false;g.move(v,v.home.x-v.x,v.home.y-v.y,dt)}
  }
  if(!d.stars){if(this.army.length)this.fill();return}
  d.starAge+=dt
  if(d.heat>=Pursuit.heat[d.stars+1]&&d.starAge>[0,4,5,5,9,6,7][d.stars])this.star(d.stars+1)
  if(!this.flow||this.step%6===0)this.flow=this.flood(d.unseen>1?d.last:h,this.flow||undefined)
  let seen=false,nearest=Infinity,close=0
  this.bins.clear()
  this.resolve(dt)
  for(const m of this.army){
   if(m.dead)continue
   const r=dist(m,h)
   if(r<nearest){nearest=r;this.closestEnemy=m}
   if(r<3)close++
   if(!seen&&r<7.8&&g.land.clear(m,h))seen=true
   if(r>12&&this.step%4!==m.uid%4)continue
   this.unit(m,r>12?dt*4:dt,d.unseen>1?d.last:h)
   if(d.rising||d.cuffs)return
  }
  this.close=close
  if(seen){d.last=posePoint(h);d.unseen=0}
  else if((d.unseen+=dt)>8){
   d.why='甩開追兵';d.heat=Pursuit.heat[d.stars-1];this.star(d.stars-1);d.unseen=2
  }
  for(let i=this.shots.length-1;i>=0;i--){
   const o=this.shots[i];o.x+=o.dx*dt;o.y+=o.dy*dt
   const hit=dist(o,h)<.48
   if(hit)g.harm(o.damage,o)
   if(hit||!g.land.pass(o.x,o.y)||(o.ttl-=dt)<=0)this.shots.splice(i,1)
  }
  this.fill()
  if(this.damage){this.log('damage',{sum:this.damage,hits:this.struck});this.damage=this.struck=0}
 }
 hold(dt){
  const {g,d}=this
  if(d.rising){
   d.rising=Math.max(0,d.rising-dt)
   if(!d.rising){g.hp=.8*g.max;g.rage=100;g.invul=3;g.cds[3]=0;this.say('再起！三秒無敵')}
   return true
  }
  if(d.cuffs){
   d.cuffs=Math.max(0,d.cuffs-dt)
   if(!d.cuffs){g.hp=.6*g.max;this.say('刑滿釋放')}
   return true
  }
 }
 place(){
  const h=this.g.hero
  return !this.city?this.g.title:h.x>-8?'赤沙城郊':h.x<-19&&h.y>=38&&h.y<=44?'醉月樓':'赤沙市集'
 }
}
