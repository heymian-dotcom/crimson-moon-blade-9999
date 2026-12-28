'use strict'
let armoryRequest=location.hash==='#arts',showcase=null
const artIcon=a=>'sk'+[3,7,11,6,13,15][a]+'.webp'
function divineHud(g){
 const b=$('awaken'),d=g.divine,p=d.active
 b.hidden=!p||!!crownFight||drill
 if(b.hidden)return
 const key=d.pieces.map(v=>v?[v.a,v.level,v.o.set,v.o.mod,v.o.power].join('.'):'-').join('/')+'-'+p.o.slot+'-'+g.s.job
 if(b.dataset.gear!==key){
  const old=b.dataset.gear
  b.dataset.gear=key
  DivineFX.warm(g)
  b.firstElementChild.style.backgroundImage='url('+artIcon(p.a)+')'
  b.style.setProperty('--rune',p.art.hue)
  b.title=p.art.name+' · '+p.art.hint
  if(old&&!menu){
   g.emit('attire',p)
   line(gearTitle(p.o)+' · '+p.art.name+' '+p.level+' 階',p.art.hue)
  }
 }
 const left=d.left
 const label=d.empowered>=0?p.boon[0]+' '+Math.ceil(d.until-g.clock):p.art.short+' '+p.level
 if(b.lastElementChild.textContent!==label)b.lastElementChild.textContent=label
 b.classList.toggle('blessed',d.empowered>=0)
 b.style.setProperty('--cd',Math.min(100,100*left/d.cooldown)+'%')
 b.dataset.left=left>0?Math.ceil(left):''
 b.classList.toggle('lit',left<=0)
}
function castDivine(){
 if(!ready||menu||crownFight||drill||SaveDesk.locked)return
 const d=G.divine
 if(!d.active||G.stun||G.wait)return
 initSound()
 if(!d.left&&!d.cast())toast('靠近敵人再施放 '+d.active.art.name,1)
 divineHud(G)
}
function armoryButton(){
 const p=G.divine.active
 return '<button class="artStrip wide" data-op="arts" style="--rune:'+(p?.art.hue||'#ffd788')+'">'+
 '<img alt="" src="'+artIcon(p?.a||0)+'"><span><b>'+(p?p.art.name+' · '+p.level+' 階':'神裝戰技 · 六式')+'</b><small>'+(p?gearTitle(p.o)+'　'+G.divine.pieces.filter(Boolean).length+' 個被動生效':'穿上任何裝備就可以出招')+'</small></span><em>試招 ›</em></button>'
}
function boonNote(v){
 return v.duration?'<small class="block boon">'+v.boon[0]+' · '+Number(v.duration.toFixed(1))+' 秒　'+v.boon[1]+'</small>':''
}
function pieceNote(o){
 if(!o)return ''
 const v=divinePiece(o,S,G.stars)
 return '<div class="pieceGift" style="--rune:'+v.tint+'">'+v.gift+' · '+v.passive+
 '<small class="block">'+v.art.name+' '+v.level+' 階　'+v.art.hint+'</small>'+boonNote(v)+'</div>'
}
function artDetails(v){
 return v.rank+' 階 · 戰力 '+v.power+' · '+divinePiece(v,S,G.stars).art.name
}
function armoryPage(pick=-1){
 const d=G.divine,chosen=d.active
 const id=pick>=0&&pick<6?pick:chosen?.a??0
 const technique=DivineArts[id],p=chosen?.a===id?chosen:d.pieces.filter(v=>v?.a===id).sort((a,b)=>b.level-a.level)[0]
 const bar=DivineArts.map((a,i)=>'<button data-op="showArt:'+i+'" style="--rune:'+a.hue+'" class="'+(i===id?'chosen':'')+'"><img src="'+artIcon(i)+'">'+a.short+'</button>').join('')
 const list=d.pieces.map((v,i)=>v?'<button class="giftRow" style="--rune:'+v.tint+'" data-op="arm:'+i+'"><img src="'+gearImg(v.o)+'.webp">'+
 '<span><b>'+gearTitle(v.o)+' · '+v.art.name+' '+v.level+'</b><small>'+v.gift+'　'+v.passive+'</small></span><em>'+(v===chosen?'主動':'綁定')+'</em></button>':'').join('')
 const preview=p?'實裝 · '+p.level+' 階':'試招 · 至尊'
 const active=p?button('arm:'+p.o.slot,p===chosen?'已綁定 · '+gearTitle(p.o):'改用 '+gearTitle(p.o)+' 施放','wide main'):'<small class="block">未穿戴呢一系裝備。野外 PK 神裝可以帶有其他系嘅戰技。</small>'
 open('神裝戰技','<div class="armory" style="--rune:'+technique.hue+'"><div class="artStage"><canvas id="artPreview" width="840" height="404"></canvas>'+
 '<span>'+preview+'</span></div><div class="artBar">'+bar+'</div><h2>'+technique.name+'　'+(p?'冷卻 '+(14-p.level*.54-d.level(5)*.35).toFixed(1)+' 秒':'')+'</h2>'+
 '<small class="block">'+technique.hint+'</small>'+boonNote(p||{duration:4.2,boon:DivineBoons[id]})+active+
 '<div class="armSub">六部位被動　·　點一件綁定主動技</div>'+list+
 '<small class="block">每件穿戴中嘅裝備都有獨立被動。綁定神裝或至尊，出招後會額外獲得短效增益。神裝同至尊達到 450 戰力、30 階或鍛造加星數合計 24，再升一階。切換共用冷卻。</small>'+
 row(button('arm:-1','自動揀最強',''),button('autoArt',S.autoArt===false?'掛機戰技 · 關':'掛機戰技 · 開',''))+
 row(button('gear','神裝寶庫',''),button('close','返回戰場','main'))+'</div>','arts')
 // Read-only preview. Unowned techniques use display pieces, never the live kit.
 const g=Object.create(G)
 g.s={...S,equipped:p?S.equipped.slice():Array.from({length:6},(_,slot)=>({job:S.job,grade:5,rank:16,power:205,slot,set:id,mod:id})),artFocus:{[S.job]:p?.o.slot||0}}
 g.stars=p?G.stars:[0,0,0,0,0,0]
 g.divine=new DivineLoadout(g);g.divine.sync()
 if(!p){g.form=5;g.outfit=1+id;g.growth={...G.growth,look:-1,classic:-1}}
 g.hero=point(0,0);g.clock=0;g.face=1;g.moving=false
 DivineFX.warm(g);lookAssets(g.costume).forEach(loadAsset)
 const canvas=$('artPreview'),view=new Painter(g,canvas.getContext('2d'),art)
 view.resize(canvas.width,canvas.height)
 view.u=75;view.v=57;view.x=242;view.y=286
 showcase={g,view,id}
}
function renderArmory(dt){
 if(!showcase)return
 const {view:p,g,id}=showcase,{c,u,v,x,y}=p
 g.clock+=dt
 const phase=g.clock%2.9,hit=phase>.61&&phase<1.52,t=(phase-.61)/.91
 const targets=[point(3.38,-.4),point(4.4,1.08),point(5.12,-1.72)]
 c.clearRect(0,0,p.w,p.h)
 for(const [i,m] of targets.entries()){
  const a=p.screen(m)
  p.shadow(a.x,a.y,u*.88)
  p.img('hero'+(i*3),a.x,a.y,u*1.7,true)
  if(hit&&t>.4&&t<.65)p.light(a.x,a.y-u*.7,u*.9,DivineArts[id].hue)
 }
 g.strike=hit&&t<.58?.21:0
 if(id===4&&phase>.65){
  for(const s of [-1,1])p.dress(x+u*s*1.35,y-43,76,g.clock,g.s.job,g.costume,g.form,3,1,false,0,.58,true)
 }
 p.dress(x,y,96,g.clock,g.s.job,g.costume,g.form,g.strike?3:0,1,!!g.s.equipped[4],0)
 if(hit){
  c.save();c.translate(x,y)
  DivineFX.burst(p,{a:id,level:g.divine.active.level,points:targets,impact:targets[0],origin:g.hero,angle:-.12},t)
  c.restore()
 }
}
function artAction(k,i){
 if(k==='arts')armoryPage()
 else if(k==='showArt')armoryPage(i)
 else if(k==='arm'){
  if(i!==-1&&!G.divine.pieces[i])return true
  S.artFocus??={}
  S.artFocus[S.job]=i
  G.divine.sync();sound('block');armoryPage()
 }else if(k==='autoArt'){S.autoArt=S.autoArt===false;armoryPage(showcase?.id)}
 else return false
 return true
}
