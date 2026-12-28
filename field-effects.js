'use strict'
function fieldGround(v,f){
 const c=f.skills.cue
 if(!c)return
 const {u,c:ctx,strikes:z}=v,q=v.screen(c.mark),o=v.screen(c.origin),age=c.age/c.total
 const danger=c.total-c.age<.34
 ctx.save()
 if(c.zones){
  for(const mark of c.zones){
   const a=v.screen(mark)
   z.faultMark(a.x,a.y,c.radius,age,danger)
  }
 }else if(c.k==='tide'){
  // The safe eddy is cut out of the flood itself. Both use the actual map scale.
  ctx.beginPath()
  ctx.ellipse(o.x,o.y,7.3*u,7.3*v.v,0,0,Math.PI*2)
  ctx.ellipse(q.x,q.y,c.radius*u,c.radius*v.v,0,0,Math.PI*2)
  ctx.clip('evenodd')
  ctx.fillStyle='#05315076';ctx.fillRect(0,0,v.w,v.h)
  for(let j=0;j<5;j++){
   const front=(j*.2+age*.82)%1
   const radius=7.42*front
   ctx.globalAlpha=Math.min(1,Math.sin(front*Math.PI)*1.3)
   const width=u*(.14+.18*front)
   v.ellipse(o.x,o.y,radius*u,radius*v.v,'','#0399b590',width)
   v.ellipse(o.x,o.y,radius*u,radius*v.v,'','#b1fffa',1.45)
   for(let n=0;n<18;n++){
    const a=n*2.4+age*.48
    const p=v.screen(radialPoint(c.origin,a,radius))
    v.ellipse(p.x,p.y-3,u*.086*(1+n%3),1.4,'#eaffffbf')
   }
  }
  ctx.restore();ctx.save()
  v.ellipse(q.x,q.y,c.radius*u,c.radius*v.v,'#03a98066','#87ffe1',3)
  v.light(q.x,q.y,u*1.46,'#19fbb7')
 }else if(c.k==='eggs'){
  for(let egg of c.eggs)if(!egg.out){
   const p=v.screen(egg)
   z.faultMark(p.x,p.y,c.radius,age,danger)
  }
 }else if(c.k==='claw'){
  ctx.translate(o.x,o.y);ctx.scale(u,v.v)
  const a=sweepAngle(c,c.progress),end=sweepAngle(c,1)
  const grad=ctx.createRadialGradient(0,0,.12,0,0,c.radius)
  grad.addColorStop(0,'#db222733');grad.addColorStop(1,'#f4281791')
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,c.radius,a,end,c.direction<0);ctx.closePath()
  ctx.fillStyle=grad;ctx.fill();ctx.lineWidth=1.75/u;ctx.strokeStyle='#ffb361';ctx.stroke()
  for(let i=0;i<7;i++){
   const t=Math.max(c.progress,(age*.8+i/7)%1),angle=sweepAngle(c,t)
   ctx.fillStyle='#ffda84';ctx.beginPath();ctx.arc(3.13*Math.cos(angle),3.13*Math.sin(angle),.065,0,Math.PI*2);ctx.fill()
  }
 }else if(c.rays.length){
  for(let ray of c.rays)z.track(v.screen(between(ray.start,ray.end,c.progress)),v.screen(ray.end),c.radius,age,c.k!=='lane')
 }else z.faultMark(q.x,q.y,c.radius,age,danger)
 ctx.restore()
 for(const pos of c.zones||[c.mark])v.warningRing(pos,c.radius||1,c.interruptible)
}
function fieldFront(v,f){
 if(f.expedition)outlandSky(v,f)
 const {g,skills:s,boss:b}=f,c=s.cue
 if(!c)return
 const {strikes:z,u,c:ctx}=v,q=v.screen(c.mark),o=v.screen(c.origin)
 const p=c.progress,e=f.region
 ctx.save()
 if(c.k==='mirage'){
  for(const [i,pos] of c.clones.entries()){
   const a=v.screen(pos)
   z.frame(b,a.x,a.y-u*.22,2.9*u,.53+.21*Math.sin(g.clock*8+i*2))
   z.plume(e,a.x,a.y,2.56*u,.62)
  }
 }
 if(c.zones&&p){
  for(const mark of c.zones){
   const a=v.screen(mark),h=u*(1-p)*6
   z.projectile(e,a.x+h*.32,a.y-h,1.94*u,1.88,.98)
   z.plume(e,a.x+h*.32,a.y-h,1.43*u,.8)
  }
 }
 if(p&&c.rays.length&&c.k!=='lane'){
  for(const ray of c.rays){
   const pos=v.screen(between(ray.start,ray.end,p))
   const angle=Math.atan2(Math.sin(ray.angle)*v.v,Math.cos(ray.angle)*u)
   if(c.k==='train'){
    z.frame(b,pos.x,pos.y,2.28*u,.69,2)
    z.plume(e,pos.x,pos.y,1.8*u,.84)
   }else z.missile(pos.x,pos.y-.47*u,angle,.49*u,e)
   v.ellipse(pos.x,pos.y,c.radius*u,c.radius*v.v,'#5212076b','#ffcf6b')
  }
 }
 if(c.k==='tide'){
  v.label('生',q.x,q.y-u*.62,'#93ffed',u*.78,true)
  if(p){
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,at=v.screen(radialPoint(c.origin,a,p*7.32))
    z.missile(at.x,at.y-.37*u,a,.49*u,e,.72)
   }
  }
 }else if(c.k==='eggs')for(const egg of c.eggs){
  if(egg.out)continue
  const at=v.screen(egg)
  if(c.age<.52)z.lob(c.origin,egg,c.age/.52,e)
  else{
   z.plume(3,at.x,at.y,u*1.98,.84)
   v.img('a23',at.x,at.y,u*1.4)
   v.label('點熄',at.x,at.y-u*1.36,'#fff9ca',v.font,true)
  }
 }else if(c.k==='sword'){
  const x=q.x,y=q.y-u*.86-(1-p*p)*3.77*u
  v.light(x,y,1.62*u,'#ffcb68')
  z.projectile(5,x,y,3.7*u,Math.PI/2,.97)
  for(let n=0;n<3;n++){
   ctx.beginPath();ctx.moveTo(x,y)
   for(let j=1;j<13;j++)ctx.lineTo(x+u*(Math.sin(n*3+g.clock*13+j*9)*.33+(n-1)*j*.034),y-j*u*.76)
   for(const [w,color] of [[7,'#f29cff48'],[1.65,'#fff1be']]){ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()}
  }
 }else if(c.k==='claw'&&p>0){
  ctx.translate(o.x,o.y-.5*u);ctx.scale(u,v.v);ctx.rotate(sweepAngle(c,p))
  ctx.globalCompositeOperation='lighter'
  for(let j=0;j<3;j++){
   ctx.strokeStyle=j===1?'#fffced':'#ff9b57';ctx.lineWidth=j===1?.086:.053
   ctx.beginPath();ctx.arc(0,0,c.radius-j*.18,-1.26*c.direction,0,c.direction<0);ctx.stroke()
  }
  ctx.beginPath();ctx.moveTo(.57,0);ctx.lineTo(c.radius,0);ctx.lineWidth=.14;ctx.strokeStyle='#fff7bc';ctx.stroke()
 }
 ctx.restore()
}
function fieldPrizes(v,f,occupied){
 const {c,u,g,font}=v,t=g.clock,h=g.hero
 const draw=[]
 // Resolve high-priority labels in screen space after world-space collisions.
 // A displaced flag stays attached to its owner by a thin leader line.
 function flag(text,x,y,color,priority,icon){
  draw.push({text,x,y,color,priority,icon})
 }
 for(const ally of f.reinforcements){
  if(ally.dead||ally.talkUntil<t)continue
  const p=v.screen(ally)
  if(p.x>0&&p.x<v.w)flag(ally.speech,p.x,p.y-u*2.15-font*1.5,'#9dffdf',1)
 }
 for(const a of f.rivals){
  if(a.dead)continue
  const pos=v.screen(a),x=pos.x,y=pos.y-u*1.87-font
  if(x<-u||x>v.w+u)continue
  if(a.pack.length){
   const y1=y-Math.sin(t*6)*u*.09
   v.light(x,y1,u*.73,'#ff9220')
   flag(a.name+' '+(a.escape?Math.ceil(a.escapeIn)+'s':'×'+a.pack.length),x,y1,'#fff69e',4,gearImg(a.pack[0].g))
  }else if(a.hold>0&&a.taking){
   c.fillStyle='#120904';c.fillRect(x-u*.68,y-4,u*1.36,7)
   c.fillStyle='#ff7760';c.fillRect(x-u*.68+1,y-3,(u*1.36-2)*a.hold,5)
   flag(a.name+' 搶緊',x,y-font,'#ffd394',2)
  }else if(a.talkUntil>t){
   const xx=clamp(x,4*font,v.w-4*font)
   flag(a.speech,xx,y-font,'#fff7cd',1)
  }
  if(a===g.target||a===f.watching&&!f.pk){
   v.ellipse(x,pos.y,u*.86,v.v*.42,'','#ffe099',2)
   v.ellipse(x,pos.y,u*.71,v.v*.33,'','#ec5c31',1.6)
  }
 }
 for(let item of f.drops){
  if(item.claimed)continue
  const p=clamp(item.age/.53,0,1),a=v.screen(between(item.from,item,easeStep(p))),x=a.x,y=a.y-Math.sin(p*Math.PI)*u*1.97
  if(x<-u*3||x>v.w+u*3)continue
  const rare=item.g.grade===5,shine=rare?'#ff5327':'#ffb11f',gold=rare?'#ffb995':'#fff486'
  const own=item.lock>0&&item.owner===-1,locked=item.lock>0&&!own
  const targeted=f.seek===item
  c.save()
  v.light(x,y-u*.36,u*1.07,shine)
  const ray=c.createLinearGradient(x,y,x,y-u*3.26)
  ray.addColorStop(0,shine+'fa');ray.addColorStop(.54,shine+'72');ray.addColorStop(1,shine+'00')
  c.fillStyle=ray;c.beginPath();c.moveTo(x-u*.088,y);c.lineTo(x-u*.48,y-u*3.26)
  c.lineTo(x+u*.48,y-u*3.26);c.lineTo(x+u*.088,y);c.closePath();c.fill()
  c.strokeStyle=ray;c.lineWidth=u*.1;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-u*3.14);c.stroke()
  v.ellipse(x,y,.54*u,.19*u,'#260b04ab',own?'#81ffdd':gold,targeted?3:1.35)
  const yy=y-.09*u+Math.sin(t*5+item.id)*u*.073
  for(let i=0;i<4;i++){
   const j=(item.age*.88+i*.27)%1
   v.flare(x+Math.sin(i*17+j*6)*u*.32,y-j*u*1.91,u*.099*(1-j),gold)
  }
  const size=u*.86,top=yy-size*.91
  c.fillStyle='#200f11';c.fillRect(x-size*.5,top,size,size)
  v.img(gearImg(item.g),x,yy,size,false,locked?.66:1)
  c.strokeStyle=own?'#adffe3':gold;c.lineWidth=targeted?2.4:1.3
  c.strokeRect(x-size*.5,top,size,size)
  if(targeted)v.flare(x,yy-u*.53,u*.36,'#fffb9a')
  c.restore()
  if(p===1){
   let label=locked?'鎖 '+Math.ceil(item.lock)+'s':own?'我方 '+Math.ceil(item.lock)+'s':item.returned?'奪回':Qual[item.g.grade]+g.job.parts[item.g.slot]
   flag(label,x,top-font*.84,locked?'#ffad94':own?'#8bffe2':gold,targeted?5:3)
  }
 }
 for(let tag of draw.sort((a,b)=>b.priority-a.priority)){
  const {text,x,y,color,priority,icon}=tag
  const tw=font*(text.length+.64+(icon?1.48:0)),bh=font*1.65
  const xx=clamp(x,tw*.5+4,v.w-tw*.5-4)
  let yy=y
  const blocked=()=>occupied.some(q=>Math.abs(xx-q.x)<(tw+q.tw)*.51&&Math.abs(yy-q.y)<(bh+q.bh)*.5)
  let steps=0
  while(blocked()&&steps<(priority>2?5:2)){yy-=bh;steps++}
  if(yy<(v.w>v.h?.24:.22)*v.h||blocked())continue
  occupied.push({x:xx,y:yy,tw,bh})
  if(steps){
   c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color+'bc';c.lineWidth=1;c.stroke()
  }
  c.fillStyle='#0e0809dd';c.fillRect(xx-tw*.5,yy-bh*.47,tw,bh*.94)
  if(icon){
   v.img(icon,xx-tw*.5+font*.81,yy,font*1.27,false,1,true)
   c.fillStyle='#ffd771';c.fillRect(xx-tw*.5,yy-bh*.47,2,bh*.94)
  }
  v.label(text,xx+(icon?font*.69:0),yy,color,font*.97)
 }
 const carrier=f.carrier()
 if(carrier&&dist(carrier,h)>3.5){
  const at=v.screen(carrier)
  if(at.x<23||at.x>v.w-23||at.y<.25*v.h||at.y>.72*v.h){
   const R=v.screen(h),a=Math.atan2(at.y-R.y,at.x-R.x)
   const range=Math.min(v.w*.36/Math.max(.05,Math.abs(Math.cos(a))),v.h*.165/Math.max(.05,Math.abs(Math.sin(a))))
   const target=radialPoint(R,a,range)
   v.label('截寶',target.x,target.y,'#ffcd65',font,true)
  }
 }
}

