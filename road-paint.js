'use strict'
const RoadPaint={
 // Resize and mirror once at the current zoom. No per-soldier resampling in dense formations.
 sprite(p,img,size,left,pose,icon){
  // Identity keys avoid resolving a URL one thousand times per rendered frame.
  const catalog=p.armyArt??=new WeakMap()
  let cache=catalog.get(img)
  if(!cache){cache=new Map();catalog.set(img,cache)}
  // Each moving army sheet holds nine different fighters. Use the intended
  // height for a pose and the intended width for a single standing image.
  const key=(Math.round(size)*2+(left?1:0))*10+(pose?icon+1:0)
  if(cache.has(key))return cache.get(key)
  if(cache.size>=(pose?54:10))cache.delete(cache.keys().next().value)
  const a=document.createElement('canvas')
  a.width=Math.ceil(pose?size*pose[2]/pose[3]:size)
  a.height=Math.ceil(pose?size:size*img.height/img.width)
  const c=a.getContext('2d',{willReadFrequently:typeof rasterCanvas!=='undefined'&&rasterCanvas})
  if(left){c.translate(a.width,0);c.scale(-1,1)}
  if(pose){
   const k=img.width/1254
   c.drawImage(img,pose[0]*k,pose[1]*k,pose[2]*k,pose[3]*k,0,0,a.width,a.height)
  }else c.drawImage(img,0,0,a.width,a.height)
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
   const closed=a.shop&&R.places.get(cityKey(a.x,a.y))?.dead
   if(!d.stars||closed&&dist(a,g.hero)<2)
    p.label(a.name+(closed?' · 停業':''),X,Y-2.8*u,closed?'#c5af93':'#ffda85',font*1.1,true)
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
  const t=g.clock,font=p.font,combat=!!(d.stars||R.siege)
  if(combat){
   c.fillStyle='#0c0d1a54';c.fillRect(0,0,w,h)
  }
  const actors=[],labels=[],hero=p.screen(g.hero)
  let visible=0
  // Cull by camera bounds, never by a quota. Only the street subset needs
  // depth sorting and animated poses. Screen and input share world coordinates.
  const queue=m=>{
   if(m.dead)return
   const X=x+m.x*u,Y=y+m.y*v
   if(X<-1.4*u||X>w+1.4*u||Y<0||Y>h+3*u)return
   const pos=p.screen(m)
   actors.push({m,x:pos.x,y:pos.y})
   if(!m.home&&!m.friend)visible++
  }
  for(const m of R.army)queue(m)
  for(const m of R.friends)queue(m)
  const f=R.front
  if(f)for(const m of f.column)queue(m)
  for(const m of R.civilians)if(R.here(m))queue(m)
  actors.sort((a,b)=>a.y-b.y)
  const lead=R.tell?.uid
  const chosen=R.mark&&!R.mark.dead?R.mark:R.closestEnemy
  // Draw danger on the ground *before* the people. The warning stays at
  // the original aim point so a player can read it and step out of the way.
  for(const a of actors){
   const m=a.m,q=R.pending.get(m.uid)
   if(!q)continue
   const at=p.screen(q),k=clamp(1-(q.at-g.clock)/q.duration,0,1)
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(at.x,at.y)
   c.strokeStyle='#ff7e54b0';c.lineWidth=2;c.stroke()
   const radius=q.ranged?.58:1.18
   p.ellipse(at.x,at.y,u*radius,v*radius,'#fb582420','#ff9c6480',1.5)
   c.beginPath();c.ellipse(at.x,at.y,u*radius,v*radius,0,-Math.PI*.5,(2*k-.5)*Math.PI)
   c.strokeStyle='#ff7a40';c.lineWidth=3;c.stroke()
  }
  const heroBase=hero.y-.86*u
  for(const a of actors){
   const {m,x:X,y:Y}=a
   const major=m.rank>=0||m.home||m.captain
   const range=dist(m,g.hero),intent=R.pending.has(m.uid)||m.uid===lead
   const focus=chosen===m||intent||m.role==='emperor'
   const rear=combat&&!focus&&range>4.5
   const width=u*(m.role==='emperor'?2.15:major?1.81:m.role==='horse'?1.68:1.53)
   const offset=m.attack>0?m.face*.17*u*Math.sin(m.attack*11):0
   const dy=(m.lift||0)*u+Math.sin(t*5+m.uid)*.019*u
   const near=Math.abs(X-hero.x)<.91*u&&Math.abs(Y-hero.y)<1.52*u
   const color=m.friend?'#60f4d0':intent?'#ff593b':m.hostile?'#ff885c':'#ffdf97'
   const opacity=near?.50:rear?.69:1
   c.save()
   c.globalAlpha=opacity
   p.ellipse(X,Y,width*.37,width*.115,'#1009119c',focus||m.friend||intent?color:'',intent?2.6:1.4)
   const icon=m.home||m.rank>=0||m.friend?m.icon:m.role==='bow'?5:m.role==='horse'?1:m.role==='shield'?2:0
   if(m.role==='engine')p.img('fort3',X,Y,width)
   else if(m.down>0){
    c.save();c.translate(X,Y);c.rotate(m.face*1.05);p.img('hero'+icon,0,0,width*.75,false,.82);c.restore()
   }else if((m.walking||m.attack>0)&&range<6.75){
    p.peerSprite({icon,face:m.face,id:m.uid,attacking:m.attack,moving:m.walking},X+offset,Y-dy,width*1.12,1,t)
   }else{
    const img=p.assets['hero'+icon]
    if(img?.width){
     const sprite=this.sprite(p,img,width,m.face<0)
     c.drawImage(sprite,Math.round(X+offset-sprite.width*.5),Math.round(Y-sprite.height-dy))
    }
   }
   if(m.flash>0&&!g.s.lowFlash&&!p.strikes.calm){
    p.ellipse(X,Y-width*.54,width*.27,width*.34,'#fff5bf46')
    p.flare(X-m.face*width*.1,Y-width*.42,width*.15,'#fff2b4')
   }
   if(m.role==='shield'&&m.armour){
    const a=X+m.face*width*.19,b=Y-width*.41
    p.ellipse(a,b,width*.108,width*.195,'#343949','#ffcf84',1.7)
    p.ellipse(a,b,width*.04,width*.063,'#d8a35e')
   }
   const top=Y-width*.99-dy
   if(intent){
    c.fillStyle='#ff643f';c.strokeStyle='#39120a';c.lineWidth=2;c.beginPath()
    c.moveTo(X-7,top-9);c.lineTo(X+7,top-9);c.lineTo(X,top+1);c.closePath();c.stroke();c.fill()
   }
   c.restore()
   if(m.role==='engine'||m.hostile||major||m.friend){
    const rank=m.rank>=0
    const show=focus||!combat&&m.home||combat&&!rear&&(rank||m.captain||m.role==='rival'||m.role==='nemesis')
    if(show||m.life<m.max&&range<4.2){
     const text=show?(m.name+(m.flee?'！':'')):''
     labels.push({m,x:X,y:top-(intent?18:7),color,text,priority:intent?0:focus?1:rank?2:3,range})
    }
   }
  }
  // Reserve the protagonist's silhouette and one line per nearby threat.
  const occupied=[{x:hero.x,y:heroBase,rx:u*1.13,ry:u*1.48}]
  labels.sort((a,b)=>a.priority-b.priority||a.range-b.range)
  let named=0
  for(const l of labels){
   const {m,x:X,y:Y,color,text}=l,rx=Math.max(.51*u,text.length*font*.52+4),ry=font*.83
   if(X-rx<2||X+rx>w-2||Y<font||Y>h||combat&&named>=3&&text)continue
   if(occupied.some(b=>Math.abs(b.x-X)<b.rx+rx&&Math.abs(b.y-Y)<b.ry+ry))continue
   if(text){p.label(text,X,Y,color,font,true);named++}
   if(m.hostile||m.life<m.max){
    const bw=Math.min(u,50),base=Y+(text?font*.68:0)
    c.fillStyle='#190d0c';c.fillRect(X-bw/2-1,base-1,bw+2,5)
    c.fillStyle=color;c.fillRect(X-bw/2,base,bw*clamp(m.life/m.max,0,1),3)
   }
   occupied.push({x:X,y:Y,rx,ry})
  }
  if(d.crowned&&!R.city&&!g.s.raid&&!g.expedition&&(f||d.city.regions.includes(g.region))){
   const a=p.screen(g.land.gate)
   p.img(f?.remaining?'fort6':'fort7',a.x,a.y,u*2)
   p.label(f?'守 '+f.remaining+' · 我 '+f.column.length:d.owner,a.x,a.y-u*2.2,'#ffe3a0',font,true)
  }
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
   c.globalAlpha=(o.kind==='crack'?.36:1)*Math.max(0,1-o.age/(o.kind==='crack'?.48:.42))
   if(c.globalAlpha<=0){c.globalAlpha=1;continue}
   for(let i=0;i<6;i++){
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
   p.label((green?'擋！':t.name)+' '+t.left.toFixed(1),w/2,h*(w<h?.302:.20),green?'#63ffd1':'#ffb768',font*1.08,true)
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
  if(d.cuffs||d.rising)p.label(d.cuffs?(d.escort===2?'突進破獄 · ':'按突掙脫 · ')+Math.ceil(d.cuffs):'原地再起',w/2,h*.45,'#ffdf94',font*1.6,true)
 },
}
