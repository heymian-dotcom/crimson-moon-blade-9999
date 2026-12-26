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
  if(kind==='impact'){
   this.impact={...data,age:0,hero:point(this.g.hero.x,this.g.hero.y)}
   if(data.ok){
    this.event('block',this.g.hero);sound('block')
   }else{this.shake=8;sound('boom')}
  }
  if(kind==='extinguish'){this.event('explode',data);sound('cut')}
  if(kind==='warn')sound('dash')
  if(kind==='break'){this.event('lightning',data);sound('boom')}
  if(kind==='shatter'){this.event('explode',data);sound('cut')}
  if(kind==='won'){this.event('down',data);this.event('level');sound('level')}
  if(kind==='lost')sound('boom')
  if(kind==='shatter'||kind==='break'||kind==='won'||kind==='lost'||kind==='impact'&&!data.ok){
   this.stamp={age:0,text:({shatter:'斬破',break:'破防',won:'斬　王',lost:'力　竭',impact:'失守'})[kind],
    color:kind==='lost'||kind==='impact'?'#ff8c7c':kind==='break'?'#97ffe1':'#ffdf7f'}
  }
 }
 danger(cue,progress,impact=false){
  const {c,u,v}=this,mid=this.screen(ringCenter),p=this.screen(cue),r=cue.radius
  const pulse=.56+.28*Math.sin(progress*10)
  c.save()
  c.beginPath();c.ellipse(mid.x,mid.y,ringRadius*u,ringRadius*v,0,0,2*Math.PI);c.clip()
  c.translate(p.x,p.y);c.scale(u,v)
  c.lineWidth=2.6/u
  c.strokeStyle=impact?'#fff9ca':'#ffb095'
  c.fillStyle=impact?'#ff922cbc':'#ff191561'
  if(cue.kind==='fire'){
   c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.fill();c.stroke()
   c.beginPath();c.arc(0,0,r*progress,0,2*Math.PI);c.fillStyle='#ff5c2d88';c.fill()
   c.lineWidth=2/u;c.strokeStyle='#fff6a0';c.stroke()
   for(let i=0;i<12;i++){
    c.rotate(Math.PI/6);c.beginPath();c.moveTo(r-.22,-.1);c.lineTo(r+.08,0)
    c.lineTo(r-.22,.1);c.strokeStyle='#fff5d9';c.stroke()
   }
  }else if(cue.kind==='haven'){
   c.beginPath();c.rect(-10,-10,20,20);c.arc(0,0,r,0,Math.PI*2,true)
   c.fillStyle='#74112c95';c.fill('evenodd')
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle='#aafffb';c.lineWidth=3/u
   c.fillStyle='#0cefc2a0';c.fill();c.stroke()
   c.beginPath();c.arc(0,0,r+.36*(1-progress),0,Math.PI*2);c.lineWidth=1.3/u;c.stroke()
  }else if(cue.angles){
   for(let a of cue.angles){
    c.save();c.rotate(a)
    c.fillRect(-11,-r,22,r*2);c.strokeRect(-11,-r,22,r*2)
    c.fillStyle='#ff6b27aa';c.fillRect(-11,-r*progress,22,2*r*progress)
    c.strokeStyle='#ffecc5';c.globalAlpha*=pulse;c.lineWidth=2/u
    for(let i=-8;i<=8;i++){
     let x=i+(progress*4)%1
     c.beginPath();c.moveTo(x,-r*.55);c.lineTo(x+.35,0);c.lineTo(x,r*.55);c.stroke()
    }
    c.restore()
   }
  }
  c.restore()
 }
 strikeEffect(m){
  const {c,u,v,battle:f}=this,center=this.screen(ringCenter)
  const at=this.screen(m.kind==='guard'?m.hero:m),p=clamp(m.age/.44,0,1)
  const glow=m.kind==='guard'?'#eadbff':m.kind==='fire'?'#ff8224':m.kind==='haven'?'#42f8ff':f.lord.color
  c.save();c.globalAlpha*=1-p*p;c.globalCompositeOperation='lighter'
  if(m.kind==='guard'){
   c.beginPath()
   for(let i=0;i<=9;i++){
    const dx=i===0||i===9?0:Math.sin(i*11+Math.floor(p*6))*u*.37
    c.lineTo(at.x+dx,at.y-u*.6-i*u*.68)
   }
   c.strokeStyle='#8557ed';c.lineWidth=u*.22;c.stroke()
   c.strokeStyle='#ffeaff';c.lineWidth=u*.064;c.stroke()
   this.light(at.x,at.y-u*.9,2*u,glow)
  }else if(m.angles){
   c.beginPath();c.ellipse(center.x,center.y,ringRadius*u,ringRadius*v,0,0,Math.PI*2);c.clip()
   c.translate(at.x,at.y);c.scale(u,v)
   for(const a of m.angles){
    c.save();c.rotate(a)
    for(let i=0;i<7;i++){
     const dr=Math.sin(i*13)*m.radius*.91
     const x=-10+20*Math.min(1,p*1.6)-i*.31
     c.fillStyle=i?'#ffcd904d':'#fffadd'
     c.beginPath();c.moveTo(x-8,dr);c.lineTo(x,dr-.09);c.lineTo(x+2,dr);c.lineTo(x,dr+.09);c.fill()
    }
    c.restore()
   }
  }else if(m.kind==='fire'||m.kind==='haven'){
   const r=m.kind==='fire'?m.radius*Math.sqrt(p):m.radius+5.5*(1-p)
   this.ellipse(at.x,at.y,u*r,v*r,'',glow,Math.max(1,.21*u*(1-p)))
   if(m.kind==='fire')this.light(at.x,at.y-u*p,1.9*u*(1-p*.6),glow)
   for(let i=0;i<24;i++){
    const a=i*Math.PI/12,rise=m.kind==='fire'?p*(1.4+Math.sin(i*16)):0
    this.flare(at.x+u*r*Math.cos(a),at.y+v*r*Math.sin(a)-rise*u,u*.16*(1-p),glow)
   }
  }else if(m.kind==='mirror'){
   for(const t of m.targets){
    const q=this.screen(t)
    for(let i=0;i<8;i++)this.flare(q.x+Math.sin(i*13)*p*u,q.y-u*(p*2+i*.12),.12*u,'#ffabe5')
   }
  }
  c.restore()
 }
 targets(){
  const {battle:f,g,u,v,c}=this,targets=f.cue.targets,t=g.clock
  if(f.mark==='mirror'){
   for(const [i,pos] of targets.entries()){
    const p=this.screen(pos),real=i===f.cue.real,col=real?'#ffdf75':'#edaeff'
    this.light(p.x,p.y-u*.6,u*1.55,col)
    this.ellipse(p.x,p.y,u*1.08,v*.56,col+'3b',col,2.2)
    this.img('b'+f.boss.id,p.x,p.y+u*.06*Math.sin(t*3+i),u*2.55,i===2)
    this.label((i+1)+' · '+(real?'真':'幻'),p.x,p.y+.06*u,col,this.font*1.3,true)
   }
  }else{
   for(const [i,pos] of targets.entries()){
    const p=this.screen(pos),x=p.x,y=p.y
    if(pos.hit){this.label('✓',x,y,'#8bffe1',this.font*1.36);continue}
    this.light(x,y,u*1.46,'#ff9024')
    this.ellipse(x,y,u*.76,u*.76,'#3d0e0acb','#ffd395',2.5)
    this.ellipse(x,y,u*(.84+.06*Math.sin(t*6)),u*(.84+.06*Math.sin(t*6)),'','#fff4c899',1.4)
    for(let j=0;j<13;j++){
     let phase=(t*1.23+j*.31)%1
     c.save();c.globalAlpha=1-phase
     this.flare(x+Math.sin(j*14+phase*2)*u*.53,y-(.44+.8*phase)*u,u*.16,'#ffc044')
     c.restore()
    }
    this.img('a23',x,y+.53*u,u*1.54)
    this.label(String(i+1),x,y,'#fff9cf',this.font*1.48)
   }
  }
 }
 guard(){
  const {g,battle:f,c,u}=this,p=this.screen(g.hero)
  const gold=f.canParry||f.cue.blocked,col=gold?'#ffe66d':'#bca5ff'
  const remain=f.left/f.duration
  const x=p.x,y=p.y-.76*u,r=u*(1.08+remain*1.14)
  this.ellipse(x,y,r,r,col+'19',col,2.5)
  this.ellipse(x,y,u*1.08,u*1.08,col+'20',col,1.1)
  this.light(x,y,u*.95,col)
  c.save();c.translate(x,y);c.rotate(g.clock*1.2)
  for(let i=0;i<8;i++){c.rotate(.7854);this.flare(0,r,.16*u,col)}
  c.restore()
  this.label(gold?f.cue.blocked?'擋住咗！':'擋！':'等',x,y+.97*u,col,this.font*1.25,true)
 }
 enemy(){
  const {g,u,v,battle:f}=this,o=f.boss,p=this.screen(o),t=g.clock
  const size=u*(f.warning?3.1:2.84),dy=Math.sin(t*2.71)*.075*u
  const flip=g.hero.x>o.x
  if(f.mark==='mirror'||f.result?.won)return
  const glow=f.phase==='open'?'#5effdf':f.lord.color
  this.shadow(p.x,p.y,1.6*u)
  this.light(p.x,p.y-u,size*.7,glow)
  if(f.phase!=='open')this.seal(p.x,p.y,u*1.52,.43,t*.42,{hue:glow,edge:glow,shine:'#ffe7ac'},10,2)
  const near=dist(o,g.hero)<1.5
  this.img('b'+o.id,p.x,p.y+dy,size,flip,near?.67:1)
  if(f.phase==='open'){
   this.ellipse(p.x,p.y,u*1.18,v*.57,'#72ffcb25','#acffe5',2)
   this.label('◆',p.x,p.y-u*2.55+dy,'#aaffd6',this.font*1.35)
  }
  if(o.flash>0)this.light(p.x,p.y-u,1.65*u,'#fff8c4')
 }
 draw(dt){
  const {c,g,u,v,battle:f,w,h}=this,t=g.clock
  if(!this.background)this.scenery()
  c.drawImage(this.background,0,0,w,h)
  const hero=this.screen(g.hero),mid=this.screen(ringCenter)
  this.dust(t)
  c.save()
  if(f.warning)c.globalAlpha=.37
  this.magic();c.restore()
  this.paintFX(dt,true)
  if(f.cue)this.danger(f.cue,1-f.left/f.duration)
  if(this.impact){
   const m=this.impact
   m.age+=dt
   c.save();c.globalAlpha=Math.max(0,1-m.age*2.6)
   this.danger(m,1,true)
   this.strikeEffect(m)
   if(!m.ok){c.fillStyle='#e000004a';c.fillRect(0,0,w,h)}
   c.restore()
   if(m.age>.4)this.impact=null
  }
  if(f.destination){
   const p=this.screen(f.destination)
   this.ellipse(p.x,p.y,.38*u,.38*v,'#55ffcb36','#ccffbb',2)
   this.flare(p.x,p.y,.13*u,'#fffda2')
  }
  this.enemy()
  if(g.beast){
   let p=this.screen(g.beast)
   this.familiar(g.beast,p.x,p.y,u*.92,t,0)
  }
  const pose=g.strike>0?3:g.moving?1+Math.floor(t*9)%2:0
  this.dress(hero.x,hero.y,u*1.06,t,g.s.job,g.costume,g.form,pose,g.face,!!g.s.equipped[4],g.s.equipped[0]?g.stars[0]+g.s.forge[0]:0)
  this.barrier(hero.x,hero.y,u,t)
  this.paintFX(dt,false)
  if(f.warning){
   if(f.cue.targets)this.targets()
   else if(f.mark==='guard')this.guard()
   else{
    if(f.mark==='haven'){
     const p=this.screen(f.cue)
     this.label('生',p.x,p.y,'#adfff0',this.font*1.5)
    }
    const col=f.safe?'#76ffd3':'#ff6847'
    this.ellipse(hero.x,hero.y,.43*u,.22*u,'#120e0dcb',col,2)
    this.ellipse(hero.x,hero.y,.118*u,.082*u,'#fffedc',col)
    this.label(f.safe?'✓':'!',hero.x,hero.y-1.96*u,col,this.font*1.55)
   }
  }
  if(this.stamp){
   const a=this.stamp
   a.age+=dt
   c.save();c.globalAlpha=clamp((.84-a.age)*2.8,0,1)
   c.shadowBlur=12;c.shadowColor='#ca1403'
   this.label(a.text,mid.x,mid.y-(1.1+a.age)*u,a.color,clamp(u*(.93+.45*Math.exp(-11*a.age)),24,75))
   c.restore()
   if(a.age>.84)this.stamp=null
  }
 }
}
