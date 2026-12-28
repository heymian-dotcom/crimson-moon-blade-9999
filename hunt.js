'use strict'
// Each pair shares a single atlas. Bounds are measured in the source image,
// not the canvas: the horizon and planted feet stay fixed across poses.
const huntClips=[
 [[4,97,438,308],[480,13,395,409],[884,5,435,417],[1324,62,442,362]],
 [[8,556,435,317],[448,433,426,449],[879,429,454,378],[1335,486,434,397]],
 [[6,93,431,342],[457,1,408,435],[878,9,448,415],[1328,4,440,429]],
 [[0,553,441,285],[441,443,441,437],[882,433,439,445],[1325,443,449,438]],
 [[0,33,443,385],[445,4,426,416],[871,4,438,403],[1322,2,450,418]],
 [[1,479,435,380],[438,420,433,445],[838,451,490,409],[1327,453,447,409]]
]
// Emperor's lower swords extend diagonally past the neighbouring column.
const huntAtlas=element=>'hunt'+(Math.floor(element/2)+1)
const huntColors=[
 ['#ff571a','#ffd667','#a50909'],['#45c3ff','#d9fcff','#3156ec'],['#15e8cb','#c3fff4','#09717e'],
 ['#ffac19','#fff4a8','#ed3c09'],['#e74afb','#ffdaff','#a319bc'],['#ffbe31','#fff9d7','#cc5905']
]
function huntElement(m){
 if(!m.wild&&m.id>=9&&m.overlord)return Math.floor((m.id-9)/3)
 return (m.wild?[0,1,4,5,0,2,0,2,5]:[0,1,5,3,1,4,0,2,5])[m.id]??0
}
function huntAssets(m){
 if(m?.overlord&&m.id>=9)return ['bursts','volley','strike'+(m.id-9)]
 return !m?[]:['bursts','volley',...(!m.wild&&KingIds.includes(m.id)?[huntAtlas(huntElement(m))]:[])]
}
const huntTurn=Math.PI*2
class HuntFX{
 constructor(view){
  this.view=view
  this.debris=[]
  this.calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 }
 // Real attack keys: coil, rear, dive and landing. Keep the old neutral
 // illustration for the vulnerable state and as a network fallback.
 frame(o,x,y,width,alpha=1,pose=o.pose){
  const v=this.view,c=v.c,e=huntElement(o)
  if(o.overlord&&o.id>=9){
   const im=v.assets['strike'+(o.id-9)]
   if(im?.width){
    const sw=im.width/4,sh=im.height,w=width*sw/sh
    c.save();c.translate(x,y);c.globalAlpha*=alpha
    if(o.face===1)c.scale(-1,1)
    c.drawImage(im,sw*clamp(pose||0,0,3),0,sw,sh,-w/2,-width*.944,w,width)
    c.restore()
   }else v.img('b'+o.id,x,y,width,o.face===1,alpha)
   return
  }
  const atlas=v.assets[huntAtlas(e)],box=huntClips[e][pose]
  if(!box||!atlas?.width||o.wild||!KingIds.includes(o.id)){
   v.img((o.wild?'w':'b')+o.id,x,y,width,o.face===1,alpha)
   return
  }
  const [sx,sy,sw,sh]=box,scale=width/440
  c.save();c.translate(x,y);c.globalAlpha*=alpha
  if(o.face===1)c.scale(-1,1)
  // Clip only the tiny interlocking corners of the two emperor frames.
  c.scale(scale,scale)
  if(e===5&&(pose===1||pose===2)){
   c.beginPath()
   if(pose===1){
    c.moveTo(-sw,0);c.lineTo(-sw,-sh);c.lineTo(sw,-sh);c.lineTo(sw,-209)
    c.lineTo(214,-153);c.lineTo(183,-126);c.lineTo(183,0)
   }else{
    c.moveTo(-sw/2,0);c.lineTo(-sw/2,-151);c.lineTo(-197,-190)
    c.lineTo(-197,-sh);c.lineTo(sw,-sh);c.lineTo(sw,0)
   }
   c.closePath();c.clip()
  }
  c.drawImage(atlas,sx,sy,sw,sh,-sw*.5,-sh*.946,sw,sh)
  c.restore()
 }
 plume(e,x,y,size,opacity=1){
  const {assets,c}=this.view,im=assets.bursts
  if(!im?.width||opacity<=0||size<1)return
  const side=im.width/3
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,opacity)
  c.drawImage(im,e%3*side+1,Math.floor(e/3)*side+1,side-2,side-2,x-size*.5,y-size*.813,size,size)
  c.restore()
 }
 // The muzzle and landing point are the same world coordinates used by the AI.
 leader(m,x,y,width,bob){
  const v=this.view,u=v.u,e=huntElement(m),p=m.assault
  const dy=(m.air||0)*u
  const alpha=m.y>=v.g.hero.y&&dist(m,v.g.hero)<1.73?.63:1
  if(p&&p.progress&&(p.action==='fire'||p.action==='lane'))this.trail(m,p.from,p.to,p.progress,p.action,width)
  const rage=m.life*2<m.max
  if(rage)this.plume(e,x,y-dy,width*1.15,.35)
  const offset=m.attacking?.18*u*m.face:0
  this.frame(m,x+offset,y-dy-bob,width,alpha)
  if(p&&p.progress===0){
   this.gather(m,x+m.face*width*.19,y-width*.31,width,p.charge,p.action==='shot')
  }
 }
 warning(z){
  const v=this.view,{u}=v,to=v.screen(z),p=z.path,elapsed=1-z.left/z.total
  if(p?.action==='lane'){
   const start=v.screen(between(p.from,p.to,p.progress))
   this.track(start,to,z.radius,elapsed)
   return
  }
  this.faultMark(to.x,to.y,z.radius,elapsed,z.left<.34)
 }
 projectiles(zones){
  for(const z of zones){
   if(!z.m?.boss||z.m.dead)continue
   if(z.path?.action==='shot'&&z.path.progress>0){
    this.lob(z.path.from,z.path.to,z.path.progress,huntElement(z.m))
   }else if(z.lob&&z.left<z.lob.flight){
    this.lob(z.lob.from,z,1-z.left/z.lob.flight,huntElement(z.m),1.19,.78)
   }
  }
 }
 projectile(e,x,y,length,angle,anchor=.73){
  const {c,assets}=this.view,im=assets.volley
  if(!im?.width)return false
  const cell=im.width/3,offset=e<3?0:507,h=e<3?502:517
  c.save();c.translate(x,y);c.rotate(angle-Math.PI/2)
  c.drawImage(im,e%3*cell,offset,cell,h,-length*.5,-length*anchor,length,length)
  c.restore()
  return true
 }
 missile(x,y,angle,r,e,power=1){
  const v=this.view,{c}=v,[core,hot,edge]=huntColors[e]
  c.save();c.globalAlpha*=power
  v.light(x,y,2.43*r,core)
  if(!this.projectile(e,x,y,4.55*r,angle,e===5?.62:.71)){
   v.ellipse(x,y,r,r,core,edge,1.5);v.flare(x,y,r*.82,hot)
  }
  c.restore()
 }
 gather(o,x,y,size,amount,charged=false){
  const v=this.view,{c,g,u}=v,e=huntElement(o),[core,hot]=huntColors[e]
  const power=clamp(amount,0,1)
  if(!power)return
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,power*3)
  const t=g.clock
  for(let i=0;i<(this.calm?8:19);i++){
   const p=(i*.743+t*.89)%1,a=i*2.399+t*1.9+p*2
   const r=(1-p)*size*.66
   const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.73
   c.strokeStyle=i%3===0?hot:core;c.lineWidth=Math.max(1,u*(.01+.034*p))
   c.beginPath();c.moveTo(px,py)
   c.lineTo(x+Math.cos(a-.22)*(r+.12*u),y+Math.sin(a-.22)*(r+.12*u)*.73);c.stroke()
  }
  if(charged){
   const r=(.22+power*.59)*u*(.96+.06*Math.sin(21*t))
   v.light(x,y,r*2.13,core)
   v.ellipse(x,y,r*.52,r*.52,core+'aa',hot,1.8)
   v.flare(x,y,r*.77,hot);v.flare(x,y,r*.48,'#ffffff')
  }
  c.restore()
 }
 // Grow the scratches from the first claw contact to the full impact radius.
 // The thin perimeter is the exact gameplay boundary, not the attack effect.
 faultMark(x,y,r,progress,hot=false){
  const {c,u,v}=this.view,t=this.view.g.clock
  c.save();c.translate(x,y);c.scale(u,v)
  const pulse=.46+.34*Math.sin(12*t)
  const grad=c.createRadialGradient(0,0,.01,0,0,r)
  grad.addColorStop(0,'#fe4a1766');grad.addColorStop(.62,'#ac0d0073');grad.addColorStop(1,'#ff3203a1')
  c.fillStyle=grad;c.strokeStyle=hot?'#fff597':'#ff8862';c.lineWidth=1.55/u
  c.beginPath();c.arc(0,0,r,0,huntTurn);c.fill();c.stroke()
  c.globalAlpha*=.65+progress*.35
  for(let i=-1;i<=1;i++){
   const offset=i*.33*r
   c.save();c.translate(offset,.05*r);c.rotate(.47)
   c.fillStyle='#5b0a00';c.strokeStyle='#ffb56c';c.lineWidth=.031
   c.beginPath();c.moveTo(.04,-r*.76)
   c.quadraticCurveTo(-.29,-.02,-.06,r*(.48+progress*.17))
   c.quadraticCurveTo(.15,r*.18,.04,-r*.76);c.fill();c.stroke()
   c.restore()
  }
  for(let i=0;i<8;i++){
   c.rotate(Math.PI/4)
   const rr=r+(.5-.38*progress)*(.55+pulse)
   c.beginPath();c.moveTo(rr+.12,-.11);c.lineTo(rr-.12,0);c.lineTo(rr+.12,.11)
   c.lineWidth=.06;c.strokeStyle='#ffe2a7';c.stroke()
   c.beginPath();c.arc(0,0,r-.077,.05,.05+.69*progress)
   c.strokeStyle=hot?'#fffcb7':'#ffcb69';c.lineWidth=.07;c.stroke()
  }
  c.restore()
 }
 track(p,q,r,progress,fine=false){
  const v=this.view,{c,u}=v
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)
  if(len<.01)return
  c.save();c.translate(p.x,p.y);c.scale(u,v.v)
  c.rotate(Math.atan2(dy/v.v,dx/u))
  const d=Math.hypot(dx/u,dy/v.v)
  const beam=c.createLinearGradient(0,-r,0,r)
  beam.addColorStop(0,'#fd4026a1');beam.addColorStop(.16,'#b203065e')
  beam.addColorStop(.5,'#f7583442');beam.addColorStop(.84,'#b203065e');beam.addColorStop(1,'#fd4026a1')
  c.fillStyle=beam;c.fillRect(0,-r,d,2*r)
  c.strokeStyle=fine?'#ffb865':'#ffc18a';c.lineWidth=(fine?1.1:1.7)/u
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(0,r*side);c.lineTo(d,r*side);c.stroke()
  }
  c.globalAlpha*=.68+.31*progress
  c.strokeStyle='#fff1b2';c.lineWidth=(fine?1.36:2.5)/u
  for(let x=(progress*3.4)%1;x<d;x+=1.03){
   c.beginPath();c.moveTo(x-.24,-r*.42);c.lineTo(x,0);c.lineTo(x-.24,r*.42);c.stroke()
  }
  c.restore()
 }
 trail(o,from,to,p,kind,width){
  const v=this.view,{c,u}=v,e=huntElement(o),[core,hot]=huntColors[e]
  if(p<=.07||this.calm)return
  for(let i=3;i>0;i--){
   const body=lungePose(from,to,Math.max(0,p-i*.076),kind,o.face)
   const q=v.screen(body)
   this.frame(o,q.x,q.y-body.air*u,width,.21-i*.046,body.pose)
  }
  const now=lungePose(from,to,p,kind,o.face),at=v.screen(now)
  c.save();c.globalCompositeOperation='lighter'
  for(let i=0;i<16;i++){
   const jitter=Math.sin(i*12.8),phase=(i*.536+p*2.3)%1
   const past=lungePose(from,to,Math.max(0,p-phase*.43),kind,o.face)
   const a=v.screen(past)
   const x=a.x+jitter*width*.26,y=a.y-past.air*u-width*(.18+.45*phase)
   c.globalAlpha=.73*(1-phase*.79)
   c.strokeStyle=i%4?core:hot;c.lineWidth=(i%4?.05:.024)*u
   c.beginPath();c.moveTo(x,y)
   c.quadraticCurveTo(x+(at.x-a.x)*.25,y-.29*u,at.x+jitter*.21*width,at.y-u*now.air-width*.21)
   c.stroke()
  }
  c.restore()
 }
 // Classic arcing mortar shot, shared by overworld leaders and phoenix eggs.
 lob(from,to,t,e,alt=1.24,scale=1){
  const v=this.view,{u,c}=v
  const sample=p=>{
   const pos=v.screen(between(from,to,p))
   pos.y-=u*(alt*(1-p)+4*p*(1-p)*1.52)
   return pos
  }
  const p=sample(t),prev=sample(Math.max(0,t-.036))
  const shade=v.screen(between(from,to,t))
  v.shadow(shade.x,shade.y,u*.46)
  c.save();c.globalCompositeOperation='lighter'
  for(let i=1;i<=7;i++){
   const age=t-i*.034
   if(age<0)break
   const a=sample(age)
   c.globalAlpha=.66-.082*i
   v.ellipse(a.x,a.y,(.36-i*.04)*u*scale,(.36-i*.04)*u*scale,huntColors[e][0])
  }
  c.restore()
  this.missile(p.x,p.y,aimAngle(prev,p),u*.375*scale,e)
 }
 burst(at,element,size=1,opts={}){
  const a={at:posePoint(at),element,size,age:0,life:opts.small?.88:2.1,...opts}
  const n=this.calm?8:a.small?11:29
  a.shards=Array.from({length:n},(_,i)=>{
   const angle=i*2.4+.13*Math.cos(i*7),speed=(.7+.71*Math.sin(i*14.52))*.98+.47
   return {vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
    up:1.13+.94*Math.cos(i*1.31),angle,stone:i%4===0,ttl:.55+.16*Math.sin(i*8.21)}
  })
  this.debris.push(a)
  // Reserve 40 slots for sparks. Keep the latest large burst intact.
  let count=this.debris.reduce((total,o)=>total+o.shards.length,0)
  while(count>80)count-=this.debris.shift().shards.length
 }
 floor(dt){
  const v=this.view,{c,u}=v
  for(const a of this.debris){
   a.age+=dt
   const {size,element:e,age}=a,p=v.screen(a.at),[core,hot]=huntColors[e]
   const t=clamp(age/a.life,0,1)
   if(t>=1)continue
   c.save();c.translate(p.x,p.y)
   c.scale(u*size,v.v*size)
   const s=.19+Math.min(1,Math.sqrt(age*6.5))
   c.globalAlpha=1-t*t
   const g=c.createRadialGradient(0,0,.01,0,0,1.44*s)
   g.addColorStop(0,'#0c0704df');g.addColorStop(.5,'#160805ac');g.addColorStop(1,'#16080500')
   c.fillStyle=g;c.fillRect(-2,-2,4,4)
   for(let i=0;i<(a.small?5:12);i++){
    c.rotate(2.415)
    const l=s*(1.13+.46*Math.cos(i*6.94))
    c.beginPath();c.moveTo(.14,.02);c.lineTo(.28*l,.15)
    c.lineTo(.42*l,-.09);c.lineTo(.65*l,.02);c.lineTo(.71*l,-.14)
    c.lineTo(l,Math.sin(i)*.34)
    c.lineWidth=.112;c.strokeStyle='#08080bd6';c.stroke()
    c.lineWidth=.036;c.strokeStyle=core;c.stroke()
    c.lineWidth=.015;c.strokeStyle=hot;c.stroke()
    c.beginPath();c.moveTo(.41*l,-.08);c.lineTo(.66*l,-.34)
    c.lineTo(.75*l,-.3);c.strokeStyle=core;c.stroke()
   }
   c.restore()
   if(age<.44){
    const r=size*Math.sqrt(age/.44)*2.29
    c.save();c.globalAlpha=(1-age/.44)*.92
    c.globalCompositeOperation='lighter'
    v.ellipse(p.x,p.y,r*u,r*v.v,'',core,Math.max(1,(1-age/.44)*u*.23))
    v.ellipse(p.x,p.y,r*u,r*v.v,'',hot,Math.max(1,(1-age/.44)*u*.064))
    v.light(p.x,p.y-u*size,2.8*u*size,hot)
    c.restore()
   }
  }
  this.debris=this.debris.filter(a=>a.age<a.life)
 }
 shower(){
  const v=this.view,{c,u}=v
  for(const a of this.debris){
   const {size,element:e,age}=a,p=v.screen(a.at),[core,hot,edge]=huntColors[e]
   const t=age/(a.small?.47:.76)
   if(t>=1.15)continue
   const w=clamp(1-(t-.18)/.82,0,1)
   const spread=(.55+.45*Math.min(1,t*4)+.2*t)*size*u
   this.plume(e,p.x,p.y+.19*u,spread*(a.small?2.72:4.16),w*(a.small?.74:.95))
   if(a.claw&&age<.34)this.claws(p.x,p.y,age/.34,e,size,a.face)
   if(a.parry&&age<.46){
    const q=v.screen(a.parry),m=age/.46
    this.lob(a.at,a.parry,m,5,.92,.89)
    if(m>.76)v.light(q.x,q.y-u,2*u,hot)
   }
   c.save()
   for(const s of a.shards){
    const f=age/s.ttl
    if(f>=1)continue
    const grav=4*f*(1-f)*s.up
    const x=p.x+u*size*s.vx*f*1.74
    const y=p.y+v.v*size*s.vy*f*1.25-grav*u*size*1.47
    c.globalAlpha=1-Math.pow(f,3)
    if(s.stone&&e!==3&&e!==4){
     c.save();c.translate(x,y);c.rotate(s.angle+age*8)
     const s1=size*u*(.075+s.up*.041)
     c.scale(s1,s1);c.fillStyle=e===1?core:'#311c24'
     c.beginPath();c.moveTo(-1,-.33);c.lineTo(-.3,-1.05);c.lineTo(.62,-.76)
     c.lineTo(1,.43);c.lineTo(-.8,.89);c.closePath();c.fill()
     c.lineWidth=.13;c.strokeStyle=hot;c.stroke()
     c.fillStyle=e===1?hot:edge;c.beginPath();c.moveTo(-1,-.33);c.lineTo(.62,-.76);c.lineTo(-.8,.89);c.fill()
     c.restore()
    }else{
     c.strokeStyle=s.stone?hot:core;c.lineWidth=u*(.024+.021*s.up)*size
     c.beginPath();c.moveTo(x,y)
     c.lineTo(x-u*size*s.vx*.11,y-v.v*size*s.vy*.1+(1-2*f)*s.up*.28*size*u)
     c.stroke()
     v.flare(x,y,u*.08*size,hot)
    }
   }
   c.restore()
  }
 }
 claws(x,y,t,e,size,side=1){
  const v=this.view,{u,c}=v,[core,hot]=huntColors[e]
  c.save();c.translate(x,y);c.scale(u*size*side,u*size);c.rotate(-.48)
  c.globalCompositeOperation='lighter';c.globalAlpha=1-t**2
  for(let i=-1;i<=1;i++){
   c.save();c.translate(i*.47,-1.04)
   c.fillStyle=core;c.lineWidth=.061;c.strokeStyle=hot
   c.beginPath();c.moveTo(.4,-1.03-t)
   c.bezierCurveTo(.18,-.73,-.72,0,.08,1.11+t*.37)
   c.bezierCurveTo(.055,.63,-.12,-.04,.4,-1.03-t);c.fill();c.stroke()
   c.restore()
  }
  c.restore()
 }
}
