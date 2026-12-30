'use strict'
// 百人圍城只收職業、視窗同亂數種子。戰局、敵軍、計分都唔寫入江湖存檔。
class TideBattle{
 constructor({job=0,width=393,height=659,seed=1}={}){
  this.seed=seed>>>0
  this.job=job
  this.hero={x:0,y:0,face:1}
  this.enemies=[];this.fx=[]
  this.elapsed=0;this.hp=100;this.rage=0
  this.kills=this.generals=this.counters=this.best=this.combo=0
  this.serial=this.attacks=this.chainTime=this.swing=this.hitCd=0
  this.guardCd=this.rushCd=this.burstCd=this.guard=this.cover=this.hurtTime=0
  this.nextTell=2.3;this.threat=null
  this.over=this.risen=this.held=false;this.rising=0
  this.direction=0;this.mx=this.my=0
  this.shake=0;this.sound=null
  this.resize(width,height)
  // Stagger rows instead of starting a mass of coincident bodies at each gate.
  const cols=Math.round(Math.sqrt(152*this.width/this.height)),rows=Math.ceil(152/cols)
  for(let i=0;i<152;i++){
   const row=Math.floor(i/cols),n=Math.min(cols,152-row*cols)
   let x=((i%cols+.28+.4*(row%2)+this.rand()*.14)/n-.5)*this.width*.96
   let y=((row+.36+this.rand()*.28)/rows-.5)*this.height*.96
   const r=Math.hypot(x,y)
   if(r<1.36){x*=1.36/(r||1);y*=1.36/(r||1)}
   this.enemies.push(this.soldier(x,y))
  }
  for(let i=0;i<8;i++){
   const a=(i+.24)*Math.PI/4,r=2.62+this.rand()*.94
   this.enemies.push(this.soldier(Math.cos(a)*r,Math.sin(a)*r,i))
  }
 }
 rand(){return (this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0)/4294967296}
 get wave(){return 1+Math.floor(this.kills/100)}
 get pressure(){return Math.min(1,this.kills/1450)}
 resize(w,h){
  // Keep the same battlefield area and population, even on rotation.
  const ratio=Math.min(3,Math.max(.4,w/Math.max(h,1)))*.80
  const width=Math.sqrt(236*ratio),height=236/width
  const dx=width/(this.width||width),dy=height/(this.height||height)
  this.width=width;this.height=height
  for(const e of [...this.enemies,this.hero]){e.x*=dx;e.y*=dy}
  if(this.threat){this.threat.x*=dx;this.threat.y*=dy}
  this.fx.length=0
 }
 soldier(x,y,rank=-1){
  const boss=rank>=0,id=++this.serial,icon=Math.floor(this.rand()*9)
  const max=boss?40+rank*2+Math.floor(this.pressure*20):id%5===0?2:1
  return {id,rank,boss,icon,x,y,hp:max,max,face:x>0?-1:1,
   speed:boss?1.46:1.8+this.rand()*1.24,phase:this.rand()*6.28,
   hit:0,attack:0,stun:0,wait:.6+this.rand()*1.45,dx:0,dy:0}
 }
 reinforce(slot,rank){
  // Try several gates, preferring space away from the hero and other arrivals.
  let x,y,best=-Infinity
  for(let j=0;j<5;j++){
   const side=(slot+this.serial+j)%4
   const a=this.rand()*.9-.45,b=(.46-this.rand()*.056)*(side<2?1:-1)
   const px=this.width*(side%2?a:b),py=this.height*(side%2?b:a)
   let space=1.6
   for(const o of this.enemies){
    const u=o.x-px,v=o.y-py
    space=Math.min(space,u*u+v*v)
   }
   if((px-this.hero.x)**2+(py-this.hero.y)**2<6)space-=2
   if(space>best){x=px;y=py;best=space}
  }
  this.enemies[slot]=this.soldier(x,y,rank)
 }
 effect(kind,x,y,duration,opts={}){
  if(this.fx.length===180)this.fx.shift()
  this.fx.push({kind,x,y,duration,age:0,...opts})
 }
 cue(key){if(this.sound)this.sound(key)}
 move(x,y){
  const k=Math.hypot(x,y)||1
  this.mx=x/k;this.my=y/k
  if(Math.abs(this.mx)>.1)this.hero.face=Math.sign(this.mx)
 }
 limitHero(){
  const h=this.hero
  h.x=Math.min(this.width*.365,Math.max(-this.width*.365,h.x))
  const narrow=this.width<this.height
  const bottom=narrow ? .18 : .238,top=narrow ? .225 : .24
  h.y=Math.min(this.height*bottom,Math.max(-this.height*top,h.y))
 }
 aim(){
  const h=this.hero
  let score=Infinity,angle=this.direction
  for(const e of this.enemies){
   const x=e.x-h.x,y=e.y-h.y
   const d=(x*x+y*y)*(e===this.threat?.source ? .35 : e.boss ? .71 : 1)
   if(d<score){score=d;angle=Math.atan2(y,x)}
  }
  return angle
 }
 // Strike every intersected fighter once. Each casualty's slot is recycled at a gate.
 cleave(kind,angle,radius,power,end){
  const {hero:h,job,enemies}=this,dx=Math.cos(angle),dy=Math.sin(angle)
  let deaths=0,hits=0,bosses=0
  for(let i=0;i<enemies.length;i++){
   const e=enemies[i],x=e.x-h.x,y=e.y-h.y,along=x*dx+y*dy,across=x*dy-y*dx
   const d=Math.sqrt(x*x+y*y)
   if(kind==='rush'){
    const t=Math.max(0,Math.min(1,(x*end.x+y*end.y)/(end.x**2+end.y**2||1)))
    if(Math.hypot(x-t*end.x,y-t*end.y)>radius)continue
   }else{
    if(d>radius)continue
    if(kind==='cut'&&d>1.33){
     if(job===0&&along<-.26*d)continue
     if(job===1&&Math.hypot(along-2.2,across)>2.12&&Math.abs(across)>.68)continue
     if(job===2&&Math.abs(across)>1.02&&Math.abs(along)>1.02)continue
    }
   }
   hits++
   e.hp-=power;e.hit=.105
   const nx=x/(d||1),ny=y/(d||1)
   if(e.hp>0){
    if(!e.boss||power>=4){
     e.stun=Math.min(.45,.07*power)
     e.x+=nx*.33;e.y+=ny*.33
     this.confine(e)
    }
    continue
   }
   if(e===this.threat?.source){this.threat=null;this.nextTell=1.2}
   if(e.boss)bosses++
   deaths++
   this.effect('fall',e.x,e.y,.26+this.rand()*.13,{icon:e.boss?e.rank%3:e.icon,face:e.face,nx,ny,boss:e.boss,id:e.id})
   this.reinforce(i,e.rank)
  }
  const old=this.wave
  if(deaths){
   this.kills+=deaths;this.generals+=bosses;this.combo+=deaths;this.chainTime=3
   this.best=Math.max(this.combo,this.best)
   this.hp=Math.min(100,this.hp+deaths*.085+bosses*2.6)
   if(kind!=='burst')this.rage=Math.min(100,this.rage+deaths*2.6+bosses*8)
   const mark=this.kills<500?100:Math.floor(this.kills/500)*500
   if(this.wave!==old&&this.kills-deaths<mark)this.effect('banner',0,0,1.03,{n:mark})
  }
  if(hits){
   this.shake=Math.max(this.shake,kind==='cut' ? .06 : .14)
   if(deaths>=3||bosses)this.effect('count',h.x,h.y,.44,{n:deaths,bosses,side:h.face})
  }
  const duration=kind==='burst' ? .66 : kind==='rush' ? .34 : kind==='cut' ? .22 : .36
  this.effect(kind,h.x,h.y,duration,{angle,radius,end,which:this.attacks})
 }
 command(kind){
  if(this.over||this.rising)return false
  const h=this.hero
  if(kind==='hit'){
   if(this.hitCd>0)return false
   const a=this.aim()
   this.direction=a;h.face=Math.cos(a)<0?-1:1
   const spin=++this.attacks%3===0
   this.hitCd=spin ? .32 : [.24,.29,.26][this.job];this.swing=.155
   this.cleave(spin?'spin':'cut',a,spin?3.2:[2.68,4.1,3.55][this.job],spin?2:1)
   this.cue(spin?'spin':'hit')
  }else if(kind==='burst'){
   if(this.burstCd>0||this.rage<100)return false
   this.rage=0;this.burstCd=4.6;this.swing=.35;this.hitCd=.25
   this.cover=Math.max(this.cover,1.03)
   this.cleave('burst',this.direction,6.38,9)
   this.shake=.3;this.cue('burst')
  }else if(kind==='rush'){
   if(this.rushCd>0)return false
   const a=this.mx||this.my?Math.atan2(this.my,this.mx):this.aim()
   const x=h.x,y=h.y
   h.x+=Math.cos(a)*4.1;h.y+=Math.sin(a)*4.1;this.limitHero()
   const end={x:h.x-x,y:h.y-y}
   h.x=x;h.y=y
   this.rushCd=1.8;this.swing=.23;this.direction=a;h.face=Math.cos(a)<0?-1:1
   this.cover=Math.max(this.cover,.41)
   this.cleave('rush',a,1.33,3,end)
   h.x+=end.x;h.y+=end.y
   this.cue('rush')
  }else if(kind==='guard'){
   if(this.guardCd>0)return false
   this.guard=.39;this.guardCd=2.2
   this.effect('guard',h.x,h.y,.39,{radius:1.3})
   this.cue('guard')
  }else return false
  return true
 }
 harm(n){
  if(this.guard>0||this.cover>0||this.rising||this.over)return
  this.hp=Math.max(0,this.hp-n);this.hurtTime=.18
  if(this.hp)return
  this.threat=null
  if(this.risen){this.over=true;this.held=false;this.cue('end');return}
  this.risen=true;this.rising=.78;this.cue('down')
 }
 revive(){
  this.hp=80;this.rage=100;this.cover=3
  this.guardCd=this.rushCd=this.burstCd=this.hitCd=0;this.nextTell=2.4
  this.cleave('rise',0,3.7,6)
  this.shake=.24;this.cue('rise')
 }
 commander(dt){
  if(!this.threat){
   if((this.nextTell-=dt)>0)return
   const h=this.hero
   let source,closest=Infinity
   for(const e of this.enemies)if(e.boss&&!e.stun){
    const d=(h.x-e.x)**2+(h.y-e.y)**2
    if(d<closest){source=e;closest=d}
   }
   if(!source||closest>6**2)return
   const duration=1.28-this.pressure*.21
   this.threat={source,x:h.x,y:h.y,left:duration,duration,radius:2.4}
   this.cue('warn')
   return
  }
  const v=this.threat
  if((v.left-=dt)>0)return
  this.threat=null;this.nextTell=1.88-this.pressure*.47
  v.source.attack=.21
  this.effect('shock',v.x,v.y,.34,{radius:v.radius})
  if(this.guard>0||this.cover>0){
   if(this.guard>0||this.rushCd>=1.42){
    this.counters++;this.rage=100;this.cover=Math.max(this.cover,.7)
    this.hp=Math.min(100,this.hp+10)
    this.cleave('counter',this.direction,4.18,8)
    this.effect('perfect',0,0,.8)
    this.cue('counter')
   }
  }else if(Math.hypot(this.hero.x-v.x,this.hero.y-v.y)<=v.radius){
   this.harm(18+this.pressure*4.5);this.shake=.23;this.cue('hurt')
  }
 }
 confine(e){
  const a=this.width*.487,b=this.height*.48
  e.x=Math.min(a,Math.max(-a,e.x))
  e.y=Math.min(b,Math.max(-b,e.y))
 }
 advance(dt){
  const hero=this.hero,list=this.enemies
  const speed=1+this.pressure*.28
  for(const e of list){
   e.attack=Math.max(0,e.attack-dt);e.hit=Math.max(0,e.hit-dt);e.stun=Math.max(0,e.stun-dt)
   e.wait-=dt
   const x=hero.x-e.x,y=hero.y-e.y,d=Math.max(.001,Math.hypot(x,y))
   if(Math.abs(x)>.21)e.face=x<0?-1:1
   const stop=e.stun||e===this.threat?.source
   const close=d<(e.boss?1.87:1.45)
   const run=stop?0:close?0:e.speed*speed
   const side=stop?0:Math.sin(e.phase+this.elapsed*1.72)*.62
   e.dx=(x*run-y*side)/d;e.dy=(y*run+x*side)/d
   if(!stop&&close&&e.wait<=0){
    e.attack=.19;e.wait=1.2+this.rand()*.86
    if(!this.hurtTime)this.harm(e.boss?1.22:.9)
   }
  }
  // Short-range separation keeps rear ranks moving into gaps without pathfinding per unit.
  for(let i=0;i<list.length;i++){
   const e=list[i]
   for(let j=i+1;j<list.length;j++){
    const q=list[j],x=e.x-q.x
    if(x>1.63||x< -1.63)continue
    const y=e.y-q.y,r=(e.boss||q.boss)?1.55:1.3
    const ss=x*x+y*y
    if(ss>=r*r)continue
    const d=Math.sqrt(ss)||.001,k=(r-d)*10/d
    const a=x*k,b=y*k
    e.dx+=a;e.dy+=b;q.dx-=a;q.dy-=b
   }
   const x=e.x-hero.x,y=e.y-hero.y,d=Math.hypot(x,y)||.001
   const limit=e.boss?1.55:1.18
   if(d<limit){
    const k=(limit-d)*22/d
    e.dx+=x*k;e.dy+=y*k
   }
   const k=dt*Math.min(1,6/(Math.sqrt(e.dx*e.dx+e.dy*e.dy)||1))
   e.x+=e.dx*k;e.y+=e.dy*k;this.confine(e)
  }
 }
 step(dt){
  if(this.over||dt<=0)return
  this.elapsed+=dt
  for(const k of ['guardCd','rushCd','burstCd','hitCd','guard','cover','hurtTime','swing','shake','chainTime'])this[k]=Math.max(0,this[k]-dt)
  if(!this.chainTime)this.combo=0
  let n=0
  for(const f of this.fx)if((f.age+=dt)<f.duration)this.fx[n++]=f
  this.fx.length=n
  if(this.rising){
   this.rising=Math.max(0,this.rising-dt)
   if(!this.rising)this.revive()
   return
  }
  this.hero.x+=this.mx*dt*4.2;this.hero.y+=this.my*dt*4.2
  this.limitHero()
  if(this.held)this.command('hit')
  this.commander(dt)
  if(!this.rising&&!this.over)this.advance(dt)
 }
}
if(typeof module!=='undefined'&&module.exports)module.exports=TideBattle
