'use strict'
const RoadPaint={
 // Resize and mirror once at the current zoom. No per-soldier resampling in dense formations.
 sprite(p,img,size,left){
  // Identity keys avoid resolving a URL one thousand times per rendered frame.
  const catalog=p.armyArt??=new WeakMap()
  let cache=catalog.get(img)
  if(!cache){cache=new Map();catalog.set(img,cache)}
  const key=Math.round(size)*2+(left?1:0)
  if(cache.has(key))return cache.get(key)
  if(cache.size>=10)cache.delete(cache.keys().next().value)
  const a=document.createElement('canvas')
  a.width=Math.ceil(size);a.height=Math.ceil(size*img.height/img.width)
  const c=a.getContext('2d',{willReadFrequently:typeof rasterCanvas!=='undefined'&&rasterCanvas})
  if(left){c.translate(a.width,0);c.scale(-1,1)}
  c.drawImage(img,0,0,a.width,a.height)
  cache.set(key,a);return a
 },
 // Render the neighbouring terrain from its own seed on the same ground plane.
 // Both sides of an exit use the same offset, including a reversal on the next step.
 borders(p){
  const {g,c,w,h,u,v,x,y}=p,R=g.roads
  if(g.auto||!R.enabled)return
  const tiles=[...R.pendingTiles].filter(([e])=>dist(e,g.hero)<8.8)
  // At a fork, show the passage nearest the traveller.
  const door=tiles.filter(([e])=>e.side==='D'||e.side==='S').sort(([a],[b])=>dist(g.hero,a)-dist(g.hero,b))[0]
  for(const [e,L] of tiles){
   if((e.side==='D'||e.side==='S')&&e!==door?.[0])continue
   const a=R.offset(e,L)
   if(!a||dist(e,g.hero)>8.8)continue
   const edgeX=x+(a.x>0?a.x+2.25:2.25)*u,edgeY=y+(a.y>0?a.y+2.25:2.25)*v
   const sideways=e.side==='W'||e.side==='E'
   const bounds=sideways?[a.x>0?edgeX:0,0,a.x>0?w-edgeX:edgeX,h]:[0,a.y>0?edgeY:0,w,a.y>0?h-edgeY:edgeY]
   if(bounds[2]<=0||bounds[3]<=0)continue
   c.save()
   c.beginPath();c.rect(...bounds);c.clip()
   const cache=p.adjacent??=new Map()
   if(!cache.has(L)&&cache.size>=4)cache.delete(cache.keys().next().value)
   const view=Object.create(p)
   const prev=cache.get(L)
   const X=x+a.x*u,Y=y+a.y*v
   Object.assign(view,{x:X,y:Y,g:{land:L,region:e.out!=null?g.region:Math.floor(e.n/6),social:g.social},tileStamp:prev?.u===u&&prev.w===w&&prev.h===h?prev.stamp:null})
   view.landscapeWindow()
   cache.set(L,{u,w,h,stamp:view.tileStamp})
   for(const o of L.props){
    const px=X+o.x*u,py=Y+o.y*v
    if(px>-3*u&&px<w+3*u&&py>0&&py<h+5*u)p.img('a'+o.kind,px,py,o.w*u,o.flip)
   }
   const zone=R.adjacent(e,L)
   if(zone){
    const person=m=>{
     const px=X+m.x*u,py=Y+m.y*v
     if(m.dead||px<-2*u||px>w+2*u||py<-u||py>h+4*u)return
     const id=m.player?'hero'+m.icon:m.sprite||(m.wild?'w':m.boss?'b':'m')+m.id
     p.img(id,px,py,(m.boss?2.7:m.elite?1.8:1.3)*u,m.face<0)
     if(m.alert>0||m.elite)p.label(m.name,px,py-u*1.5,'#ffdeb0')
    }
    for(const m of zone.mobs)person(m)
    if(zone.social)for(const m of zone.social.list)if(m.side!==1)person(m)
    for(const o of zone.pickups||[])p.label(o.name||'掉落',X+o.x*u,Y+o.y*v,'#f6cd6b',p.font,true)
   }
   c.restore()
   c.fillStyle='#c9a46552'
   if(sideways)c.fillRect(edgeX-4*u,y+30.55*v,8*u,2.9*v)
   else c.fillRect(x+(e.x-1.45)*u,edgeY-4*v,2.9*u,8*v)
  }
 },
 atlas(p,c,ox,oy,unit){
  const R=p.g.roads
  if(p.g.s.raid||p.g.expedition)return
  c.save();c.translate(ox,oy);c.scale(unit,unit)
  c.fillStyle='#583933';c.fillRect(-48.5,1.5,49,48)
  c.fillStyle='#bb915b'
  for(const y of [19,33,41])c.fillRect(-47,y-1.5,y===41?54:38,3)
  c.fillRect(-16,9,2,33);c.fillRect(-47,19,2,22)
  c.fillStyle='#292933'
  for(const o of R.props)if(R.block(o.x,o.y))c.fillRect(o.x-.5,o.y-.5,1,1)
  c.restore()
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
 scenery(p){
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
   if(a.shop){
    c.fillStyle='#382924';c.fillRect(X-1.72*u,Y-1.72*v,3.44*u,3.44*v)
    c.fillStyle='#794138';c.fillRect(X-1.32*u,Y-v,2.64*u,2.1*v)
    c.strokeStyle='#cfa270';c.lineWidth=1.4;c.strokeRect(X-1.26*u,Y-.9*v,2.52*u,1.9*v)
    if(dist(a,g.hero)>3.3)p.img(a.art,X,Y+1.7*v,4.1*u,false,.86)
   }else if(a.art)p.img(a.name==='戰旗'&&d.crowned?'fort7':a.art,X,Y-(a.shop?u*.75:0),3*u)
   p.label(a.name,X,Y-2.8*u,'#ffda85',font*1.1,true)
  }
  for(const o of R.props){
   const X=x+o.x*u,Y=y+o.y*v
   if(!on(X,Y))continue
   if(o.dead){p.img('a22',X,Y,1.15*u);continue}
   const gate=o.name.includes('門')&&o.name!=='木門'
   const img=gate?(R.block(o.x,o.y)?'fort0':'a0'):o.name==='箭樓'?'fort5':o.name==='貨攤'?'fort4':'fort1'
   p.img(img,X,Y+v*.46,(gate?3.6:o.name==='貨攤'?2:1.28)*u)

  }
  c.restore()
 },
 draw(p){
  const {g,x,y,w,h,c,u,v}=p,R=g.roads,d=R.d
  const on=(x,y)=>x>-3*u&&x<w+3*u&&y>-u&&y<h+4*u
  c.save()
  // A padded transparent layer holds only static buildings. Moving the camera,
  // damage bars, soldiers, hazards and text don't require rebuilding the town.
  if(p.busy&&typeof document!=='undefined'&&x>-4*u){
   const near=R.landmarks.find(a=>a.shop&&dist(g.hero,a)<=3.3)
   const key=[w,h,u,near?.name,d.crowned,d.war?.flag,d.stars>=5,R.changes].join('|')
   let b=p.townStamp
   const pad=Math.ceil(3*u)
   if(!b||b.key!==key||Math.abs(b.x-x)>pad-1||Math.abs(b.y-y)>pad-1){
    const canvas=b?.canvas||document.createElement('canvas')
    canvas.width=w+pad*2;canvas.height=h+pad*2
    this.scenery(Object.assign(Object.create(p),{x:x+pad,y:y+pad,c:canvas.getContext('2d',{willReadFrequently:true}),w:canvas.width,h:canvas.height}))
    p.townStamp=b={canvas,key,x,y}
   }
   c.drawImage(b.canvas,Math.round(x-b.x)-pad,Math.round(y-b.y)-pad)
  }else this.scenery(p)
  for(const o of R.props)if(!o.dead&&o.life!==o.max){
   c.fillStyle='#ff9244';c.fillRect(x+o.x*u-u/2,y+o.y*v-u,u*o.life/o.max,4)
  }
  const t=g.clock,font=p.font
  let visible=0
  // Smaller infantry silhouettes keep weapon tells and alleys legible in dense groups.
  const infantry=R.army.length>=700?.76:R.army.length>=450?.85:.96
  const draw=m=>{
   const X=x+m.x*u,Y=y+m.y*v
   if(m.dead||X<-u||X>w+u||Y<0||Y>h+u*2)return
   const major=m.rank>=0||m.home||m.captain
   const size=(major?1.62:m.role==='horse'?infantry+.18:infantry)*u
   const dy=(m.lift||0)*u+Math.sin(t*12+m.uid)*.05*u
   const img=p.assets[m.role==='engine'?'fort3':'hero'+m.icon]
   if(!m.home&&!m.friend)visible++
   if(img?.width){
    const sprite=this.sprite(p,img,size,m.face<0)
    const height=sprite.height
    if(m.attack>0||m.flash>0||m.friend){
     c.fillStyle=m.friend?'#40efbc':m.flash>0?'#fffad4':'#ff6151'
     c.fillRect(X-size*.26,Y-2,size*.52,3)
    }
    const left=X-size/2+(m.attack>0?m.face*.17*u:0)
    c.drawImage(sprite,Math.round(left),Math.round(Y-height-dy))
    if(m.flash>0&&!g.s.lowFlash&&!p.strikes.calm&&major)p.ellipse(X,Y-height*.5,size*.36,height*.4,'#fff7cf42')
    if(d.stars===7&&m.faction>=0&&m.faction<6&&m.uid%7===0){
     c.fillStyle=['#e4cb87','#ff7654','#7ed4eb','#ed9254','#a5abf6','#bcea72'][m.faction]
     c.fillRect(X-3,Y-height,6,3)
    }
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
  const f=R.front
  if(f)for(const m of f.column)draw(m)
  if(d.crowned&&!R.city&&!g.s.raid&&!g.expedition&&(f||d.city.regions.includes(g.region))){
   const a=p.screen(g.land.gate)
   p.img(f?.remaining?'fort6':'fort7',a.x,a.y,u*2)
   p.label(f?'守 '+f.remaining+' · 我 '+f.column.length:d.owner,a.x,a.y-u*2.2,'#ffe3a0',font,true)
  }
  for(let m of R.civilians)if(R.here(m))draw(m)
  if(d.cuffs&&d.escort){
   const a=p.screen(g.hero)
   for(const side of [-1,1]){
    const X=a.x+side*u*1.18,Y=a.y-v*.34
    p.img('hero1',X,Y,1.28*u,side>0)
    c.beginPath();c.moveTo(a.x,a.y-u*.54);c.lineTo(X,Y-u*.46)
    c.strokeStyle='#cdbca2';c.lineWidth=3;c.stroke()
   }
  }
  R.visibleCount=visible
  for(let o of R.shots){
   const X=x+o.x*u,Y=y+o.y*v-u*.46
   c.strokeStyle='#ffd272';c.lineWidth=2;c.beginPath();c.moveTo(X,Y);c.lineTo(X-o.dx*u*.08,Y-o.dy*v*.08);c.stroke()
  }
  for(let o of R.fx){
   const X=x+o.x*u,Y=y+o.y*v
   if(!on(X,Y))continue
   const progress=clamp(o.age/.42,0,1)
   if(o.kind==='sky'||o.kind==='slam'){
    const air=o.kind==='sky'
    p.ellipse(X,Y-(air?progress*2*u:0),u*o.r*(.15+.85*progress),v*o.r*.48*progress,'',air?'#fff8bd':'#ff732c',4-3*progress)
    continue
   }
   if(o.kind==='rush'){p.img('hero7',X,Y,u*1.2,false,(1-progress)*.5);continue}
   if(o.kind==='link'){
    c.beginPath();c.moveTo(x+o.from.x*u,y+o.from.y*v-u*.6);c.lineTo(X,Y-u*.6)
    c.strokeStyle='#5bf6ab';c.lineWidth=3-2*progress;c.stroke();continue
   }
   if(o.kind==='fire'||o.kind==='frost'){
    const ice=o.kind==='frost'
    c.fillStyle=ice?'#8bdeff9e':'#ff7626ae'
    for(let i=-1;i<=1;i++){
     const a=X+i*u*.34
     c.beginPath();c.moveTo(a-u*.21,Y);c.lineTo(a+(ice?i:-1)*u*.14,Y-u*(ice?1.45:1.9-progress*.8));c.lineTo(a+u*.19,Y);c.fill()
    }
    continue
   }
   if(o.kind==='flee'){
    p.img('hero1',X+Math.sign(o.x-g.hero.x)*o.age*u*7,Y-o.age*v*6,u,false,Math.max(0,1-o.age*2.35))
    continue
   }
   if(o.kind==='scorch'){
    const s=1-o.age/3
    p.ellipse(X,Y,2.4*u,1.35*v,'rgba(40,14,12,'+Math.max(0,.6*s)+')')
    continue
   }
   if(o.kind==='meteor'){p.img('a11',X,Y-u*5*Math.max(0,1-o.age*4),u*(o.r>8?4.3:2.5));p.light(X,Y,2*u,'#fb7c23')}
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
  if(d.crowned&&d.city.front&&!d.stars&&!R.siege&&R.city&&dist(g.hero,R.drum)<3.4){
   // The daily/field buttons move into a second column on short screens.
   // Measure the usable width just once per visit and resize.
   if(!p.reportBox||p.reportBox.w!==w||p.reportBox.h!==h){
    const box=id=>document.getElementById(id).getBoundingClientRect()
    const base=box('game'),mission=box('mission'),sx=w/base.width,sy=h/base.height
    const right=Math.min(...['dailyDoor','kingDoor','fieldDoor','right'].map(box).filter(b=>b.width).map(b=>(b.left-base.left)*sx),w)-7
    const mid=(mission.right-base.left)*sx+8
    const beside=w>h&&right-mid>=177
    const left=beside?mid:8
    const width=Math.min(right-left,360)
    const x=clamp(w*.5,left+width*.5,right-width*.5)
    const size=Math.min(font,width/16.8),height=size*1.72
    const y=beside?Math.max((box('identity').bottom-base.top)*sy+4,h*.12):Math.max((mission.bottom-base.top)*sy+6,h*.286)
    p.reportBox={w,h,x,y,width,size,height}
   }
   const {x,y,width,size,height}=p.reportBox
   p.c.save()
   p.c.fillStyle='#170e0df5';p.c.fillRect(x-width/2,y,width,height*4.35)
   p.c.fillStyle='#c69256';p.c.fillRect(x-width/2,y,width,1)
   p.label('六境軍報 · 我軍 / 守軍',x,y+height*.62,'#ffd08c',size)
   for(let i=0;i<6;i++){
    const f=d.city.fronts[i],pact=d.city.regions.includes(i)
    const col=x+width*(i%2?.25:-.25)
    const text=f?f.remaining?f.column.length+' / '+f.remaining:'待降':pact?'已降':'休兵'
    p.label(d.city.provinces[i].name+' '+text,col,y+height*(1.66+Math.floor(i/2)),pact||f&&!f.remaining?'#89facc':f&&!f.column.length?'#ff8973':'#ffe5ab',size)
   }
   p.c.restore()
  }else p.reportBox=null
  if(R.summary&&R.summary.until>g.clock)p.label('-'+impactText(R.summary.damage,true)+' · '+R.summary.hits+' 擊',w*.68,h*.43,'#ffcf82',font,true)
  if(d.chain)p.label(d.chain+' 斬  '+d.chainLeft.toFixed(1)+'s',w*.78,h*.38,d.chain>=500?'#ff9056':'#ffd994',font*1.2,true)
  if(d.cuffs||d.rising)p.label(d.cuffs?(d.escort===2?'突進破獄 · ':'按突掙脫 · ')+Math.ceil(d.cuffs):'原地再起',w/2,h*.45,'#ffdf94',font*1.6,true)
 },
}
