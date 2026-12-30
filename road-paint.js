'use strict'
const RoadPaint={
 // Resize and mirror once at the current zoom. No per-soldier resampling in dense formations.
 sprite(p,img,size,left){
  const key=img.src+':'+left+':'+Math.round(size)
  const cache=p.armyArt??=new Map()
  if(cache.has(key))return cache.get(key)
  if(cache.size>=96)cache.clear()
  const a=document.createElement('canvas')
  a.width=Math.ceil(size);a.height=Math.ceil(size*img.height/img.width)
  const c=a.getContext('2d')
  if(left){c.translate(a.width,0);c.scale(-1,1)}
  c.drawImage(img,0,0,a.width,a.height)
  cache.set(key,a);return a
 },
 signs(p){
  const {g,u,v,w,h}=p
  if(g.auto)return
  const signs=g.roads.exits
  for(let a of signs){
   const X=p.x+a.x*u,Y=p.y+a.y*v
   if(X<-u||X>w+u||Y<0||Y>h+u*2)continue
   p.img('a25',X,Y,u*1.3)
   p.label(a.name+(a.locked?' 鎖':''),X,Y-u*1.42,a.locked?'#ada697':'#ffe494',p.font,true)
  }
 },
 draw(p){
  const {g,x,y,w,h,c,u,v,font}=p,R=g.roads,d=R.d
  const on=(x,y)=>x>-3*u&&x<w+3*u&&y>-u&&y<h+4*u
  c.save()
  if(x>0){
   const west=Math.min(x,w)
   c.fillStyle='#5639328f';c.fillRect(0,0,west,h)
   for(let i=0;i<5;i++){
    const X=x-(11+i*7)*u
    if(on(X,y+37*v))p.img(['a1','a17','a2','a1','a4'][i],X,y+37*v,u*4.5)
    if(on(X,y+47*v))p.img(i%2?'a4':'a1',X,y+47*v,u*4.5)
   }
  }
  c.fillStyle='#a789604c';c.fillRect(x-48*u,y+39*v,49*u,4*v)
  c.fillStyle='#c0a36438';c.fillRect(x-17*u,y+6*v,4*u,34*v)
  for(let a of R.landmarks){
   const X=x+a.x*u,Y=y+a.y*v
   if(!on(X,Y))continue
   if(a.art)p.img(a.name==='戰旗'&&d.crowned?'fort7':a.art,X,Y-(a.shop?u*.75:0),3*u)
   p.label(a.name,X,Y-2.8*u,'#ffda85',font*1.1,true)
  }
  for(const o of R.props){
   const X=x+o.x*u,Y=y+o.y*v
   if(!on(X,Y))continue
   if(o.dead){p.img('a22',X,Y,1.15*u);continue}
   const gate=o.name.includes('門')&&o.name!=='木門'
   const img=gate?(R.block(o.x,o.y)?'fort0':'a0'):o.name==='箭樓'?'fort5':o.name==='貨攤'?'fort4':'fort1'
   p.img(img,X,Y+v*.46,(gate?3.6:o.name==='貨攤'?2:1.28)*u)
   if(o.life!==o.max){c.fillStyle='#ff9244';c.fillRect(X-u/2,Y-u,u*o.life/o.max,4)}
  }
  const t=g.clock
  let visible=0
  const draw=m=>{
   const X=x+m.x*u,Y=y+m.y*v
   if(m.dead||X<-u||X>w+u||Y<0||Y>h+u*2)return
   const major=m.rank>=0||m.home||m.captain
   const size=(major?1.62:m.role==='horse'?1.14:.96)*u
   const dy=(m.lift||0)*u+Math.sin(t*12+m.uid)*.05*u
   const img=p.assets[m.role==='engine'?'fort3':'hero'+m.icon]
   if(!m.home&&!m.friend)visible++
   if(img?.width){
    const height=size*img.height/img.width
    if(m.attack>0||m.flash>0||m.friend){
     c.fillStyle=m.friend?'#40efbc':m.flash>0?'#fffad4':'#ff6151'
     c.fillRect(X-size*.26,Y-2,size*.52,3)
    }
    const left=X-size/2+(m.attack>0?m.face*.17*u:0)
    const sprite=this.sprite(p,img,size,m.face<0)
    c.drawImage(sprite,Math.round(left),Math.round(Y-height-dy))
    if(m.role==='shield'&&m.armour){c.fillStyle='#d3b68a';c.fillRect(X+m.face*size*.26,Y-height*.55,4,size*.36)}
   }
   if(major&&(!m.battle||m.captain)){
    const col=m.friend?'#65ffd1':m.hostile?'#ff9167':'#ffe6a1'
    p.label(m.name+(m.flee?'！':''),X,Y-size-dy,col,font,true)
    c.fillStyle='#2a1312';c.fillRect(X-u*.6,Y-size+.35*font-dy,u*1.2,4)
    c.fillStyle=col;c.fillRect(X-u*.6,Y-size+.35*font-dy,u*1.2*m.life/m.max,3)
   }
  }
  for(let m of R.army)if(m.rank<0)draw(m)
  for(let m of R.army)if(m.rank>=0)draw(m)
  for(let m of R.friends)draw(m)
  for(let m of R.civilians)draw(m)
  R.visibleCount=visible
  for(let o of R.shots){
   const X=x+o.x*u,Y=y+o.y*v-u*.46
   c.strokeStyle='#ffd272';c.lineWidth=2;c.beginPath();c.moveTo(X,Y);c.lineTo(X-o.dx*u*.08,Y-o.dy*v*.08);c.stroke()
  }
  for(let o of R.fx){
   const X=x+o.x*u,Y=y+o.y*v
   if(!on(X,Y))continue
   if(o.kind==='meteor'){p.img('a11',X,Y-u*5*Math.max(0,1-o.age*4),u*2.5);p.light(X,Y,2*u,'#fb7c23')}
   if(o.kind==='ghost')p.light(X,Y,3*u,'#27fca7')
   if(o.kind==='body'){p.img('hero'+o.icon,X,Y-u*Math.sin(o.age*7),u,false,1-o.age*2);continue}
   c.globalAlpha=Math.max(0,1-o.age/(o.kind==='crack'?1.6:.42))
   for(let i=0;i<9;i++){
    const a=i*2.4,L=o.r*Math.min(1,o.age*6)
    c.strokeStyle=o.kind==='wood'?'#ffc576':i%2?'#ff7c34':'#31161c';c.lineWidth=i%2?2:4
    c.beginPath();c.moveTo(X,Y);c.lineTo(X+Math.cos(a+.2)*u*L*.57,Y+Math.sin(a+.2)*v*L*.57)
    c.lineTo(X+Math.cos(a)*u*L,Y+Math.sin(a)*v*L);c.stroke()
   }
   c.globalAlpha=1
  }
  c.restore()
 },
 front(p){
  const {g,w,h,u,v,font}=p,R=g.roads,d=R.d,t=R.tell
  if(t){
   const a=p.screen(t),green=t.left<=.3
   p.ellipse(a.x,a.y,t.r*u,t.r*v,green?'#39ffb530':'#ff40202a',green?'#63ffd1':'#ff6341',3)
   p.label((green?'擋！':t.name)+' '+t.left.toFixed(1),w/2,h*.32,green?'#63ffd1':'#ffb768',font*1.35,true)
  }
  if(R.summary&&R.summary.until>g.clock)p.label('-'+impactText(R.summary.damage,true)+' · '+R.summary.hits+' 擊',w*.68,h*.43,'#ffcf82',font,true)
  if(d.chain)p.label(d.chain+' 斬  '+d.chainLeft.toFixed(1)+'s',w*.78,h*.38,d.chain>=500?'#ff9056':'#ffd994',font*1.2,true)
  if(d.cuffs||d.rising)p.label(d.cuffs?'按突掙脫 · '+Math.ceil(d.cuffs):'原地再起',w/2,h*.45,'#ffdf94',font*1.6,true)
 },
}
