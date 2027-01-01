'use strict'
const weather=['#f4531f','#fc9b23','#daeeff','#90ecd8','#ff631a','#ffacd9','#efcb7a','#60eff8']
const impactText=(n,crowd)=>crowd&&n>=10000?+(n/10000).toFixed(n>=1000000?0:1)+'萬':String(n)
// Coordinates in original 1,254px nine-character pose atlases. Keep boots on the same baseline.
const allyPoses={
 swing:[[0,48,414,332],[422,51,409,328],[833,50,421,330],[0,443,410,332],[414,454,405,322],[820,445,434,331],[0,831,383,352],[398,830,418,353],[816,825,438,358]],
 stride:[[0,34,402,354],[414,32,394,356],[812,29,442,366],[0,435,398,369],[402,432,391,373],[805,430,449,375],[0,836,373,378],[380,832,416,381],[805,836,449,377]],
 sprint:[[0,22,415,378],[425,17,413,384],[845,21,409,380],[0,412,412,389],[414,425,415,376],[831,422,423,378],[0,824,415,390],[417,821,418,393],[838,828,416,386]]
}
class Painter{
 constructor(game,ctx,assets){
 // Cosmetic randomness must not move the loot or combat sequence at 30 vs 60 Hz.
 this.spark=rng(0x30fcc85)
 this.g=game;this.c=ctx;this.strikes=new HuntFX(this);this.assets=assets;this.fx=[];this.particles=[];this.shake=0;this.pet=null;this.k=0;this.mark=null
 }
 resize(w,h){
 this.w=w;this.h=h
 this.inHunt=!!this.g.contest
 this.inMelee=!!(this.g.social.squad||this.g.roads?.d.stars)
 this.tileStamp=null
 this.u=this.g.roads?.d.stars?Math.min(w/8.45,h/10.55,103):this.inHunt&&!this.g.expedition?.walked||this.inMelee?Math.min(w/11.2,h/13.8,99):Math.min(w/8.3,h/10.4,111);this.v=this.u*.77
 this.font=clamp(this.u*.25,12,19)
 this.center()
 }
 center(dt=0){
 const h=this.g.hero
 this.x=this.w*.5-this.interpolate(h,'x')*this.u;this.y=this.h*(this.w<this.h?.506:.544)-this.interpolate(h,'y')*this.v
 if(!this.g.contest||this.g.expedition?.walked&&h.y<5){
  this.focusOn=null
  // Give a king approached on foot enough room on a narrow portrait screen.
  // The ground transform remains the source of truth for touch coordinates.
  const m=this.g.roamer
  if(m?.scouted&&!this.g.auto&&!this.g.social.war&&!this.g.social.duel){
   const edge=this.w/(2*this.u)-2.18,dx=h.x-m.x
   const shift=clamp(dx-clamp(dx,-edge,edge),-1.72,1.72)
   this.x+=shift*this.u*clamp((5.7-dist(m,h))/1.5,0,1)
  }
  return
 }
 // Frame the duel inside the moving crowd, keeping the hero near the stick's
 // centreline. Follow the ground position, never the height of a flying boss.
 const f=this.g.contest,subject=f.pursue||(!f.boss.dead?f.boss:f.seek||f.carrier()||h)
 const landscape=this.w>this.h*1.1
 const offset=point(clamp((h.x-subject.x)*.33,-1.29,1.29),clamp((h.y-subject.y)*.39,-1.41,landscape?1.66:1.35))
 if(!this.focusOn||!dt)this.focusOn=offset
 else this.focusOn=between(this.focusOn,offset,1-Math.exp(-6.3*dt))
 this.x+=this.focusOn.x*this.u
 this.y+=this.focusOn.y*this.v+(landscape?.042:0)*this.h
 }
 world(x,y){return point((x-this.x)/this.u,(y-this.y)/this.v)}
 interpolate(o,k){return this.g.timer.interpolate(o,k)}
 screen(p){return point(this.x+this.interpolate(p,'x')*this.u,this.y+this.interpolate(p,'y')*this.v)}
 finale(f,p){
  const c=this.c,u=this.u,k=Math.sin(p*Math.PI)
  const color=['#ffac56','#9decff','#99ffbd'][f.job]
  c.save()
  if(f.job===0){
   c.rotate(-.65);c.fillStyle=color;c.fillRect(-u*2*k,-u*.84,4*u*k,10*k)
   c.fillStyle='white';c.fillRect(-u*2.1*k,-u*.84,4.2*u*k,4*k)
  }else if(f.job===1){
   c.translate(0,-u*.84)
   for(let i=0;i<9;i++){
    c.rotate(2*Math.PI/9)
    c.fillStyle=i%2?'#eefeff':color;c.beginPath();c.moveTo(u*p,0)
    c.lineTo(u*p+8,8);c.lineTo(u*(p+1.2),-6);c.fill()
   }
  }else{
   c.rotate(p*Math.PI*2)
   for(let i=0;i<6;i++){
    c.rotate(Math.PI/3)
    c.fillStyle=color;c.fillRect(u*(1.8-1.6*p),-14,13,30)
    this.label('封',u*(1.8-1.6*p)+6,0,'#fff590',11)
   }
  }
  c.restore()
  this.label(['天刃斬決','冰封碎裂','符陣絞殺'][f.job],0,-u*(1.65+p*.7),color,this.font*1.6,true)
 }
 event(k,z){
 let g=this.g,h=g.hero,fx=this.fx,skill=({cut:0,fireball:0,charm:0,block:1,cleave:2,firewall:2,summon:2,beastHit:2,blizzard:3,poison:3,ultimate:3,dash:4})[k]??0
 const tone=g.palette,level=g.artLevel(skill)
 const add=(p,mode,t,opt={})=>fx.push({x:p.x,y:p.y,mode,age:0,t,tone,level,...opt})
 switch(k){
 case 'decoy':add(z,'silhouette',.45);break
 case 'finishMove':{
  if(g.s.hideCinema)break
  const calm=this.strikes.calm
  if(!g.s.noCinema&&!calm&&!(g.roads?.d.stars>=4)){
   this.pauseHit=(this.pauseHit||0)+g.freeze(.12);this.shake=8
  }
  add(z.m,'finisher',calm?.18:z.seconds,{job:z.job})
  break}
 case 'edge':{
  const col=z.block?'#81fff2':z.strong?'#ffbf51':['#ff7328','#95daff','#83ff9f'][g.s.job]
  add(z.target,'edge',.34,{col,angle:Math.atan2(z.target.y-h.y,z.target.x-h.x),strong:z.strong,block:z.block})
  add(z.target,'word',.78,{text:z.kind,col,big:true,dx:.35,y:z.target.y-1})
  if(!this.strikes.calm){
   this.shake=Math.max(this.shake,z.strong?5:2.8)
   if(!g.roads?.active&&(z.strong||z.block))this.pauseHit=(this.pauseHit||0)+g.freeze(z.block?.09:.06)
  }
  break}
 case 'rivalArt':
  for(const l of z.lanes){
   add(l.b,'burst',.4,{col:'#f6ae59'})
   this.strikes.burst(l.b,[0,1,3][z.job],.88)
  }
  add(h,'rivalArt',.24,{art:z});this.shake=3;break
 case 'fieldWave':
 add(z,'ring',this.strikes.calm?.22:.32,{col:g.palette.shine,radius:z.radius})
 if(!this.strikes.calm)add(z,'ring',.25,{col:g.palette.hue,radius:z.radius*.82})
 break
 case 'warCry':add(z,'ring',.9,{col:'#ffde77'});add(h,'ring',.76,{col:'#66ffcf'});break
 case 'attire':add(h,'ring',.75,{col:z.tint});add(h,'burst',.6,{tone:z.art,level:Math.floor(z.level*.48),radius:1.7});break
 case 'gift':{
  const col=g.divine.pieces[z.slot]?.tint||'#ffeb98'
  add(h,'word',.72,{text:z.text,col,dx:.76});add(h,'ring',.4,{col});break}
 case 'echoHit':add(z.v,'slash',.27,{side:z.side,a:z.side*.52,flip:z.side>0?1:0,tone:DivineArts[4]});break
 case 'divine':{
  const art=DivineArts[z.a]
  add(z.origin,'divine',.92,{art:z})
  add(h,'word',1.05,{text:art.name,col:art.hue,announcement:true,big:true})
  if(!this.strikes.calm)this.shake=Math.max(this.shake,4)
  break}
 case 'streetCall':case 'streetArrival':
  add(z,'ring',.72,{col:z.side===-1?'#ff5333':'#76fff1'})
  add(z,'word',.88,{text:k==='streetCall'?(z===h?'行會令':'復仇令'):z.side<0?'追兵':'援軍',col:z.side<0?'#ff9459':'#72fff6',big:true});break
 case 'streetHeal':add(z,'ring',.65,{col:'#7cffe2'});add(z,'word',.66,{text:'回春',col:'#86ffaf'});break
 case 'guildSignal':add(h,'ring',.82,{col:'#fff8ae'});break
 case 'guildArrived':add(z,'ring',.54,{col:'#7cffe2'});break
 case 'kingSpawned':
  if(dist(h,z)<10){
   this.strikes.burst(z,huntElement(z),1.05)
   add(z,'ring',.68,{col:'#ffdc76'})
  }
  break
 case 'kingLost':
  if(dist(h,z.previous)<10){
   const color=lordClanColor(z.leader)
   add(z.previous,'word',1.36,{text:guildTag(g.s,z.leader)+' 奪王！',col:color,big:true,announcement:true})
   add(z.previous,'dead',.64,{key:'b'+z.previous.id,w:3.3})
   for(const slot of z.slots)if(slot.guild===z.leader&&!slot.dead&&slot.here){
    const v=g.social.list[slot.id]
    if(!v.dead&&dist(v,z.previous)<5.4)add(v,'ring',.62,{col:color})
   }
  }
  break
 case 'fieldCast':add(z.target,z.v.job===1?'bolt':z.v.job===2?'poison':'burst',.37,{peer:true,radius:1.24});break
 case 'fieldParry':add(h,'ring',.49,{col:'#ffe489'});add(z,'word',.89,{text:'反震！',col:'#fff988',big:true,dx:0});break
 case 'fieldRage':this.strikes.burst(z,huntElement(z),1.18);add(z,'word',.93,{text:'狂暴',col:'#ff623d',dx:0});break
 case 'fieldSmash':
 if(dist(h,z.at)<9){
  this.strikes.burst(z.at,huntElement(z.m),z.quick?.64:1.27,{small:z.quick,claw:z.quick,face:z.m.face})
  if(!this.strikes.calm)this.shake=Math.max(this.shake,z.hit?8:z.quick?2:5)
 }
 break
 case 'eggOut':this.strikes.burst(z,3,.63,{small:true});break
 case 'fieldSnatch':add(z.v,'ring',.42,{col:'#ff7260'});break
 case 'fieldPickup':add(h,'attune',.48,{glint:Colors[z.g.grade],slot:z.g.slot});break
 case 'transform':case 'mantle':case 'skillUp':
 add(h,'rise',1.23,{fall:k==='transform'&&z.before>z.after})
 break
 case 'loot':
 if(z.wear)add(h,'attune',.57,{slot:z.g.slot,glint:Colors[z.g.grade]})
 break
 case 'star':
 if(g.s.equipped[z.slot])add(h,'attune',.75,{slot:z.slot,glint:tone.shine,star:true})
 break
 case 'block':add(h,'burst',.68);break
 case 'firewall':add(z,'burst',.46);break
 case 'bossHit':{
  if(dist(h,z)>9)break
  const k=z.path?.action,quick=k==='swipe',e=huntElement(z.m)
  this.strikes.burst(z,e,quick?.65:z.lob?.64:clamp(z.radius*.54,.76,1.27),{small:quick||!!z.lob,claw:quick||k==='lane',face:z.m.face})
  if(!this.strikes.calm)this.shake=Math.max(this.shake,z.hit?7:quick?1:4)
  break
 }
 case 'enter':this.pauseHit=0;this.strikes.debris=[];this.fx=[];this.pet=null;this.mark=null;break
 case 'snatch':{
 add(z.m,'word',1.05,{text:z.v.name+(z.m.wild?' 奪寶！':' 搶怪'),col:'#9ddaff',dx:.6})
 break}
 case 'peerSwing':{
 let {v,target}=z
 if(v.job===0)add(v,'slash',.22,{side:v.face,a:0,flip:0,peer:true})
 else add(target,v.job===1?'fireball':'charm',.26,{sx:v.x,sy:v.y,peer:true})
 break}
 case 'volley':{
 this.shake=8;add(z,'ring',.8,{col:'#ff7b20'})
 for(let i=0;i<7;i++)add(point(z.x+Math.sin(i*3)*1.9,z.y+Math.cos(i*3)*1.7),'meteor',.34+i*.04)
 break}
 case 'beastDown':add(z,'dead',.42,{key:'beast0',w:1.52});break
 case 'peerDown':add(z,'dead',.42,{key:'hero'+z.icon,w:1.52});break
 case 'summon':add(z,'burst',.72);add(z,'ring',.66,{col:tone.hue});break
 case 'fireball':case 'charm':{
 const count=level>=3?3:level>=2?2:1
 for(let i=0;i<count;i++)add(z,k,.23+i*.05,{sx:z.from.x,sy:z.from.y,arc:(i-(count-1)/2)*.62})
 break}
 case 'beastHit':if(z.aoe){
 add(z.target,'breath',.38,{sx:z.b.x,sy:z.b.y})
 add(z.target,'burst',.47,{radius:beastRadius(level),breath:true})
 }break
 case 'blizzard':case 'poison':add(z,k,1.25,{radius:skillRange(g.s.job,level)});break
 case 'cleave':
 if(g.roads?.d.red)break
 for(const angle of z.angles||[z.a])add(z,k,.39+level*.024,{a:angle,core:angle===z.a,reach:z.reach||5.6})
 break
 case 'hurt':{
  if(g.roads?.active){
   const hit=this.hurtGroup
   if(hit&&hit.age<.18&&fx.includes(hit)){hit.sum+=z;hit.text='−'+hit.sum;break}
  }
  add(h,'word',.65,{text:'−'+z,col:'#ff5446',hero:true,sum:z});this.hurtGroup=fx.at(-1);break
 }
 case 'heal':case 'level':add(h,'word',1.1,{text:k==='level'?'升級！':'回春',col:'#71ffbf'});add(h,'ring',.63,{col:'#6fffc2'});break
 case 'cut':case 'ultimate':{
 if(g.roads?.blade?.at===g.clock&&g.roads.d.red)break
 let side=this.g.face
 if(k==='ultimate'){this.shake=7;add(h,'burst',.8,{radius:skillRange(0,level)})}
 let count=g.roads?.d.stars?(k==='cut'?1:3):k==='cut'?(level>=2?2:1):5+level
 for(let i=0;i<count;i++)add(h,'slash',.26+i*.042,{side,a:k==='cut'?i*.32:i*6.283/count,flip:(this.g.combo+i)%2,ult:k==='ultimate',echo:k==='cut'&&i>0})
 break}
 case 'damage':{
 if(z.crit&&!g.roads?.active&&!g.auto&&!this.strikes.calm)this.pauseHit=(this.pauseHit||0)+g.freeze(.035)
 const crowd=!!(this.busy||z.m.hunter||g.social.war?.large)
 const prev=!z.instant&&fx.find(f=>f.mode==='word'&&f.uid===z.m.uid&&f.hits&&f.age<(crowd?.32:.18))
 if(prev){
 prev.hits+=z.d;prev.text=impactText(prev.hits,crowd)
 if(z.crit){prev.big=true;prev.col='#ffd453'}
 }else{
 add(z.m,'word',crowd?.61:.78,{uid:z.m.uid,crowd,hits:z.instant?0:z.d,text:(z.instant?'秒殺 ':'')+impactText(z.d,crowd),col:z.crit?'#ffd453':'#ffefcf',big:z.crit,dx:this.spark()-.5})
 }
 if(z.crit)this.shake=Math.max(this.shake,2.6)
 if(fx.length<100)for(let j=0;j<5;j++)add(z.m,'spark',.3+this.spark()*.15,{dx:this.spark()*2-1,dy:this.spark()*1.8-1.3})
 break}
 case 'lightning':add(z,'bolt',.4);break
 case 'dash':add(z,'wake',.52,{sx:z.from?.x??z.x,sy:z.from?.y??z.y,side:g.face,look:g.costume,form:g.form,job:g.s.job});add(z,'ring',.4,{col:tone.hue});break
 case 'explode':add(z,'ring',.4,{col:'#ff6746'});break
 case 'down':
 if(!z.wild&&!z.boss&&!z.elite&&!z.player){
  add(z,'fall',.4,{body:z,sprite:z.sprite||'m'+z.id,dir:z.x>h.x?1:-1,variant:z.uid%4})
  break
 }
 // fall through — elite and boss defeat animations retain their own scale
 case 'rivalDown':add(z,'dead',.4,{key:(z.wild?'w':z.boss?'b':'m')+z.id,w:z.boss?3:z.elite?1.9:1.3});break
 case 'pet':add(z,'spark',.21,{dx:0,dy:1});break
 }
 }
 label(text,x,y,color='#ffdf98',sz=this.font,bg=false){
 const c=this.c
 if(this.busy&&typeof document!=='undefined'&&!this.rasterizing){
  // Names, status and warnings outlive a frame. Keep bounded native-size glyph stamps.
  const key=[text,color,Math.round(sz),bg].join('|'),cache=this.glyphs??=new Map()
  let a=cache.get(key)
  if(!a){
   const w=Math.ceil(Math.min(1200,(String(text).length+2)*sz+16)),h=Math.ceil(sz*2.4)
   a=document.createElement('canvas');a.width=w;a.height=h
   const copy=Object.assign(Object.create(this),{c:a.getContext('2d',{willReadFrequently:typeof rasterCanvas!=='undefined'&&rasterCanvas}),rasterizing:true})
   Painter.prototype.label.call(copy,text,w/2,h/2,color,sz,bg)
   if(cache.size>=112)cache.delete(cache.keys().next().value)
   cache.set(key,a)
  }
  c.drawImage(a,Math.round(x-a.width/2),Math.round(y-a.height/2))
  return
 }
 c.font='bold '+Math.round(sz)+'px "PingFang TC","Noto Sans CJK TC",sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 if(bg){let w=c.measureText(text).width+12;c.fillStyle='#090910a8';c.fillRect(x-w/2,y-sz*.72,w,sz*1.5)}
 c.lineJoin='round';c.strokeStyle='#110804';c.lineWidth=sz*.23;c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y)
 }
 halo(text,x,y,sz,color){
 const c=this.c;c.font='bold '+Math.round(sz)+'px "PingFang TC","Noto Sans CJK TC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 c.strokeStyle=color+'40';c.lineWidth=sz*.62;c.strokeText(text,x,y);c.strokeStyle=color+'80';c.lineWidth=sz*.42;c.strokeText(text,x,y)
 }
 ellipse(x,y,w,h,color,stroke='',width=1){
 const c=this.c;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);if(color){c.fillStyle=color;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 // Dense woodland can contain dozens of versions of the same prop
 // differing by a single pixel. Four widths per asset and both directions
 // fit in the tile cache. The world geometry is never rounded.
 sceneryWidth(o){
  return this.busy&&typeof o.kind==='number'&&o.w>=1.52&&o.w<=2.56?
   (1.65+Math.min(3,Math.floor((o.w-1.52)/.26))*.26)*this.u:o.w*this.u
 }
 visibleProps(land,add){
  // The terrain is immutable between rebuilds. Keep only row references,
  // and invalidate them on entering a duel, a siege or a neighbouring map.
  const props=land.props
  let table=this.decorRows
  if(table?.props!==props||table.length!==props.length){
   const rows=[]
   let pad=5
   for(const o of props){
    const at=Math.max(0,Math.floor(o.y/4))
    ;(rows[at]??=[]).push(o)
    pad=Math.max(pad,o.w*1.45)
   }
   this.decorRows=table={props,length:props.length,rows,pad}
  }
  const from=Math.max(0,Math.floor((-this.u-this.y)/this.v/4))
  const to=Math.min(table.rows.length-1,Math.floor((this.h+table.pad*this.u-this.y)/this.v/4))
  for(let i=from;i<=to;i++)if(table.rows[i])for(const o of table.rows[i])add(o,0)
 }
 img(key,x,y,w,flip=false,alpha=1,center=false){
 const im=this.assets[key];if(!im||!im.width)return
 let c=this.c,h=w*im.height/im.width
 if(this.busy&&w>2&&w<=350){
  const a=RoadPaint.sprite(this,im,w,flip)
  const opacity=c.globalAlpha
  if(alpha!==1)c.globalAlpha=opacity*alpha
  c.drawImage(a,Math.round(x-a.width/2),Math.round(y-a.height*(center?.5:.91)))
  if(alpha!==1)c.globalAlpha=opacity
  return
 }
 c.save();c.globalAlpha*=alpha;c.translate(x,y);if(flip)c.scale(-1,1)
 c.drawImage(im,-w/2,-h*(center?.5:.91),w,h);c.restore()
 }
 peerSprite(o,x,y,width,alpha,t){
 const action=o.attacking>0?'swing':o.moving?Math.floor(t*8+o.id*1.64)%2?'stride':'sprint':''
 let img=this.assets[action]
 if(!img?.width){this.img('hero'+o.icon,x,y,width,o.face<0,alpha);return}
 const c=this.c,pose=allyPoses[action][o.icon]
 const height=width*(action==='swing'?.92:action==='stride'?.95:1)
 if(this.busy&&height>2&&height<=220){
  const tile=RoadPaint.sprite(this,img,height,o.face<0,pose,o.icon)
  const opacity=c.globalAlpha
  if(alpha!==1)c.globalAlpha=opacity*alpha
  RoadPaint.blit(c,tile,Math.round(x-tile.width*.5),Math.round(y-tile.height*.968))
  if(alpha!==1)c.globalAlpha=opacity
  return
 }
 const [a,b,r,h]=pose,scale=img.width/1254,size=height*r/h
 c.save();c.translate(x,y);if(o.face<0)c.scale(-1,1)
 c.globalAlpha*=alpha
 c.drawImage(img,a*scale,b*scale,r*scale,h*scale,-size*.5,-height*.968,size,height)
 c.restore()
 }
 // 每個顏色只畫一次，陰影同光暈共用。上限 24 張，連透明邊約 1.5 MiB。
 radial(x,y,w,h,col){
  const c=this.c,cache=this.glows??=new Map()
  let tile=cache.get(col)
  if(!tile){
   let back
   if(cache.size<24&&typeof document!=='undefined'&&document.createElement){
    tile=document.createElement('canvas');tile.width=tile.height=128
    back=tile.getContext('2d',{willReadFrequently:typeof rasterCanvas!=='undefined'&&rasterCanvas})
   }
   const p=back||c
   if(!back){p.save();p.translate(x,y);p.scale(w/63,h/63);p.translate(-64,-64)}
   const a=p.createRadialGradient(64,64,0,64,64,63)
   if(col){a.addColorStop(0,col+'74');a.addColorStop(1,col+'00')}
   else{a.addColorStop(0,'#060309d9');a.addColorStop(.66,'#05040976');a.addColorStop(1,'#09071100')}
   p.fillStyle=a;p.fillRect(1,1,126,126)
   if(!back){p.restore();return}
   cache.set(col,tile)
  }
  c.drawImage(tile,1,1,126,126,x-w,y-h,2*w,2*h)
 }
 shadow(x,y,w){
  if(this.busy&&w<=this.u*1.32&&typeof document!=='undefined')return RoadPaint.shadow(this,x,y,w*2.3)
  this.radial(x,y,w,w*.33,null)
 }
 light(x,y,r,col){
  const c=this.c;c.save();c.globalCompositeOperation='lighter'
  this.radial(x,y,r,r,col);c.restore()
 }
 landscape(){
 const {c,g,u,v,w,h,x,y}=this,L=g.land
 let t=this.assets['t'+L.theme],a=u*7,b=v*7
 c.fillStyle='#262729';c.fillRect(0,0,w,h)
 if(t?.width&&this.busy&&typeof document!=='undefined'){
  const W=Math.ceil(a)+1,H=Math.ceil(b)+1
  let cache=this.terrainTile
  if(cache?.width!==W||cache.height!==H||cache.source!==t){
   cache=document.createElement('canvas');cache.width=W;cache.height=H;cache.source=t
   const ctx=cache.getContext('2d',{alpha:false,willReadFrequently:true})
   ctx.drawImage(t,0,0,W,H);this.terrainTile=cache
  }
  t=cache
 }
 if(t&&t.width)for(let i=Math.floor(-x/a);i<=(w-x)/a;i++)for(let j=Math.floor(-y/b);j<=(h-y)/b;j++){
 c.save();c.translate(Math.round(x+i*a)+(i%2?Math.ceil(a):0),Math.round(y+j*b)+(j%2?Math.ceil(b):0));c.scale(i%2?-1:1,j%2?-1:1);c.drawImage(t,0,0,Math.ceil(a)+1,Math.ceil(b)+1);c.restore()
 }
 c.fillStyle=['#0d0e1b2b','#14180729','#0614313a','#0d0c1733','#23041118','#1c082125','#1e100a44','#03162733'][L.theme];c.fillRect(0,0,w,h)
 for(let i=Math.floor(-x/u)-1;i<(w-x)/u+1;i++)for(let j=Math.floor(-y/v)-1;j<(h-y)/v+1;j++){
 let px=x+i*u,py=y+j*v
 if(i<0||j<0||i>=L.w||j>=L.h){
 c.fillStyle='#0b0a13b0';c.fillRect(px-u*.5,py-v*.5,u+1,v+1)
 }else if(!L.pass(i,j))this.shadow(px,py,u*1.15)
 else if((i*31+j*17+L.seed)%4===0){
 let color=weather[L.theme]
 for(let z=0;z<5;z++){
 let q=i*183+j*241+z*299,ox=Math.sin(q*.79)*u*.47,oy=Math.sin(q*1.25)*v*.49
 c.save();c.translate(px+ox,py+oy);c.rotate(q);this.ellipse(0,0,u*(.025+.006*z),u*.018,color+'88');c.restore()
 }
 }
 }
 Scenery.floor(this)
 }
 crossGround(){
  const next=this.adjacent?.get(this.g.land)
  if(next)this.adjacent.delete(this.g.land)
  if(this.tileStamp&&this.tileStamp.land!==this.g.land){
   const slot=RoadPaint.borderSlot(this,this.tileStamp.land)
   slot.stamp=this.tileStamp;slot.terrainTile=this.terrainTile
  }
  this.tileStamp=next?.stamp;this.terrainTile=next?.terrainTile
  this.townStamp=null
 }
 // The map does not change as the camera follows combat. Stamp a viewport
 // with a little overscan, bounded independently of the size of the world.
 // Dynamic props still participate in normal depth sorting and fading.
 landscapeWindow(){
  const {x,y,w,h,u,v,c,g}=this,tile=this.assets['t'+g.land.theme]
  // Keep the temporary floor while the siege texture is in flight. The image
  // identity check below invalidates this buffer as soon as the real tile loads.
  if(typeof document==='undefined'||!document.createElement)return this.landscape()
  const mx=Math.ceil(4.4*u),my=Math.ceil(4.4*v)
  let stamp=this.tileStamp
  const low=this.busy&&this.detail<1?this.detail:1
  if(!stamp||low!==stamp.low||tile!==stamp.tile||g.land!==stamp.land||w!==stamp.w||h!==stamp.h||u!==stamp.u||
     g.land.graded!==stamp.graded||g.land.approach!==stamp.approach||
     Math.abs(x-stamp.x)>mx-2||Math.abs(y-stamp.y)>my-2){
   const canvas=stamp?.canvas||document.createElement('canvas'),width=w+2*mx,height=h+2*my
   const ratio=Math.min(devicePixelRatio||1,this.busy?low:2,Math.sqrt(2200000/(width*height)))
   const back=RoadPaint.surface(canvas,Math.ceil(width*ratio),Math.ceil(height*ratio),{alpha:false,willReadFrequently:!!this.busy})
   if(!back)return this.landscape()
   const direct=this.busy&&ratio===low
   if(direct)back.setTransform(low,0,0,low,0,0)
   else back.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
   const copy=Object.assign(Object.create(this),{c:back,x:x+mx,y:y+my,w:width,h:height})
   copy.landscape()
   this.terrainTile=copy.terrainTile
   if(copy.glows)this.glows=copy.glows
   this.tileStamp=stamp={canvas,tile,land:g.land,x,y,w,h,u,width,height,low,direct,graded:g.land.graded,approach:g.land.approach}
  }
  if(stamp.direct)return RoadPaint.floor(c,stamp,x-stamp.x-mx,y-stamp.y-my)
  c.drawImage(stamp.canvas,x-stamp.x-mx,y-stamp.y-my,stamp.width,stamp.height)
 }
 ground(){
 const {g,u,v,c}=this
 if(!RoadPaint.covered(this))this.landscapeWindow()
 if(g.roads?.pendingTiles.size)RoadPaint.borders(this)
 if(g.roads?.visible)RoadPaint.town(this)
 const war=g.social.war
 if(g.social.street?.battle)for(const m of g.social.street.enemies)if(m.street.tell)Scenery.tell(this,m.street.tell)
 if(g.social.duel?.tell)Scenery.tell(this,g.social.duel.tell)
 if(g.social.squad?.tell)Scenery.tell(this,g.social.squad.tell)
 if(war){
 Scenery.drum(this,war)
 let center=this.screen(g.social.waypoint),r=war.stage?3:2.2
 if(war.stage){
 let col=war.contested?'#ff6644':war.defend?'#6af4bf':'#ffcf55'
 this.ellipse(center.x,center.y,r*u,r*v,col+'1d',col,2)
 this.ellipse(center.x,center.y,(r-.15)*u,(r-.15)*v,'',col+'99',1)
 let progress=war.hold/(war.stage===1?8:15)
 c.strokeStyle=war.defend?'#ff5530':'#77ffd1';c.lineWidth=5
 c.beginPath();c.ellipse(center.x,center.y,(r-.06)*u,(r-.06)*v,0,-Math.PI/2,progress*Math.PI*2-Math.PI/2);c.stroke()
 }
 }
 for(let z of g.zones){
 if(z.m?.boss){this.strikes.warning(z);continue}
 let p=this.screen(z),r=z.radius,col=z.kind===3?'#57dfff':'#ff3420'
 this.ellipse(p.x,p.y,u*r,v*r,col+'3f',col,2)
 this.ellipse(p.x,p.y,u*r*(1-z.left/z.total),v*r*(1-z.left/z.total),col+'53','#ffec9f')
 }
 if(g.way.length){
 let list=g.way.slice(0,16)
 for(let [i,q] of list.entries()){let p=this.screen(q);this.ellipse(p.x,p.y,3,2,(i%2?'#fff1bf':'#ffd270'))}
 }
 if(this.mark&&g.clock<this.mark.t){
 let p=this.screen(this.mark);this.ellipse(p.x,p.y,.4*u,.4*v,'','#fff09a',2)
 }
 }
 frameRect(id,frame){
 const source=ArmorRects[id],img=this.assets['form'+id]
 if(!source||!img?.width||!source.boxes[frame])return
 let [sx,sy,sw,sh]=source.boxes[frame],scale=img.width/source.w
 return {img,sx:sx*scale,sy:sy*scale,sw:sw*scale,sh:sh*scale}
 }
 avatar(look,job,pose,x,y,height,face=1,alpha=1){
 let rect=this.frameRect(atlasFor(look),4*job+pose)
 if(rect)this.lastLook=look
 else if(this.lastLook!==undefined)rect=this.frameRect(atlasFor(this.lastLook),4*job+pose)
 if(!rect)return false
 let {img,sx,sy,sw,sh}=rect,c=this.c
 let dh=height*[1,.92,.94,.80][pose],dw=dh*sw/sh
 if(this.busy&&typeof document!=='undefined'){
  const tile=RoadPaint.sprite(this,img,dh,face<0,[sx,sy,sw,sh],job*4+pose,img.width)
  const pivot=pose===3?face<0?.58:.42:.5,a=c.globalAlpha
  if(alpha!==1)c.globalAlpha=a*alpha
  RoadPaint.blit(c,tile,Math.round(x-tile.width*pivot),Math.round(y-tile.height*.976))
  if(alpha!==1)c.globalAlpha=a
  return true
 }
 c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(face,1)
 c.drawImage(img,sx,sy,sw,sh,-dw*(pose===3?.42:.5),-dh*.976,dw,dh)
 c.restore();return true
 }
 wingPair(id,x,y,size,t,run=false){
 const rect=this.frameRect(9,id)
 if(!rect)return
 let {img,sx,sy,sw,sh}=rect,c=this.c,width=size/2,height=Math.min(size*.58,size*sh/sw)
 let pivot=[.89,.90,.90,.76,.73,.71,.65,.65,.58][id]
 let speed=run?6.6:2.85,beat=Math.sin(t*speed)
 for(let dir of [-1,1]){
 c.save();c.translate(x,y+beat*.015*size)
 c.rotate(dir*(.1*beat+(run?.17:.065)))
 c.drawImage(img,sx+(dir<0?0:sw*.5),sy,sw*.5,sh,dir<0?-width:0,-height*pivot,width,height)
 c.restore()
 }
 }
 flare(x,y,s,col){
 const c=this.c
 c.beginPath();c.moveTo(x-s,y);c.lineTo(x-s*.16,y-s*.16);c.lineTo(x,y-1.48*s)
 c.lineTo(x+s*.16,y-s*.16);c.lineTo(x+s,y);c.lineTo(x+s*.16,y+s*.16)
 c.lineTo(x,y+s*1.48);c.lineTo(x-s*.16,y+s*.16);c.closePath();c.fillStyle=col;c.fill()
 }
 seal(x,y,r,flat,t,tone,n=8,complex=1){
 let {c}=this
 c.save();c.translate(x,y);c.scale(1,flat);c.rotate(t);c.lineWidth=Math.max(1,r*.014)
 this.ellipse(0,0,r,r,tone.edge+'21',tone.hue+'cc',Math.max(1.2,r*.017))
 this.ellipse(0,0,r*.89,r*.89,'',tone.shine+'b0',Math.max(1,r*.013))
 for(let i=0;i<n;i++){
 c.rotate(Math.PI*2/n)
 c.strokeStyle=tone.shine+'b0';c.beginPath();c.moveTo(r*.85,0);c.lineTo(r*1.05,0);c.stroke()
 if(i%2===0)this.flare(r,0,r*.066,tone.shine)
 if(complex>=2){
 c.beginPath();c.moveTo(.91*r,0);c.lineTo(r*.53,r*.22);c.lineTo(r*.34,0);c.lineTo(r*.53,-r*.22);c.closePath()
 c.strokeStyle=tone.hue+'ad';c.stroke()
 }
 }
 c.restore()
 }
 dress(x,y,u,time,job,look,form,pose,face,wing,charge,alpha=1,ghost=false){
 const {c}=this,run=pose===1||pose===2,action=pose===3,street=!!this.g.roads?.d.stars
 const tone=allLooks[look],wave=Math.sin(time*2.5),h=u*((street?1.935:1.79)+form*.021)
 let sway=action?-.08*u:run?-.052*u*Math.abs(Math.sin(time*12)):.023*u*wave
 c.save();c.globalAlpha*=alpha
 if(!ghost){
 this.shadow(x,y,1.06*u)
 this.ellipse(x,y,.78*u,.29*u,tone.hue+'1c',tone.hue+'b8',1.3)
 if(this.busy&&form>=3){
  this.ellipse(x,y,u*.91,u*.354,'',tone.edge+'a1',1.4)
  if(!street)for(let k=0;k<3;k++){
   const a=k*2.094+time*.8
   this.flare(x+Math.cos(a)*u*.91,y+Math.sin(a)*u*.354,u*.094,tone.shine)
  }
 }
 if(form>=2&&(!this.busy||!this.g.divine?.active))this.seal(x,y,u*(.81+form*.034),.36,time*.4,tone,6+(form>=5?4:0),form>=5?2:1)
 if(form>=3&&!street&&!this.inMelee&&!this.busy){
 this.light(x,y-.84*u,u*1.31,tone.edge)
 const count=Math.min(this.busy?5:17,3+form+Math.floor(charge/3))
 for(let j=0;j<count;j++){
 let phase=(time*.44+j*.673)%1,a=j*97+time*.7
 this.flare(x+Math.sin(a)*u*(.85+.36*phase),y-u*(phase*1.95+.2*Math.cos(a)),u*(.018+.03*Math.sin(phase*3.14)),j%2?tone.hue:tone.shine)
 }
 }
 DivineFX.back(this,x,y,u,time)
 if(wing){
 let size=u*(1.75+form*.195+Math.min(.3,charge*.009))
 c.save()
 if(street||this.inMelee){size*=.64;c.globalAlpha*=.29}
 else if(this.g.roads?.city||this.busy){size*=.79;c.globalAlpha*=.72}
 if(!DivineFX.wings(this,x,y-.96*u+sway,size,time,run))this.wingPair(look>=9?[2,6,5][look-9]:look,x-face*.12*u,y+sway-u*(action?.68:run?.87:.96),size,time,run)
 c.restore()
 }
 if(form>=6&&!street&&!this.busy){
 c.save();c.globalAlpha*=.74
 this.seal(x-face*.06*u,y-.98*u,u*(.77+form*.024),.98,-time*.32,tone,12,1)
 c.restore()
 }
 }
 if(wing&&!ghost&&!this.busy){
 let shadow=c.createRadialGradient(x,y-.97*u,0,x,y-.97*u,u*.84)
 shadow.addColorStop(0,'#0b0511e0');shadow.addColorStop(.63,'#0c091a94');shadow.addColorStop(1,'#0c091a00')
 c.fillStyle=shadow;c.fillRect(x-u,y-u*1.92,2*u,2*u)
 }
 const classic=this.g.classic,old=classic>=0?'p'+classic+(action?1+this.g.combo%3:0):''
 if(old&&this.assets[old]?.width){
 this.img(old,x,y+sway+(run?.058*u*(pose===1?1:-1):0),u*(action?2.27:1.96),face===-1)
 }else if(!this.avatar(look,job,pose,x,y+sway,h,face)){
 this.img(job===0?'p00':job===1?'mage0':'dao0',x,y+sway,u*1.91,face===-1)
 }
 if(!ghost){
  c.save();if(street)c.globalAlpha*=.58
  DivineFX.front(this,x,y+sway,u,time,face,action);c.restore()
 }
 if(!ghost&&charge&&form>0&&!street&&!this.busy){
 let n=Math.min(this.busy?2:5,1+Math.floor(charge/9))
 for(let i=0;i<n;i++){
 let a=time*1.83+i*6.283/n
 const px=x+u*(.73+form*.027)*Math.cos(a),py=y-u*(.45+.09*i)-u*.29*Math.sin(a)
 this.light(px,py,u*.19,tone.hue)
 this.flare(px,py,u*(.05+.017*Math.cos(a*3)),tone.shine)
 }
 }
 c.restore()
 }
 // Authoritative poses change on world steps. Keep the last composite at
 // the current zoom, but move it on each display frame using interpolation.
 // A real change of costume, weapon or animation invalidates it immediately.
 heroPose(x,y,u,t,pose,face){
  const {g,c}=this,look=g.costume,form=g.form,job=g.s.job,wing=!!g.s.equipped[4]
  const charge=g.s.equipped[0]?g.stars[0]+g.s.forge[0]+(g.growth.temper||0):0
  const alpha=g.stun?.32:1
  if(!this.busy||typeof document==='undefined')return this.dress(x,y,u,t,job,look,form,pose,face,wing,charge,alpha)
  const stamp=this.actorLayer??=document.createElement('canvas')
  const w=2*Math.ceil(u*2.31),h=Math.ceil(u*4.1),oy=Math.ceil(u*3.16)
  const frame=Math.floor(t*(pose===3?20:14)+1e-5)
  const density=this.density||1
  const key=[density,u,frame,pose,face,look,form,job,wing,charge,g.classic,g.combo%3,g.s.equipped[0]?.uid,g.s.equipped[4]?.uid,
   this.inMelee,!!g.roads?.city,!!g.roads?.d.stars,g.divine?.active?.level,!!this.assets['form'+atlasFor(look)]].join('/')
  if(this.actorKey!==key){
   const sw=Math.ceil(w*density),sh=Math.ceil(h*density)
   if(stamp.width!==sw||stamp.height!==sh){stamp.width=sw;stamp.height=sh}
   const ctx=stamp.getContext('2d',{willReadFrequently:typeof rasterCanvas!=='undefined'&&rasterCanvas})
   ctx.setTransform(density,0,0,density,0,0);ctx.clearRect(0,0,w+1,h+1)
   const layer=Object.assign(Object.create(this),{c:ctx})
   layer.dress(w/2,oy,u,t,job,look,form,pose,face,wing,charge)
   if(layer.lastLook!==undefined)this.lastLook=layer.lastLook
   if(layer.glows)this.glows=layer.glows
   if(layer.armyArt)this.armyArt=layer.armyArt
   this.actorKey=key
  }
  const a=c.globalAlpha
  if(alpha!==1)c.globalAlpha=a*alpha
  if(density>1)c.drawImage(stamp,Math.round(x-w/2),Math.round(y-oy),w,h)
  else c.drawImage(stamp,Math.round(x-w/2),Math.round(y-oy))
  if(alpha!==1)c.globalAlpha=a
 }
 barrier(x,y,u,t){
 const g=this.g
 if(!(g.guard>0||g.invul>0))return
 let hue=g.guard?g.palette.hue:'#80e9ff'
 this.ellipse(x,y-u*.82,u*1.08,u*1.17,hue+'21',hue+'b8',1.8)
 if(g.guard&&g.artLevel(1)>=1&&!this.busy){
 this.seal(x,y,u*1.28,.42,t*1.6,g.palette,8,2)
 for(let i=0;i<g.artLevel(1)+1;i++){
 let a=t*2.5+i*6.283/(g.artLevel(1)+1)
 this.flare(x+Math.cos(a)*u*1.04,y-u*.8+Math.sin(a)*u*1.12,u*.12,g.palette.shine)
 }
 }
 }
 familiar(o,x,y,u,t,bob){
 let g=this.g,active=o.fury>0,level=g.artLevel(2),pose=o.hit>0?3:o.run?1+Math.floor(t*8)%2:0
 let w=u*(1.69+.138*level+(active?.18:0)),c=this.c,rect=level&&this.frameRect(10,4*(level-1)+pose)
 this.shadow(x,y,w*.52)
 if(active||level>=3)this.light(x,y-w*.42,w*.73,active?'#ff5216':g.palette.hue)
 if(rect){
 const {img,sx,sy,sw,sh}=rect
 const h=w*sh/sw
 c.save();c.translate(x,y+bob);c.scale(o.face,1)
 c.drawImage(img,sx,sy,sw,sh,-w*.5+(pose===3?.18*u:0),-h*.97,w,h)
 c.restore()
 if(level>1)this.ellipse(x,y,.64*u,.22*u,g.palette.edge+'29',g.palette.hue+'ce')
 }else this.img('beast'+(o.hit>0?(o.swings%3===0||active?2:1):o.run?3+Math.floor(t*9)%3:0),x,y+bob,w,o.face===-1)
 return w
 }
 wallFlame(o,t,alpha,idx,wall){
 const {c,u}=this,p=this.screen(o)
 if(p.x<-u||p.y<-u||p.x>this.w+u||p.y>this.h+2*u)return
 c.save();c.globalAlpha*=alpha;c.translate(p.x,p.y)
 const tone=wall.form?allLooks[wall.form]:{edge:'#ff4406',hue:'#ffbb26',shine:'#fffcca'}
 const lv=wall.level||0
 this.light(0,-u*.3,1.08*u,tone.edge)
 this.ellipse(0,0,.74*u,.28*u,tone.edge+'88',tone.hue,1.3)
 for(let n=0;n<5;n++){
 let phase=t*9+idx*13+n*21.5,x=u*(n-2)*.195,h=u*(.72+lv*.096+.42*Math.cos(phase*.56)+.23*Math.sin(phase*.9)),dx=.19*u*Math.sin(phase)
 let f=c.createLinearGradient(0,0,0,-h);f.addColorStop(0,tone.shine);f.addColorStop(.32,tone.hue);f.addColorStop(.66,tone.edge+'ee');f.addColorStop(1,tone.edge+'0a')
 c.fillStyle=f;c.beginPath();c.moveTo(x-.23*u,0);c.bezierCurveTo(x-.28*u,-.6*h,x+dx,-.55*h,x-dx,-h);c.bezierCurveTo(x+dx*1.8,-.5*h,x+.3*u,-.6*h,x+.18*u,0);c.fill()
 this.ellipse(x+dx,-(.8+lv*.08+(phase*.22)%1)*u,.018*u,.055*u,tone.shine)
 if(lv>1&&n===1)this.flare(x,-h*.95,u*.07,tone.shine)
 }
 c.restore()
 }
 magic(){
 const {c,g,u,v}=this
 for(let wall of g.walls){
 let i=0
 for(let pos of wall.segments)this.wallFlame(pos,g.clock,Math.min(.88,wall.ttl*1.8),i++,wall)
 }
 if(this.aimAt){
 let a=this.screen(g.hero),b=this.screen(this.aimAt)
 let dx=this.aimAt.x-g.hero.x,dy=this.aimAt.y-g.hero.y,angle=Math.atan2(dy,dx),d=Math.min(5.6,Math.hypot(dx,dy))
 c.save();c.setLineDash([7,5]);c.strokeStyle='#ffeaac';c.lineWidth=2;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.setLineDash([])
 for(let [along,side] of wallOffsets(g.artLevel(2),g.empowered()))this.ellipse(a.x+(Math.cos(angle)*(d+along)-Math.sin(angle)*side)*u,a.y+(Math.sin(angle)*(d+along)+Math.cos(angle)*side)*v,.58*u,.35*v,g.palette.edge+'4d',g.palette.hue,1.5)
 c.restore()
 }
 }
 draw(dt){
 if(this.inHunt!==!!this.g.contest||this.inMelee!==!!(this.g.social.squad||this.g.roads?.d.stars))this.resize(this.w,this.h)
 let {c,g,w,h,u,v,font}=this,hero=g.hero,L=g.land,t=g.clock
 this.center(dt);c.save()
 if(g.roads?.d.burst&&!g.s.noCinema&&!this.strikes.calm){
  const zoom=1-.085*Math.sin(Math.min(1,g.roads.d.burst.age/.75)*Math.PI)
  c.translate(w/2,h/2);c.scale(zoom,zoom);c.translate(-w/2,-h/2)
 }
 if(this.strikes.calm)this.shake=0
 if(this.shake>0){c.translate(Math.round((this.spark()-.5)*this.shake),Math.round((this.spark()-.5)*this.shake));this.shake=Math.max(0,this.shake-40*dt)}
 this.ground();if(g.roads?.enabled)RoadPaint.signs(this);if(g.roads?.visible)RoadPaint.draw(this);if(g.realm)Realm.paint(this);DivineFX.terrain(this);this.strikes.floor(dt);this.magic();this.paintFX(dt,true)
 if(g.contest)fieldGround(this,g.contest)
 if(!g.social.war&&!g.social.duel&&(g.contest||g.roamer||g.campKing))guildGround(this)
 const list=[],names=[],war=g.social.war,duel=g.social.duel,combat=!!g.roads?.d.stars
 const tags=[],mobTags=[]
 const tag=(x,y,color,name,ratio,selected,friend)=>{
 let tw=font*(name.length+.55),bh=font+6
 tags.push({x,y,color,name,ratio,selected,friend,tw,bh})
 }
 // Test world bounds first, then interpolate visible objects. Large bosses,
 // flags and portals retain their full offsets. Preserve moving feet and
 // protruding blades on all four screen edges.
 const add=(o,type)=>{
  const span=type===0?o.w:type===11?1.95:type===1&&!o.elite&&!o.boss?1.36:type===3&&!o.artifact?1.7:3
  const margin=span*u
  const x=this.x+(type?this.interpolate(o,'x'):o.x)*u
  if(x< -margin||x>w+margin)return
  const y=this.y+(type?this.interpolate(o,'y'):o.y)*v-(o.lift||0)*u
  const height=type===0?o.w*1.45:type===11?3.24:type===1&&!o.elite&&!o.boss?2.66:type===3?2.66:5
  if(y>=-u&&y<h+height*u)list.push({o,x,y,type})
 }
 this.visibleProps(L,add)
 for(let m of g.mobs)if(!m.dead&&!m.player&&!m.structure)add(m,1)
 for(let z of g.social.list)if(!z.dead&&!(g.roads?.city&&g.roads.roll.peers?.[z.id])&&(!g.s.raid||z.side||war||z.invader)&&(!duel||duel.v===z))add(z,11)
 for(const z of g.social.street?.visiblePatrol||[])if(!z.dead)add(z,11)
 if(!war&&!duel&&g.roamer)add(g.roamer,1)
 if(war){
 if(!war.gate.dead)add(war.gate,12)
 add(war.flag,13);add(war.throne,14)
 }
 for(let q of g.nodes)add(q,2)
 for(let q of g.braziers)add(q,9)
 for(let o of g.pickups)add(o,3)
 if(!war&&!duel&&!g.s.raid)add(g.npc,4)
 if(g.escort)add(g.escort,5)
 if(!war&&!duel&&!g.contest&&!g.roamer?.gate&&(g.q.done||g.kingReady))add(L.gate,6)
 if(!this.pet||dist(this.pet,hero)>6)this.pet={x:hero.x-.85,y:hero.y+.52}
 let desired=point(hero.x-g.face*.95,hero.y+.64)
 if(!L.pass(desired.x,desired.y))desired=hero
 this.pet.x+=(desired.x-this.pet.x)*Math.min(1,dt*6)
 this.pet.y+=(desired.y-this.pet.y)*Math.min(1,dt*6)
 if(g.beast)add(g.beast,10)
 add(this.pet,7);add(hero,8)
 list.sort((a,b)=>combat&&(a.type===8||b.type===8)?(a.type===8?1:-1):a.y-b.y+(a.type===8?u*.75:0)-(b.type===8?u*.75:0))
 for(let {o,x,y,type} of list){
 const depth=dist(hero,o),bob=Math.sin(t*3+x*.002)*u*.022
 if(type===0){
 let alpha=o.y>hero.y&&o.y-hero.y<o.w*1.1&&Math.abs(o.x-hero.x)<o.w*.49?.34:1
 if(g.contest?.expedition&&dist(o,g.contest.boss)<o.w*.9+2)alpha=.18
 const propWidth=this.sceneryWidth(o)
 this.shadow(x,y-u*.13,propWidth*.53)
 const landmark=o===L.props[1]&&o.w===3.6&&!g.s.raid&&!war&&!duel
 if(!(landmark&&March.prop(this,g.region,x,y+u*.18,propWidth*.97,alpha,false,'landmarks')))
 this.img(typeof o.kind==='string'?o.kind:'a'+o.kind,x,y,propWidth,o.flip,alpha)
 if([0,1,8,21,23,25].includes(o.kind))this.light(x,y-.53*u,u*.8,'#ff7618')
 }else if(type===11){
 const selected=g.target===o,party=war?o.party:o.side===1
 let color=selected?'#ffce79':o.side===-1?'#ff7569':o.invader||o.outpost?lordClanColor(o.guild):party?'#75ffd4':o.side?'#94deff':o.guild===g.social.clan?'#a9f6c9':'#a7d9ff'
 const wave=o.moving?Math.abs(Math.sin(t*10+o.uid))*.093*u:bob
 const chief=o.hunter?.leader||o.street?.role==='首領',scout=o.scout&&!o.hunter
 const width=u*(chief?1.95:scout?1.22:war?1.4:1.56),by=y-width*.92-font*.44
 const far=this.busy&&!selected&&!chief&&!party&&depth>3.6
 const dash=o.attacking>0?o.face*u*Math.sin(o.attacking/.34*3.14)*.26:0
 if(scout){
  this.ellipse(x,y,u*.43,u*.14,'#08060988')
  this.peerSprite(o,x,y-wave,width,depth<1.5?.48:.87,t)
  if(depth>1.5&&x>0&&x<w&&by>0&&by<h)tag(x,by,'#ffdf9a',o.name,1)
  continue
 }
 this.shadow(x,y,.67*u)
 if(selected||party||o.side<0||!far&&!this.busy)this.ellipse(x,y,u*.54,u*.19,color+'21',color+(selected?'ff':'b5'),selected?2:1.2)
 const nearBoss=g.contest?.expedition&&g.contest.alive&&!selected&&dist(o,g.contest.boss)<2.15
 const friendly=party||o.side===1
 if(friendly&&this.assets.companions){
  const a=c.globalAlpha
  if(nearBoss||depth<1.4)c.globalAlpha*=.48
  March.actor(this,o,x,y,width*1.04,true)
  c.globalAlpha=a
 }else this.peerSprite(o,x+dash,y-wave,width,nearBoss?.47:depth<.8?.64:1,t)
 if(o.flash>0&&!far)this.light(x,y-width*.51,u*.62,'#ffbb6f')
 if(o.poison>0)this.light(x,y-width*.38,u*.75,'#43fa73')
 if(o.stopped>0)this.ellipse(x,y-.66*u,.64*u,.78*u,'#83cfff55','#beefff',1)
 if(chief)this.light(x,y-width*.77,u*.91,'#ff4812')
 if(far&&!o.invader&&o.life>.54*o.max&&!o.hunter&&!o.outpost)continue
 if(o.hunter){
  const caster=g.social.squad?.tell?.v===o
  const text=chief?'主將 · '+o.name:o.name
  tag(x,by,caster?'#fff3a2':color,text,o.life/o.max,selected||caster,chief)
  continue
 }
 const title=o.street?(o.side<0?o.street.role==='首領'?'首領 · ':'敵 · ':'援 · '):o.reinforcement?'援 · ':o.outpost?guildTag(g.s,o.guild).slice(0,2)+' · ':o.invader?(o.pack.length?'寶 · ':o.side===-1?'PK · ':guildTag(g.s,o.guild).slice(0,2)+' · '):!war&&!duel&&(g.social.data.claims[o.id]||g.social.parcel(o.id))?'奪寶 · ':party?'◆':!o.side&&o.guild===g.social.clan?'盟 · ':''
 if(party&&(combat||!war&&!duel&&g.social.data.team.length>=3)&&!selected&&o.life>.52*o.max){
  if(depth>1.22){
   const py=y-width*1.12,r=Math.max(3,u*.087)
   c.beginPath();c.moveTo(x,py-r);c.lineTo(x+r,py);c.lineTo(x,py+r);c.lineTo(x-r,py);c.closePath()
   c.fillStyle='#8af6d9';c.fill();c.lineWidth=1;c.strokeStyle='#052f35';c.stroke()
  }
  continue
 }
 if(!nearBoss&&(!o.invader||!o.pack.length&&!o.hold))tag(x,by,color,title+o.name,o.outpost?.life??o.life/o.max,selected,party)
 }else if(type===12){
 this.shadow(x,y,u*2.9)
 this.img('fort0',x,y,5.7*u,false,hero.y<o.y?.58:1)
 if(o.flash>0)this.light(x,y-1.6*u,u*1.68,'#ff5422')
 let by=y-u*3.83
 names.push(()=>{
 // 近身時城門血條避開重擊倒數。任務欄仍會顯示百分比。
 if(war.squad&&(war.squad.tell||war.squad.open)&&Math.abs(by-h*(w<h?.318:.22))<font*3)return
 this.label('赤沙城門　'+Math.ceil(o.life/o.max*100)+'%',x,by,'#ffeaad',font*1.17,true)
 let bw=u*3.6
 c.fillStyle='#200f0b';c.fillRect(x-bw/2-1,by+font*.9,bw+2,8)
 c.fillStyle=war.defend?'#59e5ae':'#ff4528';c.fillRect(x-bw/2,by+font*.9+1,bw*o.life/o.max,6)
 })
 }else if(type===13||type===14){
 let active=war.stage===type-12
 this.shadow(x,y,u*1.1)
 if(active)this.light(x,y-u*.55,u*1.8,'#ffae37')
 this.img(type===13?(war.stage===2?!war.defend:war.defend)?'fort6':'fort7':'fort8',x,y,u*(type===13?2.55:2.8),false,depth<1.45?.57:1)
 if(active)names.push(()=>this.label((type===13?'戰旗':'王座')+' · '+Math.floor(war.hold)+'/'+(type===13?'8':'15'),x,y-u*2.7,'#ffe299',font*1.07,true))
 }else if(type===1){
 if(o.balance){
  const w=u*1.45
  c.fillStyle='#1a1411';c.fillRect(x-w/2,y+4,w,4)
  c.fillStyle=o.broken>g.clock?'#fb4534':'#ffe38f';c.fillRect(x-w/2,y+4,w*(o.broken>g.clock?1:o.posture/o.balance),4)
 }
 if(o.assault?.blue||o.wind>0){
  c.save();c.setLineDash([5,4]);this.ellipse(x,y,u,u*.55,'','#55eaff',3);c.restore()
  this.label('可打斷',x,y+19,'#85ffff',12)
 }
 let width=(o.overlord?(g.expedition?4.35:3.85):o.boss?3.15:o.elite?1.95:1.37)*u,selected=g.target===o
 if(selected||o.elite)this.ellipse(x,y,.48*width,.18*width,'#e9322020',o.boss?'#ff6730':selected?'#fff7ac':'#e25af0',2)
 this.shadow(x,y,.54*width)
 let dx=o.attacking?o.face*u*.22:0,dy=o.moving?Math.abs(Math.sin(t*10+o.uid))*.085*u:bob
 if(o.elite)this.light(x,y-width*.35,width*.57,o.boss?'#ff3606':'#c040fa')
 if(o.boss)this.strikes.leader(o,x,y,width,dy)
 else if(o.rare){
 const index=o.id-63,frame='rare'+index+(o.wind>0?'wind':'hit')
 this.light(x,y-width*.35,width*(.65+.05*Math.sin(t*5)),['#ffbc35','#21cbef','#f75d1e'][index])
 this.img((o.wind>0||o.attacking)&&this.assets[frame]?frame:'m'+o.id,x+dx,y-dy,width*1.14,o.face===1)
 }
 else this.img(o.sprite&&this.assets[o.sprite] ? o.sprite : 'm'+o.id,x+dx,y-dy,width,o.face===1)
 if(o.poison>0){this.light(x,y-width*.45,width*.56,'#15ef75');this.ellipse(x,y,width*.48,width*.15,'#53ff3a35','#5fff95')}
 if(o.stopped>0)this.ellipse(x,y-width*.4,width*.54,width*.55,'#6fddff5e','#bfeaff',1.5)
 if(o.flash>0)this.light(x,y-width*.43,width*.4,'#fff4b2')
 if(o.dormant){
 const by=y-width*.97-font*.36
 names.push(()=>roamerLabel(this,o,x,by))
 }else if(!o.overlord&&!(selected&&o.boss)&&(o.elite||selected||!g.contest&&(o.life<o.max||depth<4))){
 let by=y-width*.92-font*.55-u*(o.air||0)
 names.push(()=>{if(o.elite||selected||o.life===o.max)this.label(o.name,x,by,o.elite?'#ffb45e':'#ffddd0',font*.95)
 let bw=Math.max(32,width*.61);c.fillStyle='#210b0c';c.fillRect(x-bw/2-1,by+font*.65,bw+2,5);c.fillStyle='#fa4437';c.fillRect(x-bw/2,by+font*.65+1,bw*o.life/o.max,3)})
 }
 }else if(type===2||type===4||type===5||type===6){
 const npc=type===4,gate=type===6,node=type===2
 let im=npc?'n'+g.r.guide:gate?'a25':type===5?'n4':o.type==='chest'||g.type===2?'n5':g.type===3?'n0':g.type===1?'a23':g.type===4?'a0':'a12'
 let width=(npc?1.6:gate?2.25:type===5?1.27:1.18)*u
 this.shadow(x,y,width*.5)
 this.ellipse(x,y,width*.54,width*.22,'#ffc83717',npc?'#65dfad':'#ffe18a')
 this.light(x,y-width*.35,width*.63,npc?'#40e8b0':'#ffbf38')
 this.img(im,x,y+bob,width)
 names.push(()=>{let col=npc?'#9fffd9':'#ffe093'
 this.label(npc?g.r.npc:gate?(g.kingReady?'決戰・'+Kings[KingIds[g.region]]:'傳送門'):type===5?'鏢師':o.name,x,y-width*.92-font*.5,col,font,true)
 if(node&&o.type==='goal'||npc)this.label(npc?'！':'◆',x,y-width*.92-font*2+bob,col,font*1.32)})
 }else if(type===9){
 this.img('a23',x,y,u*1.35);this.light(x,y-u*.72,u*1.8,'#ff6012')
 }else if(type===3){
 if(combat&&!o.artifact&&!o.trophy){
  this.img(o.g?gearImg(o.g):'ui3',x,y,u*.37,false,.78)
  continue
 }
 let g=o.g,col=g?Colors[g.grade]:'#ffdc75'
 y-=Math.max(0,Math.sin(o.age*8))*u*.48
 let grad=c.createLinearGradient(x,y,x,y-u*2);grad.addColorStop(0,col+'df');grad.addColorStop(1,col+'00')
 if(o.artifact){
  this.light(x,y,u*1.55,'#ffc23e');this.img('a16',x,y,u*1.22)
  this.label(o.name,x,y-1.4*u,'#ffe063',font*1.2,true);continue
 }
 if(g){c.fillStyle=grad;c.fillRect(x-4,y-u*2,8,u*2);this.light(x,y,u*.55,col)}
 this.img(g?gearImg(g):'ui3',x,y,u*.57)
 if(g)this.label((o.taken?'被奪走 · ':'')+itemLabel(g),x,y-u*.7,o.taken?'#ff7e76':col,font,true)
 }else if(type===10){
 c.save();if(combat&&dist(o,hero)<1.65)c.globalAlpha*=.4
 let active=o.fury>0,w=this.familiar(o,x,y,combat?.83*u:u,t,bob)
 c.restore()
 if(dist(o,hero)>1.35)names.push(()=>this.label((active?'怒 · ':'')+g.companionName,x,y-w*.93,active?'#ffbd49':'#9cffa2',font*.91))
 }else if(type===7){
 this.shadow(x,y,.42*u)
 this.img('n'+g.s.pet,x,y-u*.12+bob*2,(combat?.64:.84)*u,g.face===1,combat?.7:1)
 }else{
 let move=g.moving&&!g.stun,pose=g.strike>0?3:move?1+Math.floor(t*9)%2:0
 if(g.traits?.tone&&!combat&&!this.busy){
  const hue=g.traits.tone.hue
  this.ellipse(x,y,u*1.24,v*.83,hue+'1a',hue+'bf',2)
  for(let k=0;k<3;k++){
   const a=t*2.3+k*Math.PI*2/3
   this.flare(x+Math.cos(a)*u*1.24,y+Math.sin(a)*v*.83,u*.145,hue)
  }
 }
 const burst=g.roads?.d.burst
 const stroke=g.roads?.blade
 let facing=g.face
 if(stroke&&t-stroke.at<.26&&g.roads.active){
  facing=Math.cos(stroke.a)<0?-1:1
  if(!this.strikes.calm&&!move){
   const weight=Math.sin(Math.min(1,(t+g.timer.left-stroke.at)/.26)*Math.PI)
   x+=Math.cos(stroke.a)*weight*u*(stroke.heavy?.28:.18)
   y+=Math.sin(stroke.a)*weight*v*.17+weight*u*.035
  }
 }
 if(burst&&!burst.job&&!this.strikes.calm){
  const lift=Math.sin(Math.PI*clamp(burst.age/.45,0,1))
  this.shadow(x,y,u*.8)
  y-=lift*u*1.66
  this.dress(x-g.face*lift*u*.65,y+lift*u*.23,u,t,g.s.job,g.costume,g.form,2,g.face,false,0,.32*lift,true)
  pose=3
 }
 this.heroPose(x,y,u,t,pose,facing)
 if(g.attuned?.length&&!combat&&!this.busy){
  for(let i=0;i<g.attuned.length;i++){
   const id=g.attuned[i],level=g.s.journey.artifacts[id],angle=t*(2+i)+id
   const color=['#ff445d','#ffbe4a','#ffe4a1','#ff603a','#32efff','#9cbaff','#6affcc','#b480ff','#ff3275'][Relics.family(id)]
   this.flare(x+Math.cos(angle)*u,y-.75*u+Math.sin(angle)*v,u*(.16+.04*level),color)
   if(level>=3)this.ellipse(x,y,u*1.32,v*.88,color+'20',color+'aa',2)
  }
 }
 this.barrier(x,y,u,t)
 names.push(()=>{const ny=y-u*((combat?2.265:2.08)+g.form*.035)
 const clan=g.social.clan,crowned=clan!==-1&&clan===g.social.data.owner
 const champion=!!g.roads?.d.invincible
 this.label((champion?'天下無敵 · ':crowned?'城主 · ':'')+g.job.hero,x,ny,champion?'#ffdf89':crowned?'#ffe387':'#a8ffcf',font*(champion?.97:1.07))
 if(!combat&&clan!==-1&&!war&&!duel&&!this.busy)this.label('〈'+guildTag(g.s,clan)+'〉',x,ny-1.16*font,GuildColors[clan]||'#ffcd66',font*.92)
 let width=u*1.1;c.fillStyle='#130909';c.fillRect(x-width/2-1,ny+font*.72,width+2,6);c.fillStyle='#4cdd8c';c.fillRect(x-width/2,ny+font*.72+1,width*g.hp/g.max,4)})
 }
 }
 if(g.roads?.visible)RoadPaint.sword(this)
 this.strikes.projectiles(g.zones);this.strikes.shower()
 if(g.contest)fieldFront(this,g.contest)
 // Keep the player's name and target readable when the battlefield is crowded.
 const center=this.screen(hero)
 if(g.roads?.visible&&this.streetLabels)for(const b of this.streetLabels)mobTags.push({x:b.x,y:b.y,tw:b.rx*2,bh:b.ry*2})
 mobTags.push({x:center.x,y:center.y-2*u,tw:font*8,bh:font*2.2})
 tags.sort((a,b)=>Number(!!b.selected)-Number(!!a.selected)||Number(!!b.friend)-Number(!!a.friend)||a.y-b.y)
 let paintedTags=0
 for(let t of tags){
 let {x,y,color,name,ratio,selected,friend,tw,bh}=t
 if(!selected&&this.busy&&paintedTags>=(w>h?9:5)&&!friend)continue
 if(x<-tw*.5||x>w+tw*.5||y<0||y>h+bh)continue
 let conflict=()=>mobTags.some(q=>Math.abs(x-q.x)<(tw+q.tw)*.5&&Math.abs(y-q.y)<(bh+q.bh)*.5)
 for(let j=0;j<(selected?4:2)&&conflict();j++)y-=bh*.82
 if(conflict()&&!selected)continue
 paintedTags++
 mobTags.push({x,y,tw,bh})
 this.label(name,x,y,color,font*(selected?1:.89),!!selected)
 if(ratio<1||selected||friend){
 let bw=Math.max(26,u*.85)
 c.fillStyle='#170f10';c.fillRect(x-bw/2-1,y+font*.55,bw+2,5)
 c.fillStyle=color;c.fillRect(x-bw/2,y+font*.55+1,bw*ratio,3)
 }
 }
 for(let fn of names)fn()
 if(g.blizzard>0){
 if(!g.s.lowFlash){c.fillStyle='#7bbded1d';c.fillRect(0,0,w,h)}
 for(let i=0;i<(this.busy?28:120);i++)this.ellipse((i*.61+t*.25)%1*w,(i*.27+t*.57)%1*h,2,2,'#fff9')
 }
 this.paintFX(dt,false)
 if(g.contest)fieldPrizes(this,g.contest,mobTags)
 if(!g.roads?.visible)this.compass()
 Scenery.weather(this)
 if(g.roads?.visible)RoadPaint.front(this)
 else if(g.roads?.d.firstCrown&&g.roads.d.chain)RoadPaint.combo(this)
 const squad=g.social.squad,wind=duel?.tell||squad?.tell
 if(wind||duel?.open>0||squad?.open>0){
  const x=this.w/2,y=this.h*(this.w<this.h?.318:.22),k=wind?wind.left/wind.total:squad?squad.open/2:duel.open/1.28
  const ready=squad&&wind&&wind.left<=.43
  const evade=g.cds[1]<=0?g.job.skills[1]:g.cds[4]<=0&&g.clock>=g.nextDodge?g.job.skills[4]:'走位'
  const col=ready?'#fff49d':wind?'#ffcc90':'#90fff0',bar=Math.min(170,this.w*.45)
  this.label(wind?(ready?evade+'！':wind.name)+'   '+wind.left.toFixed(1)+'s':squad?'破陣 · 傷害 +85%':'破綻 · 傷害 +38%',x,y,col,font*1.22,true)
  c.fillStyle='#160f14';c.fillRect(x-bar/2,y+font,bar,5)
  c.fillStyle=col;c.fillRect(x-bar/2,y+font,bar*k,4)
  if(squad&&wind){
   c.fillStyle='#68ffdf';c.fillRect(x-bar/2,y+font+3,bar*(g.cds[1]?GuardTime.dash:GuardTime.shield)/wind.total,2)
  }
 }
 c.restore()
 }
 compass(){
 let {g,c,w,h}=this,z=g.social.war?g.social.waypoint:g.hunting?g.wild:g.objective()
 if(!z||g.wait||g.q.done&&!g.social.war&&!g.social.duel&&!g.contest)return
 let p=this.screen(z),a=Math.atan2(p.y-h*.51,p.x-w*.5)
 if(p.x>26&&p.y>h*.18&&p.x<w-26&&p.y<h*.72)return
 let r=Math.min(.40*w/Math.max(.001,Math.abs(Math.cos(a))),.195*h/Math.max(.001,Math.abs(Math.sin(a))))
 c.save();c.translate(w*.5+Math.cos(a)*r,h*.51+Math.sin(a)*r)
 this.ellipse(0,0,16,16,'#100e11c0','#fdc165')
 c.rotate(a);c.fillStyle='#ffe7a4';c.beginPath();c.moveTo(10,0);c.lineTo(-7,8);c.lineTo(-3,0);c.lineTo(-7,-8);c.fill();c.restore()
 }
 paintFX(dt,ground=null){
 const {c,u,g}=this,labels=[]
 for(let j=this.fx.length-1;j>=0;j--){
 let f=this.fx[j]
 if(ground!==null){
 const low=f.mode==='rivalArt'||f.mode==='burst'||f.mode==='ring'||f.mode==='blizzard'||f.mode==='poison'
 if(low!==ground)continue
 }
 let p=(f.age+=dt)/f.t
 if(p>=1){this.fx.splice(j,1);continue}
 if(f.body?.dead>0){f.x=f.body.x;f.y=f.body.y}
 let a=this.screen(f),tone=f.tone||g.palette,lv=f.level||0
 if(f.peer){tone=f.mode==='charm'?{hue:'#80ffe2',edge:'#168856',shine:'#ffffa7'}:Regalia[1];lv=0}
 if(f.mode==='rise'||f.mode==='attune')a=this.screen(g.hero)
 c.save();c.translate(a.x,a.y);c.globalAlpha=Math.min(1,(1-p)*2)
 if(f.mode==='silhouette')this.dress(0,0,u,g.clock,g.s.job,g.costume,g.form,0,g.face,false,0,.75*(1-p),true)
 else if(f.mode==='finisher')this.finale(f,p)
 else if(f.mode==='fall'){
  const lift=this.strikes.calm?.18:.74+f.variant*.13
  c.translate(0,-u*(.55+Math.sin(p*Math.PI)*lift))
  c.rotate(f.dir*p*(this.strikes.calm?.52:1.56))
  this.img(f.sprite,0,u*.49,u*1.32,false)
 }
 else if(f.mode==='divine')DivineFX.burst(this,f.art,p)
 else if(f.mode==='edge')Scenery.edge(this,f,p)
 else if(f.mode==='rivalArt'){c.translate(-a.x,-a.y);Scenery.tell(this,f.art,p)}
 else if(f.mode==='wake'){
 const n=2+lv
 for(let i=0;i<n;i++){
 let ratio=(i+1)/(n+1),x=u*(f.sx-f.x)*ratio,y=this.v*(f.sy-f.y)*ratio
 this.dress(x,y,u,g.clock,f.job,f.look,f.form,1+i%2,f.side,false,0,.48*(1-p),true)
 this.flare(x,y-u*.72,u*.14*(1-p),tone.shine)
 }
 c.lineWidth=u*.075*(1-p)
 for(let i=0;i<2+lv;i++){
 let y=-u*(.35+i*.16)
 c.strokeStyle=(i%2?tone.shine:tone.hue)+'a9'
 c.beginPath();c.moveTo(0,y);c.lineTo((f.sx-f.x)*u,y+(f.sy-f.y)*this.v);c.stroke()
 }
 }else if(f.mode==='attune'){
 const spot=[[.67,-.8],[0,-1.55],[0,-.9],[.32,-.72],[-.75,-1.28],[-.22,-.62]][f.slot]
 c.translate(spot[0]*u*g.face,spot[1]*u)
 const beat=Math.sin(p*Math.PI),count=f.star?5:8
 for(let i=0;i<count;i++){
 let angle=i*6.283/count+p*1.58,radius=u*(f.star?.2+p*.54:.92*(1-p))
 let x=radius*Math.cos(angle),y=radius*.66*Math.sin(angle)-u*.44*p
 this.flare(x,y,u*(f.star?.12:.075)*beat,i%2?f.glint:tone.shine)
 }
 if(!f.star)this.light(0,0,u*(.09+.64*beat),f.glint)
 }else if(f.mode==='rise'){
 const r=u*(.9+1.18*p)
 this.seal(0,0,r,.41,g.clock*1.9,tone,10,2)
 let n=14
 for(let i=0;i<n;i++){
 let a=i*6.283/n+p*1.8,d=(.45+Math.sin(a*5)*.25)*u
 let x=Math.cos(a)*u*(.9+p*.6),y=-p*(u*2.4+d)+.22*u*Math.sin(a)
 let grad=c.createLinearGradient(x,y,x,y+d*3)
 grad.addColorStop(0,tone.shine+'ab');grad.addColorStop(.25,tone.hue+'89');grad.addColorStop(1,tone.edge+'00')
 c.fillStyle=grad;c.fillRect(x-u*.035,y,u*.07,d*3)
 this.flare(x,y,.08*u,tone.shine)
 }
 }else if(f.mode==='burst'){
 if(f.breath)c.globalAlpha*=.58
 let r=(f.radius||1.65+lv*.31)*u
 let d=r*(.22+.78*(1-(1-p)**3))
 this.ellipse(0,0,d,d*.75,tone.edge+'16',tone.hue,Math.max(.5,u*.09*(1-p)))
 if(lv>0)this.seal(0,0,r*(.6+.36*p),.73,p*.78,tone,6+lv*2,lv>2?2:1)
 for(let i=0;i<7+lv*4;i++){
 let a=i*2.399,pulse=1+.12*Math.sin(i*4.5)
 this.flare(d*pulse*Math.cos(a),d*.74*pulse*Math.sin(a)-u*.53*p,u*.12*(1-p),tone.shine)
 }
 }else if(f.mode==='word'){
 let sz=f.crowd?Math.max(f.big?15:12,u*(f.big?.45:.34)):g.contest?Math.max(f.big?16:13,u*(f.big?.57:.37)):Math.max(17,u*(f.big?.6:.38))
 let x=(f.dx||0)*u*(.65+p),y=-u*(1.15+p*1.8)
 if(g.roads?.d.stars&&f.hero){x=-u*.97;y=-u*(1.52+p*.92);sz=Math.min(sz,16)}
 if(f.announcement){
  if(a.x<-u||a.x>this.w+u){c.restore();continue}
  sz=Math.min(sz,28,this.w/(f.text.length*1.4))
  const half=sz*f.text.length*.63+5
  x=clamp(a.x,half,this.w-half)-a.x
 }
 if(f.uid!==undefined){
  if(a.x<-u*.45||a.x>this.w+u*.45){c.restore();continue}
  const half=sz*(f.text.length*.31+.38)
  x=clamp(a.x+x,half+2,this.w-half-2)-a.x
  const collision=()=>labels.some(q=>Math.abs(q.x-a.x-x)<half+q.half&&Math.abs(q.y-a.y-y)<Math.max(sz,q.sz)*1.08)
  let lift=0
  while(lift++<3&&collision())y-=sz*1.18
  if(collision()){c.restore();continue}
  labels.push({x:a.x+x,y:a.y+y,half,sz})
 }
 c.translate(x,y);c.rotate(-.10)
 if(f.big){let z=1+.22*Math.sin(Math.min(1,p*4)*Math.PI);c.scale(z,z);if(!this.busy)this.halo(f.text,0,0,sz,'#c02900')}
 this.label(f.text,0,0,f.col,sz)
 }else if(f.mode==='breath'){
 const dx=(f.sx-f.x)*u,dy=(f.sy-f.y)*this.v,len=Math.hypot(dx,dy)
 c.translate(dx,dy-u*.8);c.rotate(Math.atan2(-dy,-dx))
 const pulse=Math.sin(Math.PI*p),reach=(Math.max(len,u*.95)+u*(.28+lv*.13))*Math.min(1,p*4.5)
 let head=reach*.29,wide=(.51+lv*.052)*u*pulse
 for(let k=0;k<3;k++){
 let r=wide*(1-k*.28),col=[tone.edge,tone.hue,tone.shine][k]
 let trail=c.createLinearGradient(head,0,reach,0)
 trail.addColorStop(0,col+'ab');trail.addColorStop(.58,col+'e0');trail.addColorStop(1,col+'00')
 c.beginPath();c.moveTo(head,0)
 for(let i=1;i<=8;i++){
 const x=i/8
 c.lineTo(head+x*(reach-head),-r*(.65+.28*Math.sin(p*23+i+k))*x)
 }
 c.lineTo(reach*1.1,0)
 for(let i=8;i>0;i--){
 const x=i/8
 c.lineTo(head+x*(reach-head),r*(.67+.35*Math.cos(p*19+i-k))*x)
 }
 c.closePath();c.fillStyle=trail;c.fill()
 }
 for(let i=0;i<10+2*lv;i++){
 let phase=(p*2+i*.73)%1
 this.flare(head+phase*reach,Math.sin(i*13+p*4)*wide*phase,u*(.022+.06*pulse),i%3?tone.hue:tone.shine)
 }
 }else if(f.mode==='charm'||f.mode==='fireball'){
 let a=(f.sx-f.x)*u,b=(f.sy-f.y)*this.v
 c.translate(a*(1-p),b*(1-p)-u*(.7+(.35+(f.arc||0))*Math.sin(p*Math.PI)))
 c.rotate(Math.atan2(-b,-a))
 let size=.2+lv*.021
 this.light(0,0,u*(.6+.06*lv),tone.hue)
 if(f.mode==='charm'){
 c.fillStyle=tone.hue+'76';c.fillRect(-u*(.45+.11*lv),-u*.08,u*(.5+.11*lv),u*.16)
 c.fillStyle=tone.shine;c.fillRect(-u*.27,-u*.115,u*.54,u*.23)
 if(lv>1)this.ellipse(0,0,.45*u,.21*u,'',tone.hue,1.4)
 c.fillStyle='#c6350f';c.font='bold '+Math.ceil(u*.21)+'px serif';c.textAlign='center';c.textBaseline='middle';c.fillText('敕令',0,0)
 }else{
 const r=size*u
 for(let j=0;j<=2;j++){
 let length=r*(4.6-j+Math.sin(p*17+j)*.68)
 c.beginPath();c.moveTo(r*.75,0)
 c.quadraticCurveTo(0,-r*1.8,-length,-r*.25*Math.sin(p*13))
 c.quadraticCurveTo(-r*.57,r*1.45,r*.75,0)
 c.fillStyle=[tone.edge,tone.hue,tone.shine][j];c.fill()
 this.ellipse(0,0,r*(.95-j*.23),r*(.84-j*.2),c.fillStyle)
 }
 if(lv>0)for(let i=0;i<4;i++){
 const phase=(p*2+i*.27)%1
 this.flare(-r*(1+phase*4),Math.cos(i*92+p*7)*r,.18*r*(1-phase),tone.shine)
 }
 }
 }else if(f.mode==='blizzard'||f.mode==='poison'){
 const frost=f.mode==='blizzard',col=frost?'#77dbff':'#5bff6f',r=f.radius||3.8
 this.ellipse(0,0,u*r,this.v*r,col+'24',col,2)
 if(lv>=1)this.seal(0,0,u*r*.91,.77,p*1.4,tone,frost?6:8,lv>1?2:1)
 if(lv>=2){
 c.save();c.scale(1,.77);c.rotate(p*2.7)
 if(!frost){
 let R=u*1.5
 this.ellipse(0,0,R,R,'#07121cae',tone.hue,3)
 c.fillStyle=tone.hue+'bb';c.beginPath();c.arc(0,0,R,0,Math.PI);c.arc(-R*.5,0,R*.5,Math.PI,0);c.arc(R*.5,0,R*.5,Math.PI,0,true);c.fill()
 this.ellipse(-R*.5,0,R*.13,R*.13,'#06150e');this.ellipse(R*.5,0,R*.13,R*.13,tone.hue)
 }else{
 for(let n=0;n<6;n++){
 c.rotate(Math.PI/3);c.strokeStyle=tone.shine;c.lineWidth=2
 c.beginPath();c.moveTo(0,0);c.lineTo(2.5*u,0);c.moveTo(1.88*u,0);c.lineTo(2.31*u,.4*u);c.moveTo(1.88*u,0);c.lineTo(2.31*u,-.4*u);c.stroke()
 }
 }
 c.restore()
 }
 let num=22+lv*7
 for(let j=0;j<num;j++){
 let d=u*Math.sqrt(j/num)*r,x=Math.cos(j*4.51)*d,y=Math.sin(j*4.51)*d*.77,phase=(j*.18+p*2)%1
 c.save();c.translate(x,y-(frost?3*(1-phase):phase)*u)
 if(frost){
 c.rotate(.28);c.fillStyle=j%2?tone.shine:'#aaf5ff';c.beginPath();c.moveTo(0,0);c.lineTo(-u*.09,-u*.54);c.lineTo(u*.08,-u*.7);c.closePath();c.fill()
 }else this.ellipse(0,0,.16*u*phase,.16*u*phase,'#36d87150','#92ff72')
 c.restore()
 }
 }else if(f.mode==='cleave'){
 c.scale(1,.77);c.rotate(f.a);c.translate(u*p*f.reach,0);this.light(0,0,u,tone.hue)
 c.scale(f.core?1:0.77,f.core?1:.7)
 if(lv>0){
 let grad=c.createLinearGradient(-p*f.reach*u,0,0,0)
 grad.addColorStop(0,tone.edge+'00');grad.addColorStop(1,tone.hue+'a8')
 c.fillStyle=grad;c.beginPath();c.moveTo(-p*f.reach*u,0);c.lineTo(0,-u*.56);c.lineTo(0,u*.56);c.fill()
 }
 for(const [z,color] of [[1.2,tone.edge+'38'],[1.09,tone.edge+'66'],[1,tone.shine]]){c.fillStyle=color;c.beginPath();c.moveTo(0,-1.4*u*z);c.quadraticCurveTo(1.5*u*z,0,0,1.4*u*z);c.quadraticCurveTo(.8*u/z,0,0,-1.4*u*z);c.fill()}
 }else if(f.mode==='spark'){
 c.strokeStyle=tone.shine;c.lineWidth=2.3;c.beginPath();c.moveTo(f.dx*u*p,(f.dy*p-.5)*u);c.lineTo(f.dx*u*(p+.13),(f.dy*(p+.13)-.5)*u);c.stroke()
 }else if(f.mode==='meteor'){
 c.translate(u*2*(1-p),-u*6*(1-p));c.rotate(.32)
 this.light(0,0,u*1.24,'#fe4206');this.ellipse(0,-u*.53,u*.19,u*.93,'#ff6c0bba')
 this.ellipse(0,0,u*.23,u*.23,'#c1290c','#ffcc52',3)
 }else if(f.mode==='slash'){
 if(g.roads?.d.stars&&!f.peer){
  // Sweep beside the sword arm without painting a white disc over the face.
  const dir=f.side||1
  c.scale(dir,1);c.translate(u*.24,-u*.54)
  c.scale(1,.68)
  const arc=f.flip?1:-1,angle=arc*(p-.5)*2.65+(f.a||0)
  const radius=(f.ult?2.2:1.44)*u
  c.globalAlpha*=f.ult?.48:.85
  c.lineCap='round'
  for(const [size,col] of [[.16,tone.hue+'77'],[.07,tone.edge],[.028,'#fffbd7']]){
   c.beginPath();c.strokeStyle=col;c.lineWidth=Math.max(1,u*size)
   c.arc(0,0,radius,angle-arc*1.07,angle,arc<0);c.stroke()
  }
  c.restore();continue
 }
 if(f.peer)c.scale(.58,.58)
 if(f.ult)c.globalAlpha*=.74
 c.scale(f.side,f.flip?-1:1);c.translate(0,-u*.36);c.rotate(f.a-.86+1.6*p);c.globalCompositeOperation=f.ult?'source-over':'lighter'
 let r=u*(1.16+p*(1.13+lv*.1))*(f.ult?1.72:f.echo?.84:1)
 if(!f.peer){c.fillStyle=tone.edge+'50';c.beginPath();c.moveTo(0,-r*.86);c.bezierCurveTo(1.47*r,-r*.66,1.42*r,r*.71,-.7*r,r*.82);c.bezierCurveTo(.93*r,r*.44,1.16*r,-r*.46,0,-r*.86);c.fill()}
 if(lv>0)for(let j=0;j<lv*2;j++)this.flare(Math.cos(.7-j*.3)*r,Math.sin(.7-j*.3)*r,u*.098,tone.shine)
 for(let color of [tone.edge,tone.hue,tone.shine]){
 c.fillStyle=color;c.beginPath();c.moveTo(0,-r*.79);c.bezierCurveTo(1.36*r,-r*.6,1.31*r,r*.65,-.65*r,r*.75);c.bezierCurveTo(.98*r,r*.49,1.23*r,-r*.51,0,-r*.79);c.fill();c.scale(.95,1)
 }
 }else if(f.mode==='ring'){
  const radius=f.radius||2.6
  this.ellipse(0,0,u*radius*p,(f.radius?this.v*radius:1.8*u)*p,'',f.col,u*.108*(1-p))
 }
 else if(f.mode==='bolt'){
 c.beginPath();c.moveTo(0,0)
 for(let i=1;i<24;i++)c.lineTo((this.spark()-.5)*u*1.4,-i*u*.8)
 for(const [w,color] of [[24,'#bd71ff30'],[12,'#bd71ff66'],[4,'#f6ecff']]){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 }else if(f.mode==='dead')this.img(f.key,0,0,f.w*u,false,1-p)
 c.restore()
 }
 }
 map(canvas,small){
 let c=canvas.getContext('2d'),{g}=this,L=g.land,w=canvas.width,h=canvas.height
 const west=g.roads?.enabled&&!g.s.raid&&!g.expedition?49:0
 let unit=small?w/24:Math.min(w/(L.w+west+2),h/(L.h+2))
 let ox=w*.5-(small?g.hero.x:(L.w-west-1)/2)*unit,oy=h*.5-(small?g.hero.y:(L.h-1)/2)*unit
 Scenery.atlas(this,c,small,ox,oy,unit,w,h)
 if(west)RoadPaint.atlas(this,c,ox,oy,unit)
 function dot(a,r,col){
 c.beginPath();c.arc(ox+a.x*unit,oy+a.y*unit,r,0,6.29)
 c.fillStyle=col;c.fill();c.strokeStyle='#1b1210';c.lineWidth=1.4;c.stroke()
 }
 const war=g.social.war,duel=g.social.duel
 for(let m of g.mobs)if(!m.dead&&!m.player&&!m.structure)dot(m,m.elite?7:3.6,m.elite?'#ff68ef':'#ff5941')
 for(let p of g.braziers)dot(p,4.5,'#f88122')
 if(g.wild&&!g.wild.dead)dot(g.wild,9,'#ff3438')
 for(let o of g.nodes)dot(o,5.8,o.type==='goal'?'#ffdc43':'#ffab34')
 if(!war&&!duel&&!g.s.raid)dot(g.npc,6,'#7bff98')
 if(!war&&!duel&&(g.q.done||g.kingReady))dot(L.gate,7,'#f9b244')
 for(let v of g.social.list)if(!v.dead&&(!g.s.raid||v.side||war||v.invader)&&(!duel||v===duel.v))dot(v,v.side||v.invader?5.8:4.8,v.pack?.length?'#ffe974':v.side===-1?'#ff5146':v.invader||v.outpost?'#ff994d':v.side===1?'#5cf99a':'#96a6ff')
 for(const v of g.social.street?.visiblePatrol||[])if(!v.dead)dot(v,v.hunter?5.8:3.8,v.hunter?'#ff5146':'#e4b878')
 if(!war&&!duel&&!g.roamer&&g.campKing)dot(g.campKing,10,'#936e48')
 const lord=g.contest?.boss||g.roamer
 if(!war&&!duel&&lord&&!lord.dead){
  const x=ox+lord.x*unit,y=oy+lord.y*unit
  dot(lord,small?12:14,'#b92a16');c.fillStyle='#ffe89e';c.font='bold '+(small?18:20)+'px serif'
  c.textAlign='center';c.textBaseline='middle';c.fillText('王',x,y)
 }
 if(g.contest)for(let o of g.contest.drops)if(!o.claimed)dot(o,5.5,'#ffef55')
 if(g.contest)for(let v of g.contest.carriers){
  const x=ox+v.x*unit,y=oy+v.y*unit
  dot(v,small?11:15,'#fed066');c.fillStyle='#4b1b08'
  c.font='bold '+(small?16:21)+'px serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('寶',x,y)
 }
 if(war){
 if(!war.drum.claimed)dot(war.drum,9,'#57fbc9')
 if(!war.gate.dead)dot(war.gate,7,'#e19a39')
 dot(war.flag,7,'#e19a39');dot(war.throne,7,'#e19a39')
 dot(g.social.waypoint,10,'#fff299')
 }
 if(g.goTo)dot(g.goTo,6,'white')
 if(g.roads?.enabled)for(const a of [...(west?g.roads.landmarks:[]),...g.roads.exits])dot(a,5,a.shop&&g.roads.places.get(cityKey(a.x,a.y))?.dead?'#665956':'#ffdf68')
 if(west&&g.roads?.city)for(const m of g.roads.living)dot(m,3.8,m.hostile?'#ff574d':'#c7ecff')
 dot(g.hero,small?10:8,'#5dfbff')
 if(!small)this.projection={unit,ox,oy}
 }
}

const ArmorRects=[{"w":1448,"h":1086,"boxes":[[65,9,204,346],[375,24,314,307],[771,41,193,303],[1056,63,389,281],[64,365,196,334],[389,376,293,311],[771,389,189,305],[1058,410,370,288],[56,706,194,364],[371,719,306,336],[744,733,195,327],[1029,757,417,309]]},{"w":1448,"h":1086,"boxes":[[15,8,258,339],[381,24,334,311],[754,32,248,305],[1080,56,365,270],[34,362,246,347],[376,370,320,324],[747,380,258,316],[1079,415,367,281],[25,724,232,354],[379,734,316,331],[742,739,234,329],[1070,786,377,274]]},{"w":1448,"h":1086,"boxes":[[9,6,332,323],[373,14,338,313],[738,15,305,306],[1077,33,368,284],[35,357,244,340],[378,367,291,303],[732,375,263,301],[1057,406,370,263],[14,724,266,355],[374,731,303,326],[727,741,211,318],[1046,765,395,287]]},{"w":1448,"h":1086,"boxes":[[15,11,308,332],[367,22,339,319],[740,20,298,323],[1046,74,388,257],[28,356,271,326],[365,356,311,310],[752,356,244,316],[1039,400,400,267],[29,694,255,366],[357,694,331,352],[724,694,240,350],[1006,730,430,305]]},{"w":1448,"h":1086,"boxes":[[12,6,287,331],[362,18,337,312],[722,37,313,294],[1051,72,392,249],[32,350,228,330],[381,350,288,325],[745,358,254,319],[1037,401,389,274],[4,704,267,368],[367,710,304,335],[739,716,256,332],[1032,746,410,291]]},{"w":1448,"h":1086,"boxes":[[7,8,318,333],[375,17,336,307],[738,22,313,308],[1062,71,379,244],[8,357,294,336],[373,369,325,301],[722,357,278,322],[1049,396,394,262],[13,711,281,358],[359,721,320,313],[733,721,266,322],[1043,754,400,279]]},{"w":1448,"h":1086,"boxes":[[8,8,271,320],[341,29,364,293],[723,18,264,303],[1074,49,365,274],[14,338,285,342],[350,344,299,327],[724,341,252,334],[1052,367,389,302],[15,702,271,366],[345,713,342,334],[736,709,231,348],[1022,759,421,297]]},{"w":1448,"h":1086,"boxes":[[19,0,269,332],[366,11,332,303],[731,8,250,315],[1061,36,386,285],[22,345,270,339],[356,361,342,306],[724,357,299,317],[1044,378,387,289],[20,693,261,365],[346,700,338,320],[724,699,244,336],[1026,733,418,292]]},{"w":1448,"h":1086,"boxes":[[4,6,315,320],[355,10,357,309],[720,9,316,315],[1036,45,410,278],[27,334,251,344],[362,334,310,330],[742,334,249,340],[1050,365,379,301],[3,691,262,388],[320,693,351,370],[684,692,315,369],[999,725,449,340]]},{"w":1536,"h":1024,"boxes":[[44,40,424,240],[538,34,456,251],[1053,45,453,234],[41,338,430,266],[530,337,473,272],[1046,337,467,278],[35,640,442,322],[535,638,462,325],[1052,636,455,331]]},{"w":1254,"h":1254,"boxes":[[6,42,291,237],[313,45,312,204],[630,60,302,202],[941,45,298,231],[6,306,298,275],[313,306,306,236],[627,311,311,249],[940,308,312,274],[3,614,296,263],[313,615,314,216],[627,631,308,234],[940,614,304,261],[3,914,300,295],[312,915,314,222],[627,924,304,244],[940,914,311,295]]},{"w":1448,"h":1086,"boxes":[[6,3,331,335],[353,19,359,308],[728,17,250,306],[1036,44,408,280],[21,353,264,333],[329,353,326,329],[710,355,291,325],[1018,384,419,296],[6,694,276,383],[328,707,322,351],[688,709,312,352],[1000,748,443,312]]},{"w":1448,"h":1086,"boxes":[[14,14,302,321],[359,26,345,291],[744,26,301,300],[1066,67,380,256],[7,353,284,332],[353,359,350,300],[747,369,250,301],[1042,411,406,259],[11,702,264,359],[345,702,329,344],[723,705,255,344],[1043,753,404,289]]},{"w":1448,"h":1086,"boxes":[[15,13,292,314],[351,23,353,299],[726,24,318,297],[1058,64,383,258],[15,344,263,323],[352,344,313,313],[733,355,244,303],[1031,398,412,254],[6,691,257,370],[336,699,335,347],[724,709,263,336],[1027,754,415,284]]}]