// A banner lands where the order was issued. The cloth edge, tassels,
// signal sparks and incoming trails stay anchored to world coordinates.
function paintWarBanner(v,p,crest,ink,age,scale=1){
 const {u,c}=v,{x,y}=v.screen(p)
 if(x<-3*u||x>v.w+3*u||y<0||y>v.h+4*u)return
 const lift=Math.max(0,1-age/.35)**2
 const t=v.g.clock,l=u*scale
 c.save()
 c.translate(x,y-lift*l*3.6)
 const wind=Math.sin(t*4+p.x)*.12
 v.light(0,-l*1.18,l*1.13,ink)
 c.lineWidth=Math.max(2,.051*l);c.strokeStyle='#250f0c'
 c.beginPath();c.moveTo(0,0);c.lineTo(0,-2.05*l);c.stroke()
 c.strokeStyle='#ffdd96';c.lineWidth=Math.max(1,.022*l);c.stroke()
 c.beginPath();c.moveTo(0,-2.27*l);c.lineTo(.08*l,-2*l);c.lineTo(-.08*l,-2*l);c.closePath();c.fillStyle='#fff3b2';c.fill()
 c.translate(0,-l*1.94)
 const tone=c.createLinearGradient(0,0,0,l*1.55)
 tone.addColorStop(0,ink);tone.addColorStop(.14,'#48180e');tone.addColorStop(.7,'#250a0b');tone.addColorStop(1,ink)
 c.beginPath();c.moveTo(.05*l,0)
 c.quadraticCurveTo(.48*l,wind*l,.89*l,-.015*l)
 c.lineTo((.88+wind)*l,.99*l);c.lineTo((.74+wind)*l,.88*l)
 c.lineTo((.65+wind)*l,1.4*l);c.lineTo((.38+wind)*l,1.11*l)
 c.lineTo(.07*l,1.28*l);c.closePath();c.fillStyle=tone;c.fill()
 c.strokeStyle='#ffd58c';c.lineWidth=1.4;c.stroke()
 v.img(crest,l*.46,l*.49,.74*l,false,1,true)
 c.restore()
}
function guildGround(v){
 const {g,u,c}=v,f=g.contest
 if(!f){
  if(g.social.war||g.social.duel)return
  const m=g.roamer
  if(g.campKing&&!m){
   const a=g.campKing,p=v.screen(a)
   v.ellipse(p.x,p.y,u*1.2,v.v*.54,'#ffc66f1d','#ffde99',1.6)
   paintWarBanner(v,a,'crest4','#ffa76b',1,.92)
   v.label('刷新 '+battleTime(Math.max(0,Math.ceil(a.until-lordNow(g)))),p.x,p.y-u*2.42,'#ffddae',v.font,true)
  }else if(m?.world?.active&&dist(g.hero,m)<12){
   const id=m.world.leader
   const side=m.x>g.hero.x?-1:1
   paintWarBanner(v,point(m.x+side*1.52,m.y-.53),lordBadge(id),lordClanColor(id),1,.86)
  }
  return
 }
 if(!f.callPoint)return
 const dt=f.time-f.calledAt
 if(dt>6.4)return
 const p=f.callPoint,q=v.screen(p),shade=lordClanColor(f.F.clan)
 c.save()
 c.globalAlpha=Math.min(1,(6.4-dt)/1.2)
 if(dt<2.1){
  const charge=Math.sin(Math.min(1,dt/.32)*Math.PI*.5)*Math.min(1,(2.1-dt)/1.3)
  const sky=c.createLinearGradient(q.x,q.y-u*6,q.x,q.y)
  sky.addColorStop(0,shade+'00');sky.addColorStop(.77,shade+'55');sky.addColorStop(1,'#fffedbea')
  c.globalCompositeOperation='lighter';c.fillStyle=sky
  c.fillRect(q.x-u*.48*charge,q.y-u*6,.96*u*charge,6*u)
  for(let i=0;i<26;i++){
   const p=(dt*.98+i*.618)%1,a=i*2.4+dt*.5
   v.flare(q.x+Math.cos(a)*u*(1+p)*.68,q.y-u*p*3.15+Math.sin(a)*u*.5,charge*u*(1-p)*.115,shade)
  }
  c.globalCompositeOperation='source-over'
 }
 paintWarBanner(v,point(p.x-.85,p.y-.25),lordBadge(f.F.clan),shade,dt,1.12)
 c.restore()
}
function roamerLabel(v,m,x,y){
 const {font,u,c}=v,world=m.world
 const xx=clamp(x,4.35*font,v.w-4.35*font)
 if(!world?.active){v.label(m.name+' · 點擊爭王',xx,y,'#ffe086',font*1.06,true);return}
 const w=Math.min(3.25*u,font*11)
 v.label(m.name+' '+Math.ceil(m.life/m.max*100)+'%',xx,y-1.43*font,'#ffe4b3',font*1.05,true)
 c.fillStyle='#210b0c';c.fillRect(xx-w/2-1,y-font*.92,w+2,6)
 c.fillStyle='#ff6032';c.fillRect(xx-w/2,y-font*.92+1,w*m.life/m.max,4)
 const notice=world.rank.length>1?lordBanners(world)+' · '+world.count+' 人':lordBanners(world)+' · '+world.count+' 人搶緊'
 v.label(notice,xx,y,lordClanColor(world.leader),font*.95,true)
}

