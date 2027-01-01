'use strict'
// Feet and weapon reach differ for each pose. Crops and pivots refer to the
// original paintings, never to the output device's backing store size.
const March={
 imperial:[
  [59,0,166,305],[336,6,240,296],[638,0,233,306],[913,28,341,273,.40],
  [50,309,213,310],[335,312,248,306],[639,306,237,312],[912,316,338,301,.43],
  [65,622,166,311],[320,635,256,286],[638,624,218,305],[900,620,335,309,.43],
  [0,934,235,320],[300,939,279,307],[618,939,249,313],[878,938,376,316,.41]
 ],
 cavalry:[
  [25,4,297,331],[367,13,396,314],[778,10,322,317],[1156,3,338,333],
  [12,336,255,312],[342,343,312,308],[722,348,295,302],[1078,368,458,284,.4],
  [13,656,308,363],[360,668,351,343],[749,672,310,341],[1077,701,454,307,.4]
 ],
 companions:[
  [3,0,210,320],[282,17,284,297],[582,10,250,303],[859,0,283,317],[1158,46,378,272,.44],
  [0,322,225,338],[267,319,303,343],[587,320,248,339],[850,333,304,330],[1157,338,375,324,.44],
  [0,665,218,353],[268,680,309,330],[578,678,257,333],[854,676,286,336],[1142,714,394,303,.44]
 ],
 landmarks:[
  [70,0,390,489],[547,0,427,494],[1066,0,432,492],
  [15,510,488,490],[510,510,501,490],[1036,510,486,490]
 ],
 guildhouse:[
  [33,12,332,312],[409,10,340,315],[784,64,355,250],[1221,12,235,316],
  [4,349,376,304],[387,346,377,302],[767,347,389,306],[1160,364,369,279],
  [1,678,382,316],[386,673,379,321],[786,680,344,316],[1140,717,396,284]
 ],
 shops:{大牢:4,藏鋒武館:5,赤鴉總舵:6,義軍總舵:6,黑市:7,萬兩賭坊:8,青樓酒館:9,府衙:6},
 townsfolk:[
  [80,0,202,312],[378,0,189,310],[631,0,305,311],[1005,0,175,310],
  [52,313,205,318],[345,313,250,316],[624,314,284,316],[1019,312,166,317],
  [0,635,317,288],[381,629,192,304],[628,637,312,298],[953,631,293,294],
  [0,945,310,305],[311,932,323,322],[636,936,305,315],[992,932,262,322]
 ],
 citizen:{crowd:0,merchant:1,cart:2,inn:3,spy:4,dice:5,fence:6,officer:7},
 // Use the same bounded tile cache for crowds, party members and scenery.
 tile(p,key,id,height,left=false){
  const img=p.assets[key],crop=this[key][id]
  if(!img?.width||!crop||typeof document==='undefined')return
  return RoadPaint.sprite(p,img,height,left,crop,id,key==='companions'||key==='cavalry'||key==='guildhouse'||key==='landmarks'?1536:1254)
 },
 prop(p,id,x,y,height,alpha=1,left=false,key='townsfolk'){
  const img=this.tile(p,key,id,height,left)
  if(!img)return false
  const c=p.c,a=c.globalAlpha
  if(alpha!==1)c.globalAlpha=a*alpha
  RoadPaint.blit(c,img,Math.round(x-img.width/2),Math.round(y-img.height))
  if(alpha!==1)c.globalAlpha=a
  return true
 },
 // Distance drives a full stride. Idle and recovery use the world clock.
 // Nothing in this cache changes the real coordinates or the hit test.
 cycle(p,m,t,x,y){
  const map=p.gait??=new WeakMap()
  let a=map.get(m)
  if(!a){
   a={x,y,phase:((m.uid||0)*.618)%1,step:0}
   map.set(m,a)
  }
  const dx=x-a.x,dy=y-a.y,ds=Math.sqrt(dx*dx+dy*dy)
  a.x=x;a.y=y
  if(ds>.002&&ds<1.5){
   a.phase=(a.phase+ds/(m.role==='horse'?1.85:1.14))%1
   a.step=t+.085
  }
  return a
 },
 actor(p,m,x,y,height,friendly=false,down=false){
  const c=p.c,g=p.g,t=g.clock+g.timer.left,role=m.role,person=this.citizen[role]
  const peer=!!m.player,ally=friendly||m.friend,horse=role==='horse'
  let key='imperial',row=0
  if(person!=null){key='townsfolk';row=person}
  else if(ally){key='companions';row=m.job??(m.icon||0)%3}
  else if(horse||role==='emperor'||m.captain||role==='camp'||role==='prison'||role==='guard'&&m.home){
   key='cavalry';row=horse?0:role==='emperor'?1:2
  }else if(m.rank>=0||role==='general'||role==='provinceGuard')row=3
  else if(role==='shield')row=1
  else if(role==='bow')row=2
  else if(role!=='guard'&&role!=='infantry'&&!m.battle)return false
  if(!p.assets[key]?.width)return false
  const id=m.uid||0,face=m.face<0?-1:1,lead=peer?m.attacking:m.attack
  const wind=ally&&(peer?m.attack>0&&m.attack<.18&&(m.support||m.goal?.life>0)&&!m.moving:m.cd>0&&m.cd<.15&&!m.walking)
  const swing=lead>0&&lead<=(peer?.34:.27),step=down||m.kind==='body'?null:this.cycle(p,m,t,(x-p.x)/p.u,(y-p.y)/p.v)
  const walk=step&&step.step>t,phase=step?.phase||0
  let pose=swing?(ally?4:3):wind?3:walk?(phase<.5?1:2):0
  const citizen=key==='townsfolk',n=citizen?row:row*(ally?5:4)+pose
  const ratio=citizen?1:this[key][n][3]/this[key][n-pose][3]
  const tile=this.tile(p,key,n,height*ratio,face<0)
  if(!tile)return false
  const strike=swing?Math.sin(Math.PI*clamp((lead-g.timer.left)/(peer?.34:.27),0,1)):0
  let bob=walk?Math.sin(phase*Math.PI*2)**2*.052:Math.sin(t*3.7+id)*.013
  const recoil=m.flash>0&&!down?Math.min(m.flash*8,1):0
  const offset=face*height*(swing?.19*strike:wind?-.05:walk?.04:-.016*recoil)
  const pivot=this[key][n][4]||.5
  const left=tile.width*(face===1?pivot:1-pivot)
  if(down||recoil>.02||wind){
   c.save();c.translate(Math.round(x+offset),Math.round(y-height*bob))
   c.rotate(face*(down?1.25:wind?-.13:-.12*recoil))
   RoadPaint.blit(c,tile,-Math.round(left),-tile.height)
   c.restore()
  }else RoadPaint.blit(c,tile,Math.round(x-left+offset),Math.round(y-tile.height-height*bob))
  if(swing&&strike>.36&&!down&&!citizen&&!p.strikes.calm){
   const hue=ally?'#8afee4':horse?'#ffdb88':'#ff9864'
   c.beginPath();c.moveTo(x+face*height*.08,y-height*.8)
   c.quadraticCurveTo(x+face*height*.9,y-height*.95,x+face*height*strike,y-height*.4)
   c.quadraticCurveTo(x+face*height*.81,y-height*.85,x+face*height*.08,y-height*.8)
   c.fillStyle=hue+'bf';c.fill()
  }
  return true
 }
}

