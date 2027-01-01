'use strict'
const $=id=>document.getElementById(id),el=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v},html=(id,v)=>$(id).innerHTML=v
const fmt=n=>Math.floor(n).toLocaleString('en-US'),key='crimson-six-v2',duration=t=>Math.floor(t/3600)+' 時 '+Math.floor(t%3600/60)+' 分'
let storeOK=true,broken=false,durable=false,owed=null
// A home-screen web app on iOS keeps its own storage, apart from Safari.
const standalone=navigator.standalone===true||!!window.matchMedia?.('(display-mode: standalone)').matches
if(!drill)SaveDesk.init(key)
function read(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{storeOK=false;return null}}
// 換版本時先把存檔原文抄一份，只留最近三份。空間不足就刪最舊一份再試一次，仍失敗就略過，不可阻止載入。
const appBuild='24.3.0'
const edition='V'+appBuild+' · 六境戰線'
if($('launchEdition'))el('launchEdition',edition)
function keepUpgradeCopy(saved){
 const head=key+'-up-',raw=localStorage.getItem(key),name=head+(saved.build||'old')
 if(!raw||localStorage.getItem(name)===raw)return
 const when=k=>{try{const s=JSON.parse(localStorage.getItem(k));return s.away?.time||s.time||0}catch{return 0}}
 const previous=Object.keys(localStorage).filter(k=>k.startsWith(head)&&k!==name).sort((a,b)=>when(a)-when(b))
 try{localStorage.setItem(name,raw)}catch(e){
  if(e.name!=='QuotaExceededError'||!previous.length)return
  const old=previous.shift(),original=localStorage.getItem(old)
  localStorage.removeItem(old)
  try{localStorage.setItem(name,raw)}catch{localStorage.setItem(old,original);return}
 }
 for(const k of previous.slice(0,-2))localStorage.removeItem(k)
}
function loadHero(){
 const saved=read(key)
 if(!saved)return {...saveBase(read('moonblade-1')||{}),build:appBuild}
 // Keep a single pre-upgrade snapshot in the original browser. A full
 // storage quota must not block loading the player's existing character.
 if(!saved.autoGrow&&saved.chosen)try{
  const copy=key+'-before-v13'
  if(!localStorage.getItem(copy))localStorage.setItem(copy,JSON.stringify(saved))
 }catch{}
 if(saved.chosen){
  if(saved.build!==appBuild)try{keepUpgradeCopy(saved)}catch{}
  readProgress(saved);saved.build=appBuild
  startJourney(saved,true)
 }
 return saved
}
const rasterCanvas=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent)
$('play').classList.toggle('raster',rasterCanvas)
let S=drill?TouchTrial.hero():loadHero(),G=new Adventure(S),art={},C=$('game').getContext('2d',{alpha:false,willReadFrequently:rasterCanvas,desynchronized:true}),P=new Painter(G,C,art)
// Keep claims separate from the restorable slot. Loading an earlier export
// must not reset today's allowances or issue the same one-off victory twice.
// World epoch and salt identify an existing hero even in pre-revision exports.
const localClaims={
 name(s){
  const b=s.worldKings
  if(!s.roadOwner)s.roadOwner=b?.epoch&&Number.isFinite(b.salt)?b.epoch+'-'+b.salt:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
  return key+'-claims-'+s.roadOwner
 },
 merge(g){
  if(drill||!g.s.chosen||!g.roads)return
  const s=g.s,d=g.roads.d,c=d.city,F=g.social.data
  const a=read(this.name(s))
  if(!a||a.version!==1)return
  d.paid={...a.paid,...d.paid};d.issued={...a.issued,...d.issued}
  d.id=Math.max(d.id,a.id||0)
  if(a.first)d.firstCrown=true
  for(const p of c.provinces)p.defeats=Math.max(p.defeats,a.provinces[p.order]||0)
  const today=huntDay(Date.now())
  if(a.day===today){
   if(d.day!==today){d.day=today;d.coins=d.rare=0}
   d.coins=Math.max(d.coins||0,a.coins||0);d.rare=Math.max(d.rare||0,a.rare||0)
  }
  if(a.siege?.day===today){
   const b=F.sieges
   if(b?.day!==today)F.sieges=a.siege
   else{
    b.first=b.first.map((v,i)=>Math.max(v,a.siege.first[i]))
    b.later=Math.max(b.later,a.siege.later)
   }
  }
  F.roster.forEach((v,i)=>{
   const p=a.spoils[i]
   if(p&&(!v.spoil||p.at>v.spoil.at||p.at===v.spoil.at&&p.n>v.spoil.n))v.spoil=p
  })
 },
 record(g){
  if(drill||!g.s.chosen||!g.roads)return
  const d=g.roads.d,F=g.social.data
  try{
   localStorage.setItem(this.name(g.s),JSON.stringify({
    version:1,id:d.id,paid:d.paid,issued:d.issued,first:!!d.firstCrown,
    provinces:d.city.provinces.map(v=>v.defeats),day:d.day,coins:d.coins,rare:d.rare,
    siege:F.sieges,spoils:F.roster.map(v=>v.spoil)
   }))
  }catch{this.unavailable=true}
 }
}
localClaims.merge(G)
let menu='',region=Math.floor(S.n/6),hardTab=false,active=true,ready=false,toastTime=0,feed=[],last=0,elapsed=0,uiWait=0,downId=null,joyId=null,keys={},moved=false
let ringRequest=location.hash==='#pk'
let tideGame=null
let trialRequest=window.location?.hash==='#trial'
let music=$('music'),ac,noise,worker=null,settling=false,sleepAt=0
let hitReel,hitMix
// One small, same-origin effects reel. Start offsets are the audible transients.
const monsterSounds={
 roar:[.093,1.78,.86],land:[2.69,1.17,.9],rush:[5.32,.61,.72],fire:[5.85,1.95,.76],
 claw:[8.21,1.19,.61],ice:[8.68,.91,.65],thunder:[10.31,2,.72],parry:[12.99,1.61,.62]
}
function monsterSound(key,element=0,strength=1){
 if(!ac||S.muted||document.hidden)return
 if(G.roads?.active){if(ac.currentTime<monsterSound.next)return;monsterSound.next=ac.currentTime+.075}
 if(!hitReel){sound(key==='rush'||key==='claw'?'dash':key==='parry'?'block':'boom');return}
 const [offset,len,volume]=monsterSounds[key]
 const at=ac.currentTime,source=ac.createBufferSource(),gain=ac.createGain()
 source.buffer=hitReel
 const rate=key==='roar'?[.77,1.16,.68,1.34,1.47,.62][element]:[1,1.11,.88,1.08,1.18,.84][element]
 source.playbackRate.value=rate
 gain.gain.setValueAtTime(.001,at)
 gain.gain.linearRampToValueAtTime(volume*strength,at+.008)
 gain.gain.setValueAtTime(volume*strength,at+len*.72/rate)
 gain.gain.linearRampToValueAtTime(.001,at+len/rate)
 source.connect(gain);gain.connect(hitMix)
 source.start(at,offset,len)
}
const lootNames=['青銅','秘銀','玄天','赤金','神裝','至尊']
function snapshot(){
 if(G.contest)saveLord(G.contest)
 if(S.chosen&&!S.roadOwner&&!drill)localClaims.name(S)
 G.checkpoint()
 const manual=G.roads?.active||G.roads?.d.city.front||G.expedition||menu==='tide'||crownFight||G.contest||G.hunting||G.social.war||G.social.duel||G.social.street?.red
 S.away=owed?{...owed}:{time:Date.now(),mode:manual?0:G.idleMode}
 return JSON.stringify(storeProgress(G.expedition?{...S,...G.expedition.home}:S))
}
function save(urgent=false){
 if(broken||drill||!S.chosen||settling||['away','working','vault'].includes(menu)||!SaveDesk.ownsTab())return
 SaveDesk.persist(snapshot(),urgent)
 if(storeOK)localClaims.record(G)
 if(!durable){durable=true;navigator.storage?.persist?.().catch(()=>{})}
}
function initSound(){
 if(S.muted||document.hidden)return
 try{
 if(!ac){
 ac=new (window.AudioContext||window.webkitAudioContext)()
 hitMix=ac.createGain();hitMix.connect(ac.destination)
 fetch('strikes.mp3').then(r=>r.arrayBuffer()).then(buf=>ac.decodeAudioData(buf)).then(buf=>{hitReel=buf}).catch(()=>{})
 noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.46),ac.sampleRate)
 const d=noise.getChannelData(0),crackle=rng(0xe781cc1);for(let j=0;j<d.length;j++)d[j]=crackle()*2-1
 if(ac.createMediaElementSource){let mix=ac.createGain();mix.gain.value=.21;ac.createMediaElementSource(music).connect(mix);mix.connect(ac.destination)}
 }
 if(hitMix)hitMix.gain.value=1
 if(ac.state!=='running')ac.resume().catch(()=>{})
 if(music.paused)music.play().catch(()=>{})
 }catch{}
}
function sound(k){
 if(!ac||S.muted||document.hidden)return
 let time=ac.currentTime
 function tone(f,to,len,volume,type='sine',delay=0){
 let a=time+delay,o=type==='noise'?ac.createBufferSource():ac.createOscillator(),gain=ac.createGain(),src=o
 if(type==='noise'){o.buffer=noise;src=ac.createBiquadFilter();src.type='bandpass';o.connect(src)}else o.type=type
 src.frequency.setValueAtTime(f,a);src.frequency.exponentialRampToValueAtTime(to,a+len)
 gain.gain.setValueAtTime(.001,a);gain.gain.linearRampToValueAtTime(volume,a+.012);gain.gain.exponentialRampToValueAtTime(.001,a+len)
 src.connect(gain);gain.connect(ac.destination);o.start(a);o.stop(a+len+.01)
 }
 if(k==='impact'||k==='crush'){
  tone(1200,90,.13,.14,'noise')
  tone(235,65,.12,.085,'triangle',.016)
  if(k==='crush')tone(82,36,.29,.31,'sine',.022)
  return
 }
 if(k==='earth'){tone(115,24,.48,.3);tone(750,45,.31,.24,'noise',.22);return}
 if(k==='hail'){tone(6000,2100,.43,.19,'noise');tone(245,45,.27,.21,'sine',.37);return}
 if(k==='spirit'){tone(215,805,.34,.12,'noise');tone(740,68,.36,.11,'triangle',.17);return}
 if(k==='loot'||k==='level'){[880,1320,1760].forEach((x,i)=>tone(x,x,.39,.04,'sine',i*.07));return}
 if(k==='cut'||k==='dash'){tone(4200,410,.21,.23,'noise');tone(188,55,.14,.15,'triangle',.04);return}
 if(k==='block'){tone(1450,1100,.42,.07);tone(2200,1560,.36,.04);return}
 tone(150,31,.43,.38);tone(3500,150,.41,.42,'noise')
}
function speaker(){
 $('play').classList.toggle('silent',!!S.muted)
}
function toggleSound(){
 S.muted=!S.muted
 if(S.muted){music.pause();if(hitMix)hitMix.gain.value=0}
 else initSound()
 speaker();save()
}
function toast(t,seconds=2){el('toast',t);toastTime=seconds}
function line(t,color='#fff1ba'){
 feed.unshift({t,color,time:5});feed.length=Math.min(3,feed.length)
}
function push(k,z){
 P.event(k,z)
 if(k.startsWith('street'))streetEvent(k,z)
 if(fieldEvent(k,z))return
 switch(k){
 case 'neighbour':loadAsset('t'+z.theme);for(const i of z.r.dec)loadAsset('a'+i);for(const key of z.sprites||[])loadAsset(key);break
 case 'scrollWorld':
 for(const a of [P.pet,...P.fx,...P.particles])if(a&&Number.isFinite(a.x)&&Number.isFinite(a.y)){
  a.x+=z.dx;a.y+=z.dy
  if(Number.isFinite(a.sx)){a.sx+=z.dx;a.sy+=z.dy}
 }
 break
 case 'cross':P.crossGround();preload();toast(z);break
 case 'awakenRoad':
 monsterSound(['rush','ice','thunder'][z],z,.9)
 sound(['earth','hail','spirit'][z]);break
 case 'roadImpact':
 if(!P.strikes.calm){P.pauseHit=(P.pauseHit||0)+z.pause;P.shake=4}
 monsterSound('land',S.job,.54);sound(z.crit?'crush':'impact')
 if(S.vibration)navigator.vibrate?.(24)
 break
 case 'star':case 'transform':case 'mantle':case 'skillUp':gearAlert(k,z);break
 case 'profession':prepareOutfit();break
 case 'improved':
 if(!G.nextReport||G.clock>=G.nextReport){
  G.nextReport=G.clock+8
  line('自動升級　'+[z.forged?'鍛造 +'+z.forged:'',z.trained?'技能 +'+z.trained:''].filter(Boolean).join('　'),'#83ffd2')
 }
 break
 case 'practice':line(G.job.skills[z]+' 升至 '+skillRank(S.practice[z])+' 級','#ffc26a');break
 case 'fireball':case 'charm':sound('cut');break
 case 'summon':case 'poison':case 'blizzard':case 'cleave':case 'firewall':sound('boom');break
 case 'news':line(z,'#98dbff');break
 case 'lordNear':toast(z.world?.active?guildTag(S,z.world.leader)+' 打緊 '+z.name+' · 點王截擊':z.name+' · 點王或出招爭奪',2.5);break
 case 'volley':sound('boom');break
 case 'siegeResult':siegeSummary(z);sound(z.won?'level':'boom');break
 case 'finishMove':monsterSound('thunder',0,.75);break
 case 'divine':monsterSound(['rush','ice','roar','fire','parry','thunder'][z.a],z.a,.76);break
 case 'edge':monsterSound(z.block?'parry':z.strong?'land':'rush',S.job,z.strong?.68:.48);break
 case 'windup':monsterSound('rush',z.job,.6);break
 case 'rivalArt':monsterSound(['land','fire','thunder'][z.job],z.job,.64);break
 case 'warCry':monsterSound('thunder',0,.62);break
 case 'ringResult':ringSummary(z);sound(z.won?'level':'boom');break
 case 'pkResult':pkSummary(z);sound(z.won?'level':'boom');break
 case 'enter':feed=[];preload();toast(G.title+(S.raid&&!G.social.war&&!G.social.duel?' · '+floorNames[G.q.step]:''));save();break
 case 'bossTell':{
  if(dist(z.m,G.hero)>8)break
  const move=z.path.action==='lane'?'橫移避撲擊':z.path.action==='shot'?'避開飛彈':'走出爪印'
  toast((z.m.wild?WildPowers:Legends)[z.m.id]+' · '+move,1.34)
  monsterSound('roar',huntElement(z.m),.55)
  break
 }
 case 'bossLaunch':
  if(dist(z.m,G.hero)<8)monsterSound(z.path.action==='swipe'||z.path.action==='lane'?'claw':'rush',huntElement(z.m),.72)
  break
 case 'bossHit':
  if(dist(z,G.hero)<7&&z.path?.action!=='swipe')monsterSound(huntElement(z.m)===1?'ice':'land',huntElement(z.m),z.hit?.78:.45)
  break
 case 'kingArrived':huntAssets(z).forEach(loadAsset);loadAsset('b'+z.id);toast('裝備達標 · 自動挑戰 '+z.name);break
 case 'progress':preload();toast(G.label);save();break
 case 'warning':toast(z+' · 避開紅圈',1.5);break
 case 'message':toast(z);break
 case 'loot':
 line((z.wear?'穿戴 ':z.stored?'拾取 ':'回收 ')+Qual[z.g.grade]+'・'+itemLabel(z.g)+(z.increase?'　神裝值 +'+z.increase:''),Colors[z.g.grade])
 if(z.wear&&z.g.slot===0)preload();if(z.wear||z.g.grade===5)sound('loot')
 break
 case 'level':line('突破至 Lv.'+z,'#82ffd8');sound(k);break
 case 'cut':case 'block':case 'lightning':case 'ultimate':case 'dash':sound(k);break
 case 'clear':if(crownFight)break;stockRoamer(G);save();if(!G.auto&&!G.roads?.active&&!G.roads?.d.walked)victory();else line('已通關 '+z+'　靈玉 +60');break
 case 'bless':blessing(z);break
 case 'interact':if(z==='npc')mission();if(z==='gate')atlas(S.raid);if(z==='king')kingGate(G.region,G.gateRank);break
 }
}
G.emit=push
const cache=new Map()
const assetURL=n=>(/^[amrntw]\d+$/.test(n)?'a/':'')+n+'.webp?v=24.3.0'
function loadAsset(n,urgent=false){
 if(cache.has(n))return cache.get(n)
 let a=new Image(),p=new Promise(resolve=>{
 a.decoding='async'
 a.onload=async()=>{
  // WebKit can otherwise defer decoding every WebP until the first swing.
  // Only expose a sheet once it is ready to draw, even after a map change.
  try{await a.decode?.()}catch{}
  if(cache.get(n)===p)art[n]=a
  resolve(true)
 }
 a.onerror=()=>{if(cache.get(n)===p)cache.delete(n);resolve(false)}
 if(urgent===true)a.fetchPriority='high'
 a.src=assetURL(n)
 })
 cache.set(n,p);return p
}
const fieldArt=m=>m.player?'hero'+m.icon:m.sprite||(m.wild?'w':m.boss?'b':'m')+m.id
function loadList(){
 stockRoamer(G)
 let skin=S.skin<0?(S.equipped[0]?.set||0)%3:S.skin
 const sheet=prefix=>Array.from({length:9},(_,i)=>prefix+i)
 const jobArts=S.job===2?sheet('beast').slice(0,6):[]
 const wildlife=G.mobs.filter(m=>!m.player&&!m.structure).map(fieldArt)
 if(!G.expedition)for(let i=0;i<3;i++)wildlife.push('m'+(63+i),'rare'+i+'wind','rare'+i+'hit','guard'+(G.region*3+i))
 return Array.from(new Set([...wildlife,'companions','imperial','streetstone','landmarks','guildhouse','townsfolk','cavalry','stride','sprint','swing',...lookAssets(),...huntAssets(G.wild),...huntAssets(G.leader),...sheet('hero'),...(G.social.war||G.social.duel?.round?sheet('fort'):[]),...jobArts,'p00','mage0','dao0','beast0',...relicSlots.map(slot=>gearImg({slot,job:S.job,set:G.region})),'a23','m5',...(G.wild?['w'+G.wild.id]:[]),'t'+G.land.theme,'p'+skin+'0','p'+skin+'1','p'+skin+'2','p'+skin+'3','n'+S.pet,'n'+G.r.guide,'n4','n5','n0','a12','a23','a25','a0','ui3',...G.r.dec.map(i=>'a'+i),...G.r.mobs.map(i=>'m'+i),...(G.leader?['b'+G.leader.id]:[]),...Array.from({length:12},(_,i)=>'r'+i),'wi7','wi12','wui7']))
}
let terrainLoad=0
// Fetch images as the player heads for a road. Generating the zone and
// assigning its inhabitants still happen at the normal simulation boundary.
const approaching=new WeakMap()
function approachArt(roads){
 if(!roads?.enabled||G.auto||!G.moving||S.raid||G.expedition||G.hero.x<0)return
 const h=G.hero
 for(const e of roads.exits){
  if(e.locked||e.side==='D'||e.n==null||roads.pendingTiles.has(e)||approaching.get(e)===terrainLoad)continue
  const dx=e.x-h.x,dy=e.y-h.y
  if(dx*dx+dy*dy>22*22)continue
  if(!G.goTo&&(e.side==='N'||e.side==='S'?dy*G.joy.y:dx*G.joy.x)<=0)continue
  approaching.set(e,terrainLoad)
  const region=Math.floor(e.n/6),r=Realms[region],i=e.n%6
  loadAsset('t'+r.terrain[i])
  if(region!==G.region){
   for(let j=0;j<6;j++)loadAsset('m'+(27+region*6+j))
   for(let j=0;j<3;j++)loadAsset('guard'+(region*3+j))
   for(const id of r.mobs)loadAsset('m'+id)
   for(const id of r.dec)loadAsset('a'+id)
  }
  loadAsset('w'+wildIndex(e.n))
  loadAsset('b'+(i===5?KingIds[region]:r.boss[i]))
 }
}
function preload(initial=false){
 DivineFX.warm(G)
 const generation=++terrainLoad
 let keys=loadList(),count=0
 const first=firstLook()
 if(G.expedition&&G.contest)keys.push(...huntAssets(G.contest.boss),'b'+G.contest.boss.id)
 if(G.roamer)keys.push('b'+G.roamer.id,...huntAssets(G.roamer))
 if(!G.social.war)keys.push(...Array.from({length:9},(_,i)=>'fort'+i),'a1','a2','a3','a4','a17','a22','crest0','crest1','crest2','crest4','crest6')
 // WebKit will otherwise release scores of decoded surfaces at once.
 // Keep the hero, current ground and closest enemies ahead of background
 // scenery. Walking to a new map retires work still in the previous queue.
 const pinned=new Set([...first,...keys])
 const queue=Array.from(pinned)
 // The map behind us has handed its population to the live world. Look
 // it up through the same path as the painter, including parked zones.
 const roads=G.roads
 for(const [e,L] of roads?.pendingTiles||[]){
  pinned.add('t'+L.theme)
  for(const m of roads.adjacent(e,L)?.mobs||[])pinned.add(fieldArt(m))
 }
 for(const name of cache.keys()){
  if(!pinned.has(name)&&/^(?:[mbwt]\d|guard|beast|arm|rare|sprint|stride|swing|hunt\d|strike\d)/.test(name)){
   delete art[name];cache.delete(name)
  }
 }
 let next=0
 const fill=async()=>{
  while(next<queue.length&&terrainLoad===generation){
   const n=queue[next++],ok=await loadAsset(n)
   if(initial)$('loaded').style.width=100*++count/queue.length+'%'
   if(!ok)setTimeout(()=>{if(terrainLoad===generation)loadAsset(n)},1650)
  }
 }
 return Promise.all(Array.from({length:initial?8:BattleDisplay.mobile?4:8},fill))
}
// A formation starts at one pixel per point. On displays where we can
// reach native resolution without exceeding 2x, allow one promotion after
// a full second of fast frames. Back off in stages, never oscillate.
class FormationBudget extends FrameBudget{
 constructor(){
  super(true)
  this.streak=0;this.detail=1
 }
 scale(w,h,limit){
  if(this.detail===1)return super.scale(w,h,limit)
  return Math.min(devicePixelRatio,this.detail,Math.sqrt(limit/(w*h)))
 }
 sample(dt){
  if(this.level!==1||devicePixelRatio<=1||devicePixelRatio>2)return super.sample(dt)
  if(this.detail===1){
   if(this.streak<0)return super.sample(dt)
   this.streak=dt>0&&dt<=.02?this.streak+dt:0
   if(this.streak<1)return super.sample(dt)
   this.streak=-1;this.detail=2
  }else{
   this.time+=Math.min(dt,.12);this.frames++
   if(this.time<1.25)return false
   const fps=this.frames/this.time
   this.frames=this.time=0
   if(fps>=28)return false
   this.detail=this.detail===2&&fps>=16&&devicePixelRatio>1.6?1.6:1
  }
  this.frames=this.time=this.slowSamples=0
  return true
 }
}
// Set the cost of a frame *before* drawing the first formation. The street
// may be disabled during a siege or an ambush, but both still need the cache.
function crowdResolution(dt){
 const formation=!!G.social.squad
 const crowd=!!(G.roads?.d.stars||formation||G.social.war||G.social.duel||G.social.street?.red)
 if(!P.budget||P.dense!==crowd||P.formation!==formation||P.fast!==BattleDisplay.fast){
  P.dense=crowd;P.formation=formation;P.fast=BattleDisplay.fast
  P.budget=formation?new FormationBudget():!crowd&&BattleDisplay.mobile?new TravelBudget():new FrameBudget(crowd,rasterCanvas&&!!G.roads?.visible)
 }else if(!P.budget.sample(dt))return
 const cached=P.budget.level>0
 if(P.busy!==cached){
  P.busy=cached;P.tileStamp=P.townStamp=null
  C.imageSmoothingEnabled=!cached||!rasterCanvas||P.detail!==1
  $('play').classList.toggle('roadBusy',cached)
 }
 fit()
}
function fit(){
 let {clientWidth:w,clientHeight:h}=$('play')
 if(!w||!h)return
 const scale=(P.budget||new FrameBudget()).scale(w,h,3100000)
 const canvas=$('game'),width=Math.round(w*scale),height=Math.round(h*scale)
 // High-density actor tiles share logical bounds with the 1x version.
 // Keep the full street cache and the current camera on a quality change.
 const density=scale>=1.48?1.5:1
 if(P.density!==density){P.density=density;P.armyArt=null;P.actorKey=null}
 P.detail=scale
 // A visual-only zoom must not reset the world or reframe a boss fight.
 if(P.w===w&&P.h===h&&canvas.width===width&&canvas.height===height)return
 canvas.width=width;canvas.height=height;C.setTransform(scale,0,0,scale,0,0)
 C.imageSmoothingEnabled=!P.busy||!rasterCanvas||scale!==1
 if(P.w!==w||P.h!==h){
  P.resize(w,h)
  crownPainter?.layout(w,h)
 }
}
function hud(dt){
 const R=G.roads,street=R?.visible&&!G.contest
 approachArt(R)
 const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text}
 $('play').classList.toggle('streetFight',!!(street&&R.active))
 if(!street){el('area',G.title);el('streetStats','')}
 el('level','Lv.'+S.level);el('power','戰力 '+fmt(G.rating))
 el('health',fmt(G.hp)+' / '+fmt(G.max)+(street&&R.d.wound&&R.d.stars?' · 傷':''))
 $('hp').style.width=(G.hp/G.max*100)+'%';$('rage').style.width=G.rage+'%'
 $('xp').firstElementChild.style.width=Math.min(100,100*S.xp/cost(S.level))+'%'
 battleBar();gearHud(dt)
 let w=G.social.war,u=G.social.duel
 let count=waitingKings(S).length
 $('kingDoor').hidden=true;$('kingCount').hidden=!count
 $('fieldDoor').hidden=!R?.siege||!!(w||u||G.contest)
 $('dailyDoor').hidden=!!(w||u||G.contest)||!(R?.siege||R?.d.stars===6||R?.d.crowned&&R.d.city.front)
 if(!G.contest&&!R?.siege&&R?.d.stars!==6&&!R?.d.city.front)el('dailyNotice','今日三王 '+firstHunts(S,huntDay(Date.now())).length+'/3')
 el('kingCount',count)
 el('kingDoorTitle',count?'迎戰尾王':'六王試煉')
 if(!street)el('chapter',w?(w.defend?'守城':'攻城')+' · '+(w.large?'20 對 24':guildTag(S,G.social.clan))+' · '+battleTime(w.seconds):u?(u.round?'擂台 '+u.round+'/6':'野外 PK')+' · '+battleTime(u.seconds):(S.raid?(S.hard?'噩夢':'副本')+' · 第 '+(G.q.step+1)+' 層':'主線 · '+G.r.name))
 if(!street){el('task',G.hunting?'追擊 '+G.wild.name:G.label);el('subtitle',G.hunting||G.target?.wild&&!G.target.dead?bossShare():G.extra)}
 let selected=G.target
 if(!selected||selected.dead||dist(G.hero,selected)>8||w&&selected.structure)selected=null
 $('focus').hidden=!selected
 $('play').classList.toggle('againstLeader',!!selected?.boss)
 if(selected){
 const shield=selected.boss&&!(selected.wild?G.sweepWild:G.sweepBoss)
 const windowLeft=G.manualUntil-G.clock
 el('target',selected.name+(shield?(windowLeft>0?' · 破盾 '+Math.ceil(windowLeft)+'s':' · 撳技能破盾'):G.combo>1?'　'+G.combo+' 連擊':''));$('enemy').style.width=100*selected.life/selected.max+'%';el('percent',fmt(selected.life))
 }
 let a=G.auto
 const haul=a&&!w&&!u&&!G.contest&&!R?.active?G.growth:null
 setText($('autoGrabs'),haul?'保底 '+(haul.idleDry||0)+'/'+idleGuarantee+' · 神 '+(haul.idleDivine||0)+' · 尊 '+(haul.idleSupreme||0):'')
 $('auto').hidden=!!u?.round
 $('auto').classList.toggle('on',!!a)
 if(!street||!R.active)setText($('auto').lastElementChild,w||u?a?'自動中・停':w?(w.defend?'自動守城':'自動攻城'):'自動對戰':a&&(G.waitForGear||G.waitingBoss)?'刷裝中・停':a===2?'刷怪中・停':a?'掛機中・停':'自動掛機')
 skillHUD(G)
 fieldHud(dt);if(!(street&&R.active))redHud();divineHud(G)
 if(toastTime>0&&(toastTime-=dt)<=0)el('toast','')
 // Low-grade and offline drops can fill the bag without a loot event.
 if(!S.bagHint&&S.bag.length>=40&&ready&&!menu&&toastTime<=0){S.bagHint=true;toast('行囊已滿 · 掛機神裝同至尊會入寶庫',6)}
 feed=feed.filter(f=>(f.time-=dt)>0)
 let markup=feed.map(f=>'<div style="color:'+f.color+'">'+f.t+'</div>').join('')
 if($('feed').dataset.feed!==markup){$('feed').dataset.feed=markup;html('feed',markup)}
 if(!P.busy||!P.mapAt||Math.abs(G.clock-P.mapAt)>.27){P.map($('radar'),true);P.mapAt=G.clock}
 if(street){
  const d=R.d,m=R.closestEnemy
  el('area',R.place())
  const hit=R.summary?.until>G.clock?R.summary:null
  const streak=d.chain?d.chain+'連斬 '+Math.ceil(d.chainLeft)+'s · ':''
  const line=d.stars?streak+(hit?hit.hits+'擊 '+fmt(hit.damage):'守軍 '+R.army.length):R.city?R.countLine:''
  el('streetStats',line)
  el('chapter',d.stars?'★'.repeat(d.stars)+'☆'.repeat(7-d.stars)+' '+d.why:R.place())
  el('task',d.stars?Pursuit.names[d.stars]+' · '+d.total+' 斬  最佳 '+d.best:'← 市集 · 長按人物拔刀')
  el('subtitle',d.stars?(m?'→↘↓↙←↖↑↗'[(Math.round(aimAngle(G.hero,m)*4/Math.PI)+8)%8]:'')+' 圍 '+(R.close||0)+' · 脫逃 '+Math.min(100,Math.floor(d.unseen*12.5))+'%':'長按開紅有跌裝風險')
  if(!d.stars){
   el('chapter',R.identity+' · '+R.place())
   if(R.service)el('task','點 '+R.service.name+' 交談')
  }
  if(!d.stars&&R.empty&&R.city){
   el('task',d.city.cleared?'全城肅清 · 無人再來':'空城 · 城民已盡')
   el('subtitle',R.king.dead?'皇帝已死 · 店舖停業':'店舖停業 · 皇宮仍有守衛')
  }
  const verb=R.serviceName()
  if(verb&&(R.city||d.crowned)&&!d.cuffs&&(!d.stars||!d.red))el('subtitle','撳呢度 / H · '+verb+(verb.includes('⚔')?' 會開紅跌裝':''))
  if(d.cuffs){
   el('task',d.escort===2?'大牢 · 按突破門':'押解 · 按突掙脫')
   el('subtitle','刑滿 '+Math.ceil(d.cuffs)+' 秒')
  }
  if(R.goal()&&!(R.city&&d.city.cleared&&!d.stars&&!R.theatres.length))el('task',R.goal()+' · '+d.total+'斬')
  if(d.crowned&&d.city.front&&!R.siege){
   const f=R.front||d.city.front
   el('dailyNotice',f.column.length?['圍攻','斬將','結盾'][f.order]:'分兵')
   setText($('dailyDoor').querySelector('span').firstChild,'軍令')
   if(!verb)el('subtitle',d.city.provinces.map((p,i)=>d.city.fronts[i]?.remaining??(d.city.regions.includes(i)?'旗':'–')).join(' · '))
  }
  if(d.stars===6&&!R.siege){
   el('dailyNotice',d.rallied?'援兵已到':'同會來援')
   setText($('dailyDoor').querySelector('span').firstChild,'呼援')
  }
  if(R.siege){
   el('dailyNotice',R.siege.called?['推進','集火','護主'][R.siege.order]:'召援 19 人')
   setText($('dailyDoor').querySelector('span').firstChild,'指揮')
   setText($('fieldDoor').querySelector('span').firstChild,'投石車')
   el('fieldNotice',R.siege.cannon>0?Math.ceil(R.siege.cannon)+'s':'齊射')
  }
  if(R.active){
   $('redDoor').hidden=false;el('redLabel',d.red?'收刀':'拔刀')
   setText($('auto').lastElementChild,'投降')
  }
 }
 if(!R?.siege&&R?.d.stars!==6&&!R?.d.city.front){
  setText($('dailyDoor').querySelector('span').firstChild,'異境獵場')
  setText($('fieldDoor').querySelector('span').firstChild,'野外爭王')
 }
 setText($('ult').querySelector('span'),R?.d.red?'無雙':G.job.skills[3])
}
function skillHUD(g){
 let span=g.job.cd
 for(let b of document.querySelectorAll('[data-s]')){
 let i=+b.dataset.s,v=g.cds[i]
 b.style.setProperty('--cd',i===3?100-g.rage+'%':i===0?'0%':Math.min(100,100*v/span[i])+'%')
 // Fractional rage is part of the save. Avoid long decimals on the phone,
 // and never imply that an ultimate is ready before the meter fills.
 let left=i===3&&g.rage<100?Math.floor(g.rage)+'%':v>0&&i!==0?Math.ceil(v):''
 if(b.dataset.left!==String(left))b.dataset.left=left
 }
 $('ult').classList.toggle('ready',g.rage>=100)
 const counter=!g.auto&&!g.contest&&g.counterUntil>g.clock
 const combo=!g.auto&&g.chainUntil>g.clock?g.chain:0
 $('hit').dataset.edge=counter?'反擊':combo===2?'重擊':combo?'◆ ◇ ◇':''
 $('hit').classList.toggle('primed',counter||combo===2)
}
let buffered=null
const orderTouches=new Map(),orderClicks=new WeakSet()
function resetInputs(){
 orderTouches.clear()
 if(heldPerson){clearTimeout(heldPerson.timer);heldPerson=null}
 if(drill)TouchTrial.stick(false)
 buffered=null
 if(crownFight){crownFight.g.press=false;crownFight.g.joy=point(0,0);crownPainter.aimAt=null}
 $('hit').classList.remove('charging');chargeDrag=dragCast=null;P.aimAt=null;G.press=false;
 for(const b of document.querySelectorAll('.skill.pressed'))b.classList.remove('pressed')
 G.joy=point(0,0);G.press=false;G.sweepAngle=null;chargeDrag=null;joyId=downId=null;keys={};$('knob').style.transform='none'
}
function open(title,body,id='info',canClose=true){
 if(FrameMeter.active)FrameMeter.reset()
 if(!$('sealHud').hidden)sealHud(null)
 Hall.mount(id,canClose)
 if(id!=='arts')showcase=null
 if(id!=='fitting')stage=null
 $('shade').classList.toggle('royal',id.startsWith('king'))
 $('shade').classList.toggle('vault',id==='vault')
 $('shade').classList.toggle('journal',id==='codex'||id==='bestiary')
 $('shade').classList.toggle('outlands',['daily','huntInfo','relicInfo','huntLoading','huntResult','huntRules','claimRelic'].includes(id))
 $('shade').classList.toggle('fitting',id==='fitting')
 $('shade').classList.toggle('choose',false);menu=id;resetInputs();$('shade').hidden=false
 html('panel',(canClose?'<button class="close" aria-label="關閉" data-op="close">×</button>':'')+'<h1>'+title+'</h1>'+body+(!storeOK?'<p>暫時無法寫入本機存檔，請勿關閉網頁。</p>':''))
 $('panel').scrollTop=0;save()
}
function close(){
 Hall.exit()
 if(menu==='vault')SaveDesk.dismiss()
 if(!S.chosen){classScreen();return}
 showcase=null;stage=null;$('shade').classList.remove('outlands','journal','vault');$('shade').classList.toggle('fitting',false);$('shade').classList.toggle('royal',false)
 $('shade').classList.toggle('choose',false);menu='';$('shade').hidden=true;last=performance.now();hud(0)
 if(owed)resume();else save()
}
const button=(op,name,cl='wide')=>'<button data-op="'+op+'" class="'+cl+'">'+name+'</button>'
const main=(op,name)=>button(op,name,'wide main')
const row=(...b)=>'<div class="row">'+b.join('')+'</div>'
const entry=(op,image,title,sub,tag,disabled=false)=>'<button class="entry wide" data-op="'+op+'" '+(disabled?'disabled':'')+'><img alt="" src="'+image+'.webp"><span>'+title+'<small class="block">'+sub+'</small></span><em>'+tag+'</em></button>'
let choosing=0,dragCast=null,chargeDrag=null
function classScreen(id=S.job,skill=id?2:0){
 Hall.exit()
 showcase=null;stage=null;$('shade').classList.remove('outlands','journal','vault');$('shade').classList.toggle('fitting',false)
 choosing=id
 let cls=Jobs[id]
 menu='classes';resetInputs();$('shade').hidden=false;$('shade').classList.toggle('choose',true)
 html('panel',(S.chosen?'<button class="close" data-op="close" aria-label="關閉">×</button>':'')+
 (!S.chosen&&standalone?'<button class="main" data-op="vault">由 Safari 搬進度過來<small class="block">主畫面版同 Safari 分開儲存，用讀檔碼就可以接返</small></button>':'')+'<div class="brand">赤月斬魂<span class="edition">'+edition+'</span></div><h1 class="chooseTitle">選擇職業</h1><div id="roleCards">'+Jobs.map((j,i)=>
 '<button class="role" aria-pressed="'+(id===i)+'" data-op="select:'+i+'" style="--tint:'+j.tint+'"><div class="art" style="background-image:url(small/class'+i+'.webp)"></div><strong>'+j.name+'<small>'+j.tag+'</small></strong></button>').join('')+'</div>'+
 '<div class="kit">'+cls.icons.map((n,i)=>'<button aria-pressed="'+(skill===i)+'" data-op="previewSkill:'+i+'"><img src="sk'+n+'.webp">'+cls.skills[i]+'</button>').join('')+'</div>'+
 '<p id="skillDesc">'+cls.desc[skill]+'</p><button id="enterRole" class="main" data-op="enterRole">'+(S.chosen&&id===S.job?'繼續冒險':'選用'+cls.name)+'</button>'+(S.chosen?'<small class="shared">等級、地圖共用　·　裝備各自保存　·　隨時轉職</small>':standalone?'':'<button class="shared resumeGame" data-op="vault">已有角色？讀取存檔</button>'))
}
function jobHUD(){
 let j=G.job
 gearHud(0);$('portrait').dataset.role=S.job;$('auto').firstElementChild.textContent=j.name[0]
 for(let b of document.querySelectorAll('[data-s]')){
 let i=Number(b.dataset.s)
 b.firstElementChild.style.backgroundImage='url(sk'+j.icons[i]+'.webp)'
 b.lastElementChild.textContent=j.skills[i]
 b.title=j.desc[i]
 }
}
// 入場第一眼要見到的圖：主角外觀、地磚、最近三隻怪。選角畫面一出現就在背後先載。
function firstLook(){
 const near=G.mobs.filter(m=>!m.dead).sort((a,b)=>dist(a,G.hero)-dist(b,G.hero)).slice(0,3).map(fieldArt)
 return [...new Set(['form'+atlasFor(G.costume),'t'+G.land.theme,...near])]
}
let entering=false
async function chooseRole(){
 if(entering)return
 entering=true
 let keep=G.auto,done=0
 G.changeJob(choosing)
 G.auto=keep;jobHUD()
 const first=firstLook(),show=()=>{const b=$('enterRole');if(entering&&b&&done<first.length)b.textContent='載入角色 '+Math.round(100*done/first.length)+'%'}
 show()
 await Promise.race([Promise.all(first.map(k=>loadAsset(k,true).then(()=>{done++;show()}))),new Promise(r=>setTimeout(r,8000))])
 entering=false
 preload();setTimeout(loadPoses,1200);prepareOutfit();feed=[];P.fx=[];close()
 toast(['點怪一刀秒殺 · 總覽內可轉職','按住火牆拖放指定位置','撳「神獸」召喚 · 再施放可狂暴'][S.job],3)
}
function skills(){
 let j=G.job
 open(j.name+'技能',growthLink()+main('fitting','試穿・試招')+'<small class="block">點技能切換掛機施放。熟練度最高五級，神裝同熟練度會令招式進化。</small>'+j.skills.map((n,i)=>{
 let rank=skillRank(S.practice[i]),next=[20,100,400,1200][rank-1]
 return '<button class="entry wide skillrow" data-op="cast:'+i+'"><img src="sk'+j.icons[i]+'.webp"><span>'+n+' · '+rank+' 級 · <b style="color:'+G.palette.hue+'">'+QiNames[G.artLevel(i)]+'</b><small class="block good">'+skillEffect(G,i)+'</small><small class="block">研習 '+S.studies[S.job][i]+' 點 · 效果 +'+boostText(S.studies[S.job][i])+'</small><small class="block">'+j.desc[i]+'</small><small>'+(i===3?'怒氣滿施放':j.cd[i]+' 秒冷卻')+'　'+(next?S.practice[i]+' / '+next:'已滿級')+'</small></span><em class="'+(S.autoSkills[i]?'enabled':'')+'">'+(i===0?'常開':S.autoSkills[i]?'自動':'手動')+'</em></button>'
 }).join('')+row(button('classes','轉職',''),button('modes','掛機設定','main'))+button('close','返回戰場'),'skills')
}