function outlandSky(v,f){
 const {c,w,h,u,strikes:z}=v,r=f.expedition,e=r.def.region,t=f.time
 const color=r.def.tone.hue
 c.save()
 if(r.storm){
  const mark=v.screen(r.storm),p=1-r.storm.left/2
  const x=mark.x,y=mark.y,radius=r.storm.radius*u
  v.ellipse(x,y,radius,radius*.77,'#bd452c44','#ff9662',2)
  v.seal(x,y,radius,.77,t*1.75,{hue:'#ee6655',edge:'#ff9822',shine:'#ffebb6'},6,2)
  z.projectile(5,x,y-u*(1-p)*5.8,2.82*u,Math.PI/2,.98)
  if(p>.78)z.plume(5,x,y,2.25*u,(p-.77)*4)
  v.label('走出雷印',x,y-radius,'#ffedae',v.font,true)
 }
 if(r.seal){
  const q=v.screen(f.boss)
  v.seal(q.x,q.y,2.2*u,.44,t*1.2,r.def.tone,9,3)
  z.plume(e,q.x,q.y-u*.65,4.1*u,.68)
 }
 if(!z.calm){
  const wind=[-16,26,4,-110,21,5][e],speed=[-52,47,-31,38,36,-75][e]
  for(let i=0;i<48;i++){
   const scale=.6+i%5*.16
   const x=((i*251.32+wind*t*scale+Math.sin(t+i)*12)%w+w)%w
   const y=((i*172.1+t*speed*scale)%h+h)%h
   c.fillStyle=i%4?color:'#fff4bd';c.globalAlpha=.49+.28*Math.sin(t*2+i)
   c.beginPath();c.ellipse(x,y,e===3?6:scale*1.35,e===4?3.7:scale*1.9,e===4?i+t:-.3,0,Math.PI*2);c.fill()
  }
 }
 c.restore()
}
