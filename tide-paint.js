'use strict'
// A fixed courtyard and small, pre-scaled pose tiles keep the draw cost proportional
// to the fighter count. Only the player, the eight generals and the strike use effects.
class TidePainter{
 constructor(canvas,images,calm=false){
  this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false})
  this.images=images;this.calm=calm;this.queue=[]
 }
 resize(w,h,g,scale,fast){
  this.fast=fast
  // Visual viewport events and restarts often leave both dimensions intact.
  // Rebuilding the floor and all 104 poses on each one stalls input on phones.
  if(this.width!==w||this.height!==h||scale!==this.scale){
   this.width=w;this.height=h
   const a=this.canvas.width=Math.round(w*scale),b=this.canvas.height=Math.round(h*scale)
   this.u=a/g.width;this.v=b/g.height
   this.scale=scale;this.board=this.ground(a,b)
   this.sprites=new Map()
  }else if(this.job===g.job)return
  this.palette=[['#ff5122','#ffb834','#fffbc2'],['#3177fc','#4afaff','#f3ffff'],['#08b87b','#a4ff70','#fffbc1']][g.job]
  this.job=g.job
  this.glow=this.halo(this.palette[1])
  this.red??=this.halo('#ff3812')
  this.heroAtlas=TideArena.portraits[g.job]
  this.warm()
 }
 buffer(w,h){
  const c=document.createElement('canvas')
  c.width=Math.ceil(w);c.height=Math.ceil(h)
  return c
 }
 halo(col){
  const im=this.buffer(128,128),c=im.getContext('2d')
  const f=c.createRadialGradient(64,64,0,64,64,64)
  f.addColorStop(0,col);f.addColorStop(.48,col+'70');f.addColorStop(1,col+'00')
  c.fillStyle=f;c.fillRect(0,0,128,128)
  return im
 }
 ground(a,b){
  const im=this.buffer(a,b),c=im.getContext('2d'),u=this.u
  const size=Math.max(1,Math.round(u*7.7)),tile=this.images.t3
  c.fillStyle='#312625';c.fillRect(0,0,a,b)
  if(tile)for(let x=0;x<a;x+=size)for(let y=0;y<b;y+=size)c.drawImage(tile,x,y,size+1,size+1)
  c.fillStyle='#31141959';c.fillRect(0,0,a,b)
  c.save();c.translate(a/2,b*.495);c.scale(u,this.v)
  c.strokeStyle='#ba854aaa'
  for(const r of [2.65,2.75,3.1,5.1,5.3,5.37]){
   c.lineWidth=r===2.75 ? .057 : .023;c.beginPath();c.arc(0,0,r,0,7);c.stroke()
  }
  for(let i=0;i<24;i++){
   c.rotate(Math.PI/12);c.lineWidth=.04
   c.beginPath();c.moveTo(2.74,0);c.lineTo(2.94,-.16);c.lineTo(3.11,0);c.lineTo(2.94,.16);c.closePath();c.stroke()
   if(i%3===0){c.beginPath();c.moveTo(5.34,-.12);c.lineTo(6.2,0);c.lineTo(5.34,.12);c.stroke()}
  }
  c.restore()
  const tint=c.createRadialGradient(a/2,b*.48,u,a/2,b/2,Math.hypot(a,b)*.55)
  tint.addColorStop(0,'#b3542010');tint.addColorStop(.64,'#1308164a');tint.addColorStop(1,'#09070fe0')
  c.fillStyle=tint;c.fillRect(0,0,a,b)
  return im
 }
 warm(){
  for(const face of [-1,1]){
   for(let i=0;i<9;i++)for(const move of ['stand','swing','stride','sprint'])this.tile(move,i,face)
   for(let i=0;i<12;i++)this.tile('general',i,face)
   for(let i=0;i<4;i++)this.tile('hero',4*this.job+i,face)
  }
 }
 tile(type,i,face){
  const key=type+'-'+i+'-'+face
  const old=this.sprites.get(key)
  if(old)return old
  const hero=type==='hero',boss=type==='general',idle=type==='stand',pose=i%4
  const id=hero?this.heroAtlas:12
  const img=this.images[hero||boss?'form'+id:idle?'hero'+i:type]
  const atlas=hero||boss?ArmorRects[id]:{w:1254,boxes:allyPoses[type]}
  const [sx,sy,sw,sh]=idle?[0,0,img.naturalWidth,img.naturalHeight]:atlas.boxes[i],ratio=idle?1:img.naturalWidth/atlas.w
  const height=Math.round(this.u*(hero?2.37:boss?1.64:1.17)*(hero||boss?[1,.96,.94,.86][pose]:type==='swing' ? .9 : 1))
  const width=Math.round(height*sw/sh)
  const im=this.buffer(width+6,height+8),c=im.getContext('2d')
  c.translate(im.width/2,im.height-4)
  c.fillStyle='#0906159c';c.beginPath();c.ellipse(0,-height*.05,Math.min(width*.5,height*.45),height*.128,0,0,7);c.fill()
  c.scale(face,1)
  c.drawImage(img,sx*ratio,sy*ratio,sw*ratio,sh*ratio,-width*.5,-height,width,height)
  if(!boss&&!hero){
   c.globalCompositeOperation='source-atop'
   c.fillStyle='#220f242e';c.fillRect(-width,-height,width*2,height)
  }
  this.sprites.set(key,im)
  return im
 }
 actor(g,e,t){
  const c=this.ctx,u=this.u,v=this.v,move=Math.floor(t*7+e.phase)%2
  const act=e.attack>0
  const frame=e.boss?4*(e.rank%3)+(act?3:move+1):e.icon
  const idle=!g.elapsed||e.dx**2+e.dy**2<.63
  const tile=this.tile(e.boss?'general':act?'swing':idle?'stand':move?'stride':'sprint',frame,e.face)
  const x=e.x*u,y=e.y*v
  const dy=Math.sin(t*13+e.phase)*u*.039
  const px=x+(act ? .12*e.face*u : 0),py=y+(e.boss ? .54 : .4)*u+dy
  if(e.boss){
   c.globalAlpha=e===g.threat?.source ? 1 : .59
   c.drawImage(this.red,x-1.35*u,y-1.55*u,2.7*u,2.45*u);c.globalAlpha=1
  }
  const obscures=e.y>g.hero.y&&e.y<g.hero.y+1.42&&Math.abs(e.x-g.hero.x)<.95
  if(obscures)c.globalAlpha=.47
  c.drawImage(tile,Math.round(px-tile.width/2),Math.round(py-tile.height+4))
  if(e.hit&&(!this.fast||e.boss)){
   c.globalCompositeOperation='lighter';c.globalAlpha=.48
   c.drawImage(tile,Math.round(px-tile.width/2),Math.round(py-tile.height+4))
   c.globalCompositeOperation='source-over'
  }
  if(obscures||e.hit)c.globalAlpha=1
  if(e.boss){
   const y=py-u*1.66
   c.fillStyle='#220609';c.fillRect(px-u*.56,y,u*1.12,u*.109)
   c.fillStyle='#ff5137';c.fillRect(px-u*.54,y+u*.019,u*1.08*(e.hp/e.max),u*.066)
   c.fillStyle='#ffe299';c.beginPath();c.moveTo(px-u*.67,y-.07*u);c.lineTo(px-.54*u,y+.04*u)
   c.lineTo(px-u*.67,y+.18*u);c.lineTo(px-u*.79,y+.04*u);c.fill()
  }
 }
 player(g,t){
  const {ctx:c,u,v}=this,h=g.hero
  const x=h.x*u,y=h.y*v,r=g.rising
  const frame=g.swing>0?3:g.mx||g.my?1+Math.floor(t*9)%2:0
  const tile=this.tile('hero',this.job*4+frame,h.face)
  c.save();c.translate(x,y)
  if(r||g.over){c.globalAlpha=.72;c.rotate(-1.24);c.scale(.78,.78)}
  c.globalCompositeOperation='lighter';c.globalAlpha=g.cover ? .74 : .49
  c.drawImage(this.glow,-1.9*u,-2.55*u,3.8*u,4*u)
  c.globalCompositeOperation='source-over';c.globalAlpha=1
  c.strokeStyle='#ffef99';c.lineWidth=u*.05
  c.beginPath();c.ellipse(0,.47*u,1.02*u,.5*u,0,0,Math.PI*2);c.stroke()
  const lunge=this.calm?0:Math.min(1,g.swing*7)
  c.drawImage(tile,Math.round(lunge*h.face*u*.25-tile.width/2),Math.round((.62-.07*lunge)*u-tile.height))
  if(g.cover||g.guard){
   c.beginPath();c.ellipse(0,-.56*u,1.22*u,1.49*u,0,0,7)
   c.lineWidth=u*.042;c.strokeStyle=g.guard?'#99ffff':'#ffe58c';c.stroke()
   c.fillStyle=g.guard?'#1ac0ff3a':'#fff09422';c.fill()
  }
  c.restore()
  if(!r&&!g.over){
   const top=y-1.94*u+u*.04*Math.sin(t*6)
   c.fillStyle='#ffed9d';c.strokeStyle='#592307';c.lineWidth=u*.035
   c.beginPath();c.moveTo(x-u*.24,top-u*.21);c.lineTo(x,top-u*.11);c.lineTo(x+u*.24,top-u*.21);c.lineTo(x,top+u*.11);c.closePath();c.stroke();c.fill()
  }
 }
 warning(g,front){
  const f=g.threat
  if(!f)return
  const {ctx:c,u,v}=this,p=1-f.left/f.duration,x=f.x*u,y=f.y*v,can=f.left<=.36
  c.save();c.translate(x,y);c.scale(u,v)
  if(!front){
   c.beginPath();c.arc(0,0,f.radius,0,7)
   c.fillStyle=can?'#ffae3366':'#ed2b2e69';c.fill()
  }else{
   c.strokeStyle=can?'#b2ff80':'#ff8064';c.lineWidth=.068
   c.beginPath();c.arc(0,0,f.radius,0,7);c.stroke()
   c.lineWidth=.103;c.strokeStyle=can?'#ecff9e':'#ffd583'
   c.beginPath();c.arc(0,0,f.radius-.12,-Math.PI/2,-Math.PI/2+Math.PI*2*p);c.stroke()
   c.strokeStyle=can?'#dcff9c':'#ff5852';c.lineWidth=.048
   for(let j=0;j<8;j++){
    c.rotate(Math.PI/4);c.beginPath();c.moveTo(f.radius+.3,-.15)
    c.lineTo(f.radius+.14,0);c.lineTo(f.radius+.3,.15);c.stroke()
   }
  }
  c.restore()
 }
 streak(c,r,angle,span,w,col){
  c.save();c.rotate(angle)
  c.beginPath();c.arc(0,0,r,-span,span)
  c.arc(0,0,r-w,span,-span,true);c.closePath()
  c.fillStyle=col;c.fill();c.restore()
 }
 // Pull the inside edge of the blade towards the leading point as it sweeps.
 blade(c,r,angle,span,w,col,dir){
  c.save();c.rotate(angle);c.scale(1,dir)
  c.beginPath();c.arc(0,0,r,-span,span)
  for(let n=1;n<=18;n++){
   const f=n/18,a=span*(1-2*f),d=r-w*Math.sin(f*Math.PI)*(.52+f)
   c.lineTo(Math.cos(a)*d,Math.sin(a)*d)
  }
  c.closePath();c.fillStyle=col;c.fill();c.restore()
 }
 effect(g,f){
  const {ctx:c,u,v,palette:[hot,mid,light]}=this
  const age=f.age/f.duration,fade=1-age,r=f.radius
  const x=f.x*u,y=f.y*v
  if(f.kind==='count'||f.kind==='banner'||f.kind==='perfect')return
  if(f.kind==='fall'){
   const tile=f.boss?this.tile('general',f.icon%3*4+3,f.face):this.tile('swing',f.icon,f.face)
   const shift=this.calm ? .1 : .82*age
   c.save();c.translate(x+u*f.nx*shift,y+v*f.ny*shift-u*Math.sin(age*Math.PI)*.36)
   c.rotate((f.id%2?1:-1)*age*1.5);c.globalAlpha=.86*fade
   c.drawImage(tile,-tile.width*.5,-tile.height*.55)
   c.restore()
   return
  }
  c.save();c.translate(x,y);c.scale(u,v)
  c.globalAlpha=Math.min(1,fade*1.7);c.globalCompositeOperation='lighter'
  if(f.kind==='rush'){
   const a=age*.75
   for(const [k,col] of [[.47,hot],[.25,mid],[.1,light]]){
    c.strokeStyle=col;c.lineWidth=k;c.beginPath()
    c.moveTo(f.end.x*a,f.end.y*a);c.lineTo(f.end.x,f.end.y);c.stroke()
   }
  }else if(f.kind==='guard'||f.kind==='shock'){
   c.strokeStyle=f.kind==='guard'?'#74edff':'#ff4128';c.lineWidth=.13*fade
   c.beginPath();c.arc(0,0,r*(.85+.28*age),0,7);c.stroke()
  }else{
   const cut=f.kind==='cut',big=f.kind==='burst'||f.kind==='rise'||f.kind==='counter'
   const k=r*(.58+.48*(1-fade**3)),dir=f.which%2?-1:1
   const angle=f.angle+(age-.48)*dir*2.3
   if(cut&&this.job===1){
    c.rotate(f.angle);c.translate(2.15,0)
    c.drawImage(this.glow,-2,-2,4,4)
    for(let i=0;i<8;i++){
     c.rotate(Math.PI/4);c.fillStyle=i%2?mid:light
     c.beginPath();c.moveTo(1.99*age,-.14);c.lineTo(1.4+.91*age,0);c.lineTo(1.99*age,.14);c.lineTo(.86*age,0);c.fill()
    }
   }else if(cut&&this.job===2){
    c.rotate(f.angle)
    for(let j=0;j<4;j++){
     c.rotate(Math.PI/2);c.drawImage(this.glow,0,-.45,k,.9)
     c.fillStyle='#ffdd5a';c.fillRect(k*.82,-.147,.54,.294)
     c.fillStyle='#b32f13';c.fillRect(k*.82+.12,-.065,.29,.13)
    }
   }else{
    const arc=cut?1.43:big?Math.PI:2.51
    this.blade(c,k,angle,arc,.58,hot+'b0',dir)
    this.blade(c,k-.04,angle+.16*dir,arc,.236,mid,dir)
    this.blade(c,k-.05,angle+.32*dir,arc*.86,.109,light,dir)
    this.blade(c,k-.42,angle-.24*dir,arc*.75,.057,light,dir)
    if(!cut)this.blade(c,k*.8,angle+Math.PI,1.62,.14,light,-dir)
    if(big){
     this.streak(c,k*.54,angle+1,2.5,.087,mid)
     c.globalAlpha*=.49;c.drawImage(this.glow,-k,-k,2*k,2*k)
     for(let i=0;i<6;i++){
      const a=angle+i*Math.PI/3
      this.blade(c,k*.75,a,.49,.21*fade,mid,dir)
     }
    }
   }
   c.fillStyle=light
   const count=this.fast?(big?12:5):(big?36:11)
   for(let i=0;i<count;i++){
    const a=f.angle+(cut?(i/count-.5)*3.5:i/count*Math.PI*2)
    const d=r*(.68+.63*age+(i*173%19)*.016)
    const len=(.26+(i%5)*.065)*fade
    const cos=Math.cos(a),sin=Math.sin(a)
    c.beginPath();c.moveTo(d*cos,d*sin)
    c.lineTo((d+len)*cos-.029*sin,(d+len)*sin+.029*cos)
    c.lineTo((d+len*1.6)*cos,(d+len*1.6)*sin);c.fill()
   }
  }
  c.restore()
 }
 draw(g,t){
  const c=this.ctx,a=this.canvas.width,b=this.canvas.height,u=this.u,v=this.v
  c.drawImage(this.board,0,0)
  const shake=this.calm?0:Math.min(.15,g.shake)*u
  c.save();c.translate(Math.round(a*.5+Math.cos(t*93)*shake),Math.round(b*.5+Math.sin(t*71)*shake*.66))
  this.warning(g,false)
  const list=this.queue
  list.length=0
  for(const e of g.enemies)list.push(e)
  list.sort((a,b)=>a.y-b.y)
  for(const e of list)this.actor(g,e,t)
  // Limit only the fading afterimages of defeated soldiers, never live actors.
  let falls=0
  for(const f of g.fx)if(f.kind==='fall'&&(f.boss||falls++<(this.fast?6:18)))this.effect(g,f)
  this.player(g,t)
  for(const f of g.fx)if(f.kind!=='fall')this.effect(g,f)
  this.warning(g,true)
  for(const f of g.fx)if(f.kind==='count'){
   const p=f.age/f.duration
   c.globalAlpha=Math.min(1,2.5-2.5*p)
   c.font='italic 900 '+Math.round(u*(f.n>18 ? .72 : .52))+'px Georgia,serif'
   c.textAlign='center';c.lineWidth=u*.08
   const x=Math.min(a/2-u,Math.max(u-a/2,f.x*u+f.side*u*1.36)),y=f.y*v-(1.23+1.4*p)*u,text='+'+f.n
   c.strokeStyle='#450a03';c.strokeText(text,x,y)
   c.fillStyle=f.bosses?'#fff68a':'#ffda7f';c.fillText(text,x,y)
   c.globalAlpha=1
  }
  c.restore()
  if(g.hurtTime&&!this.calm){
   c.strokeStyle='rgba(213,17,10,'+g.hurtTime*1.55+')'
   c.lineWidth=u*.39;c.strokeRect(0,0,a,b)
  }
 }
}