function levelHint(){
 if(G.xpRate===1)return ''
 return '<p class="good">超凡經驗加成中 · '+(100*S.xp/cost(S.level)).toFixed(1)+'%<br>再打約 '+fmt(G.killsToLevel)+' 隻本區普通怪升到 Lv.'+(S.level+1)+'<br>手動、掛機、離線同樣有效</p>'
}
function info(){
 let w=Object.values(S.quests).filter(q=>q.wins).length
 open(G.job.name+' · Lv.'+S.level,'<div class="flex"><img src="class'+S.job+'.webp"><div><h2>戰力 '+fmt(G.rating)+'</h2><small>最高氣血 '+fmt(G.max)+'<br>'+G.job.stat+'倍率 ×'+G.atk.toFixed(2)+'<br>經驗 '+S.xp+' / '+cost(S.level)+'</small></div></div>'+levelHint()+row(button('classes','切換職業','main'),button('skills','技能設定',''))+'<hr><h2>征戰 '+duration(S.seconds)+'</h2><p>斬妖 '+fmt(S.k)+' 隻　首領 '+S.boss+' 隻<br>獲得裝備 '+fmt(S.drops)+' 件　通關 '+w+' 區<br>金幣 '+fmt(S.gold)+'　靈玉 '+fmt(S.jade)+'</p>'+(S.legacy?'<small>承接舊傳 '+S.legacy+' 勝，開局已帶入舊傳金幣、靈玉及勝場加成。</small>':'')+main('gear',suitTitle(G)+' · 查看神裝')+button('fitting','試穿・試招')+button('relics','六境神器')+button('bounty','野外懸賞')+button('settings','操作與設定'))
}
function settings(){
 open('赤月斬魂','<div class="edition">'+edition+'</div><small class="block">向左入城，或撳小地圖揀「步行到赤沙市集」。<br>Lv.40 起長按敵人開紅，七星後北上攻宮。</small>'+journeyButton()+button('vibrate','震動 · '+(S.vibration?'開':'關'))+button('cinema','處決特寫 · '+(S.hideCinema?'關':S.noCinema?'短':'開'))+button('fastDisplay',BattleDisplay.label())+button('showRate',FrameMeter.label())+button('calmRoad','減震 · '+(P.strikes.calm?'開':'關'))+button('flashRoad','減閃 · '+(S.lowFlash?'開':'關'))+main('vault','跨裝置存檔 · 上傳及讀檔')+'<a class="wide" href="?v=24.3.0&drill=1&job='+S.job+'">試刀場 · 60 秒雙手操作練習</a>'+row(button('classes','切換職業','main'),button('skills','技能設定',''))+'<p>拖左下搖桿自由行，或者點地、點小地圖揀路。點怪會追住打，按住主攻掣可以連續出招。行近寶箱自動開箱，掉落裝備自動執取。</p><p>見到首領撲埋嚟可以用「'+G.job.skills[4]+'」閃開。怒氣滿咗就用「'+G.job.skills[3]+'」。撳右上「總覽」再揀「角色」可轉職。</p><small>電腦可用 WASD 或方向鍵移動，空白鍵普攻，Q、E、R、Shift 放技，F 掛機。</small><hr>'+button('kings','六王試煉 · 手動決戰')+button('guild','行會、攻城同野外 PK')+button('sound',S.muted?'開啟聲音':'靜音')+button('modes','掛機設定')+button('info','角色與遊玩紀錄')+button('bounty','野外懸賞')+button('relics','六境神器')+'<a class="wide" href="arena.html">舊傳 · 九境首領戰</a><p>新舊模式分開存檔。主遊戲會自動儲存喺本機。換機前請上傳雲端同保存讀檔碼，或者匯出備份。</p>'+main('close','繼續遊戲'),'settings')
}
function modes(){
 open('自動掛機',button('hall:2','神裝保底 · '+(G.growth.idleDry||0)+' / '+idleGuarantee+' 斬')+growthLink()+'<p>自動尋路、追擊、放技、拾取、回血同復活。推搖桿、點地或者再撳掛機就可以接管。</p>'+button('skills',G.job.name+' · 自動技能設定')+button('bossKit','查看打王裝備要求')+entry('mode:1','ui1','自動推圖','野外尾王要先親手突破一次。未突破或裝備未達標，會繼續推其他關或刷怪。',S.mode!==2?'已選':'選用')+entry('mode:2','i0','留圖刷怪','留喺呢張地圖，循環清怪執裝。',S.mode===2?'已選':'選用')+'<hr><small>開住掛機離開，首 8 小時全數計，之後 4 小時按四成計。返嚟先模擬戰鬥，鎖屏期間唔會持續執行。</small>'+main('autoStart','開始掛機')+button('autoStop','停止掛機'),'modes')
}
function toggleAuto(force){
 if(G.roads?.active)return toast('脫離通緝先可以掛機')
 if(G.social.street.red){toast('收刀後先可以掛機');return}
 if(G.social.duel?.round){toast('連斬擂台要親手出招');return}
 if(G.contest&&!G.auto&&force!==0&&!G.contest.canAuto){
  G.contest.log(G.expedition?'異境王要親手破印 · 禁止掛機':G.contest.pk?'開 PK 要親自出手':'裝備未達標 · 點戰況睇門檻')
  return
 }
 if(!G.auto&&force!==0&&G.vaultFull)return toast('保管空間已滿 · 請去神裝寶庫整理散件')
 if(force===0||G.auto&&force!==1){G.cancel();toast('已停止掛機')}
 else{
 G.cancel();G.auto=G.social.war||G.social.duel?1:S.mode===2?2:1
 toast(G.social.war||G.social.duel?'自動戰鬥 · 推搖桿接管':G.auto===2?'留圖刷怪 · 推搖桿接管':'自動推圖 · 推搖桿接管')
 }
 close()
}
function mission(){
 if(G.kingReady&&!G.social.war&&!G.social.duel){kingGate(G.region,G.gateRank);return}
 if(G.type===8&&!G.q.done&&!G.social.war&&!G.social.duel){bossKitPage();return}
 let q=G.q
 open(G.title,'<div class="flex"><img src="a/n'+G.r.guide+'.webp"><p>'+G.r.npc+'<br>「'+(q.done?ending():S.raid?loreAt(S.n,true):G.r.tale)+'」</p></div><hr><h2>'+G.extra+'</h2><p>'+G.label+'<br>'+(['擊倒附近怪物，營外亦會再生。','去火盆附近引出伏兵，清除每一隊。','走近金色標記，收集失落寶匣。','靠近村民再擊退困住佢哋嘅守衛。','帶鏢師行到金色標記，再擊退伏兵。','去到靈碑，擊退一波又一波來敵。','接近魔石，斬殺守護妖獸。','小地圖紫點標出精英位置。','前往東北角決戰，留意首領起手同爪印。','可以繼續刷怪，或者轉去另一區。'][G.type])+'</p>'+(q.done?main('next','前往下一區'):main('guide','尋路至任務目標'))+(S.raid?'<hr><h2>'+G.effect.title+'</h2><p>'+G.effect.desc+'</p>'+button('relics','六境神器'):button('bounty','野外懸賞 · '+WildNames[G.wildId]))+button('modes','掛機設定')+row(button('atlas','野外世界',''),button('raids','副本','')),'mission')
}
function atlas(d=false){
 const r=Realms[region],h=d&&hardTab
 let tabs='<div class="grid">'+Realms.map((rr,i)=>button('region:'+i,d?rr.pack:rr.name,region===i?'selected':'')).join('')+'</div>'
 let list=Array.from({length:6},(_,i)=>{
 let n=region*6+i,live=G.open(n,d,h),q=G.quest(n,d,h)
 let line=live?(awaitsKing(n,d,h,q)?'尾王 · 待決戰':q.done?'已通關 '+q.wins+' 次':(d?'第 '+(q.step+1)+' / 9 層':'主線 '+(q.step+1)+' / 7')):(h?'先過普通難度':d?'打通上一副本或同區野外':'打通上一個地區')
 return entry('preview:'+n,'b'+(i===5?KingIds[region]:d?(n+region+8)%9:r.boss[i]),areaName(n,d),line+' · '+tier(n,d,h)+' 階',!live?'未開':S.n===n&&S.raid===d&&S.hard===h?'身處此地':'進入',!live)
 }).join('')
 open(d?'六大副本篇章':'六境世界',tabs+(d?row(button('normal','普通',h?'':'selected'),button('hard','噩夢',h?'selected':'')):'')+(d?'<p>'+Frontiers[region].title+' · '+Frontiers[region].desc+'</p>'+button('relics','神器 · '+Frontiers[region].name):row(button('fieldGo:'+region,'爭王 · '+kingTitle(region),'main'),button('bounty','越境懸賞','')))+'<small>'+(d?'每個副本九層，過關解鎖噩夢。每章尾王可以親手挑戰，裝備達標亦可以自動過關。':'每區首張地圖即刻可以去，完成主線解鎖下一張。轉區會保留任務進度。')+'</small>'+(d?button('kings',waitingKings(S).length?'尾王 · '+waitingKings(S).length+' 場待戰':'六王試煉 · 即時挑戰'):'')+list+button(d?'atlas':'raids',d?'返回野外世界':'探索副本'),'atlas'+(d?'D':'F'))
}
let pending
function preview(n){
 let d=menu==='atlasD',h=d&&hardTab,r=Realms[Math.floor(n/6)]
 pending={n,d,h}
 const q=G.quest(n,d,h)
 open(areaName(n,d),'<h2>'+(d?r.pack+' · '+(h?'噩夢':'普通'):r.name)+'</h2><p>'+loreAt(n,d)+'</p><p>'+ (d?'九層試煉 · 每層可以揀一項祝福，過關進度會保留。':r.tale)+'</p><hr><small>掉落 '+G.job.names[Math.floor(n/6)]+' 套裝 · '+tier(n,d,h)+' 階<br>轉區會重設怪物位置，裝備同任務進度會保留。</small>'+loadoutCheck(bossNeed(n,d,h),sealedGate(S,{n,d}))+(awaitsKing(n,d,h,q)?main('kingGate:'+Math.floor(n/6)+':'+throneRank(d,h),'決戰 · '+kingTitle(Math.floor(n/6))):'')+(!d?button('fieldMap:'+n,'爭王 · '+lordSummary(lordAt(G,n))):'')+main('travel',d?'進入副本':'傳送到此地')+(q.wins?button('repeat','重新挑戰 · 由第一階段開始'):'')+button('back','返回地圖'),'preview')
}
function travel(replay=false){
 let {n,d,h}=pending
 G.cancel()
 if(replay){let prev=G.quest(n,d,h);S.quests[qKey(n,d,h)]={...newQuest(),wins:prev.wins}}
 if(G.open(n,d,h))G.enter(n,d,h)
 close()
}
function showAreaMap(info,actions,onPoint){
 open(G.roads?.city?'赤沙城 · '+G.roads.place():G.title,'<small>'+info+'</small><canvas id="fullMap" width="680" height="600" class="mapImage"></canvas>'+actions,'mini')
 P.map($('fullMap'),false)
 $('fullMap').onclick=e=>{
 let b=e.currentTarget.getBoundingClientRect(),p=P.projection
 let at=point(((e.clientX-b.left)*680/b.width-p.ox)/p.unit,((e.clientY-b.top)*600/b.height-p.oy)/p.unit)
 onPoint(at)
 }
}
function walkSteps(){
 const r=G.roads
 return r?.enabled?[...r.exits,...(!S.raid&&!G.expedition?r.landmarks:[])]:[]
}
function marketGuide(steps){
 const i=steps.findIndex(e=>e.name==='赤沙市集')
 if(i<0||G.contest||G.roads.active||G.roads.city&&G.roads.empty)return ''
 const tip=S.level<40?'可以先入城。開紅要 Lv.40，戰敗有機會跌裝。':'長按半秒開紅，戰敗有機會跌裝。赤沙城民死後唔會重生，店主身亡會永久停業。'
 return '<section class="streetGuide"><strong class="edition">'+edition+'</strong><small>'+tip+'</small>'+main('walk:'+i,'步行到赤沙市集')+'</section>'
}
function townList(){
 const R=G.roads
 if(G.contest||!R?.enabled||S.raid||G.expedition||!R.city&&!R.d.city.deserted&&!Object.keys(R.roll.fallen).length)return ''
 const people=R.living.slice().sort((a,b)=>dist(a,G.hero)-dist(b,G.hero))
 const status=R.d.city.cleared?'全城肅清':R.empty?'城民已盡':'點名步行尋人'
 return '<section class="residents"><h2>赤沙 · '+R.countLine+'</h2><small>'+status+'。城民死亡永久生效，店主死後停業。'+
  (R.empty?'':'長按開紅，再點人物或滑動普攻斬向佢。')+'</small><div>'+people.map(v=>
   button('resident:'+Number(v.uid),String(v.name).replace(/[<>&]/g,'')+' · '+Math.ceil(dist(G.hero,v))+'格','')).join('')+'</div></section>'
}
function mini(){
 const w=G.social.war,u=G.social.duel,m=G.roamer
 const info=w?'金色大點係當前目標，綠色係友軍，紅色係敵軍。':u?'紅色係對手，淺藍係你。':(m?'點「王」字步行搵王，行到再點佢開戰。':'')+'淺藍係你，綠色係隊友，藍紫係其他冒險者，紅色係怪，紫紅係精英，金色係任務。'
 const steps=walkSteps(),market=marketGuide(steps)
 const actions=u?.round?main('guild','擂台戰況'):w||u?row(button('autoStart','自動戰鬥','main'),button('guild','戰況','')):
  (m?row(button('fieldWalk','步行搵王','main'),button('fieldGo:'+G.region,'傳送爭王','')):'')+
  row(button('guide','任務尋路',''),button('atlas','世界地圖',''))+row(button('crew','組隊',''),button('modes','掛機設定',''))
 showAreaMap('點地圖行過去。'+info,market+townList()+actions+'<h2>路標 · 步行導航</h2>'+steps.map((e,i)=>market&&e.name==='赤沙市集'?'':button('walk:'+i,e.name+(e.locked?' · 未解鎖':e.shop&&G.roads.places.get(cityKey(e.x,e.y))?.dead?' · 停業':''))).join(''),at=>{
  if(m&&!w&&!u&&dist(m,at)<2.2){fieldAction('fieldWalk');return}
  G.tap(at);close();toast('正在前往指定位置')
 })
}
function ending(){return S.n%6===5?G.r.end:Threads[G.region][S.n%6]}
function relics(){
 let rows=Frontiers.map((f,i)=>{
 let wins=Realms[i].raids.filter((_,j)=>G.quest(i*6+j,true,false).wins).length
 return entry('relic:'+i,f.relic,f.name+' · '+wins+'/6',f.power,wins?S.relic===i?'裝備中':'裝備':'未解鎖',!wins)
 })
 open('六境神器','<small>每篇完成任意一個普通副本即可獲得神器。一次可佩戴一件，集齊六件可自由切換。</small>'+rows.join('')+button('raids','前往副本'),'relics')
}
function bounty(){
 let names=Object.keys(S.wild).length
 let current=G.wild
 let at=G.expedition?'異境內無越境首領，沿北面回程路口返回野外。':S.raid||!current?'副本內無越境首領，請先返回野外。':current.dead?'重生倒數 '+Math.ceil(current.dead)+' 秒':'出沒於 '+G.title+' 東南方'
 open('野外懸賞','<small>每張野外地圖都有一隻越境首領。你同隊友合計傷害最高，先可以攞六件神裝。戰勝種類 '+names+' / 9。</small>'+(current&&!S.raid&&!G.expedition?loadoutCheck(G.wildRule)+entry('hunt','a/w'+G.wildId,WildNames[G.wildId],at,current.dead?'重生中':G.sweepWild?'自動追擊':'親自追擊',!!current.dead):'<p>'+at+'</p>')+'<hr><div class="grid">'+WildNames.map((n,i)=>{
 let zone=Array.from({length:36},(_,j)=>j).find(j=>(j*5+Math.floor(j/6))%9===i&&G.open(j,false,false))
 let any=Array.from({length:36},(_,j)=>j).find(j=>(j*5+Math.floor(j/6))%9===i)
 return button('locate:'+i,'<img src="a/w'+i+'.webp">'+n+'<small class="block">'+areaName(zone??any)+' · '+(S.wild[i]||0)+' 勝</small>','item')
 }).join('')+'</div>'+button('atlas','世界地圖'),'bounty')
}
// Shown once: after a hand-played victory or an idle harvest, whichever comes first.
function saveHint(){
 if(SaveDesk.linked||S.saveHint||!Object.values(S.quests).some(q=>q.wins))return ''
 S.saveHint=true
 return '<p class="good">Safari 七日冇開過遊戲，可能會清除進度。建立雲端存檔就可以保住角色。</p>'+button('vault','建立雲端存檔')
}
function victory(){
 open('大勝 · '+G.title,saveHint()+'<p>'+(S.raid?G.r.lore[S.n%6]+' 你帶住戰利品離開，噩夢難度已開啟。神器「'+G.effect.name+'」可供佩戴。':ending())+'</p><h2>金幣 +'+fmt(5000+G.tier*100)+'　靈玉 +60</h2>'+main('next','前往下一區')+button('gear','檢視神裝')+button('close','留低繼續刷怪'),'win')
}
function blessing(old){
 open('神壇祝福','<p>第 '+G.q.step+' 層已通過。揀一項祝福，效果會累積到呢個副本結束。</p>'+Bless.map((v,i)=>button('bless:'+i+':'+old,v)).join(''),'bless',false)
}
let slot=0
const tile=(g,i,selected=false)=>button('slot:'+i,'<img src="'+(g?gearImg(g):gearImg({job:S.job,set:0,slot:i}))+'.webp" style="color:'+(g?Colors[g.grade]:'#6d625a')+';opacity:'+(g?1:.35)+'"><span style="color:'+(g?Colors[g.grade]:'#cab99e')+'">'+(g?gearTitle(g):G.job.parts[i])+'</span><small class="block">'+(g?'戰力 '+g.power:'未裝備')+'　<b class="starNum">★'+G.stars[i]+'</b></small>','item '+(selected?'selected':''))
function gear(){
 let g=S.equipped[slot],choices=Object.values(S.library).filter(v=>v.slot===slot).sort((a,b)=>b.power-a.power)
 open(G.job.name+'神裝',journeyButton()+armoryButton()+codexLink()+growthLink()+gearHeader()+'<div class="grid pieces">'+S.equipped.map((o,i)=>tile(o,i,i===slot)).join('')+'</div><h2>'+G.job.parts[slot]+(g?' · '+Qual[g.grade]+' '+itemLabel(g):'')+'</h2>'+pieceNote(g)+(g?button('lockWorn',g.lock?'已上鎖　·　點擊解鎖':'上鎖　·　換落嚟唔會被自動回收'):'')+starNotes(slot)+'<small>'+ (g?g.rank+' 階　'+['移速 +5%','吸血 +0.4%','氣血 +8%',''+G.job.skills[2]+'傷害提升','暴擊 +4%','攻擊 +4%'][g.mod]:'擊殺妖獸有機會掉落')+'</small>'+row(button('best','一鍵最強','main'),button('bag','背包 '+S.bag.length+'/40',''))+button('wear',S.wear?'自動換裝已開 · 點擊關閉':'自動換裝已關 · 點擊開啟')+button('forge','鍛造升階')+(G.growth.credit?'<hr><small class="good">已按舊戰績補回 '+fmt(G.growth.credit)+' 魂</small>':'')+'<hr><small class="block">每件裝備會加 1 至 20 魂，回收一樣計。換裝保留同部位星數。已穿戴嘅裝備每星加 22 點，每級鍛造加 40 點，連同裝備戰力計入神裝值。</small><hr><small>達到炎龍後，每集 '+soulTurn+' 魂就會換形同提升攻擊。固定外觀可保留造型。</small><hr><small>最強一件保留喺寶庫。PK 跌裝要先取回。集齊同系列兩件氣血 +10%，四件再加攻擊 10%。</small><hr><small class="good">六件套 · '+G.job.set+'（最高同套 '+G.setBonus+'/6）</small><hr><h2>'+G.job.parts[slot]+'寶庫</h2>'+choices.map(v=>entry('equip:'+itemId(v),gearImg(v),Qual[v.grade]+' '+itemLabel(v),artDetails(v),sameEquipment(v,g)?'穿戴中':'穿戴')).join('')+(S.job?button('classes','切換職業'):button('looks','經典幻化'))+button('fitting','試穿・試招'),'gear')
}
function putOn(g){
 swapIn(S,g)
}
function equip(g){
 putOn(g);G.rerate();preload();sound('block');save()
}
function best(){
 const before=G.rating
 const pool=[...S.equipped,...Object.values(S.library),...S.bag,...(S.vaultGear||[])].filter(g=>g&&g.futureSet==null)
 const score=g=>g.power*(1+.025*(g.affix?.rank||0)+(g.sigil!=null?.08:0))
 const choices=Array.from({length:6},(_,i)=>pool.filter(g=>g.slot===i).sort((a,b)=>score(b)-score(a)))
 let result=[],max=-1
 for(const set of new Set(pool.map(g=>g.set))){
  const suit=choices.map(a=>a.find(v=>v.set===set))
  for(let mask=0;mask<64;mask++){
   const list=choices.map((a,i)=>mask>>i&1?suit[i]:a[0]).filter(Boolean)
   if(list.length!==choices.filter(a=>a.length).length)continue
   const count=list.filter(v=>v.set===set).length
   const value=list.reduce((sum,v)=>sum+score(v),0)*(count>=6?1.25:count>=4?1.15:count>=2?1.05:1)
   if(value>max){max=value;result=list}
  }
 }
 for(const v of result)putOn(v)
 G.rerate();preload();if(!Hall.equipped(before)){close();toast('已按套裝、詞綴及戰力配搭')}
}
// A loaded save holds separate copies of one item, so mark every copy.
function toggleLock(g){
 const on=!g.lock
 for(const v of [...S.equipped,...S.bag,...Object.values(S.library),...(S.vaultGear||[])])if(sameEquipment(v,g)){if(on)v.lock=true;else delete v.lock}
}
function recyclePage(){
 const loose=S.bag.filter(v=>!v.lock&&v.grade<4),plain=loose.filter(v=>v.sigil==null),locked=S.bag.length-loose.length
 const offer=(list,op,name,cl)=>button(op,name+' '+list.length+' 件<small class="block">最高'+Qual[Math.max(...list.map(v=>v.grade))]+'　·　金幣 +'+fmt(list.reduce((a,b)=>a+b.power,0))+'</small>',cl)
 open('確認回收','<p>'+(loose.length?'':'冇裝備可以回收。')+(locked?'上鎖、神裝同至尊共 '+locked+' 件會保留。神裝散件可喺寶庫逐件回收。':'')+(loose.length?'五分鐘內可以喺行囊撤銷今次回收。':'')+'</p>'+
  (plain.length?offer(plain,'recycleYes:0','回收普通裝備','wide main'):'')+
  (loose.length>plain.length?offer(loose,'recycleYes:1','連帶戰技嘅裝備一齊回收','wide'):'')+button('bag','返回行囊'),'recycle')
}
function bag(){
 if(S.recycled&&Date.now()-S.recycled.time>recycleWindow)delete S.recycled
 // Every class has its own bag, so offer the undo only to the class that recycled.
 const undo=S.recycled?.job===S.job?S.recycled:null
 open('行囊',button('stock','神裝寶庫 · '+divineStock(S).length+' 件')+'<small>已用 '+S.bag.length+' / 40　·　滿袋自動回收較弱散件，上鎖同掛機收集嘅神裝、至尊受保護。每款戰力最高嘅裝備會保留喺寶庫。</small>'+row(button('gear','神裝寶庫',''),button('recycle','回收裝備','main'))+(undo?button('recycleUndo','撤銷回收 '+undo.items.length+' 件　·　退回金幣 '+fmt(undo.gold)):'')+(S.bag.map((g,i)=>'<div class="row">'+entry('bagEquip:'+i,gearImg(g),Qual[g.grade]+' '+itemLabel(g),artDetails(g),'穿戴')+'<button data-op="lockBag:'+i+'" aria-pressed="'+!!g.lock+'" style="flex:0 0 62px;min-height:48px">'+(g.lock?'已鎖':'上鎖')+'</button></div>').join('')||'<p>行囊空空。關閉自動換裝可以保留每件掉落。</p>'),'bag')
}
function looks(){
 open('經典幻化','<div class="grid">'+ClassicNames.map((n,i)=>button('skin:'+i,'<img src="p'+i+'0.webp">'+n,'item '+(G.classic===i?'selected':''))).join('')+'</div><small>選用經典造型會固定外觀，神裝同招式照常升級。</small>'+main('skin:-1','跟裝變身')+button('fitting','試穿・試招')+button('gear','返回寶庫'),'looks')
}
function pets(){
 open('靈獸同行','<small>揀一隻靈獸陪你冒險，佢會自動協助戰鬥。</small>'+['金翼虎','月靈狐','小金龍'].map((n,i)=>entry('petPick:'+(i+6),'a/n'+(i+6),n,['受到傷害減少 16%','持續回復氣血','吐息攻擊約兩倍'][i],S.pet===i+6?'同行中':'召喚')).join('')+(S.job?button('classes','切換職業'):button('looks','戰士幻化')),'pet')
}
function price(i){return forgePrice(S.forge[i])}
function upgradeSlot(i){
 const [g,j]=price(i)
 if(S.gold<g||S.jade<j)return false
 S.gold-=g;S.jade-=j;S.forge[i]++;G.rerate();sound('loot')
 return true
}
function forge(){
 let [g,j]=price(slot)
 open('鑄魂鍛造',button('hall:1','武器淬刃 · '+(G.growth.temper||0)+' 階')+growthLink()+gearHeader()+'<small>金幣 '+fmt(S.gold)+'　靈玉 '+fmt(S.jade)+'</small><div class="grid">'+G.job.parts.map((v,i)=>button('forgeSlot:'+i,v+' +'+S.forge[i],slot===i?'selected':'')).join('')+'</div><div class="flex"><img src="ui2.webp"><h2>'+G.job.parts[slot]+' +'+S.forge[slot]+'</h2></div><p>提升攻擊同氣血，換裝保留鍛造等級。每級鍛造喺穿戴時加 40 點神裝值。</p><small>需要 '+fmt(g)+' 金幣 ＋ '+fmt(j)+' 靈玉</small>'+(S.gold>=g&&S.jade>=j?main('upgrade','提升一級'):button('modes','材料不足 · 去刷怪'))+button('gear','穿戴裝備'),'forge')
}
// Keep the field and its save paused. Only combat inputs and score belong to this arena.
function startTide(){
 if(G.roads?.active)return
 resetInputs();menu='tide';$('shade').hidden=true
 save()
 tideGame=new TideArena($('play'),{
  job:S.job,level:S.level,muted:S.muted,calm:P.strikes.calm,locked:()=>SaveDesk.locked,
  image:async name=>{await loadAsset(name);return art[name]},
  unlock:initSound,mute:on=>{if(S.muted!==on)toggleSound()},
  sound:k=>{
   if(k==='hit')sound('cut')
   else if(k==='guard'||k==='counter')monsterSound('parry',S.job)
   else if(k==='rush'||k==='spin')monsterSound('rush',S.job,.66)
   else if(k==='burst'||k==='rise')monsterSound(['fire','ice','thunder'][S.job],S.job)
   else if(k==='warn')monsterSound('roar',S.job,.45)
   else sound('boom')
  },
  leave:()=>{tideGame=null;resetInputs();redLobby()}
 })
}
function action(op){
 if(tideGame)return
 if(!op||entering||settling||SaveDesk.locked)return
 let [k,id,z]=op.split(':')
 if(G.roads?.active&&['redTide','redHunt','redStart','siege','ringBegin'].includes(k))return toast('先甩開追兵')
 if(!menu&&k==='mission'&&G.roads?.city&&G.roads.serviceName())return G.roads.serviceAt()
 if(G.roads?.d.crowned&&!menu&&k==='mission'&&!G.roads.city&&G.roads.serviceName()&&dist(G.hero,G.land.gate)<3)return G.roads.serviceAt()
 if(!menu&&!G.contest&&k==='daily'&&G.roads?.d.crowned&&G.roads.d.city.front)return G.roads.command()
 if(G.roads?.active&&!menu&&!G.contest){
  if((G.roads.siege||G.roads.d.stars===6)&&k==='daily')return G.roads.command()
  if(G.roads.siege&&k==='fieldHall')return G.roads.stone()
  if(k==='red')return G.roads.d.red?G.roads.sheath():G.roads.draw(G.roads.closestEnemy)
  if(k==='auto')return G.roads.capture()
 }
 if(drill){
  if(k==='kingCancel')location.replace('?v=24.3.0')
  else if(crownFight)kingAction(k,Number(id),z)
  return
 }
 const i=Number(id)
 if(Hall.handle(k,i))return
 if(k==='resident'){
  const R=G.roads,m=R?.living.find(v=>v.uid===i)
  if(!m||m.dead||G.contest||S.raid||G.expedition)return toast('無法前往')
  R.grade();G.cancel();G.route(m);close();return
 }
 if(k==='walk'){
  const R=G.roads,e=walkSteps()[i]
  if(!e||e.locked)return toast('未解鎖')
  R.grade();G.tap(e);close();return
 }
 if(redAction(k,i))return
 if(SaveDesk.action(k))return
 if(k!=='sound')initSound()
 if(fieldAction(k,i,z))return
 if(kingAction(k,i,z))return
 if(socialAction(k,i,z))return
 if(journeyAction(k,i,z))return
 if(artAction(k,i))return
 if(journalAction(k,i,z)||bookAction(k,i,z))return
 switch(k){
 case 'classes':classScreen();break
 case 'select':classScreen(i,i===0?0:2);break
 case 'previewSkill':classScreen(choosing,i);break
 case 'enterRole':chooseRole();break
 case 'skills':skills();break
 case 'cast':if(i>0){let y=$('panel').scrollTop;S.autoSkills[i]=!S.autoSkills[i];skills();$('panel').scrollTop=y}break
 case 'close':close();break
 case 'auto':toggleAuto();break
 case 'autoStart':toggleAuto(1);break
 case 'autoStop':toggleAuto(0);break
 case 'mode':S.mode=i;G.waitForGear=false;if(G.auto)G.auto=i;modes();break
 case 'modes':modes();break
 case 'mission':mission();break
 case 'guide':{
 if(G.kingReady){enterField(G.region,G.gateRank);return}
 let o=G.objective()
 if(!o){close();return}
 if(o.life)G.tap(o,o);else G.tap(o)
 close();toast('前往目標 · 推搖桿可接管');break}
 case 'mini':mini();break
 case 'atlas':case 'raids':region=Math.floor(S.n/6);hardTab=false;atlas(k==='raids');break
 case 'hard':case 'normal':hardTab=k==='hard';atlas(true);break
 case 'region':region=i;atlas(menu==='atlasD');break
 case 'preview':preview(i);break
 case 'travel':travel();break
 case 'repeat':travel(true);break
 case 'back':atlas(pending.d);break
 case 'next':G.next();G.auto=0;close();break
 case 'bless':G.q.bless[Number(z)]--;G.q.bless[i]++;G.rerate();close();break
 case 'relics':relics();break
 case 'relic':S.relic=i;if(Hall.active)relics();else{close();toast('已佩戴 '+Frontiers[i].name)}break
 case 'bossKit':bossKitPage();break
 case 'bounty':bounty();break
 case 'hunt':G.social.street.clear();if(!G.wild||G.wild.dead){bounty();break}G.tap(G.wild,G.wild);G.hunting=true;G.auto=G.sweepWild?1:0;close();toast(G.sweepWild?'追擊中 · 推搖桿接管':'親自追擊 · 接近後點普攻或放技',3);break
 case 'locate':{
 const any=fieldNumbers.filter(j=>wildIndex(j)===i)
 const n=any.find(j=>G.open(j,false,false))
 if(n!==undefined){
 if(!S.raid&&!G.expedition&&n===S.n&&G.wild&&!G.wild.dead){action('hunt');return}
 region=Math.floor(n/6);menu='atlasF';preview(n)
 }else open(WildNames[i],'<p>出沒地區 · '+any.map(n=>areaName(n)).join('、')+'。完成相鄰地區主線後可前往。</p>'+button('bounty','返回懸賞'))
 break}
 case 'gear':gear();break
 case 'fitting':dressRoom();break
 case 'compareFilm':open('三職試招','<video class="comparison" autoplay muted loop playsinline controls poster="evolution.webp" src="evolution.mp4"></video>'+main('fitting','返回試穿・試招'),'film');break
 case 'tryLook':setTrial(i);break
 case 'trySkill':trySkill(i);break
 case 'walkPose':walkTrial();break
 case 'pin':pinOutfit(i);break
 case 'slot':slot=i;gear();break
 case 'equip':equip(S.library[i]);gear();break
 case 'bagEquip':equip(S.bag[i]);bag();break
 case 'best':best();break
 case 'bag':bag();break
 case 'recycle':recyclePage();break
 case 'recycleYes':{
  const items=S.bag.filter(v=>!v.lock&&v.grade<4&&(i||v.sigil==null)),gold=items.reduce((a,b)=>a+b.power,0)
  S.bag=S.bag.filter(v=>!items.includes(v));S.gold+=gold;S.recycled={time:Date.now(),job:S.job,items,gold};bag();break}
 case 'recycleUndo':{
  const r=S.recycled
  if(!r||r.job!==S.job||Date.now()-r.time>recycleWindow)toast('已經過咗五分鐘，唔可以撤銷')
  else if(S.gold<r.gold)toast('金幣唔夠退回，未能撤銷')
  else{S.gold-=r.gold;S.bag.push(...r.items);delete S.recycled}
  bag();break}
 case 'lockBag':toggleLock(S.bag[i]);bag();break
 case 'lockWorn':toggleLock(S.equipped[slot]);gear();break
 case 'wear':S.wear=!S.wear;gear();break
 case 'forgeSlot':slot=i;forge();break
 case 'forge':forge();break
 case 'upgrade':if(upgradeSlot(slot))forge();break
 case 'pet':pets();break
 case 'petPick':S.pet=i;preload();if(Hall.active)pets();else{close();toast('靈獸已出戰')}break
 case 'info':info();break
 case 'settings':settings();break
 case 'looks':looks();break
 case 'skin':if(!S.job){S.skin=i;G.growth.classic=i;G.growth.look=-1;preload();close();toast(i<0?'已開啟跟裝變身':'已固定經典外觀')}break
 case 'vibrate':S.vibration=!S.vibration;settings();break
 case 'calmRoad':S.calmRoad=P.strikes.calm=!P.strikes.calm;settings();break
 case 'flashRoad':S.lowFlash=!S.lowFlash;settings();break
 case 'cinema':if(S.hideCinema)S.noCinema=S.hideCinema=false;else if(S.noCinema)S.hideCinema=true;else S.noCinema=true;settings();break
 case 'sound':toggleSound();if(menu==='settings')settings();break
 case 'skip':close();break
 case 'settle':settle();break
 }
}
// A secondary contact on a phone often has no click event while another
// finger holds the stick or attack. Commit an in-world command on release,
// only if it still points to the same order and hasn't slid off the button.
function fieldCommand(b){
 const r=G.roads
 if(menu||SaveDesk.locked||!ready||b.hidden||b.disabled)return
 if(G.contest){
  if(b.closest('#sealHud'))return G.contest.expedition?.seal
  if(b.closest('#fightBelt')||['fieldBoss','guildCall','auto'].includes(b.id))return G.contest
  return
 }
 if(!r)return
 if(b.id==='mission')return (r.city||r.d.crowned&&dist(G.hero,G.land.gate)<3)&&r.serviceName()
 if(b.id==='fieldDoor')return r.siege
 if(b.id==='dailyDoor')return r.siege||r.d.stars===6||r.d.crowned&&r.d.city.front
}
// Seal keys are rebuilt as the puzzle progresses. Delegate so a new key
// receives touch input but a release cannot trigger a replacement key.
$('play').addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-op]')
 if(!b)return
 orderClicks.delete(b)
 if(e.pointerType!=='touch'||e.button!==0||e.isPrimary&&joyId===null&&downId===null)return
 const order=fieldCommand(b)
 if(!order)return
 e.preventDefault()
 orderClicks.add(b)
 orderTouches.set(e.pointerId,{b,order})
 capture(b,e.pointerId)
})
$('play').addEventListener('click',e=>{
 let b=e.target.closest('[data-op]')
 // Ignore only the compatibility click. A fresh press clears the marker,
 // and keyboard or assistive activation (detail 0) works as before.
 if(e.detail&&orderClicks.has(b))return
 if(b&&ready)action(b.dataset.op)
})
const controlled=()=>crownFight?.g||G
const activeView=()=>crownPainter||P
// Keep the last deliberate input just before cooldown ends. Never delay
// guard or dash. Those are judged at the moment the button is touched.
function castInput(i,at){
 const g=controlled()
 if(i===4&&g===G&&G.roads?.d.cuffs)G.roads.escape()
 if(g.cds[i]>0){
  if(g.cds[i]<=.16&&[0,2,3].includes(i)&&!g.auto&&!g.stun&&(!buffered||i||!buffered.i))
   buffered={i,at,g,expires:g.clock+.24}
  return
 }
 if(buffered&&(i||!buffered.i))buffered=null
 executeSkill(i,at)
}
function executeSkill(i,at){
 if(crownFight){crownFight.cast(i,at);return}
 if(tryFieldStrike(G,i,at))hud(0)
 if(window.transportFor)window.transportFor(G).send({kind:'skill',slot:i,at})
 else G.manualSkill(i,at)
}
function spendBuffer(){
 const a=buffered
 if(!a)return
 const g=controlled()
 if(menu||a.g!==g||g.auto||g.stun||g.wait||a.expires<g.clock||g.cds[a.i]>.2){buffered=null;return}
 if(!g.cds[a.i]){buffered=null;executeSkill(a.i,a.at)}
}
function capture(el,id){
 try{el.setPointerCapture(id)}catch{} // Window listeners also handle release.
}
function moveStick(e){
 const b=BattleScreen.rect($('joystick')),p=BattleScreen.point(e)
 let x=p.x-b.left-b.width/2,y=p.y-b.top-b.height/2,r=Math.hypot(x,y)
 let scale=Math.min(b.width*.35,r)/(r||1)
 $('knob').style.transform='translate('+x*scale+'px,'+y*scale+'px)'
 if(drill)TouchTrial.stick(r>=5)
 const joy=r<5?point(0,0):point(x/r,y/r)
 if(window.transportFor)window.transportFor(controlled()).send({kind:'move',...joy})
 else controlled().joy=joy
}
$('joystick').onpointerdown=e=>{
 if(menu||!ready||joyId!==null||SaveDesk.locked)return
 e.preventDefault();initSound();joyId=e.pointerId;controlled().auto=0;controlled().cancelNav();capture($('joystick'),joyId);moveStick(e)
}
$('joystick').onpointermove=e=>{if(e.pointerId===joyId)moveStick(e)}
function release(e){
 const press=orderTouches.get(e.pointerId)
 if(press){
  orderTouches.delete(e.pointerId)
  const b=press.b
  if(e.type==='pointerup'&&fieldCommand(b)===press.order&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))action(b.dataset.op)
 }
 if(heldPerson?.id===e.pointerId){
  const {m,timer}=heldPerson;clearTimeout(timer);heldPerson=null
  if(e.type==='pointerup'&&!menu){
   if(m.world)G.roads.talk(m)
   else if(m.scout)redLobby()
   else viewPeer(m.id)
  }
 }
 if(e.type==='lostpointercapture'&&!e.target.matches?.('#joystick,.skill'))return
 if(dragCast&&e.pointerId===dragCast.id){
 if(e.type==='pointerup'&&!menu)castInput(2,activeView().aimAt)
 dragCast=null;activeView().aimAt=null
 }
 if(e.pointerId===joyId){if(drill)TouchTrial.stick(false);joyId=null;controlled().joy=point(0,0);$('knob').style.transform='none'}
 if(e.pointerId===downId){
  downId=null;controlled().press=false
  if(chargeDrag?.at&&e.type==='pointerup'&&!menu&&!crownFight)G.charge((performance.now()-chargeDrag.at)/1000,chargeDrag.a)
  chargeDrag=null;G.sweepAngle=null;document.querySelector('.skill.charging')?.classList.remove('charging')
 }
}
for(let event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,release)
for(let b of document.querySelectorAll('[data-s]')){
 b.onpointerdown=e=>{
 if(menu||!ready||e.button!==0||SaveDesk.locked)return
 e.preventDefault();initSound();let id=+b.dataset.s
 if(drill)TouchTrial.track(id)
 b.classList.add('pressed');clearTimeout(b.feedback);b.feedback=setTimeout(()=>b.classList.remove('pressed'),118)
 if(S.job===1&&id===2&&controlled().cds[2]<=.16){
 if(dragCast)return
 dragCast={id:e.pointerId,...BattleScreen.point(e)}
 capture(b,e.pointerId);return
 }
 if(!id){if(downId!==null)return;downId=e.pointerId;chargeDrag=crownFight?null:BattleScreen.point(e);controlled().press=true;controlled().intent=null;capture(b,e.pointerId)}
 castInput(id)
 }
 b.onclick=e=>{if(!e.detail&&!menu&&ready)castInput(+b.dataset.s)}
}
// If pointer capture fails, a drag can cross onto the canvas or a different
// skill. Track the initiating pointer at the window, just like release().
window.addEventListener('pointermove',e=>{
 if(chargeDrag&&e.pointerId===downId){
  const b=$('hit'),p=BattleScreen.point(e),dx=p.x-chargeDrag.x,dy=p.y-chargeDrag.y
  // 手指離開按鈕邊緣四十像素先開始蓄力；按鈕內滑動照舊普攻，拖回按鈕就取消。
  const box=b.getBoundingClientRect(),mid=BattleScreen.point({clientX:box.left+box.width/2,clientY:box.top+box.height/2}),away=Math.hypot(p.x-mid.x,p.y-mid.y)-b.offsetWidth/2
  if(away>=40&&!chargeDrag.at){chargeDrag.at=performance.now();G.press=false;G.cancelNav();buffered=null;b.classList.add('charging')}
  else if(away<=0&&chargeDrag.at){chargeDrag.at=0;G.press=true;b.classList.remove('charging')}
  if(Math.hypot(dx,dy)>15){
   G.sweepAngle=Math.atan2(dy,dx)
   chargeDrag.a=chargeDrag.at&&dy>0&&Math.abs(dx)<24?(G.target?aimAngle(G.hero,G.target):G.face>0?0:Math.PI):G.sweepAngle
  }
 }
 if(!dragCast||e.pointerId!==dragCast.id)return
 const {x,y}=BattleScreen.point(e)
 if(Math.hypot(x-dragCast.x,y-dragCast.y)>14)activeView().aimAt=activeView().world(x,y)
})
$('awaken').onpointerdown=e=>{
 if(e.button!==0)return
 e.preventDefault();castDivine()
}
$('awaken').onclick=e=>{if(!e.detail)castDivine()}
let heldPerson=null
$('game').onpointerdown=e=>{
 if(!ready||menu||e.button!==0)return
 e.preventDefault();initSound()
 const {x,y}=BattleScreen.point(e)
 if(crownFight){crownFight.tap(crownPainter.world(x,y));return}
 let p=P.world(x,y),h=G.hero
 const w=G.social.war
 if(w?.aim){
  if(G.social.volley(p)){w.aim=false;toast('投石車齊射！');hud(0)}
  else toast('太遠 · 點身邊 10 格內嘅位置')
  return
 }
 if(w&&!w.drum.claimed&&dist(p,w.drum)<1.15){G.social.seekDrum();return}
 const near=(o,w)=>Math.abs(o.x-p.x)<w*.48&&p.y>o.y-w*1.24&&p.y<o.y+.26
 const street=G.social.street,R=G.roads
 if(R?.enabled&&!G.contest&&!SaveDesk.locked){
  const v=G.nearest([...R.civilians,...G.social.list,...street.visiblePatrol,...R.props,...R.army],point(p.x,p.y+.6),o=>!o.dead&&near(o,1.4))
  if(v&&(!G.auto||dist(h,v)<5)&&!(S.raid&&!v.world)){
   if(R.d.red&&v.world&&!v.structure&&!v.friend){
    if(v.home&&!v.hostile){if(!R.draw(v))R.talk(v);return}
    R.mark=v;castInput(0);return
   }
   if(heldPerson)return
   capture($('game'),e.pointerId)
   heldPerson={id:e.pointerId,m:v,timer:setTimeout(()=>{
    heldPerson=null
    if(!menu&&active&&G.roads===R&&!SaveDesk.locked)R.draw(v)
   },420)}
   return
  }
 }
 if(street.red&&!G.contest){
  const v=G.nearest(street.battle?.squad?street.enemies:G.social.list,point(p.x,p.y+.55),o=>!o.dead&&near(o,1.58))
  if(v){
   if(!street.engage(v))toast(street.hostile(v)?'距離太遠或結算中':'同門同隊友受保護')
   hud(0);return
  }
 }
 if(fieldTap(p,near))return
 let m=G.nearest(G.mobs,point(p.x,p.y+.5),a=>!a.dead&&near(a,a.structure?4.4:a.boss?2.65:a.player?1.52:a.elite?1.8:1.38))
 if(m){G.tap(m,m);if(m.wild)G.hunting=true;return}
 if(!G.social.war&&!G.social.duel){
 if(!S.raid&&near(G.npc,1.54)){G.tap(G.npc,null,'npc');return}
 if(G.kingReady&&near(G.land.gate,2.25)){enterField(G.region,G.gateRank);return}
 if(G.q.done&&near(G.land.gate,1.8)){G.tap(G.land.gate,null,'gate');return}
 let v=G.nearest(G.social.list,point(p.x,p.y+.62),v=>!v.dead&&(!S.raid||v.side===1)&&near(v,1.36))
 if(v){viewPeer(v.id);return}
 if(!street.red&&street.allowed&&!S.journey?.depth&&street.visiblePatrol.some(v=>near(v,1.18))){redLobby();return}
 }
 let node=G.nodes.find(o=>near(o,1.18))
 let at=node||G.land.closest(p)
 G.tap(at);P.mark={...at,t:G.clock+1}
}
function keyMove(){
 let x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)
 let y=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)
 if(x||y){controlled().auto=0;controlled().cancelNav()}
 controlled().joy=point(x,y)
}
window.addEventListener('keydown',e=>{
 let k=e.key.toLowerCase()
 if(e.repeat||!ready||settling||SaveDesk.locked)return
 if(k==='escape'){if(crownFight)action(menu?'kingResume':'kingPause');else if(menu)$('panel').querySelector('.close')?.click();else action('hall');return}
 if(menu){
  if((menu==='codex'||menu==='bestiary')&&['arrowleft','arrowright'].includes(k)&&e.target.tagName!=='SELECT')turnPage(k==='arrowright'?1:-1)
  return
 }
 initSound();keys[k]=true;keyMove()
 let id=({' ':0,q:1,e:2,r:3,shift:4})[k]
 if(id!==undefined){e.preventDefault();if(!id)controlled().press=true;castInput(id)}
 if(crownFight){if(['1','2','3'].includes(k))crownFight.select(Number(k)-1);return}
 if(G.contest){
  const cmd=({g:'guildCall',p:'openPK',t:'switchRival',x:'grab',k:'trackKing',m:'fieldStatus',f:'auto'})[k]
  if(cmd)action(cmd)
  return
 }
 if(k==='h')G.roads?.serviceAt()
 if(k==='c')G.roads?.command()
 if(k==='t')G.roads?.stone()
 if(k==='z'&&G.roads){
  const R=G.roads
  if(R.d.red)R.sheath()
  else{
   // Keyboard has no pointer target. Prioritise armed rivals over bystanders.
   const fighter=G.nearest(R.civilians,G.hero,m=>R.here(m)&&!m.dead&&!m.friend&&(m.role==='rival'||m.hostile)&&dist(m,G.hero)<3)
   R.draw(fighter||G.nearest([...R.civilians,...R.army,...G.social.list],G.hero,m=>R.here(m)&&!m.dead&&!m.friend&&(!m.player||G.social.street.hostile(m))))
  }
 }
 if(k==='x'&&G.roads?.d.stars)G.roads.capture()
 if(k==='v')castDivine()
 if(k==='f')toggleAuto()
 if(k==='g'&&canRallyHere())action('guildCall')
 if(k==='m')mini()
 if(k==='k')action('kings')
 if(k==='b')action('gear')
})
window.addEventListener('keyup',e=>{let k=e.key.toLowerCase();keys[k]=false;if(!joyId)keyMove();if(k===' ')controlled().press=false})
window.addEventListener('blur',()=>{resetInputs();if(ready&&active&&!menu)save()})
window.addEventListener('hashchange',()=>{
 if(drill)return
 SaveDesk.route()
 huntRequest=huntRoute()
 fieldRequest=fieldLink()
 bossRequest=requestsKing()
 trialRequest=window.location.hash==='#trial'
 ringRequest=location.hash==='#pk'
 redRequest=location.hash==='#red'
 armoryRequest=location.hash==='#arts'
})
window.addEventListener('resize',fit)
window.addEventListener('orientationchange',resetInputs)
window.addEventListener('pagehide',()=>{if(ready&&active)save(true)})
let debt=null
function resume(){
 let saved=owed||S.away
 if(G.roads?.active)return
 if(G.roads?.active||G.roads?.d.city.front||G.expedition||!saved||settling||!saved.mode||menu==='away'||menu==='working')return
 // These pages hold a choice in progress. Settle as soon as they close:
 // close() would otherwise save and restart the offline clock.
 if(['vault','classes','bless'].includes(menu)){owed={...saved};return}
 owed=null
 if(G.pauseIfFull()){toast('保管空間已滿 · 掛機暫停，請整理神裝寶庫');return}
 G.auto=saved.mode
 let seconds=offlineCredit(Math.floor((Date.now()-saved.time)/1000))
 if(seconds<60)return
 debt={seconds,mode:saved.mode}
 open('離線掛機','<p>可以結算 '+duration(seconds)+' 嘅離線戰鬥，會沿用離開前嘅掛機模式。首 8 小時全數，之後 4 小時按四成計。</p>'+main('settle','結算戰利品')+button('skip','略過結算，立即遊玩'),'away',false)
}
function settle(){
 let before={...S.autoGrow,divine:G.growth.divine||0,supreme:G.growth.supreme||0,gold:S.gold,k:S.k,drops:S.drops,level:S.level,resolve:G.resolve,suit:suitTitle(G),soul:G.growth.total}
 open('離線戰鬥','<h2 id="progress">正在結算…</h2><small>可以隨時停低，保留已結算進度。</small>'+button('stopWorker','收取目前戰利品'),'working',false)
 settling=true
 let snap=JSON.parse(JSON.stringify(G.checkpoint())),end=false
 function finish(state){
 if(end)return;end=true;worker?.terminate();worker=null;settling=false
 S=state;G=new Adventure(S);G.improve();G.auto=G.vaultFull?0:debt.mode;G.emit=push;P=new Painter(G,C,art)
 P.strikes.calm=S.calmRoad??P.strikes.calm
 crowdResolution(0);preload();prepareOutfit();jobHUD()
 open('掛機收穫',(G.vaultFull?'<p>保管空間已滿，已保留戰利品同暫停掛機。</p>':'')+'<h2>'+G.title+'</h2><p>'+G.job.name+' Lv.'+before.level+' → Lv.'+S.level+'<br>擊倒 '+fmt(S.k-before.k)+' 隻怪物<br>獲得裝備 '+fmt(S.drops-before.drops)+' 件<br>神裝 +'+((G.growth.divine||0)-before.divine)+'　至尊 +'+((G.growth.supreme||0)-before.supreme)+'<br>金幣 +'+fmt(S.gold-before.gold+S.autoGrow.spent-before.spent)+growthReceipt(before)+'<br>神裝值 '+fmt(before.resolve)+' → '+fmt(G.resolve)+'<br>'+before.suit+' → '+suitTitle(G)+'　裝備魂 +'+fmt(G.growth.total-before.soul)+'</p>'+levelHint()+saveHint()+(waitingKings(S).length?main('kings',waitingKings(S).length+' 個尾王等你迎戰'):'')+main('close','繼續征途')+button('stock','查看神裝寶庫')+button('fitting','試穿・試招'),'reward',false)
 }
 let stopped=false,settled=0
 $('panel').querySelector('button').onclick=()=>{stopped=true;finish(snap)}
 function fallback(){
 if(end)return;worker?.terminate()
 let sim=new Adventure(snap);sim.auto=debt.mode
 let remain=debt.seconds-settled
 function loop(){
 if(stopped||end)return
 let steps=Math.min(200,Math.round(remain*20))
 for(let j=0;j<steps;j++){
  sim.update(.05)
  if(!sim.auto&&sim.vaultFull){remain=0;break}
 }
 remain=Math.max(0,remain-steps*.05);if(remain<.025)remain=0
 snap=sim.checkpoint()
 el('progress',Math.min(100,Math.floor(100*(1-remain/debt.seconds)))+'%')
 if(remain<=0)finish(snap);else setTimeout(loop,0)
 }
 loop()
 }
 try{
 worker=new Worker('idle.js?v=24.3.0')
 worker.onmessage=e=>{settled=e.data.elapsed||0;snap=e.data.state;el('progress',e.data.percent+'%');if(e.data.done)finish(snap)}
 worker.onerror=fallback;worker.postMessage({state:S,...debt})
 }catch{fallback()}
}
document.addEventListener('visibilitychange',()=>{
 if(FrameMeter.active)FrameMeter.reset()
 if(document.hidden){
 music.pause();resetInputs()
 if(crownFight?.active&&!menu)pauseKing()
 if(active&&ready)save(true)
 active=false
 }else{
 active=true;last=performance.now()
 if(!drill&&ready&&SaveDesk.ownsTab()){SaveDesk.wake();resume()}
 }
})
let faults=0
function frame(now){
 if(SaveDesk.locked||broken)return
 requestAnimationFrame(frame)
 try{step(now);faults=0}
 catch(e){
  Rescue.note(e)
  try{P.w=0;fit()}catch{}           // resize to clear the transform an interrupted draw left behind
  if(++faults<3)return
  broken=true                     // save() refuses from here on
  if(Rescue.mayReload())location.reload();else Rescue.show()
 }
}
function step(now){
 if(!drill)SaveDesk.tick()
 let dt=clamp((now-last)/1000,0,.12);last=now
 if(FrameMeter.active&&(!active||menu||tideGame||crownFight)&&FrameMeter.last!==null)FrameMeter.reset()
 if(tideGame){if(ready&&active)tideGame.frame(dt);return}
 if(location.hash==="#journey"&&ready&&!menu&&S.chosen&&!drill&&!G.contest&&!G.social.street?.battle){history.replaceState(null,"",location.pathname+location.search);journey()}
 if(!drill&&ready&&active&&huntRequest&&!G.social.street.battle&&S.chosen&&!menu&&!crownFight&&!G.contest&&!G.social.war&&!G.social.duel){
  const command=huntRequest;huntRequest='';action(command)
 }
 if(ready&&active&&(menu==='daily'||menu==='huntInfo'))updateDaily()
 if(!drill&&ready&&active&&fieldRequest!==null&&!G.social.street.battle&&S.chosen&&!menu&&!crownFight&&!G.contest&&!G.social.war&&!G.social.duel){
  const pick=fieldRequest
  fieldRequest=null
  if(pick===-2)ambush();else if(pick===-1)fieldHall();else enterField(pick)
 }
 if(!drill&&ready&&active&&bossRequest&&S.chosen&&!menu&&!crownFight&&!G.social.street.battle&&!G.contest&&!G.social.war&&!G.social.duel){
  const pick=kingRoutes.indexOf(window.location?.hash)
  bossRequest=false;kingLobby(pick<0?undefined:pick)
 }
 if(!drill&&ready&&active&&armoryRequest&&S.chosen&&!menu&&!crownFight&&!G.contest&&!G.social.street.battle&&!G.social.war&&!G.social.duel){
  armoryRequest=false;armoryPage()
 }
 if(!drill&&ready&&active&&redRequest&&S.chosen&&!menu&&!crownFight&&!G.social.street.red&&!G.contest&&!G.social.war&&!G.social.duel){
  redRequest=false;redLobby()
 }
 if(!drill&&ready&&active&&ringRequest&&S.chosen&&!menu&&!crownFight&&G.social.ringReady()){
  ringRequest=false
  ringHall()
 }
 if(!drill&&ready&&active&&trialRequest&&!G.social.street.battle&&S.chosen&&!menu&&!crownFight&&!G.contest&&!G.social.war&&!G.social.duel){
  trialRequest=false
  dressRoom();setTrial(8)
 }
 if(ready&&active&&menu)pollLords()
 if(ready&&active&&menu==='arts')renderArmory(dt)
 if(ready&&active&&menu==='fitting')renderFitting(dt)
 if(ready&&active&&!menu)spendBuffer()
 if(ready&&active&&!menu&&crownFight)kingFrame(dt)
 else if(ready&&active&&!menu){
 let left=dt
 if(P.pauseHit>0){
  const slice=Math.min(left,P.pauseHit)
  P.pauseHit-=slice;left-=slice*.78
 }
 G.frameStep(left,()=>!!menu)
 if(chargeDrag?.at)$('hit').dataset.left=performance.now()-chargeDrag.at>=850?'滿':'蓄'
 crowdResolution(dt)
 P.draw(dt);if(FrameMeter.active)FrameMeter.mark(performance.now(),$('frameStats'))
 uiWait+=dt
 if(uiWait>=(P.busy?.145:.1)){hud(uiWait);uiWait=0}
 if((elapsed+=dt)>5){elapsed=0;save()}
 }
}
function loadPoses(){for(const pose of ['swing','stride','sprint'])loadAsset(pose)}
P.strikes.calm=S.calmRoad??P.strikes.calm
crowdResolution(0);speaker();jobHUD();P.draw(0);hud(0)
Promise.race([S.chosen||drill?preload(true):Promise.resolve(),new Promise(resolve=>setTimeout(resolve,5500))]).then(()=>{
 // Draw the loaded neighbourhood once under the progress sheet. This
 // populates the ground and pose caches without advancing the world clock.
 if(S.chosen&&!drill){P.actorKey=null;P.draw(0)}
 ready=true;last=performance.now();$('splash').hidden=true;if(S.chosen||drill)prepareOutfit()
 if(drill){
  startKing({region:0,rank:0,seal:1,mode:'drill'})
  requestAnimationFrame(frame);return
 }
 resume();SaveDesk.wake();SaveDesk.tick()
 if(S.chosen||drill)setTimeout(loadPoses,1200)
 if(!menu&&!S.chosen){classScreen();for(const k of firstLook())loadAsset(k,true)}
 else if(!menu&&S.k===0)toast('推左邊搖桿行路 · 點怪出刀',4)
 else if(!menu&&!SaveDesk.routed&&!huntRequest&&S.k>0&&!S.hasSeenForms&&!armoryRequest&&!redRequest&&!ringRequest&&!bossRequest&&fieldRequest===null)gearNotice()
 else if(!menu&&!S.company.visited)toast('撳「總覽」揀隊伍 · 長按敵人開紅',5)
 else if(!menu&&!toastTime&&!G.roads?.active)toast(edition,4)
 requestAnimationFrame(frame)
})
