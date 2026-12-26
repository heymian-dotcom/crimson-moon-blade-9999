'use strict'
class CrownPainter extends Painter{
 constructor(battle,ctx,assets){
  super(battle.g,ctx,assets)
  this.battle=battle;this.stamp=null;this.impact=null
 }
 layout(w,h){
  this.w=w;this.h=h
  const wide=w>h*1.1,short=wide&&h<=600
  const top=$('kingHud').getBoundingClientRect().bottom+6
  this.hudBottom=top
  this.rowBottom=$('kingRow').getBoundingClientRect().bottom+4
  const bottom=wide?h-6:Math.min($('controls').getBoundingClientRect().top,$('joystick').getBoundingClientRect().top)-5
  const height=bottom-top
  const left=wide?$('joystick').getBoundingClientRect().right:0
  const right=wide?$('dash').getBoundingClientRect().left:w
  const cx=wide?(left+right)*.5:w*.5
  this.u=Math.min((right-left)/9.2,height/8.32,116)
  this.v=this.u*(short?.73:.79)
  this.font=clamp(this.u*.34,13,21)
  const cy=top+height*.56
  this.x=cx-12*this.u;this.y=cy-12*this.v
  this.background=null
 }
 get reserved(){
  return this.compact?this.rowBottom:this.hudBottom
 }
 // Give the combatants the space occupied by the second HUD row only when
 // the action reaches the far rail. The floor and tap coordinates never move.
 reserveRoom(){
  const {g,battle:f,u}=this,h=this.screen(g.hero),b=this.screen(f.boss)
  const high=f.mark==='guard'?h.y-6.5*u:h.y-2.34*u
  const landing=f.mark==='fire'?this.screen(f.cue).y-4.54*u:Infinity
  const minY=Math.min(high,landing,b.y-(3.04+(f.boss.air||0))*u)
  this.compact=minY<this.hudBottom+(this.compact?.56*u:0)
 }
 // Bake the static painted surroundings, stone floor and bronze inlay at screen resolution.
 scenery(){
  const {c,u,v,w,h,battle:f}=this,o=this.screen(ringCenter),rx=u*ringRadius,ry=v*ringRadius
  const canvas=document.createElement('canvas'),scale=Math.min(2,c.canvas.width/w)
  canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale)
  const b=canvas.getContext('2d')
  b.scale(scale,scale)
  const bg=this.assets[f.lord.bg],tile=this.assets['t'+f.lord.tile]
  const horizon=o.y-ry*1.13
  if(bg){
   const bh=Math.max(horizon*1.68,w*bg.height/bg.width),bw=bh*bg.width/bg.height
   b.drawImage(bg,(w-bw)*.5,Math.min(0,horizon*.83-bh*.31),bw,bh)
   const fade=b.createLinearGradient(0,horizon-ry*.41,0,horizon+ry*.22)
   fade.addColorStop(0,'#000');fade.addColorStop(.56,'#000b');fade.addColorStop(1,'#0000')
   b.globalCompositeOperation='destination-in'
   b.fillStyle=fade;b.fillRect(0,0,w,h)
   b.globalCompositeOperation='destination-over'
  }
  const floor=()=>{
   if(!tile)return
   const size=rx*2.3
   for(let i=-Math.ceil(w/size);i<=Math.ceil(w/size);i++){
    for(let j=0;j*size*.8+horizon-ry*.6<h;j++)
     b.drawImage(tile,o.x+(i-.5)*size,horizon-ry*.6+j*size*.8,size+.5,size*.8+.5)
   }
  }
  b.save()
  b.globalAlpha=.56;floor()
  b.restore()
  b.fillStyle='#0d0b14';b.fillRect(0,0,w,h);b.globalCompositeOperation='source-over'
  const tint=b.createLinearGradient(0,0,0,h)
  tint.addColorStop(0,'#08051677');tint.addColorStop(horizon/h,'#11091533')
  tint.addColorStop(o.y/h,'#090a1170');tint.addColorStop(1,'#080810f7')
  b.fillStyle=tint;b.fillRect(0,0,w,h)
  b.save();b.translate(o.x,o.y);b.scale(1,v/u)
  const ring=(r,col,width)=>{
   b.beginPath();b.arc(0,0,r*rx,0,Math.PI*2);b.strokeStyle=col;b.lineWidth=width;b.stroke()
  }
  ring(1.033,'#020512cf',rx*.105)
  ring(1.067,'#986235',1.5);ring(1.015,'#edd495',2)
  ring(.988,'#97612b',1);ring(.94,'#ffcd8277',1)
  ring(.54,'#eec27b48',1.3);ring(.51,'#ae896d44',1);ring(.19,'#ba986259',1)
  for(let i=0;i<96;i++){
   b.rotate(Math.PI/48)
   b.fillStyle=i%4?'#9c7a4b99':'#f1ce92'
   b.fillRect(rx*1.024,-.9,rx*(i%4?.015:.036),1.8)
   if(i%12===0){
    b.beginPath();b.moveTo(rx*.935,0);b.lineTo(rx*.72,-rx*.068)
    b.lineTo(rx*.51,0);b.lineTo(rx*.72,rx*.068);b.closePath()
    b.strokeStyle='#e7bc795c';b.lineWidth=1.3;b.stroke()
   }
  }
  b.restore()
  this.background=canvas
 }
 dust(t){
  const {c,w,h,u,battle:f}=this
  c.save();c.globalCompositeOperation='lighter'
  for(let i=0;i<52;i++){
   const x=(w*65.73*(i+.62)+13*Math.sin(i+t*.77))%w
   const y=h*(1-((i*.06123+t*(.024+(i%5)*.006))%1))
   c.globalAlpha=.33+.23*Math.sin(t*2.13+i*17)
   this.flare(x,y,(1+i%3)*Math.min(1.75,.025*u),f.lord.color)
  }
  c.restore()
 }
 signal(kind,data){
  const f=this.battle,e=f.region,z=this.strikes
  if(kind==='impact'){
   const m=this.impact={...data,age:0}
   const pt=m.at
   this.hold=z.calm?0:m.blocked?.11:m.ok?.042:.085
   this.shake=m.blocked?8:m.ok?4.8:10
   if(m.blocked){
    this.event('block',f.g.hero);z.burst(f.g.hero,5,.87,{parry:m.actor});monsterSound('parry',e)
   }else if(m.kind==='salvo'){
    if(!m.ok)z.burst(pt,e,.77,{claw:e===1,face:m.face})
    else for(const r of m.rays)z.burst(r.end,e,.45,{small:true})
    monsterSound(e===1?'ice':'land',e,m.ok?.44:.91)
   }else if(m.kind==='mirror'){
    for(const pos of m.targets)z.burst(pos,4,.61,{small:true})
    if(!m.ok)z.burst(pt,e,1,{claw:true,face:m.face})
    monsterSound(m.ok?'parry':'claw',4)
   }else if(m.kind==='eggs'&&m.ok){
    monsterSound('parry',3,.6)
   }else if(m.kind==='haven'){
    for(let i=0;i<8;i++){
     const q=radialPoint(ringCenter,i*Math.PI/4,3.35)
     if(dist(q,m)>1.65)z.burst(q,2,.85,{small:true})
    }
    if(!m.ok)z.burst(pt,2,.96)
    monsterSound('fire',2)
   }else{
    const impact=m.kind==='fire'?m:m.kind==='cross'?m:pt
    z.burst(impact,e,m.kind==='fire'?1.13:.97,{claw:['lane','cross','sweep'].includes(m.kind),face:m.face})
    monsterSound(e===1?'ice':m.kind==='guard'?'thunder':'land',e)
   }
  }
  if(kind==='extinguish'){z.burst(data,3,.52,{small:true});sound('cut')}
  if(kind==='warn'){
   this.stamp=null
   if(data.kind==='fire'||!f.step&&f.segment===0)monsterSound('roar',e,.89)
   else sound('dash')
  }
  if(kind==='launch'){
   const k=data.kind
   monsterSound(k==='guard'?'thunder':k==='cross'||k==='lane'||k==='sweep'?'claw':k==='salvo'||k==='haven'?'fire':'rush',e,.81)
  }
  if(kind==='break')this.event('block',this.g.hero)
  if(kind==='enrage'){monsterSound('roar',e);this.shake=6;z.burst(data,e,1.24)}
  if(kind==='shatter'){z.burst(data,e,.72,{small:true});monsterSound('parry',e,.79)}
  if(kind==='won'){
   this.hold=.095;this.shake=9;this.event('down',data)
   z.burst(data,e,1.6);monsterSound('fire',e);sound('level')
  }
  if(kind==='lost')sound('boom')
  if(['shatter','break','enrage','won','lost'].includes(kind)||kind==='impact'){
   const fail=kind==='lost'||kind==='impact'&&!data.ok
   const hit=kind==='impact',counter=hit&&data.ok&&data.perfect
   const text=hit?(fail?'失守':data.blocked?'反震':data.perfect?'極限閃避':'閃過'):
    ({shatter:'斬破',enrage:'狂 暴',break:!this.impact?.perfect?'破防':this.impact.blocked?'反震破防':'閃避破防',won:'斬　王',lost:'力　竭'})[kind]
   this.stamp={age:0,text,small:hit&&!fail&&!counter,color:fail||kind==='enrage'?'#ff8366':kind==='break'||counter?'#aaffdf':'#ffdf7f'}
  }
 }
 clipRing(){
  const {c,u,v}=this,mid=this.screen(ringCenter)
  c.beginPath();c.ellipse(mid.x,mid.y,ringRadius*u,ringRadius*v,0,0,huntTurn);c.clip()
 }
 danger(m,progress){
  const {c,u,v,strikes:z,battle:f}=this,pt=this.screen(m)
  c.save();this.clipRing()
  if(m.kind==='fire'){
   z.faultMark(pt.x,pt.y,m.radius,progress,f.left<.41)
  }else if(m.rays){
   for(const r of m.rays){
    const start=this.screen(between(r.start,r.end,m.progress))
    z.track(start,this.screen(r.end),m.radius,progress,m.kind==='salvo')
   }
  }else if(m.angles){
   for(const a of m.angles)z.track(this.screen(radialPoint(m,a,-9)),this.screen(radialPoint(m,a,9)),m.radius,progress)
  }else if(m.kind==='sweep')this.sweep(m)
  else if(m.kind==='haven')this.tide(m,progress)
  c.restore()
 }
 sweep(m,blade=false){
  const {c,u,v,battle:f}=this,center=this.screen(m.origin),t=m.progress
  const a=sweepAngle(m,t),end=sweepAngle(m,1)
  const reverse=m.direction===-1,[core,hot,shadow]=huntColors[f.region]
  c.save();this.clipRing();c.translate(center.x,center.y);c.scale(u,v)
  c.lineCap='round';c.lineJoin='round'
  const sector=(start,stop,col,edge,width)=>{
   c.beginPath();c.moveTo(0,0);c.arc(0,0,m.radius,start,stop,reverse)
   c.closePath();c.fillStyle=col;c.fill();c.lineWidth=width;c.strokeStyle=edge;c.stroke()
  }
  if(!blade){
   // Only the part still ahead of the blade is shaded. Arrows show its turn.
   sector(a,end,'#ad170b6a','#ed451e95',2*m.edge)
   c.strokeStyle='#ffbf79';c.lineWidth=.037;c.stroke()
   const light=(1-f.left/f.duration)*5%1
   for(let i=0;i<7;i++){
    const s=t+(1-t)*(i+light)/7
    c.save();c.rotate(sweepAngle(m,s));c.scale(1,m.direction)
    c.strokeStyle='#ffe5a8';c.lineWidth=.064;c.globalAlpha=.82
    c.beginPath();c.moveTo(m.radius-.69,-.15);c.lineTo(m.radius-.47,.08);c.lineTo(m.radius-.25,-.15);c.stroke()
    c.restore()
   }
  }else{
   c.globalCompositeOperation='lighter'
   if(t>0){
    const start=sweepAngle(m,Math.max(0,t-.35))
    sector(start,a,core+'4a',shadow+'60',.084)
    for(let i=0;i<6;i++){
     c.strokeStyle=i%2?hot:core;c.lineWidth=i%2?.042:.113;c.globalAlpha=.97-i*.11
     c.beginPath();c.arc(0,0,m.radius-i*.155,start+(a-start)*(.12*i),a,reverse);c.stroke()
    }
   }
   c.rotate(a)
   const power=1-f.left/f.duration
   c.globalAlpha=.51+power*.49
   c.fillStyle=core+'87'
   c.beginPath();c.moveTo(.08,-.23);c.lineTo(m.radius,.02);c.lineTo(.08,.19);c.fill()
   c.lineWidth=.07;c.strokeStyle=hot
   c.beginPath();c.moveTo(.23,0);c.lineTo(m.radius,.022);c.stroke()
  }
  c.restore()
  if(blade){
   const q=this.screen(radialPoint(m.origin,a,m.radius))
   this.light(q.x,q.y,u*.75,core)
   if(t>0){
    const d=Math.atan2(q.y-center.y,q.x-center.x)
    this.strikes.projectile(f.region,q.x,q.y,u*2.28,d,.96)
    this.flare(q.x,q.y,u*.26,hot)
   }else this.flare(q.x,q.y,u*.2,hot)
  }
 }
 tide(m,progress){
  const {u,v,c,g}=this,p=this.screen(m),mid=this.screen(ringCenter),t=g.clock
  const rx=m.radius*u,ry=m.radius*v
  c.save()
  c.beginPath();c.rect(0,0,this.w,this.h);c.ellipse(p.x,p.y,rx,ry,0,0,huntTurn,true);c.clip('evenodd')
  c.fillStyle='#0d12429e';c.fillRect(0,0,this.w,this.h)
  const y=mid.y+v*(progress*8.65-4.16)
  const wave=c.createLinearGradient(0,y-1.8*u,0,y+.14*u)
  wave.addColorStop(0,'#06768751');wave.addColorStop(.78,'#00d2e5d6');wave.addColorStop(1,'#d7feff')
  for(let j=0;j<4;j++){
   const base=y-j*u*1.14
   c.beginPath()
   for(let i=0;i<=60;i++){
    const xx=mid.x+(i-30)*u*.151,yy=base+Math.sin(i*.38+t*6+j)*u*.155+Math.sin(i*.86-j+t*4)*u*.07
    c.lineTo(xx,yy)
   }
   c.strokeStyle='#eafcff';c.lineWidth=2;c.stroke()
   c.lineTo(mid.x+u*5,base-u*2);c.lineTo(mid.x-5*u,base-u*2);c.closePath()
   c.fillStyle=j?'#1abebe37':wave;c.fill()
  }
  for(let i=-3;i<4;i++)this.strikes.plume(2,mid.x+i*u*1.22,y+u*.1*Math.sin(i*3+t*7),u*1.83,.7)
  c.restore()
  this.ellipse(p.x,p.y,rx,ry,'#0bf89972','#c1fff3',2.5)
  this.ellipse(p.x,p.y,rx*.88,ry*.88,'','#abffdc',1.2)
  for(let i=0;i<10;i++){
   const a=i*.628+t
   this.flare(p.x+Math.cos(a)*rx,p.y+Math.sin(a)*ry,u*.096,'#8cfff3')
  }
 }
 bolts(m){
  const {u,c,battle:f,strikes:z}=this
  for(const ray of m.rays){
   const t=m.progress
   const at=this.screen(between(ray.start,ray.end,t))
   const base=this.screen(ray.start),end=this.screen(ray.end)
   const y=at.y-u*(.39+.66*(1-t)**4)
   this.shadow(at.x,at.y,.41*u)
   c.save();c.globalCompositeOperation='lighter'
   for(let i=1;i<=6;i++){
    const progress=t-i*.026
    if(progress<0)break
    const q=this.screen(between(ray.start,ray.end,progress))
    c.globalAlpha=.66-.084*i
    this.flare(q.x,q.y-u*(.39+.66*(1-progress)**4),(.29-i*.025)*u,f.lord.color)
   }
   c.restore()
   z.missile(at.x,y,Math.atan2(end.y-base.y+u*2.64*(1-t)**3,end.x-base.x),u*m.radius,f.region)
  }
 }
 lightning(p,t){
  const {c,u}=this
  c.save();c.globalCompositeOperation='lighter'
  for(let j=0;j<3;j++){
   c.beginPath()
   for(let i=0;i<=15;i++){
    const a=i*.77+j*2+Math.floor(19*t)
    const dx=i?u*(.26*Math.sin(a*4.53)+i*(j-1)*.064):0
    c.lineTo(p.x+dx,p.y-u*.32-i*u*.6)
   }
   c.strokeStyle='#f5ba28';c.lineWidth=(j===1?.21:.09)*u;c.stroke()
   c.strokeStyle='#fff8c3';c.lineWidth=(j===1?.071:.034)*u;c.stroke()
  }
  c.restore()
 }
 targets(){
  const {battle:f,g,u,v,c,strikes:z}=this,m=f.cue,t=g.clock,age=f.duration-f.left
  if(f.mark==='mirror'){
   for(const [i,pos] of m.targets.entries()){
    const p=this.screen(pos),real=i===m.real,col=real?'#ffdf75':'#edaeff'
    this.light(p.x,p.y-u*.6,u*1.55,col)
    this.ellipse(p.x,p.y,u*1.08,v*.56,col+'3b',col,2.2)
    const phase=clamp(age/.3,0,1),q=this.screen(between(m.from,pos,easeStep(phase)))
    z.frame({...f.boss,face:i===0?1:-1},q.x,q.y-u*(.76*4*phase*(1-phase)+.09*Math.sin(t*3+i)),u*2.63,.96,phase<1?2:Math.floor(t*2.6)%2?1:-1)
    this.label((i+1)+' · '+(real?'真':'幻'),p.x,p.y+.06*u,col,this.font*1.3,true)
   }
  }else{
   for(const [i,pos] of m.targets.entries()){
    const p=this.screen(pos),x=p.x,y=p.y
    if(pos.hit){this.label('✓',x,y,'#8bffe1',this.font*1.36);continue}
    const fly=Math.min(1,age/(.48+i*.08))
    this.light(x,y,u*1.46,'#ff9024')
    this.ellipse(x,y,u*.76,u*.76,'#3d0e0acc','#ffd395',2)
    if(fly<1)z.lob(m.origin,pos,fly,3)
    else{
     z.plume(3,x,y+u*.27,(1.38+.25*Math.sin(t*6+i))*u,.81)
     for(let j=0;j<13;j++){
      const phase=(t*1.23+j*.31)%1
      c.save();c.globalAlpha=1-phase
      this.flare(x+Math.sin(j*14+phase*2)*u*.53,y-(.44+.8*phase)*u,u*.16,'#ffc044')
      c.restore()
     }
     this.img('a23',x,y+.53*u,u*1.54)
    }
    this.label(String(i+1),x,y,'#fff9cf',this.font*1.48)
   }
  }
 }
 guard(){
  const {g,battle:f,c,u}=this,p=this.screen(g.hero)
  const gold=f.canParry||f.cue.blocked,col=gold?'#ffe66d':'#bca5ff'
  const progress=f.cue.progress
  const x=p.x,y=p.y-.76*u
  // The blade tip accelerates into the shield. Gold and the button light
  // start on precisely the same tick as the parry window.
  const tip=p.y-u*.87,space=Math.max(u*1.51,tip-this.reserved)
  const length=Math.min(3.55*u,space*.58)
  const top=tip-(1-progress**2)*Math.min(3.29*u,space-length)
  this.light(x,top,u*1.33,col)
  this.strikes.projectile(5,x,top,length,Math.PI/2,.99)
  if(gold)this.flare(x,top,.25*u,'#fff4ad')
  if(gold)this.light(x,y,u*1.54,col)
  if(f.cue.blocked)this.ellipse(x,y,u*1.08,u*1.08,col+'29',col,2.5)
  this.label(gold?f.cue.blocked?'擋住咗！':'擋！':'等',x,y+1.09*u,col,this.font*1.25,true)
 }
 enemy(){
  const {g,u,battle:f,strikes:z,c}=this,b=f.boss,p=this.screen(b),t=g.clock,m=f.cue
  if(f.mark==='mirror'||f.result?.won)return
  const open=f.phase==='open'
  const width=u*((b.pose===-1?3.12:3.65)+(f.enraged?.18:0))
  const depth=clamp((p.y-this.reserved)/(width*.94+(b.air||0)*u),.61,1)
  const size=width*depth
  const glow=open?'#5effdf':f.lord.color
  const air=b.air||0,near=dist(b,g.hero)<1.2&&air<.52
  const y=p.y-air*u*depth+Math.sin(t*2.71)*.034*u
  this.shadow(p.x,p.y,(1.78-.49*air)*u)
  this.light(p.x,y-size*.35,size*.68,glow)
  if(m?.progress>0&&(m.kind==='fire'||m.kind==='lane')){
   z.trail(b,m.origin,m.kind==='lane'?m.rays[0].end:m,m.progress,m.kind,size)
  }
  if(f.enraged&&!open){
   z.plume(f.region,p.x,y,size*1.11,.48+.12*Math.sin(t*7))
   for(let i=0;i<13;i++){
    const j=(i*.41+t*.54)%1
    c.save();c.globalAlpha*=1-j
    this.flare(p.x+u*Math.sin(i*13)*1.5,y-u*j*3.66,u*.117,glow)
    c.restore()
   }
  }
  z.frame(b,p.x,y,size,near?.78:1)
  if(m&&!m.progress){
   const power=clamp((f.duration-f.left)/(f.duration-m.flight),0,1)
   const missile=m.kind==='salvo',palm=missile?this.screen(m.rays[0].start):point(p.x+b.face*size*.29,y-size*.27)
   const x=palm.x,yy=missile?palm.y-u*1.05:palm.y
   z.gather(b,x,yy,size,power,missile)
   if(f.left<.34+m.flight&&!z.calm){
    c.save();c.globalAlpha=.77
    this.flare(x,yy,.25*u,glow);c.restore()
   }
  }
  if(open){
   const x=p.x,y=p.y-u*2.82
   this.ellipse(p.x,p.y,u*1.18,this.v*.57,'#72ffcb25','#acffe5',2)
   for(let i=0;i<4;i++){
    const a=i*Math.PI*.5+t*4
    this.flare(x+Math.cos(a)*u*.63,y+Math.sin(a)*u*.19,u*.17,'#ffec91')
   }
  }
  if(b.flash>0)this.light(p.x,p.y-u,1.61*u,'#fff8c4')
 }
 aftermath(dt){
  const {c,u,impact:m,battle:f,h,w}=this
  if(!m)return
  m.age+=dt
  if(m.age>.79){this.impact=null;return}
  const t=clamp(m.age/.57,0,1)
  c.save();c.globalAlpha=1-t*t
  if(m.kind==='guard')this.lightning(this.screen(m.hero),t)
  if(m.kind==='cross'&&!m.blocked){
   this.clipRing()
   const pt=this.screen(m)
   c.save();c.globalCompositeOperation='lighter';c.translate(pt.x,pt.y);c.scale(u,this.v)
   for(const a of m.angles){
    c.save();c.rotate(a)
    for(let j=-1;j<=1;j++){
     const stride=j*m.radius*.61,range=.2+Math.min(1,t*3.6)*9
     c.fillStyle=f.lord.color+'77';c.fillRect(-range,stride-.17,range*2,.34)
     c.fillStyle='#fff4cf';c.beginPath();c.moveTo(-range,stride);c.lineTo(.14,stride-.085)
     c.lineTo(range,stride);c.lineTo(-.25,stride+.091);c.fill()
    }
    c.restore()
   }
   c.restore()
  }
  if(!m.ok&&m.targets){
   for(const p of m.targets)if(!p.hit)this.strikes.lob(p,m.hero,clamp(t*2.4,0,1),f.region,.58)
  }
  c.restore()
  if(!m.ok&&t<1){
   c.save();c.globalAlpha=1-t
   const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.57)
   g.addColorStop(0,'#eb240821');g.addColorStop(1,'#ff0802c9');c.fillStyle=g;c.fillRect(0,0,w,h)
   c.restore()
  }
 }
 draw(dt){
  const {c,g,u,v,battle:f,w,h,strikes:z}=this,t=g.clock
  this.reserveRoom()
  if(!this.background)this.scenery()
  c.save()
  const m=f.cue
  const intensity=z.calm?0:Math.min(this.shake,u*.21)
  this.shake=Math.max(0,this.shake-34*dt)
  if(intensity)c.translate(Math.sin(153*t)*intensity*.61,Math.sin(131*t)*intensity*.74)
  // Clear the exposed edge during impact recoil.
  c.fillStyle='#110911';c.fillRect(-10,-10,w+20,h+20)
  c.drawImage(this.background,0,0,w,h)
  const hero=this.screen(g.hero),mid=this.screen(ringCenter)
  if(f.enraged||f.hearts===1){
   const heat=c.createRadialGradient(mid.x,mid.y,u*1.3,mid.x,mid.y,Math.max(w,h)*.61)
   heat.addColorStop(0,'#ac0f0400');heat.addColorStop(1,'#c0070591')
   c.save();c.globalAlpha=.72+.22*Math.sin(t*(f.hearts===1?5.7:2.3));c.fillStyle=heat;c.fillRect(0,0,w,h);c.restore()
  }
  this.dust(t)
  z.floor(dt)
  c.save();if(f.warning)c.globalAlpha=.58
  this.magic();c.restore()
  this.paintFX(dt,true)
  if(m)this.danger(m,1-f.left/f.duration)
  if(f.destination){
   const p=this.screen(f.destination)
   this.ellipse(p.x,p.y,.38*u,.38*v,'#55ffcb36','#ccffbb',2)
   this.flare(p.x,p.y,.13*u,'#fffda2')
  }
  this.enemy()
  if(m?.kind==='sweep')this.sweep(m,true)
  this.aftermath(dt)
  z.shower()
  if(g.beast){
   const p=this.screen(g.beast)
   this.familiar(g.beast,p.x,p.y,u*.92,t,0)
  }
  const pose=g.strike>0?3:g.moving?1+Math.floor(t*9)%2:0
  const knock=f.recoil?Math.sin(f.recoil.age/.265*Math.PI):0
  c.save()
  if(knock){c.translate(hero.x,hero.y);c.rotate(-g.face*.28*knock);c.translate(-hero.x,-hero.y-.49*u*knock)}
  this.dress(hero.x,hero.y,u*1.11,t,g.s.job,g.costume,g.form,pose,g.face,!!g.s.equipped[4],g.s.equipped[0]?g.stars[0]+g.s.forge[0]:0)
  c.restore()
  this.barrier(hero.x,hero.y,u,t)
  this.paintFX(dt,false)
  if(m){
   if(m.targets)this.targets()
   else if(f.mark==='guard')this.guard()
   else{
    if(f.mark==='haven'){
     const p=this.screen(m)
     this.label('生',p.x,p.y,'#adfff0',this.font*1.5)
    }
    if(m.kind==='salvo'&&m.progress>0)this.bolts(m)
    const col=f.canParry?'#ffed75':f.safe?'#76ffd3':'#ff6947'
    this.ellipse(hero.x,hero.y,.43*u,.22*u,'#120e0dcb',col,2)
    this.ellipse(hero.x,hero.y,.118*u,.082*u,'#fffedc',col)
    if(!f.safe)this.label(f.canParry?'擋！':'!',hero.x,hero.y-1.98*u,col,this.font*(f.canParry?1.14:1.51))
   }
  }
  if(this.stamp){
   const a=this.stamp
   a.age+=dt
   c.save();c.globalAlpha=clamp((.83-a.age)*2.8,0,1)
   c.shadowBlur=10;c.shadowColor='#ca1403'
   const y=Math.min(h-u*.69-5,mid.y+v*(4.66-a.age*.37))
   this.label(a.text,mid.x,y,a.color,clamp(u*(a.small?.57:.79+.25*Math.exp(-11*a.age)),20,65))
   c.restore()
   if(a.age>.83)this.stamp=null
  }
  c.restore()
 }
}
