'use strict'
// Gear effects use the same weapon and wing sprites as the player's inventory.
const DivineFX=(()=>{
 const tau=Math.PI*2
 function warm(g){
  for(const n of [0,4]){
   const item=g.s.equipped[n]
   if(item)loadAsset(gearImg(item))
  }
 }
 function wings(p,x,y,size,t,run){
  const v=p.g.divine?.pieces[4]
  if(!v)return false
  const c=p.c,img=p.assets[gearImg(v.o)]
  if(!img?.width)return false
  const beat=Math.sin(t*(run?7:3)),w=size*(.47+v.level*.038),h=w*1.64
  for(const dir of [-1,1]){
   c.save();c.translate(x,y+size*(.02+.025*beat));c.rotate(dir*(.105*beat+(run?.17:.12)))
   c.drawImage(img,dir<0?0:img.width/2,0,img.width/2,img.height,dir<0?-w:0,-h*.65,w,h)
   if(v.level>=4&&!p.busy){
    c.globalCompositeOperation='lighter'
    for(let i=0;i<v.level-2;i++){
     const f=(t*.56+i*.29)%1,dx=dir*w*(.68+.27*Math.sin(i*3))
     p.flare(dx,-h*(.48-f*.82),w*.05*Math.sin(f*Math.PI),v.tint)
    }
   }
   c.restore()
  }
  return true
 }
 function back(p,x,y,u,t){
  const {g,c}=p,d=g.divine
  if(!d?.active)return
  const [blade,helm,plate,band,wings,amulet]=d.pieces
  const power=d.active.level,tone=d.active.art
  c.save();c.translate(x,y)
  if(plate){
   const r=(.57+plate.level*.073)*u
   c.save();c.translate(0,-.88*u)
   if(!p.busy)p.light(0,0,r*1.15,plate.tint)
   c.rotate(t*.39)
   const sides=p.busy?4:4+plate.a%3
   for(let j=0;j<sides;j++){
    c.rotate(tau/sides);c.beginPath()
    c.moveTo(-r*.28,-r*.91);c.lineTo(0,-r*1.12);c.lineTo(r*.28,-r*.91)
    c.lineTo(0,-r*.66);c.closePath();c.fillStyle=plate.tint+'36';c.fill()
    c.strokeStyle=plate.tint+'cf';c.lineWidth=.02*u;c.stroke()
   }
   c.restore()
  }
  if(power>=4&&!p.busy){
   c.save();c.globalAlpha*=.75
   p.seal(0,0,u*(.62+power*.088),.37,t*.44,tone,5+d.active.a,power>=6?2:1)
   c.restore()
  }
  if(amulet){
   const count=p.busy?Math.min(3,amulet.level):amulet.level*2
   for(let j=0;j<count;j++){
    const a=t*1.45+j*2.4,phase=(j*.347+.68*t)%1
    p.flare(Math.cos(a)*u*(.81+.43*phase),-u*(.35*Math.sin(a)+1.94*phase),u*.044*Math.sin(phase*Math.PI),amulet.tint)
   }
  }
  if(helm){
   const h=-u*(1.61+g.form*.02+Math.cos(t*2)*.04)
   c.lineWidth=u*.027
   p.ellipse(0,h,u*.32,u*.082,'',helm.tint+'cd',u*.026)
   if(!p.busy)for(let i=-1;i<=1;i++)p.flare(i*u*.23,h-u*.048*(1-Math.abs(i)),u*(.02+.009*helm.level),helm.art.shine)
  }
  if(d.surge>g.clock&&wings){
   for(let j=1;j<=4;j++)p.flare(-g.face*(.2+j*.36)*u,-u*(.29+.25*Math.cos(t*17+j)),u*.095,wings.tint)
  }
  c.restore()
 }
 function front(p,x,y,u,t,face,action){
  const {g,c}=p,d=g.divine
  if(!d?.active)return
  const [blade,,,band]=d.pieces
  c.save();c.translate(x,y)
  if(band&&(!p.busy||!p.dense)){
   for(let j=0;j<(p.busy?1:1+Math.floor(band.level/2));j++){
    const a=t*2.75+j*tau/(1+Math.floor(band.level/2)),px=u*1.02*Math.cos(a),py=u*(.37*Math.sin(a)-.41)
    p.light(px,py,.21*u,band.tint)
    p.flare(px,py,.086*u,band.art.shine)
   }
  }
  if(blade){
   c.save()
   const size=(.67+.052*blade.level)*u,dir=g.s.job===1?1:-1
   const lean=action?.8*Math.sin((1-g.strike/.24)*2.8):.055*Math.sin(t*2.8)
   c.scale(face,1);c.translate(u*(action?.54:.36),-u*.66)
   c.rotate(lean+(dir<0?.12:-.21))
   const r=size*.72
   c.lineCap='round'
   for(const [width,col] of [[.26,blade.art.edge+'4d'],[.15,blade.tint+'7e'],[.045,blade.art.shine]]){
    c.lineWidth=width*u;c.strokeStyle=col;c.beginPath();c.moveTo(0,0);c.lineTo(r,-r);c.stroke()
   }
   // Staff heads face up-right, blades in the inventory face down-left.
   if(dir<0)c.rotate(Math.PI)
   p.img(gearImg(blade.o),dir*.305*size,-dir*.305*size,size,false,1,true)
   c.globalCompositeOperation='lighter'
   p.flare(dir*r,-dir*r,u*.106,blade.art.shine)
   if(blade.level>=4)for(let j=0;j<(p.busy?2:blade.level);j++){
    const z=(t*1.05+j*.31)%1
    p.flare(dir*(r*z+u*.1*Math.cos(z*14+j)),-dir*r*z,u*.045,blade.tint)
   }
   c.restore()
  }
  c.restore()
 }
 function terrain(p){
  const {g,u,c}=p,d=g.divine,t=g.clock
  if(d?.pool){
   const a=p.screen(d.pool)
   c.save();c.translate(a.x,a.y)
   p.ellipse(0,0,2.45*u,2.45*p.v,'#ff370c40','#ff9533b3',2)
   for(let i=0;i<18;i++){
    const px=u*Math.sin(4*i)*(i%4*.5+.72),py=p.v*Math.cos(i*4)*(i%4*.5+.72)
    const z=(t*1.6+i*.81)%1
    p.light(px,py-z*u,u*.49,'#ff4c09')
    p.flare(px,py-z*u,.14*u*(1-z),'#ffbf38')
   }
   c.restore()
  }
  if(d?.echo){
   const a=p.screen(g.hero)
   for(let dir of [-1,1]){
    const x=a.x+dir*u*1.13,y=a.y-u*(.39+.16*Math.sin(t*5))
    p.light(x,y-.86*u,u,'#9a4eff')
    p.dress(x,y,u*.91,t,g.s.job,g.costume,g.form,g.strike?3:g.moving?1:0,g.face,false,0,.65,true)
   }
  }
 }
 function bolt(c,a,b,k,col,u){
  c.beginPath();c.moveTo(a.x,a.y)
  for(let n=1;n<11;n++){
   const f=n/11
   c.lineTo(a.x+(b.x-a.x)*f+Math.sin(k+n*42)*u*.18,a.y+(b.y-a.y)*f+Math.cos(k+n*13)*u*.13)
  }
  c.lineTo(b.x,b.y)
  for(let [w,tone] of [[.18,col+'36'],[.072,col],[.028,'#fffef1']]){
   c.lineWidth=w*u;c.strokeStyle=tone;c.stroke()
  }
 }
 function burst(p,fx,z){
  const {c,u,v}=p,{a,level,points,impact,origin,angle}=fx
  const tone=DivineArts[a],h=tone.hue,light=tone.shine,k=Math.floor(z*18)
  const loc=m=>({x:(m.x-origin.x)*u,y:(m.y-origin.y)*v})
  const center=loc(impact),n=4+level
  c.save();c.globalCompositeOperation='lighter'
  c.lineCap='round';c.lineJoin='round';c.globalAlpha*=Math.min(1,2.2*(1-z))
  if(a===0){
   for(let i=0;i<n;i++){
    const theta=angle+(i/(n-1)-.5)*1.62,r=Math.min(1,z*2.1)*(5.9+(i%2)*.62)*u
    c.save();c.translate(0,-u*.63);c.scale(1,v/u);c.rotate(theta);c.translate(r,0)
    const tail=c.createLinearGradient(-3.5*u,0,.28*u,0)
    tail.addColorStop(0,h+'00');tail.addColorStop(.85,h+'a5');tail.addColorStop(1,light)
    c.fillStyle=tail;c.beginPath();c.moveTo(-u*3.5,0);c.lineTo(-u*.43,-u*.115);c.lineTo(.32*u,0);c.lineTo(-u*.43,u*.115);c.fill()
    c.strokeStyle=light;c.lineWidth=u*.046;c.beginPath();c.moveTo(-u*1.22,0);c.lineTo(.3*u,0);c.stroke()
    p.flare(-u*.32,0,.15*u,light);c.restore()
   }
  }else if(a===1){
   const r=Math.min(1,.16+z*1.75)
   p.ellipse(0,0,u*r*4.24,v*r*4.24,'#0b7fff1f',h+'8a',2.5)
   for(let i=0;i<n*2;i++){
    const t=i*tau/(n*2),x=Math.sin(t)*u*4.1*r,y=Math.cos(t)*v*4.1*r
    const height=u*(.69+.3*(i%4))*Math.sin(Math.PI*z)
    c.beginPath();c.moveTo(x-u*.2,y);c.lineTo(x+x*.14,y-height);c.lineTo(x+u*.2,y);c.closePath()
    c.fillStyle='#248af58c';c.fill();c.strokeStyle=h;c.lineWidth=.024*u;c.stroke()
    p.flare(x+x*.14,y-height,u*.11,light)
   }
  }else if(a===2){
   p.seal(0,0,3.65*u,.69,-z*1.4,tone,9,2)
   for(const q of points){
    const b=loc(q)
    for(let j=0;j<4;j++){
     const f=(z+j*.14)%1,dy=Math.sin(f*Math.PI)*u
     const x=b.x*(1-f)+dy*.6,y=b.y*(1-f)-dy-.7*u
     p.light(x,y,u*.35,h);p.flare(x,y,u*.136,light)
    }
    c.strokeStyle=h+'be';c.lineWidth=.053*u;c.beginPath();c.moveTo(b.x,b.y-.6*u)
    c.quadraticCurveTo(b.x/2+u,b.y/2-2.8*u,0,-.7*u);c.stroke()
   }
  }else if(a===3){
   c.translate(center.x,center.y)
   for(let i=0;i<3+level;i++){
    const f=Math.min(1,Math.max(0,(z-i*.036)*2.6)),dx=i?Math.cos(i*3.84)*u*1.64:0,dy=i?Math.sin(i*3.84)*v*1.64:0
    const x=dx+u*2.3*(1-f),y=dy-6*u*(1-f)
    if(f<1){
     c.strokeStyle='#ff530979';c.lineWidth=.38*u;c.beginPath();c.moveTo(x+u,y-u*2.8);c.lineTo(x,y);c.stroke()
     p.light(x,y,.88*u,'#ff640c');p.flare(x,y,.23*u,'#fff38f')
    }else{p.light(x,y,.83*u,h);p.ellipse(x,y,u*.7,v*.7,'','#ffb638',u*.058)}
   }
  }else if(a===4){
   for(const side of [-1,1]){
    const t=z*tau*.61
    p.seal(side*u*1.12,-u*.83,u*.88,1,t*side,tone,7,2)
    bolt(c,{x:side*u*1.15,y:-u},center,k,h,u)
   }
  }else{
   let from={x:0,y:-u}
   for(const q of points){
    const to=loc(q);to.y-=u*.65
    bolt(c,from,to,k,h,u)
    bolt(c,{x:to.x+.53*u,y:to.y-u*5},to,k,h,u)
    p.flare(to.x,to.y,.33*u,light);from=to
   }
  }
  c.restore()
 }
 return {warm,wings,back,front,terrain,burst}
})()