const RoadPaint={
 // Resize and mirror once at the current zoom. No per-soldier resampling in dense formations.
 sprite(p,img,size,left,pose,icon,sourceWidth=1254){
  // Identity keys avoid resolving a URL one thousand times per rendered frame.
  const catalog=p.armyArt??=new WeakMap()
  let cache=catalog.get(img)
  if(!cache){cache=new Map();catalog.set(img,cache)}
  // Each moving army sheet holds nine different fighters. Use the intended
  // height for a pose and the intended width for a single standing image.
  const key=(Math.round(size)*2+(left?1:0))*64+(pose?icon+1:0)
  if(cache.has(key))return cache.get(key)
  if(cache.size>=(pose?54:10))cache.delete(cache.keys().next().value)
  const a=document.createElement('canvas')
  const width=Math.ceil(pose?size*pose[2]/pose[3]:size),height=Math.ceil(pose?size:size*img.height/img.width)
  const density=pose&&p.density||1
  a.width=Math.round(width*density);a.height=Math.round(height*density)
  const c=a.getContext('2d',{willReadFrequently:typeof rasterCanvas!=='undefined'&&rasterCanvas})
  c.imageSmoothingQuality='high'
  if(left){c.translate(a.width,0);c.scale(-1,1)}
  if(pose){
   const k=img.width/sourceWidth
   c.drawImage(img,pose[0]*k,pose[1]*k,pose[2]*k,pose[3]*k,0,0,a.width,a.height)
  }else c.drawImage(img,0,0,a.width,a.height)
  const tile=density===1?a:{width,height,source:a}
  cache.set(key,tile);return tile
 },
 blit(c,tile,x,y){
  if(tile.source)c.drawImage(tile.source,x,y,tile.width,tile.height)
  else c.drawImage(tile,x,y)
 },
 // Repainting a street does not require two backing store resizes.
 surface(canvas,width,height,options){
  if(canvas.width===width&&canvas.height===height){
   const c=canvas.getContext('2d',options)
   if(c?.reset)c.reset()
   else canvas.width=width
   return c
  }
  if(canvas.width!==width)canvas.width=width
  if(canvas.height!==height)canvas.height=height
  return canvas.getContext('2d',options)
 },
 // A crossing exchanges the centre and the neighbouring windows. On a
 // fifth neighbour reuse the oldest canvas, without retaining its zone.
 borderSlot(p,L){
  const cache=p.adjacent??=new Map()
  if(cache.has(L))return cache.get(L)
  const slot={}
  if(cache.size>=4){
   const oldest=cache.keys().next().value
   slot.stamp={canvas:cache.get(oldest).stamp?.canvas}
   cache.delete(oldest)
  }
  cache.set(L,slot)
  return slot
 },
 // Cache floors in backing pixels. Only undo the canvas's device
 // scale here. Cinematic zoom, clips and shake stay in effect.
 floor(c,stamp,x,y){
  const {low,canvas}=stamp
  if(low===1)return c.drawImage(canvas,Math.round(x),Math.round(y))
  c.save()
  c.scale(1/low,1/low)
  c.drawImage(canvas,Math.round(x*low),Math.round(y*low))
  c.restore()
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
   const view=Object.create(p),slot=this.borderSlot(p,L)
   const X=x+a.x*u,Y=y+a.y*v
   Object.assign(view,{x:X,y:Y,g:{land:L,region:e.out!=null?g.region:Math.floor(e.n/6),social:g.social},tileStamp:slot.stamp,terrainTile:slot.terrainTile})
   view.landscapeWindow()
   slot.stamp=view.tileStamp;slot.terrainTile=view.terrainTile
   for(const o of L.props){
    const px=X+o.x*u,py=Y+o.y*v
    if(px>-3*u&&px<w+3*u&&py>0&&py<h+5*u)p.img('a'+o.kind,px,py,p.sceneryWidth(o),o.flip)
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
  c.fillStyle='#252634';c.fillRect(-48.5,1.5,49,48)
  c.fillStyle='#a37d56'
  for(const y of [19,33,41])c.fillRect(-47,y-1.5,y===41?54:38,3)
  c.fillRect(-16,9,2,33);c.fillRect(-47,19,2,22)
  c.fillStyle='#a53d33';c.fillRect(-17,6,4,19.5)
  c.fillStyle='#0d141e'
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
 // Only the paved western half of the shared plane is opaque. At the
 // frontier the normal field and its obstacles are visible on the right.
 covered(p){
  return p.g.roads?.visible&&!p.g.s.raid&&!p.g.expedition&&p.x>=p.w+1&&p.x<=48*p.u&&p.y<=-2*p.v&&p.y+49*p.v>=p.h
 },
 paving(p){
  const {x,y,u,v,w,h,c}=p,tile=p.assets.streetstone
  c.save();c.translate(x,y);c.scale(u,v)
  c.beginPath();c.rect(-48.5,1.5,48.5,48);c.clip()
  c.fillStyle='#282933';c.fillRect(-49,1,50,49)
  if(tile?.width&&typeof document!=='undefined'){
   // A single prefiltered texture per zoom. Its source is much larger than
   // the phone's street, so do not downsample it again when crossing a tile.
   const k=p.pavingScale||1,W=Math.ceil(u*8.5*k),H=Math.ceil(v*9*k)
   const X=Math.round(x*k),Y=Math.round(y*k)
   let stone=p.pavingTile
   if(!stone||stone.width!==W||stone.height!==H||stone.source!==tile){
    stone=document.createElement('canvas');stone.width=W;stone.height=H;stone.source=tile
    const b=stone.getContext('2d',{alpha:false,willReadFrequently:true})
    b.imageSmoothingQuality='high';b.drawImage(tile,0,0,W,H)
    p.pavingTile=stone
   }
   c.save();c.setTransform(1,0,0,1,X,Y)
   for(let i=Math.floor(-X/W);i<0&&i*W<w*k-X;i++)for(let j=Math.floor(-Y/H);j*H<h*k-Y;j++)
    c.drawImage(stone,i*W,j*H)
   c.restore()
  }
  const strip=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const road=(x,y,l,vertical=false)=>{
   c.save();c.translate(x,y);if(vertical)c.rotate(-Math.PI*.5)
   strip(0,-2.26,l,4.52,'#c1a5771a')
   for(const s of [-1,1]){
    strip(0,s*2.25-.14,l,.28,'#110f188a')
    strip(0,s*2.25-.095,l,.19,'#645849b0')
    strip(0,s*2.18,l,.027,'#f8d08c80')
    for(let k=.4;k<l;k+=.92)strip(k,s*2.25-.13,.04,.26,'#201925cf')
   }
   c.restore()
  }
  road(-48.5,41,48.5);road(-48.5,33,37);road(-48.5,19,37);road(-15,38.6,32,true)
  // The ceremonial runner leads from the real gate past the standard to
  // the seat of power. Gold edges and the central weave become landmarks.
  strip(-16.85,6,3.7,19.72,'#260e1bcd')
  strip(-16.75,6,3.5,19.72,'#911e20c7')
  for(const s of [-1,1]){
   strip(-15+s*1.63-.035,6,.07,19.72,'#fbe08eae')
   strip(-15+s*1.44-.01,6,.035,19.72,'#fbe08e86')
  }
  const seal=(x,y,r,tone)=>{
   c.save();c.translate(x,y);c.scale(r,r)
   c.strokeStyle=tone;c.lineWidth=.015
   for(const d of [1,.94,.69,.48]){
    c.beginPath();c.arc(0,0,d,0,Math.PI*2);c.stroke()
   }
   c.beginPath()
   for(let i=0;i<8;i++){
    c.rotate(Math.PI*.25);c.moveTo(0,-.92)
    c.lineTo(.182,-.45);c.lineTo(0,-.16);c.lineTo(-.182,-.45);c.lineTo(0,-.92)
    c.moveTo(.1,-.8);c.lineTo(.34,-.8);c.lineTo(.34,-.66)
   }
   c.stroke();c.restore()
  }
  for(let Y=9;Y<26;Y+=3.5)seal(-15,Y,1.31,'#ffc26e7d')
  seal(-15,41,2.15,'#f7cb8785');seal(-15,33,1.85,'#edca795e')
  // Lit, planked interior of the inn. The front and back remain walkable.
  strip(-25.5,38.5,6,5,'#4c2919de')
  for(let k=0;k<16;k++){
   strip(-25.5,38.5+k*.3125,6,.032,'#25141cd7')
   strip(-25.5,38.5+k*.3125+.04,6,.018,'#d3976780')
  }
  strip(-25,40.08,5.42,1.86,'#89241fa3')
  strip(-25,40.15,5.42,.041,'#ffc97993');strip(-25,41.83,5.42,.041,'#ffc97993')
  c.restore()
 },
 timber(p,o,X,Y){
  const {c,u,v}=p,door=o.name==='木門',table=/桌|椅/.test(o.name)
  const wide=o.x===-19||p.g.roads.blocks.get(cityKey(o.x,o.y+1))?.name==='木牆'
  const id=door?1:!table?0:o.name==='木椅'?3:2
  const h=id===3?.91:id===2?.78:door?1.38:wide?1.11:1.17
  if(!March.prop(p,id,X,Y+.49*v,h*u,1,false,'guildhouse'))p.img('fort1',X,Y+v*.46,1.38*u)
 },
 scenery(p){
  const {g,x,y,w,h,c,u,v}=p,R=g.roads,d=R.d
  const on=(x,y)=>x>-3*u&&x<w+3*u&&y>-u&&y<h+5*u
  c.save()
  this.paving(p)
  const prop=(id,X,Y,z,flip=false)=>{
   const a=x+X*u,b=y+Y*v
   if(!on(a,b))return
   if(id===9||id===11||id===12){
    const ry=id===12?2.85:2
    const glow=c.createRadialGradient(a,b,0,a,b,u*ry)
    glow.addColorStop(0,'#ff9e32a3');glow.addColorStop(.4,'#f071233b');glow.addColorStop(1,'#fd872200')
    c.fillStyle=glow;c.fillRect(a-ry*u,b-ry*u,u*ry*2,u*ry*2)
   }
   this.shadow(p,a,b,z*u*.84)
   March.prop(p,id,a,b,u*z,1,flip)
  }
  for(let i=0;i<5;i++){
   const X=-10.85-i*6.74
   prop(12,X,37.58,4.14,!!(i%2))
   prop(i%2?13:12,X,48.26,4.04)
   if(i<4){
    prop(13,X-3.29,36.81,3.42)
    prop(9,X-2.05,38.64,2.24,true)
    prop(9,X-1.87,45.37,2.2)
   }
  }
  for(const s of [-1,1]){
   for(let i=0;i<4;i++)prop(i%2?15:11,-15+s*2.92,9+i*4.56,i%2?2.82:1.64,s<0)
   prop(13,-15+s*5.25,12.95,4.16,s<0)
   prop(9,-15+s*2.49,27.4,2.46,s<0)
   prop(15,-15+s*5.1,31.54,2.72,s<0)
   prop(9,-8,41+s*1.96,2.65,s>0)
  }
  for(let a of R.landmarks){
   const X=x+a.x*u,Y=y+a.y*v
   if(!on(X,Y))continue
   if(a.shop){
    c.fillStyle='#41251e';c.fillRect(X-1.72*u,Y-1.72*v,3.44*u,3.44*v)
    c.fillStyle='#872722';c.fillRect(X-1.32*u,Y-v,2.64*u,2.1*v)
    c.strokeStyle='#cfa270';c.lineWidth=1.4;c.strokeRect(X-1.26*u,Y-.9*v,2.52*u,1.9*v)
    if(dist(a,g.hero)>3.3){
     const id=March.shops[a.name]
     if(id===undefined||!March.prop(p,id,X,Y+1.72*v,u*(id===6?3.61:3.4),.97,false,'guildhouse'))p.img(a.art,X,Y+1.7*v,4.1*u,false,.94)
    }
   }else if(a.name==='戰鼓'&&March.prop(p,10,X,Y,u*2,1,false,'guildhouse'))continue
   else if(a.name==='龍座')prop(14,a.x,a.y,2.95)
   else if(a.name==='戰旗'&&!d.crowned&&!d.war?.flag)prop(15,a.x,a.y,2.94)
   else if(a.art)p.img(a.name==='戰旗'&&d.crowned?'fort7':a.art,X,Y,3*u)
  }
  for(const o of R.props){
   const X=x+o.x*u,Y=y+o.y*v
   if(!on(X,Y))continue
   if(o.dead){
    if(!March.prop(p,11,X,Y+v*.38,u*.96,.93,false,'guildhouse'))p.img('a22',X,Y,1.15*u)
    continue
   }
   if(/木|酒桌/.test(o.name)){this.timber(p,o,X,Y);continue}
   if(o.name==='貨攤'){prop(10,o.x,o.y+.5,2.13);continue}
   if(o.name.includes('牆')&&p.assets.fort1?.width){
    const vertical=o.name==='城牆',w=Math.ceil(u*(vertical?1.09:1.04)),h=Math.ceil(u*(vertical?.86:.68))
    c.drawImage(p.assets.fort1,15,100,300,157,Math.round(X-w/2),Math.round(Y+v*.5-h),w,h)
    continue
   }
   const gate=o.name.includes('門')
   if(gate&&!R.block(o.x,o.y)){prop(8,o.x,o.y+.56,3.01);continue}
   p.img(gate?'fort0':o.name==='箭樓'?'fort5':'fort1',X,Y+v*.46,(gate?3.6:o.name==='箭樓'?2.21:1.28)*u)
  }
  c.restore()
 },
 // Camera overscan is bounded by screen size. Invalidate structures and
 // gates independently of moving people, damage, drifting leaves and text.
 town(p){
  const {g,x,y,w,h,c,u,v,font}=p,R=g.roads,d=R.d
  if(x<=-4*u||g.s.raid||g.expedition)return
  if(typeof document!=='undefined'){
   const near=R.landmarks.find(a=>a.shop&&dist(g.hero,a)<=3.3)
   const key=[w,h,u,near?.name,d.crowned,d.war?.flag,d.stars>=5,R.masonry,p.assets.streetstone?.width,p.assets.townsfolk?.width,p.assets.guildhouse?.width,p.assets.fort0?.width,p.assets.fort1?.width,p.assets.fort2?.width,p.assets.fort5?.width,p.assets.a1?.width].join('|')
   let b=p.townStamp
   const pad=Math.ceil(3*u),low=p.busy&&p.detail<1?p.detail:1
   if(!b||low!==b.low||b.key!==key||b.roads!==R||Math.abs(b.x-x)>pad-1||Math.abs(b.y-y)>pad-1){
    const canvas=b?.canvas||document.createElement('canvas')
    const W=w+pad*2,H=h+pad*2
    const ctx=this.surface(canvas,Math.ceil(W*low),Math.ceil(H*low),{willReadFrequently:true})
    if(low<1)ctx.scale(low,low)
    const view=Object.assign(Object.create(p),{x:x+pad,y:y+pad,c:ctx,w:W,h:H,pavingScale:low})
    this.scenery(view)
    for(const k of ['pavingTile','armyArt','bootShadows'])if(view[k])p[k]=view[k]
    p.townStamp=b={canvas,key,x,y,roads:R,low}
   }
   this.floor(c,b,x-b.x-pad,y-b.y-pad)
  }else this.scenery(p)
  // A sign used to merge with the hero's name while approaching the
  // drum from the north. Keep nearby signs above the name and clan.
  // This runs outside the cached ground and never changes the hit area.
  const hero=p.screen(g.hero)
  const clan=!d.stars&&g.social.clan!==-1&&!g.social.war&&!g.social.duel&&!p.busy
  const ceiling=hero.y-u*((d.stars?2.265:2.08)+g.form*.035)-font*(clan?2.76:1.62)
  const margin=Math.max(1.16*u,font*(d.invincible?5.5:3.1))
  for(const a of R.landmarks){
   const X=x+a.x*u,Y=y+a.y*v
   if(X<-u||X>w+u||Y<0||Y>h+4*u)continue
   const closed=a.shop&&R.places.get(cityKey(a.x,a.y))?.dead
   if(d.stars&&(!closed||dist(a,g.hero)>=2))continue
   const text=a.name+(closed?' · 停業':''),tag=Y-2.8*u
   const near=clamp(1+(margin+text.length*font*.57-Math.abs(X-hero.x))/font,0,1)
   let top=tag
   const alpha=c.globalAlpha
   if(near&&tag>ceiling&&tag<hero.y+2*font){
    // Move by at most a few text lines. When the sign passes behind the
    // body it fades out, then back in at its own location below the feet.
    const lift=(tag-ceiling)/font
    const opacity=clamp(Math.max(3.85-lift,(tag-hero.y)/font-1),0,1)
    if(!opacity&&near===1)continue
    if(lift<3.85)top-=(tag-ceiling)*near
    c.globalAlpha=alpha*(1-near+opacity*near)
   }
   p.label(text,X,top,closed?'#c5af93':'#ffda85',font*1.1,true)
   if(c.globalAlpha!==alpha)c.globalAlpha=alpha
  }
 },
 shadow(p,x,y,width){
  const size=Math.round(.79*width),cache=p.bootShadows??=new Map()
  let tile=cache.get(size)
  if(!tile){
   tile=document.createElement('canvas');tile.width=size;tile.height=Math.ceil(size*.29)
   const c=tile.getContext('2d',{willReadFrequently:true})
   c.beginPath();c.ellipse(size/2,tile.height/2,size*.49,tile.height*.48,0,0,2*Math.PI)
   c.fillStyle='#0809178f';c.fill()
   if(cache.size>=32)cache.delete(cache.keys().next().value)
   cache.set(size,tile)
  }
  p.c.drawImage(tile,Math.round(x-size/2),Math.round(y-tile.height/2))
 },
 draw(p){
  const {g,x,y,w,h,c,u,v}=p,R=g.roads,d=R.d
  const on=(x,y)=>x>-3*u&&x<w+3*u&&y>-u&&y<h+4*u
  c.save()
  for(const o of R.props)if(!o.dead&&o.life!==o.max){
   c.fillStyle='#ff9244';c.fillRect(x+o.x*u-u/2,y+o.y*v-u,u*o.life/o.max,4)
  }
  const t=g.clock,font=p.font,combat=!!(d.stars||R.siege)
  if(combat){
   c.fillStyle='#0c0d1a30';c.fillRect(0,0,w,h)
  }
  if(R.pincer)this.formation(p,R.pincer)
  this.danger(p)
  const actors=[],labels=[],hero=p.screen(g.hero)
  let visible=0
  // Cull by camera bounds, never by a quota. Only the street subset needs
  // depth sorting and animated poses. Screen and input share world coordinates.
  const queue=m=>{
   if(m.dead)return
   const X=x+m.x*u,Y=y+m.y*v
   if(X<-1.4*u||X>w+1.4*u||Y<0||Y>h+3*u)return
   const pos=p.screen(m)
   if(m.role==='column'&&m.stride>0){
    const f=clamp((m.stride-g.timer.left)/.5,0,1)
    pos.x+=(m.startX-m.x)*u*f;pos.y+=(m.startY-m.y)*v*f
   }
   actors.push({m,x:pos.x,y:pos.y})
   if(!m.home&&!m.friend&&m.rank!=null&&m.life>0&&pos.x>=0&&pos.x<w&&pos.y>=0&&pos.y<h)visible++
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
   const dx=m.x-g.hero.x,gapY=m.y-g.hero.y,range=Math.sqrt(dx*dx+gapY*gapY),intent=R.pending.has(m.uid)||m.uid===lead
   const focus=chosen===m||intent||m.role==='emperor'
   const rear=combat&&!focus&&range>4.5
   const width=u*(m.role==='emperor'?2.33:major?1.84:m.role==='horse'?1.74:m.friend?1.61:1.45)
   const offset=m.attack>0?m.face*.17*u*Math.sin(m.attack*11):0
   const dy=(m.lift||0)*u
   const near=Math.abs(X-hero.x)<.91*u&&Math.abs(Y-hero.y)<1.52*u
   const color=m.friend?'#60f4d0':intent?'#ff593b':m.hostile?'#ff885c':'#ffdf97'
   const opacity=near?.48:rear?.82:1
   if(opacity!==1)c.globalAlpha=opacity
   const halo=focus||m.friend||intent
   if(halo)p.ellipse(X,Y,width*.34,width*.10,'#1009119c',color,intent?2.6:1.5)
   else this.shadow(p,X,Y,width)
   const icon=m.home||m.rank>=0||m.friend?m.icon:m.role==='bow'?5:m.role==='horse'?1:m.role==='shield'?2:0
   if(m.role==='engine')p.img('fort3',X,Y,width)
   else if(March.actor(p,m,X,Y-dy,width,false,m.down>0)){}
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
   if(m.role==='shield'&&m.armour&&!p.assets.imperial){
    const a=X+m.face*width*.19,b=Y-width*.41
    p.ellipse(a,b,width*.108,width*.195,'#343949','#ffcf84',1.7)
    p.ellipse(a,b,width*.04,width*.063,'#d8a35e')
   }
   const top=Y-width*.99-dy
   if(intent){
    c.fillStyle='#ff643f';c.strokeStyle='#39120a';c.lineWidth=2;c.beginPath()
    c.moveTo(X-7,top-9);c.lineTo(X+7,top-9);c.lineTo(X,top+1);c.closePath();c.stroke();c.fill()
   }
   if(opacity!==1)c.globalAlpha=1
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
  if(R.tell)occupied.push({x:w/2,y:h*(w<h?.279:.14),rx:5.5*font,ry:font})
  if(d.chain>=2)occupied.push({x:w*(w<h?.146:.313),y:h*(w<h?.321:.228),rx:font*4,ry:font*2.7})
  p.streetLabels=occupied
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
   const X=x+p.interpolate(o,'x')*u,Y=y+p.interpolate(o,'y')*v-u*.46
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
   if(o.kind==='body'){this.fallen(p,o,x+p.interpolate(o,'x')*u,y+p.interpolate(o,'y')*v);continue}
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
 // Radial effects stay below the formations and keep the actual hit centre.
 // Keep the three positions that actually triggered the strike, even if a
 // quick fourth attack has already taken over the sword animation. Warnings
 // and units are painted on top of the ground marks.
 formation(p,move){
  const {g,u,v,c}=p,k=(g.clock+g.timer.left-move.at)/.68
  if(k<0||k>=1)return
  const [hero,left,right,hit]=move.points.map(a=>p.screen(a))
  const calm=p.strikes.calm,fade=Math.min(1,2.1*(1-k))*(g.s.lowFlash?.48:1)
  c.save();c.globalAlpha=fade;c.lineJoin='round'
  // The side blades meet the gold blade at the resolved contact point.
  c.beginPath();c.moveTo(hero.x,hero.y);c.lineTo(left.x,left.y)
  c.lineTo(right.x,right.y);c.closePath()
  c.fillStyle='#18debb20';c.fill()
  c.lineWidth=Math.max(1.3,.05*u);c.strokeStyle='#76ffdfd0';c.stroke()
  const line=(a,color)=>{
   const travel=calm?1:1-(1-Math.min(1,k*2.5))**3
   const x=a.x+(hit.x-a.x)*travel,y=a.y+(hit.y-a.y)*travel
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(x,y)
   c.strokeStyle=color;c.lineWidth=Math.max(2,.08*u);c.stroke()
   p.ellipse(a.x,a.y,u*.39,v*.36,color+'49',color,2)
   if(!calm&&k<.38)p.flare(x,y,.22*u,color)
  }
  line(left,'#58ffda');line(right,'#7adfff');line(hero,'#ffe483')
  if(!calm){
   const r=.36+k*.85
   p.ellipse(hit.x,hit.y,u*r,v*r,'','#fff6b9',2)
  }
  c.restore()
 },
 danger(p){
  const {g,u,v,c}=p,R=g.roads,t=R.tell,q=R.pulse
  if(q){
   const k=(g.clock+g.timer.left-q.at)/.38
   if(k>=0&&k<1){
    const a=p.screen(q),r=q.r*(.11+.89*(1-(1-k)**2))
    const color=['#ffb238','#8bdeff','#69ffd7'][q.j]
    c.save();c.globalAlpha=(1-k)*(g.s.lowFlash?.5:1)
    p.ellipse(a.x,a.y,r*u,r*v,color+'21',color,q.last?5:2.5)
    if(!p.strikes.calm){
     p.ellipse(a.x,a.y,r*u*.83,r*v*.83,'','#fff7ca',1.5)
     for(let n=0;n<14;n++){
      const phi=n*2.399+q.beat,x=Math.cos(phi),y=Math.sin(phi)
      c.strokeStyle=color;c.lineWidth=1+n%3
      c.beginPath();c.moveTo(a.x+x*r*u*.7,a.y+y*r*v*.7)
      c.lineTo(a.x+x*r*u,a.y+y*r*v-u*.23*(n%3));c.stroke()
     }
    }
    c.restore()
   }
  }
  if(t){
   const a=p.screen(t),green=t.left<=.3,ink=green?'#6affd2':'#ff6440'
   p.ellipse(a.x,a.y,t.r*u,t.r*v,ink+'25',ink+'d3',2.25)
   const r=t.r*clamp(1-t.left/(t.total||1.15),.08,1)
   p.ellipse(a.x,a.y,r*u,r*v,'',ink+'c0',1.3)
   // A segmented perimeter and a green opening are visible even through a crowd.
   c.strokeStyle=green?'#ccfff1':'#ffb359';c.lineWidth=3
   c.beginPath()
   for(let i=0;i<8;i++){
    const angle=Math.PI*.25*i
    c.moveTo(a.x+Math.cos(angle)*t.r*u,a.y+Math.sin(angle)*t.r*v)
    c.ellipse(a.x,a.y,t.r*u,t.r*v,0,angle,angle+.16)
   }
   c.stroke()
  }
 },
 fallen(p,o,X,Y){
  const {u,c,g}=p,phase=clamp((o.age+g.timer.left)/.52,0,1),calm=p.strikes.calm
  const height=u*(o.home||o.rank>=0?1.75:o.role==='horse'?1.67:1.43)
  const dir=Math.sign(o.vx||-o.face||1),high=(o.force||0)>8
  const rise=calm?0:Math.sin(Math.PI*phase)*u*(high?1.14:.29)
  c.save()
  c.globalAlpha=Math.max(0,Math.min(1,(1-phase)*2.1))*.93
  this.shadow(p,X,Y,height*.8)
  c.translate(X,Y-rise-height*(.48-.31*phase**3))
  c.rotate(dir*(calm?.65:Math.min(1.52,phase*(high?2.63:1.91))))
  const foot=height*.48
  if(!March.actor(p,o,0,foot,height))p.img('hero'+(o.icon||0),0,foot,height,o.face<0)
  c.restore()
 },
 // The blade travels along the same aimed sector as the resolved strike.
 // Use two tapered edges, not a luminous disc covering the character.
 sword(p){
  const {g,u,v,c}=p,R=g.roads,o=R.blade
  if(!o)return
  const duration=o.heavy?.37:o.i===2?.33:.265
  const k=(g.clock+g.timer.left-o.at)/duration
  if(k<0||k>=1)return
  const a=p.screen(o),heavy=o.heavy||o.i===2,calm=p.strikes.calm,rare=o.tempered>=3
  const color=o.i===3?'#ff4919':o.j===1?'#1282fd':o.j===2?'#00a886':rare?'#fd4b2c':'#fc651b'
  const core=o.j===1?'#86edff':o.j===2?'#67ffcb':rare?'#ffe477':'#ffbd47'
  const fade=Math.min(1,(1-k)*2.65)*(g.s.lowFlash?.61:1)
  const ease=1-(1-k)**2.7
  const extent=heavy?Math.PI*2:3.42,travel=calm?.77:ease
  const dir=o.side,head=o.a+dir*extent*(travel-.5)
  const span=Math.min(.21+travel,.56+(heavy?.14:0))*extent*dir
  const radius=u*Math.min(o.r,heavy?3.45:2.85)*(.54+.46*ease)
  c.save();c.globalAlpha=fade
  c.translate(a.x,a.y-u*.66)
  c.scale(1,.68)
  // Separate inner fire, white cutting edge and the fine trailing filaments.
  const ribbon=(start,arc,r,depth,ink)=>{
   c.fillStyle=ink;c.beginPath()
   c.arc(0,0,r,start-arc,start,arc<0)
   for(let j=0;j<=13;j++){
    const s=j/13,b=start-arc*s,q=r*(1-depth*(1-s)*(.16+3.6*s))
    c.lineTo(q*Math.cos(b),q*Math.sin(b))
   }
   c.closePath();c.fill()
  }
  if(!calm)ribbon(head,span,radius,heavy?.43:.32,color+'79')
  ribbon(head,span*.92,radius,.156,core+'ea')
  ribbon(head,span*.76,radius,.056,'#fffbdc')
  if(!calm){
   ribbon(head-dir*.32,span*.75,radius*1.079,.021,core+'da')
   ribbon(head-dir*.48,span*.88,radius*.82,.033,'#fff3baab')
   if(heavy)ribbon(head+Math.PI,span*.49,radius*.91,.08,core+'cf')
   if(o.tempered)ribbon(head-dir*.42,span*.86,radius*1.14,.025,rare?'#fdc564':'#ff7641')
   const count=heavy?14:7
   c.beginPath()
   for(let i=0;i<count;i++){
    const e=i/count,b=head-span*e,r=radius*(1.03+(i%3)*.028+e*k*.24)
    c.moveTo(Math.cos(b)*r,Math.sin(b)*r)
    c.lineTo(Math.cos(b-dir*.13)*r,Math.sin(b-dir*.13)*r)
   }
   c.strokeStyle=core;c.lineWidth=u*.027;c.stroke()
  }
  c.restore()
  if(o.flank){
   const [l,r,goal]=o.flank.points,hit=p.screen(goal)
   c.save();c.globalAlpha=fade
   const endY=hit.y-u*.68
   for(const from of [l,r]){
    const start=p.screen(from),sx=start.x,sy=start.y-u*.74
    const dx=hit.x-sx,dy=endY-sy,side=from===l?1:-1
    const midX=sx+.5*dx-dy*.11*side,midY=sy+.5*dy+dx*.11*side
    c.beginPath();c.moveTo(sx,sy)
    c.quadraticCurveTo(midX,midY,hit.x,endY)
    c.quadraticCurveTo(midX-dy*.13*side,midY+dx*.13*side,sx,sy)
    c.fillStyle=from===l?'#4effdec0':'#8ad9ffc7';c.fill()
    c.strokeStyle='#defef5';c.lineWidth=1;c.stroke()
   }
   if(!calm)p.flare(hit.x,endY,.52*u*(1-k),'#c4ffec')
   c.restore()
  }
  if(!o.hits||calm)return
  // Contacts were sampled when life was actually deducted, before knockback.
  c.save();c.globalAlpha=fade
  for(let j=0;j<o.contacts.length;j++){
   const q=o.contacts[j],x=p.x+q.x*u,y=p.y+q.y*v-u*.79
   if(x<-u||x>p.w+u||y<-u||y>p.h+u)continue
   if(k<.59)p.flare(x,y,u*(.247-.34*k),o.crit?'#fff6c8':core)
   c.beginPath()
   for(let n=0;n<4;n++){
    const b=o.a+j*2.4+n*1.58,r=u*(.54+((j+n)%3)*.3)
    const dx=Math.cos(b)*r,dy=Math.sin(b)*r-.31*u
    c.moveTo(x+dx*k,y+dy*k);c.lineTo(x+dx*ease,y+dy*ease)
   }
   c.lineWidth=o.crit?2.55:1.65;c.strokeStyle=j%2?'#fff4bf':core;c.stroke()
  }
  c.restore()
 },
 combo(p){
  const {g,w,h,font,c}=p,R=g.roads,d=R.d
  const pincer=R.pincer&&g.clock-R.pincer.at<.96
  if(!d.stars&&!d.firstCrown||!pincer&&(d.chain<2||d.chainLeft<=0))return
  const tall=w<h,x=tall?w*.146:w*.313,y=h*(tall?.321:.228)
  const size=Math.min(font*1.91,w*.063,h*.059)
  const age=g.clock-(R.volley?.at??-2),burst=age<.7&&!p.strikes.calm
  const width=size*3.73
  c.save();c.translate(x,y)
  if(burst){const kick=1+.118*Math.sin(Math.PI*clamp(age/.21,0,1));c.scale(kick,kick)}
  const ink=c.createLinearGradient(-width*.54,0,width*.54,0)
  ink.addColorStop(0,'#31111900');ink.addColorStop(.27,'#220e17dc');ink.addColorStop(.82,'#380f0c99');ink.addColorStop(1,'#200a0c00')
  c.fillStyle=ink;c.fillRect(-width*.55,-size*.65,width*1.08,size*1.23)
  const n=String(d.chain),hue=d.chain>=100?'#ff7949':burst?'#fff5ba':'#ffca5a'
  if(d.chain){
   p.label(n,-size*.56,-size*.1,hue,Math.min(size,size*3.68/n.length))
   p.label('連斬',size*.97,0,'#ffe5a8',size*.56)
   c.fillStyle='#532323';c.fillRect(-width*.46,size*.48,width*.92,3)
   c.fillStyle=hue;c.fillRect(-width*.46,size*.48,width*.92*clamp(d.chainLeft/(d.chainWindow||8),0,1),2)
  }
  if(pincer)p.label('三角煞',0,d.chain?size*1.07:0,'#8dffeb',size*.76,true)
  else if(R.volley&&age<.76)p.label('一擊 '+R.volley.kills+' 斬',0,size*.96,'#ffdf9a',size*.53,true)
  else if(d.firstCrown&&d.chain>=50){
   let index=Pursuit.bonus.length-1
   while(index&&d.chain<Pursuit.bonus[index])index--
   p.label(Pursuit.gifts[index],0,size*1.02,'#ffe89c',size*.52,true)
  }
  c.restore()
 },
 front(p){
  const {g,w,h,u,v,font}=p,R=g.roads,d=R.d,t=R.tell
  this.combo(p)
  if(t){
   const green=t.left<=.3
   p.label((green?'擋！':t.name)+' '+t.left.toFixed(1),w/2,h*(w<h?.279:.14),green?'#63ffd1':'#ffb768',font*1.08,true)
  }
  if(d.crowned&&d.city.front&&!d.stars&&!R.siege&&R.city&&dist(g.hero,R.drum)<3.4&&
     // The command enters the HUD after the first paint of a new front.
     // Never cache the landscape gap while its button is still hidden.
     !document.getElementById('dailyDoor').hidden){
   // Keep the face and the sword readable. Wide layouts have room above
   // the action, next to the HUD. Phones get a narrow six-row ledger to
   // the left of the hero. Measure only on entry or resize.
   if(!p.reportBox||p.reportBox.w!==w||p.reportBox.h!==h){
    const box=id=>document.getElementById(id).getBoundingClientRect()
    const base=box('game'),mission=box('mission'),title=box('identity'),sx=w/base.width,sy=h/base.height
    const right=Math.min(...['dailyDoor','kingDoor','fieldDoor','right'].map(box).filter(b=>b.width).map(b=>(b.left-base.left)*sx),w)-7
    const first=(Math.max(title.right,mission.right)-base.left)*sx+6
    const rail=right-first<174
    const left=rail?Math.max(6,(mission.left-base.left)*sx):first
    const width=rail?Math.min(10.3*font,w*.5-u*1.28-left-2):Math.min(right-left,360)
    const x=rail?left+width*.5:clamp(w*.5,left+width*.5,right-width*.5)
    const size=Math.min(font,width/(rail?7.86:16.8)),height=size*(rail?1.52:1.60)
    const y=rail?(mission.bottom-base.top)*sy+6:Math.max(6,(title.top-base.top)*sy)
    const boxHeight=height*(rail?7.35:4.35)
    p.reportBox={w,h,x,y,width,size,height,boxHeight,rail}
   }
   const {x,y,width,size,height,boxHeight,rail}=p.reportBox,c=p.c
   c.save()
   c.fillStyle='#170e0dec';c.fillRect(x-width/2,y,width,boxHeight)
   c.fillStyle='#c69256';c.fillRect(x-width/2,y,width,1)
   c.fillStyle='#edbf6724';c.fillRect(x-width/2,y+1,width,height*1.17)
   p.label(rail?'我軍 / 守軍':'六境軍報 · 我軍 / 守軍',x,y+height*.62,'#ffd08c',size)
   for(let i=0;i<6;i++){
    const f=d.city.fronts[i],pact=d.city.regions.includes(i)
    const text=f?f.remaining?f.column.length+' / '+f.remaining:'待降':pact?'已降':'休兵'
    const ink=pact||f&&!f.remaining?'#89facc':f&&!f.column.length?'#ff8973':'#ffe5ab'
    const row=y+height*(1.67+(rail?i:Math.floor(i/2)))
    if(rail){
     p.label(d.city.provinces[i].name,x-width*.217,row,ink,size*.96)
     p.label(text,x+width*.252,row,ink,size)
    }else p.label(d.city.provinces[i].name+' '+text,x+width*(i%2?.25:-.25),row,ink,size)
   }
   p.c.restore()
  }else p.reportBox=null
  if(d.cuffs||d.rising)p.label(d.cuffs?(d.escort===2?'突進破獄 · ':'按突掙脫 · ')+Math.ceil(d.cuffs):'原地再起',w/2,h*.45,'#ffdf94',font*1.6,true)
 },
}
