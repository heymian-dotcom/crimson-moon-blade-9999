'use strict'
// Static ornament is stamped into Painter's scrolling ground cache, so the
// brass inlays, paving and cloud shadows cost no per-frame geometry.
const Scenery=(()=>{
 const colors=[
  ['#ffcd78','#e85422','#291e23'],['#c8f4ff','#3ba9ef','#101d32'],
  ['#8aefd6','#14c990','#102732'],['#ffc065','#ff4912','#2b1212'],
  ['#ffccde','#ed66a7','#29112e'],['#fff4a3','#ffb736','#33223f']
 ]
 const TAU=Math.PI*2,roads=new WeakMap()
 function route(L){
  if(!roads.has(L))roads.set(L,[L.start,...L.path(L.start,L.gate)])
  return roads.get(L)
 }
 const palette=g=>g.land.ring?['#ffe9ac','#f99857','#181420']:g.social.war?colors[3]:colors[g.region]||colors[0]
 function line(c,points){
  c.beginPath()
  points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y))
 }
 function stonePath(c,L,war,tile,ink,inside){
  const points=war?[{x:L.start.x,y:41},{x:L.start.x,y:5}]:route(L)
  c.save();c.lineCap='round';c.lineJoin='round'
  line(c,points)
  const width=war?4.55:1.63
  for(const [w,color] of [[width+.44,'#0f101625'],[width+.11,'#15131a50'],[width,'#ffd79954'],[width-.06,'#18171bc2'],[width-.22,war?'#82201e79':'#e4d0ae38']]){
   c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  c.setLineDash([.055,.41]);c.strokeStyle='#e3b97894';c.lineWidth=width-.12;c.stroke();c.setLineDash([])
  c.lineWidth=width-.23;c.strokeStyle=war?'#481721e8':'#312d29bb';c.stroke()
  // Lay the region's own rock texture under the cut-stone seams.
  if(tile?.width){
   c.save()
   const scale=tile.width/6
   c.scale(1/scale,1/scale)
   line(c,points.map(a=>point(a.x*scale,a.y*scale)))
   c.lineWidth=(width-.24)*scale;c.globalAlpha=war?.27:.57
   c.strokeStyle=c.createPattern(tile,'repeat');c.stroke()
   c.restore()
  }
  for(let i=1;i<points.length;i++){
   const p=points[i-1],q=points[i]
   if(!war&&!inside(p)&&!inside(q))continue
   // Per-segment randomness keeps the same stones when the camera returns.
   const len=dist(p,q),rand=rng(L.seed+25+i*71)
   c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x))
   const n=Math.ceil(len*1.8),s=len/n,b=width/2-.145
   for(let k=0;k<n;k++){
    const seam=war?0:rand()*.63-.315
    for(const [l,r] of [[-b,seam],[seam,b]]){
     c.fillStyle=war?(k%2?'#99362d42':'#ac5b3445'):['#beaf9644','#baaa9534','#ede4c138','#cfccba40'][Math.floor(rand()*4)]
     c.fillRect(k*s+.015,l+.013,s-.03,r-l-.026)
     c.fillStyle=ink+'48';c.fillRect(k*s+.01,l+.02,.023,r-l-.035)
     c.fillStyle='#0d0a1666';c.fillRect((k+1)*s-.018,l,.018,r-l)
     c.fillRect(k*s,l,s,.016)
    }
   }
   c.restore()
  }
  c.restore()
 }
 function seal(c,r,ink,fire,dark,major=false){
  c.save();c.scale(r,r)
  c.beginPath();c.arc(0,0,1.02,0,TAU)
  const fade=c.createRadialGradient(0,0,0,0,0,1.04)
  fade.addColorStop(0,dark+'42');fade.addColorStop(.69,dark+'91');fade.addColorStop(.96,'#100c16d9');fade.addColorStop(1,'#170b1300')
  c.fillStyle=fade;c.fill()
  for(const [rad,width,col] of [[1,.009,ink+'bc'],[.98,.003,ink],[.93,.006,ink+'92'],[.876,.004,fire+'aa'],[.86,.003,ink+'ab'],[.54,.004,ink+'92'],[.51,.008,fire+'66'],[.28,.007,ink+'6b']]){
   c.beginPath();c.arc(0,0,rad,0,TAU);c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  for(let j=0;j<48;j++){
   c.rotate(TAU/48)
   c.fillStyle=j%6?ink+'a3':fire
   c.fillRect(-.005,.946,.01,.021)
   if(j%3===0){
    c.beginPath();c.moveTo(-.134,.91);c.lineTo(-.05,.91);c.lineTo(0,.875);c.lineTo(.05,.91);c.lineTo(.134,.91)
    c.strokeStyle=ink+'aa';c.lineWidth=.006;c.stroke()
    c.beginPath();c.moveTo(0,.966);c.lineTo(-.025,.944);c.lineTo(0,.92);c.lineTo(.025,.944);c.closePath();c.fill()
   }
   if(j%6)continue
   for(const side of [-1,1]){
    c.save();c.scale(side,1);c.beginPath()
    c.moveTo(0,.806);c.bezierCurveTo(.026,.66,.263,.468,.06,.28)
    c.quadraticCurveTo(.09,.5,0,.806)
    c.lineWidth=.006;c.strokeStyle=ink+'85';c.fillStyle=fire+'20';c.fill();c.stroke()
    c.beginPath();c.moveTo(.028,.73);c.lineTo(.244,.604);c.lineTo(.123,.577);c.lineTo(.11,.476);c.stroke()
    c.restore()
   }
   c.beginPath();c.moveTo(0,.525);c.lineTo(-.06,.21);c.lineTo(0,.02);c.lineTo(.06,.21);c.closePath()
   c.fillStyle=ink+'25';c.strokeStyle=ink+'7a';c.lineWidth=.005;c.stroke();c.fill()
  }
  if(major){
   for(let j=0;j<24;j++){
    c.rotate(TAU/24);c.strokeStyle=ink+'72';c.lineWidth=.004
    c.strokeRect(-.065,1.06,.13,.038);c.strokeRect(-.031,1.045,.062,.068)
   }
  }
  c.restore()
 }
 function floor(p){
  const {c,g,x,y,u,v,w,h}=p,L=g.land,[ink,fire,dark]=palette(g),war=g.social.war
  c.save();c.translate(x,y);c.scale(u,v)
  if(L.ring){
   const a=L.ring
   c.translate(a.x,a.y)
   c.fillStyle='#090f1d88';c.fillRect(-25,-25,50,50)
   for(let j=-6;j<=6;j++)for(let k=-7;k<=7;k++){
    if(!L.pass(k+a.x,j+a.y))continue
    c.fillStyle=(j+k)%2?'#9dabad24':'#8c99ab20';c.fillRect(k-.488,j-.485,.976,.97)
    c.strokeStyle='#141120a0';c.lineWidth=.022;c.strokeRect(k-.5,j-.5,1,1)
   }
   seal(c,5.4,ink,fire,dark,true);seal(c,2.65,ink,fire,dark)
  }else{
   const inView=a=>x+a.x*u>=-4*u&&x+a.x*u<=w+4*u&&y+a.y*v>=-4*v&&y+a.y*v<=h+4*v
   if(war||route(L).some(inView))stonePath(c,L,war,p.terrainTile||p.assets['t'+L.theme],ink,inView)
   if(war){
    for(const a of [war.flag,war.throne,{x:war.c,y:36}]){
     if(!inView(a))continue
     c.save();c.translate(a.x,a.y);seal(c,3.14,ink,fire,dark);c.restore()
    }
   }else{
    for(let a of [L.start,L.gate]){
     if(!inView(a))continue
     c.save();c.translate(a.x,a.y);seal(c,a===L.start?2.88:1.92,ink,fire,dark);c.restore()
    }
   }
  }
  c.restore()
  // Fixed shafts of coloured light cross the path in each region.
  c.save()
  for(let j=Math.floor((-x-.46*(h-y))/u/9)-1;j<=(w-x+.46*y)/u/9+1;j++){
   const ox=x+j*u*9
   let grad=c.createLinearGradient(ox,y,ox+u*5,y-u*2.3)
   grad.addColorStop(0,ink+'00');grad.addColorStop(.32,ink+'19');grad.addColorStop(.39,ink+'08');grad.addColorStop(.52,ink+'24');grad.addColorStop(.94,ink+'00')
   // Outside these bounds the slanted beam is fully transparent.
   const left=Math.floor(ox-.46*y)-1
   c.fillStyle=grad;c.fillRect(left,0,Math.ceil(.46*h+6.06*u)+2,h)
  }
  c.restore()
 }
 function weather(p){
  const {c,g,w,h,u}=p,town=g.roads?.city,[ink,fire,dark]=town?colors[0]:palette(g),n=town?0:g.region,t=g.clock+g.timer.left
  if(p.budget?.level===2)return
  c.save()
  if(!p.busy){
  const sky=c.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,dark+'90');sky.addColorStop(.14,fire+'0e');sky.addColorStop(.45,ink+'00')
  sky.addColorStop(.75,dark+'00');sky.addColorStop(1,dark+'64')
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  }
  const drift=n===1?1.8:n===4?1.36:.85,up=n===3||n===2||g.social.war
  for(let i=0;i<(p.busy?(p.dense?7:14):46);i++){
   let q=t*(.028+i%6*.006)*drift,x=(1+(i*.618+Math.sin(q*4+i)*.082+q*.096)%1)%1*w
   let y=((i*.179+q)%1)*h
   if(up)y=h-y
   c.save();c.translate(x,y);c.rotate(i+q*8)
   const petal=(n===0||n===4)&&i%(town?2:3)===0
   const r=(1+i%4)*clamp(u/60,.73,1.12)
   if(petal){
    c.scale(r*1.7,r*1.1);c.fillStyle=n===4?'#ffafd5cd':'#f25425b7';c.beginPath()
    c.moveTo(-1,0);c.quadraticCurveTo(-.25,-1.12,1,0);c.quadraticCurveTo(.1,1.04,-1,0);c.fill()
   }else{
    if(i%6===0&&!p.busy)p.light(0,0,8,fire)
    p.ellipse(0,0,r*.53,r*.76,i%2||n===1?ink+'ce':fire+'c9')
   }
   c.restore()
  }
  c.restore()
 }
 function atlas(p,c,small,ox,oy,unit,w,h){
  const g=p.g,L=g.land,[ink,fire,dark]=palette(g)
  c.save()
  const stone=p.assets['t'+L.theme]
  c.fillStyle='#0b111c';c.fillRect(0,0,w,h)
  c.translate(ox,oy);c.scale(unit,unit)
  const x1=-ox/unit-1,y1=-oy/unit-1,x2=x1+w/unit+2,y2=y1+h/unit+2
  const visible=a=>a.x>=x1&&a.y>=y1&&a.x<=x2&&a.y<=y2
  c.beginPath()
  for(const a of L.free)if(visible(a))c.rect(a.x-.506,a.y-.506,1.012,1.012)
  c.save();c.clip()
  c.fillStyle=dark;c.fillRect(x1,y1,x2-x1,y2-y1)
  c.globalAlpha=.44;c.fillStyle=ink;c.fillRect(x1,y1,x2-x1,y2-y1)
  if(stone?.width){
   c.globalAlpha=.61
   for(let x=Math.floor(x1/15);x<x2/15;x++)for(let y=Math.floor(y1/15);y<y2/15;y++)
    c.drawImage(stone,x*15,y*15,15,15)
  }
  c.globalAlpha=1
  const light=c.createLinearGradient(0,L.h,L.w,0)
  light.addColorStop(0,ink+'37');light.addColorStop(.6,dark+'72');light.addColorStop(1,fire+'56')
  c.fillStyle=light;c.fillRect(x1,y1,x2-x1,y2-y1)
  c.beginPath()
  for(const a of L.free)if(visible(a)){
   let x=a.x,y=a.y
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(!L.pass(x+dx,y+dy)){
    c.moveTo(x+(dx+dy)*.5,y+(dy-dx)*.5);c.lineTo(x+(dx-dy)*.5,y+(dy+dx)*.5)
   }
  }
  c.lineWidth=.48;c.strokeStyle='#0d102088';c.stroke()
  c.lineWidth=.142;c.strokeStyle=ink+'cd';c.stroke()
  if(!L.ring){
   const pts=g.social.war?[{x:L.start.x,y:41},g.social.war.throne]:route(L)
   line(c,pts);c.lineJoin='round';c.lineWidth=.89;c.strokeStyle='#1a1017a8';c.stroke()
   c.lineWidth=.55;c.strokeStyle=ink+'99';c.stroke()
   c.lineWidth=.09;c.strokeStyle='#fffac5';c.stroke()
   if(g.way.length){
    line(c,[g.hero,...g.way]);c.setLineDash([.52,.22]);c.lineWidth=.3;c.strokeStyle='#97ffff';c.stroke()
   }
  }
  c.restore()
  if(!small){
   for(const a of L.props){
    if(!visible(a)||a.w<2.47)continue
    const img=p.assets[typeof a.kind==='string'?a.kind:'a'+a.kind]
    if(!img?.width)continue
    const size=Math.min(3,a.w*.72)
    c.globalAlpha=.84;c.drawImage(img,a.x-size/2,a.y-size*.78,size,size)
   }
   c.globalAlpha=1
   c.lineWidth=.12;c.strokeStyle=ink+'94';c.strokeRect(-.7,-.7,L.w+.4,L.h+.4)
  }
  c.restore()
 }
 function tell(p,t,impact=0){
  const {c,u,v,x,y}=p,ratio=impact?1:clamp(1-t.left/t.total,0,1)
  const col=['#ff6337','#ff992d','#d674ff'][t.job]
  c.save()
  c.translate(x,y);c.scale(u,v)
  for(const {a,b,r} of t.lanes){
   c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
   const len=dist(a,b),heat=ratio>.74
   // Capsule hull, center and sweep all use the collision radius.
   c.beginPath();c.arc(0,0,r,Math.PI*.5,Math.PI*1.5);c.arc(len,0,r,-Math.PI*.5,Math.PI*.5);c.closePath()
   c.fillStyle=impact?col+'d6':heat?'#ed321f94':'#d6252c61';c.fill()
   c.lineWidth=.055;c.strokeStyle=heat?'#ffebac':'#ff714d';c.stroke()
   c.clip()
   if(!impact){
    c.fillStyle=col+'51';c.fillRect(-r,-r,(len+2*r)*ratio,r*2)
    c.strokeStyle=col+'7d';c.lineWidth=.022;c.beginPath()
    for(let k=-r*2;k<len+r;k+=.42){c.moveTo(k,r);c.lineTo(k+r,-r)}
    c.stroke()
   }
   if(len){
    if(impact){
     c.lineWidth=.37;c.strokeStyle='#ffed9c';c.beginPath();c.moveTo(-r,0);c.lineTo(len+r,0);c.stroke()
    }
    c.strokeStyle='#fffad1';c.lineWidth=.05;c.beginPath()
    const progress=(len+2*r)*ratio-r
    c.moveTo(progress,-r);c.lineTo(progress,r);c.stroke()
    for(let k=0;k<3;k++){
     let dx=(len+r)*ratio-.55*k
     c.beginPath();c.moveTo(dx-.29,-.37);c.lineTo(dx,0);c.lineTo(dx-.29,.37);c.stroke()
    }
   }else{
    c.strokeStyle='#fff2c2';c.lineWidth=.06;c.beginPath();c.arc(0,0,r*(1-ratio),0,TAU);c.stroke()
    for(let i=0;i<8;i++){
     c.rotate(TAU/8);c.beginPath();c.moveTo(0,.36);c.lineTo(.4,.9);c.lineTo(0,r);c.stroke()
    }
   }
   c.restore()
  }
  c.restore()
 }
 function drum(p,w){
  const {c,g,u,v}=p,d=w.drum
  if(d.claimed)return
  const a=p.screen(d),col=d.blocked?'#ff6b47':'#62fcd8'
  const t=g.clock
  p.ellipse(a.x,a.y,1.55*u,1.55*v,col+'27',col,2)
  c.save();c.translate(a.x,a.y);c.scale(u,v)
  c.lineWidth=.124;c.strokeStyle='#ffe382'
  c.beginPath();c.arc(0,0,1.5,-TAU/4,-TAU/4+TAU*d.progress/1.6);c.stroke()
  c.fillStyle='#782023';c.strokeStyle='#ffc372';c.lineWidth=.04;c.fillRect(-.51,-.48,1.02,.6);c.strokeRect(-.51,-.48,1.02,.6)
  for(let j=-2;j<=2;j++)p.ellipse(.195*j,-.04,.035,.05,'#ffe498')
  p.ellipse(0,-.44,.522,.36,'#ecc185','#7c351c',.065)
  p.ellipse(0,-.44,.28,.2,'#bb2922','#5c1c24',.04)
  c.restore()
  p.light(a.x,a.y-.4*v,u*(.67+.1*Math.sin(5*t)),'#ffac42')
  p.label(d.blocked?'清敵':d.progress>0?'擂鼓 '+Math.floor(100*d.progress/1.6)+'%':'戰鼓',a.x,a.y-1.18*v,col,p.font,true)
 }
 function edge(p,f,t){
  const {c,u}=p,col=f.col
  c.translate(0,-u*.56);c.scale(u,u);c.rotate(f.angle)
  c.globalCompositeOperation='lighter'
  const r=(f.strong?1.8:1.3)*(.55+.45*Math.min(t*5,1))
  c.lineCap='round'
  for(let j=0;j<(f.strong?3:2);j++){
   c.rotate(f.block?1.57:1.17)
   const z=r*(1-j*.12)
   for(const [width,color] of [[.22,col+'48'],[.1,col],[.035,'#fff8d6']]){
    c.beginPath();c.moveTo(-z,.12);c.quadraticCurveTo(0,-.55+t*.43,z,-.1)
    c.lineWidth=width*(1-t);c.strokeStyle=color;c.stroke()
   }
  }
  for(let j=0;j<18;j++){
   c.rotate(2.4);const len=r*(.1+t*(.52+j%5*.28))
   c.fillStyle=j%3?col:'#fffddd';c.fillRect(len,0,.25*(1-t),.025)
  }
 }
 return {floor,weather,atlas,tell,drum,edge}
})()
