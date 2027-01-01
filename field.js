'use strict'
// 完美格擋及極限閃避的時間窗（秒）。野外、爭王、六王試煉共用，以後只改這裏。
const GuardTime={shield:.30,dash:.24}
const rnd=Math.random, rand=n=>Math.floor(rnd()*n),choose=a=>a[rand(a.length)]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// A destination must count as reached as soon as pathfinding can discard
// its last waypoint, including fractional steps on a diagonal.
const waypointReach=.10
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function saveBase(old={}){
 return {v:2,n:0,raid:false,hard:false,level:1,xp:0,gold:1500+(old.gold||0),jade:32+(old.jade||0),k:0,boss:0,seconds:0,
 equipped:Array(6).fill(null),forge:[0,0,0,0,0,0],pet:6,skin:old.look??-1,muted:!!old.mute,library:{},quests:{},drops:0,
 first:true,mode:0,cast:0,stats:{},pity:0,legacy:old.wins||0,seen:{},wear:true,bag:[],returnTo:0,rank:0}
}
// V17 can switch jobs without moving V18's temporary recycling undo.
function discardMismatchedUndo(s){
 const check=(kit,job)=>{
  if(kit?.recycled?.job!==undefined&&kit.recycled.job!==job)delete kit.recycled
 }
 check(s,s.job)
 for(const job of [0,1,2])check(s.loadouts?.[job],job)
}
const qKey=(n,d,h)=> (d?h?'h':'d':'f')+n
const newQuest=()=>({step:0,count:0,sub:0,bless:[0,0,0],wins:0,done:false,found:[]})
// Each chapter has a field, dungeon and nightmare throne. Underpowered heroes
// can enter a duel immediately. Only a strong equipped loadout may farm it.
// A previous save made between the killing blow and the clear still counts.
const KingIds=[0,1,7,3,5,8]
const kingMap=region=>region*6+5
const throneNames=['野外','普通','噩夢']
const throneRank=(d,h)=>h?2:d?1:0
const awaitsKing=(n,d,h,q)=>n%6===5&&q?.step===(d?8:6)&&!q.done&&!q.count
function waitingKings(s){
 const pending=[]
 for(let rank=0;rank<3;rank++)for(let region=0;region<6;region++){
  const n=kingMap(region),d=rank>0,h=rank===2
  if(awaitsKing(n,d,h,s.quests[qKey(n,d,h)]))pending.push({region,rank,n,d,h})
 }
 return pending
}
const tier=(n,d,h)=>1+(n%6)*8+Math.floor(n/6)*2+(d?5:0)+(h?30:0)
// Forging may strengthen a real piece by up to 35%. A naked slot, appearance,
// level, idle time, allies or a large stock of unused gear confer no strength.
function bossKit(s,resolve=gearState(s).resolve){
 let power=0,base=0,slots=0,weakest=0,low=Infinity
 s.equipped.forEach((item,i)=>{
  const strength=item?item.power+(i===0?bladeGain(initGrowth(s),item):0)+Math.min(s.forge[i]*18,Math.floor(item.power*.35)):0
  if(strength<low){low=strength;weakest=i}
  if(strength>0)slots++
  base+=item?.power||0
  power+=strength
 })
 return {power,base,resolve,slots,weakest}
}
function bossNeed(n,d,h,kind=n%6===5?'king':'stage'){
 const r=Math.floor(n/6),rank=throneRank(d,h),t=tier(n,d,h)
 // Nightmare automation also needs strong drops. An always-on smith
 // must not substitute for the six items' own combined power.
 if(kind==='king')return {base:h?5340+r*120:0,power:[3500,4300,5700][rank]+r*170,resolve:[7300,13000,20400][rank]+r*900,slots:6}
 if(kind==='wild')return {power:720+65*t,resolve:2250+170*t,slots:6}
 return {power:120+55*t,resolve:390+88*t,slots:4}
}
const canSweep=(kit,need)=>kit.slots>=need.slots&&kit.power>=need.power&&kit.resolve>=need.resolve&&(!need.base||kit.base>=need.base)
const canSweepGate=(kit,gate)=>canSweep(kit,bossNeed(gate.n,gate.d,gate.h))
// 野外章末尾王要親手突破一次；之前任何自動流程都不可以當它「可以打」。
const sealedGate=(s,gate)=>!gate.d&&gate.n%6===5&&!!s.journey&&s.journey.chapter<=Math.floor(gate.n/6)
const autoGate=(s,kit,gate)=>!sealedGate(s,gate)&&canSweepGate(kit,gate)
const baseCost=l=>80+l*16
// 留足整數空間畀升級嗰一擊，極高等級亦可以繼續匯出存檔。
const cost=l=>Math.min(1e15,Math.round(baseCost(l)+.009*l**3.5))
const itemId=g=>g.set*6+g.slot
/** @typedef {{uid?:number,slot:number,set:number,power:number,rank:number,grade:number,mod:number,job:number}} Equipment */
function identify(s,g){
 if(g&&!Number.isSafeInteger(g.uid))g.uid=++s.gearSeq
 return g
}
// The transport envelope stays at v2 so V18 can reopen an exported save.
// Items can appear twice (library + outfit) but only represent one object.
function upgradeSave(s){
 // Legacy envelopes never had future sets. Don't rewrite a corrupt V18 save.
 if(!s.schema&&s.equipped.some(g=>g&&g.set>=setCount))throw Error('未知舊裝備 · 請匯出原檔')
 const steps=[
  ()=>{s.gearSeq=0},
  ()=>{s.unfamiliar??=[]}
 ]
 s.schema??=0
 while(s.schema<steps.length){steps[s.schema]();s.schema++}
 s.gearSeq=Math.max(0,s.gearSeq||0)
 for(const kit of [s,...Object.values(s.loadouts||{})]){
  if(!kit)continue
  const known=new Map()
  for(const g of [...kit.equipped,...Object.values(kit.library),...kit.bag,...(kit.vaultGear||[])]){
   if(!g)continue
   const signature=[g.job,g.set,g.slot,g.power,g.rank,g.grade,g.mod,g.sigil].join('/')
   if(!g.uid&&known.has(signature))g.uid=known.get(signature)
   identify(s,g);known.set(signature,g.uid);s.gearSeq=Math.max(s.gearSeq,g.uid)
   if(Number.isSafeInteger(g.set)&&g.set>=setCount){g.futureSet=g.set;g.set=0;g.lock=true}
  }
 }
 for(const o of [...(s.pendingDrops||[]),...(s.company?.loot||[])])identify(s,o.g||o.gear)
 return s
}
const sameEquipment=(a,b)=>!!a&&!!b&&(a.uid&&b.uid?a.uid===b.uid:['set','slot','power','rank','grade','mod','sigil'].every(k=>a[k]===b[k]))
// An item leaves the save only by being sold for gold, and a locked item never does.
const inWardrobe=(s,g)=>sameEquipment(s.equipped[g.slot],g)||sameEquipment(s.library[itemId(g)],g)
const owns=(s,g)=>inWardrobe(s,g)||s.bag.some(v=>sameEquipment(v,g))||
 !!(g.grade>=4&&s.vaultGear?.some(v=>sameEquipment(v,g)))
// A library item can also be in a bag or worn. It represents one physical
// item. The codex and the loot receipt never grant an item back.
function divineStock(s){
 const byId=new Map()
 for(const g of [...s.equipped,...Object.values(s.library),...s.bag,...(s.vaultGear||[])])
  if(g?.grade>=4&&!byId.has(g.uid))byId.set(g.uid,g)
 return [...byId.values()].sort((a,b)=>b.uid-a.uid)
}
// A legacy save has a 1.5 MB import envelope, including at peak siege.
// Leave room for thousands of live units, quest history and all three jobs.
// Stop automation with the current loot intact before it can exhaust that
// space. The player can always keep fighting, wear, lock or recover an item.
const spareReserve=5200
function storedSpares(s){
 let n=0
 for(const k of [s,...Object.values(s.loadouts||{})])if(k)n+=(k.vaultGear?.length||0)+Math.max(0,k.bag.length-40)
 return n
}
function receipt(p,g,idle){
 const id=g.grade===5?'supreme':'divine'
 p[id]=(p[id]||0)+1
 if(idle){
  const key=g.grade===5?'idleSupreme':'idleDivine'
  p[key]=(p[key]||0)+1
 }
 const recent=p.found??=[]
 recent.unshift({uid:g.uid,idle:!!idle})
 if(recent.length>12)recent.pop()
}
const cheaper=(a,b)=>a.grade-b.grade||(a.sigil!=null)-(b.sigil!=null)||a.power-b.power
// Loot. The bag holds 40: above that the lowest grade is sold first, on a tie a piece
// without an art, then the weakest. Two at most, so a bag above 40 shrinks slowly.
// Every open-PK drop carries an art, so arts cannot be exempt: the save would never stop growing.
// Keep follows the item, including when a later manual PK prize displaces
// a piece originally earned offline. Other full-bag sales retain their price.
function stash(s,g,protectArts=false){
 if(s.bag.some(v=>sameEquipment(v,g))){if(!g.kept)s.gold+=g.power;return}
 s.bag.unshift(g)
 for(let n=0;n<2&&s.bag.length>40;n++){
  const spare=s.bag.filter(v=>!v.lock&&(!protectArts||v.sigil==null))
  if(!spare.length)return
  const worst=spare.reduce((a,b)=>cheaper(b,a)<=0?b:a)
  s.bag.splice(s.bag.indexOf(worst),1)
  if(worst.kept&&worst.grade>=4){
   if(!inWardrobe(s,worst))(s.vaultGear??=[]).push(worst)
  }else s.gold+=worst.power
 }
}
// Replaced by the game itself: a locked piece or an art goes to the bag as loot, the rest become gold.
function letGo(s,g,protectArts=false){
 if(!g||owns(s,g))return
 if(g.lock||g.sigil!=null||g.kept&&g.grade>=4)stash(s,g,protectArts);else s.gold+=g.power
}
// Replaced by the player: the old piece always goes back to the bag, even a full one.
function swapIn(s,g){
 const old=s.equipped[g.slot]
 if(sameEquipment(g,old))return
 const i=s.bag.findIndex(v=>sameEquipment(v,g))
 if(i>=0)s.bag.splice(i,1)
 const at=s.vaultGear?.findIndex(v=>sameEquipment(v,g))??-1
 if(at>=0){s.vaultGear.splice(at,1);g.kept=true}
 s.equipped[g.slot]=g
 if(old&&!owns(s,old))s.bag.unshift(old)
}
const itemLabel=g=>gearTitle(g)+'・'+Masks[g.mod]
const gearImg=g=>g.set<6?'a/g'+((g.job||0)*36+itemId(g)):
 g.job&&g.slot===0?'arm'+((g.set-6)*2+g.job-1):'e'+((g.set-6)*6+g.slot)
const point=(x,y)=>({x,y})
const posePoint=p=>point(p.x,p.y)
const between=(a,b,p)=>point(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p)
const easeStep=t=>(3-2*t)*t*t
const aimAngle=(from,to)=>Math.atan2(to.y-from.y,to.x-from.x)
const radialPoint=(o,a,r)=>point(o.x+Math.cos(a)*r,o.y+Math.sin(a)*r)
// Chasing uses observed positions, never the player's controls or intended destination.
// Filter out teleports, knockbacks and dashes: those should be useful ways to feint.
class HunterTrack{
 constructor(h){
  this.at=posePoint(h);this.v=point(0,0)
  this.side=null;this.streak=0;this.pressure=0;this.kiting=0
 }
 follow(h,dt,range){
  if(dt<=0)return
  const weight=1-Math.exp(-dt*6.3),moved=dist(h,this.at),walking=moved/dt<7
  const v=walking?point((h.x-this.at.x)/dt,(h.y-this.at.y)/dt):point(0,0)
  this.v=between(this.v,v,weight)
  this.at=posePoint(h)
  this.pressure=clamp(this.pressure+dt*(range<2.4?1:-.8),0,2.4)
  this.kiting=clamp(this.kiting+dt*(range>4&&walking&&moved/dt>.9?1:-.55),0,2.4)
 }
 note(from,h){
  const d=dist(h,from)
  if(d<.88)return
  const s=point((h.x-from.x)/d,(h.y-from.y)/d)
  this.streak=this.side&&s.x*this.side.x+s.y*this.side.y>.64?this.streak+1:1
  this.side=s
 }
 forecast(h,limit){
  const v=this.v,vel=Math.hypot(v.x,v.y)
  if(vel>1.15)return radialPoint(h,Math.atan2(v.y,v.x),Math.min(limit,vel*.26))
  if(this.streak>=2)return point(h.x+this.side.x*limit*.9,h.y+this.side.y*limit*.9)
  return posePoint(h)
 }
}
// Same sampled path used by animation, damage checks, and the offline simulation.
function lungePose(from,to,t,kind,face){
 t=clamp(t,0,1)
 const dive=kind==='fire',run=kind==='lane'
 const progress=dive?t*t*(1.52-.52*t):t
 const pos=between(from,to,progress)
 const air=(dive?1.72:run?.45:.84)*4*t*(1-t)
 return {...pos,air,pose:t<(dive?.35:.1)?1:t<.94?2:3,face}
}
function pathDistance(p,a,b){
 const x=b.x-a.x,y=b.y-a.y
 const t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1)
 return Math.hypot(a.x+x*t-p.x,a.y+y*t-p.y)
}
// Movement during the current simulation step counts for both participants.
// Testing relative segments prevents fast shots skipping through a rolling hero.
function projectileFraction(ray,a,b,prev,now,radius){
 // First time of contact along the relative motion in this tick.
 const start=between(ray.start,ray.end,a),end=between(ray.start,ray.end,b)
 const x=start.x-prev.x,y=start.y-prev.y,dx=end.x-now.x-x,dy=end.y-now.y-y
 const c=x*x+y*y-radius*radius
 if(c<=0)return 0
 const speed=dx*dx+dy*dy,dot=x*dx+y*dy,disc=dot*dot-speed*c
 if(!speed||dot>=0||disc<0)return Infinity
 return (-dot-Math.sqrt(disc))/speed
}
function projectileContact(...args){return projectileFraction(...args)<=1}
// The launch and landing can both fall inside the current simulation step.
function flightContact(ray,a,b,prev,now,radius,left,flight,dt){
 const start=clamp(1-(flight-left)/dt,0,1),end=clamp(1+left/dt,0,1)
 const t=projectileFraction(ray,a,b,between(prev,now,start),between(prev,now,end),radius)
 return t<=1?start+(end-start)*t:Infinity
}

const V=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
class Terrain{
 constructor(seed,realm,theme,raid,n){
 this.seed=seed
 const r=rng(seed),N=(raid?47:53)+2*(seed%5),M=raid?45:49
 this.w=N;this.h=M;this.grid=new Uint8Array(N*M);this.props=[];this.roads=[];this.free=[];this.theme=theme
 const grid=this.grid,style=(seed>>3)%6
 const decor=(x,y,kind,w)=>this.props.push({x,y,kind,w,flip:r()>.5})
 const rect=(x,y,w,h,b=1)=>{for(let j=Math.max(1,y);j<Math.min(M-1,y+h);j++)for(let i=Math.max(1,x);i<Math.min(N-1,x+w);i++)grid[i+j*N]=b}
 // Six region layouts: courtyards, ridges, islands, fortress, ruins and switchback passes
 if(style===0)for(let i=5;i<N;i+=10)for(let j=5;j<M;j+=10){rect(i,j,6,2);rect(i,j,2,6);if(r()<.6)rect(i+5,j+4,1,3)}
 if(style===1)for(let j=6;j<M;j+=8){for(let x=2;x<N;x+=12)rect(x+Math.floor(r()*4),j+Math.floor(r()*3),8,2)}
 if(style===2)for(let i=9;i<N;i+=11){rect(i,1,2,M);for(let j=3;j<M;j+=12)rect(i,j+Math.floor(r()*7),2,4,0)}
 if(style===3)for(let k=6;k<21;k+=8){rect(k,k,N-2*k,2);rect(k,k,2,M-2*k);rect(k,M-k,N-2*k,2);rect(N-k,k,2,M-2*k);rect(N-k,M>>1,2,4,0);rect(k,(M>>1)-6,2,4,0)}
 if(style===4)for(let i=0;i<65;i++)rect(2+Math.floor(r()*(N-5)),2+Math.floor(r()*(M-5)),2+Math.floor(r()*4),2)
 if(style===5)for(let j=7;j<M;j+=9){let a=r()>.5;rect(a?1:10,j,N-10,2);rect(8+Math.floor(r()*(N-17)),j,4,2,0)}
 for(let i=0;i<58;i++)rect(Math.floor(r()*N),Math.floor(r()*M),1+Math.floor(r()*3),1+Math.floor(r()*2))
 this.start=point(7,M-8);const sy=this.start.y
 rect(1,sy-5,15,12,0)
 this.gate=point(N-6,5);rect(N-10,1,9,9,0)
 if(!raid){
 rect(3,sy-3,3,1);rect(8,sy-4,3,1);rect(3,sy+2,2,1)
 decor(4,sy-3,realm.dec[1],3.7);decor(9,sy-4,realm.dec[0],3.6)
 decor(3.6,sy+2,realm.dec[2],2.7)
 }
 for(let i=0;i<N*M;i++){
 let x=i%N,y=Math.floor(i/N)
 if(!x||!y||x===N-1||y===M-1)grid[i]=1
 }
 let seen=new Uint8Array(N*M),todo=[7+sy*N];seen[todo[0]]=1
 for(let j=0;j<todo.length;j++){
 let v=todo[j];for(let step of [1,-1,N,-N])if(!grid[v+step]&&!seen[v+step]){seen[v+step]=1;todo.push(v+step)}
 }
 if(!seen[N-6+5*N]){
 rect(12,5,3,sy-4,0);rect(12,4,N-15,3,0)
 seen.fill(0);todo.length=1;seen[todo[0]]=1
 for(let j=0;j<todo.length;j++)for(let s of [1,-1,N,-N]){let v=todo[j]+s;if(!grid[v]&&!seen[v]){seen[v]=1;todo.push(v)}}
 }
 for(let y=0;y<M;y++)for(let x=0;x<N;x++){
 const i=x+y*N
 if(!seen[i])grid[i]=1
 if(!grid[i]){this.free.push(point(x,y));continue}
 if(!raid&&x>=2&&x<=11&&Math.abs(y-sy)<5)continue
 if((x+y)%2===0||r()<.35){
 let k=realm.dec[Math.floor(r()*realm.dec.length)]
 if([0,1,2,3,17,19,25].includes(k)&&r()<.86)k=realm.dec[0]
 decor(x+r()*.3-.15,y+.18,k,1.52+r()*1.04)
 }
 }
 this.queue=new Int32Array(N*M);this.prev=new Int32Array(N*M)
 }
 pass(x,y){x=Math.round(x);y=Math.round(y);if(!x&&this.road&&y>=40&&y<=42)return this.road.pass(x,y);if(x<0&&this.road)return this.road.pass(x,y);return x>=0&&y>=0&&x<this.w&&y<this.h&&!this.grid[x+y*this.w]}
 closest(p){
 if(this.road&&p.x<0)return this.road.closest(p)
 let x=clamp(Math.round(p.x),1,this.w-2),y=clamp(Math.round(p.y),1,this.h-2)
 if(this.pass(x,y))return point(x,y)
 let best=Infinity,o
 for(let q of this.free){let d=(q.x-x)**2+(q.y-y)**2;if(d<best){best=d;o=q}}
 return {...o}
 }
 clear(a,b){
 const n=Math.ceil(dist(a,b)*4)
 for(let i=1;i<=n;i++)if(!this.pass(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false
 return true
 }
 path(a,b){
 if(this.road&&(a.x<0||b.x<0))return this.road.path(a,b)
 let end=this.closest(b)
 if(dist(a,end)<1.1&&this.clear(a,end))return [end]
 let w=this.w,src=Math.round(a.x)+w*Math.round(a.y),dst=end.x+end.y*w
 let prev=this.prev,q=this.queue;prev.fill(-1);q[0]=src;prev[src]=src;let len=1
 for(let j=0;j<len&&prev[dst]<0;j++){
 let v=q[j],x=v%w,y=Math.floor(v/w)
 for(let [dx,dy] of V){
 let u=v+dx+dy*w
 if(prev[u]!==-1||this.grid[u]||(dx&&dy&&(this.grid[v+dx]||this.grid[v+dy*w])))continue
 prev[u]=v;q[len++]=u
 }
 }
 let out=[]
 if(prev[dst]<0)return out
 for(let i=dst;i!==src;i=prev[i])out.push(point(i%w,Math.floor(i/w)))
 return out.reverse()
 }
}
// Derive abilities from equipment, including items in old saves. Only the
// preferred slot is persisted. Changing equipment cannot reset a cooldown.
const DivineArts=[
 {name:'破軍劍雨',short:'劍雨',hue:'#ffc058',edge:'#ed4c13',shine:'#fff4af',hint:'向鎖定方向射出扇形劍氣，可貫穿前排。'},
 {name:'冰魄封天',short:'冰封',hue:'#75eeff',edge:'#1775eb',shine:'#efffff',hint:'冰晶從腳下炸開，凍住附近敵人，首領免控。'},
 {name:'赤獄噬魂',short:'噬魂',hue:'#ff5077',edge:'#b00045',shine:'#ffe1c4',hint:'吸取附近敵人生命，命中越多回復越多。'},
 {name:'焚城天火',short:'天火',hue:'#ff8534',edge:'#ef2c11',shine:'#ffed82',hint:'隕星轟落目標一帶，留下持續燃燒嘅火海。'},
 {name:'幻月雙影',short:'雙影',hue:'#da8cff',edge:'#633bff',shine:'#ffeaff',hint:'召出兩個分身跟身追斬，優先攻擊鎖定目標。'},
 {name:'九霄雷刑',short:'雷刑',hue:'#a3ffcf',edge:'#16c4bd',shine:'#fff9c7',hint:'閃電喺敵陣連鎖彈跳，每擊回復怒氣。'}
]
// A high-grade cast also opens a short follow-up window. The buff belongs
// to the bound item, not a permanent stat on the save.
const DivineBoons=[
 ['斬決','敵人生命低於四成時，普攻同職業技增傷 45%'],
 ['冰甲','受到傷害減少 32%'],
 ['血契','手動命中回復 4% 生命，每 0.6 秒一次'],
 ['炎心','職業攻擊技增傷 35%'],
 ['影步','身法即時就緒，期間身法冷卻減半'],
 ['奔雷','普攻冷卻縮短 35%']
]
const DivineGifts=['劍鳴','藏鋒','護心','戰意','逐風','回響']
function divinePiece(o,s,stars){
 if(!o)return null
 const i=o.slot,a=Number.isInteger(o.sigil)&&DivineArts[o.sigil]?o.sigil:o.set<6?o.set:Math.floor((o.set-6)/3)
 const exalted=o.grade>=4&&(o.power>=450||o.rank>=30||s.forge[i]+stars[i]>=24)
 const level=o.grade+1+Number(exalted)
 const passive=[
  '每四次手動命中，該擊增傷 '+(12+level*8)+'%',
  '防禦技額外回 '+(6+level*3)+' 怒氣',
  '生命跌到 40% 時減傷 '+(20+level*7)+'% · 18 秒一次',
  '擊殺回復 '+(2+level)+'% 生命 · 每秒一次',
  '身法後加速 '+(10+level*4)+'% · 持續 2 秒',
  '神裝戰技冷卻減少 '+(level*.35).toFixed(2)+' 秒'
 ][i]
 const art=DivineArts[a]
 const duration=o.grade>=4?level*.7:0
 return {o,a,level,art,passive,duration,boon:DivineBoons[a],gift:DivineGifts[i],tint:o.set>=6&&o.sigil==null?Outlands[o.set-6].tone.hue:art.hue}
}
class DivineLoadout{
 constructor(g){
  this.g=g;this.ready=0;this.surge=0;this.ward=0;this.drain=0;this.clear()
 }
 clear(){this.echo=null;this.pool=null;this.beat=0;this.surge=0;this.until=0;this.siphon=0}
 get empowered(){return this.until>this.g.clock?this.active?.a:-1}
 get skillBonus(){return this.empowered===3?1.35:1}
 sync(){
  const {g}=this,s=g.s
  this.pieces=s.equipped.map(o=>divinePiece(o,s,g.stars))
  const preferred=s.artFocus?.[s.job]
  const prev=this.active
  this.active=Number.isInteger(preferred)&&this.pieces[preferred]||this.pieces.filter(Boolean).sort((a,b)=>b.level-a.level||b.o.power-a.o.power)[0]
  if(prev?.o!==this.active?.o||prev?.level!==this.active?.level)this.clear()
 }
 get cooldown(){return 14-(this.active?.level||0)*.54-this.level(5)*.35}
 get left(){return Math.max(0,this.ready-this.g.clock)}
 level(i){return this.pieces[i]?.level||0}
 bonus(){
  const {g}=this,level=this.level(0)
  if(this.empowered===2&&this.siphon<=g.clock){
   this.siphon=g.clock+.6;g.hp=Math.min(g.max,g.hp+.04*g.max)
  }
  if(!level||++this.beat%4)return 1
  this.g.emit('gift',{text:'劍鳴',slot:0})
  return 1.12+.08*level
 }
 defend(){
  const level=this.level(1)
  if(level)this.g.rage=Math.min(100,this.g.rage+6+level*3)
 }
 absorb(d){
  const {g}=this,level=this.level(2)
  if(this.empowered===1)d=Math.round(d*.68)
  if(!level||g.clock<this.ward||g.hp-d>g.max*.4)return d
  this.ward=g.clock+18
  g.emit('gift',{text:'護心',slot:2})
  return Math.round(d*(.8-.07*level))
 }
 kill(){
  const {g}=this,level=this.level(3)
  if(!level||g.clock<this.drain||g.hp<=0||g.hp>=g.max)return
  this.drain=g.clock+1;g.hp=Math.min(g.max,g.hp+g.max*(2+level)*.01)
  g.emit('gift',{text:'戰意',slot:3})
 }
 valid(m){
  const g=this.g
  if(!m||m.dead||m.fled||m.life<=0||m.player&&m.side!==-1)return false
  if(m.overlord)return !!g.contest&&(g.contest.canAuto||!g.auto&&g.clock<=g.manualUntil)
  return !m.boss||(!m.throne&&!g.auto&&g.clock<=g.manualUntil)||(m.wild?g.sweepWild:g.sweepBoss)
 }
 nearby(h,r){
  return this.g.targets().filter(v=>this.valid(v)&&dist(v,h)<=r&&this.g.land.clear(h,v))
 }
 cast(auto=false){
  const g=this.g,p=this.active,h=g.hero
  if(!p||this.left||g.wait||g.stun||auto&&(!g.auto||g.s.autoArt===false))return false
  if(!auto)g.manualAttack()
  const {a,level}=p
  const group=this.nearby(h,a===1||a===2?4.3:6.4).sort((m,n)=>dist(m,h)-dist(n,h))
  if(!group.length||auto&&!group.some(m=>m.elite||m.player)&&group.length<3)return false
  const mark=group.includes(g.target)?g.target:group[0],angle=aimAngle(h,mark),duel=g.social.duel
  const impact=posePoint(mark),power=Math.round(g.atk*(22300+level*7300))
  let victims=group
  if(a===0)victims=group.filter(v=>Math.cos(aimAngle(h,v)-angle)>.53)
  if(a===3)victims=this.nearby(impact,2.45)
  if(a===4)victims=[mark]
  if(a===5){
   victims=[mark]
   while(victims.length<3+level){
    const prev=victims.at(-1),next=g.nearest(g.mobs,prev,m=>this.valid(m)&&!victims.includes(m)&&dist(m,prev)<=3.6&&g.land.clear(prev,m))
    if(!next)break
    victims.push(next)
   }
  }
  this.ready=g.clock+this.cooldown
  this.until=g.clock+p.duration
  if(p.duration&&a===4)g.cds[4]=0
  g.strike=.34;g.face=mark.x>=h.x?1:-1;g.target=mark
  if(a===2)g.hp=Math.min(g.max,g.hp+g.max*Math.min(.38,victims.length*(.043+.017*level)))
  if(a===3)this.pool={...impact,until:g.clock+3.1,next:g.clock+.6,power:Math.round(power*.16)}
  if(a===4)this.echo={until:g.clock+4+level*.42,next:g.clock+.5,power:Math.round(power*.29)}
  if(a===5)g.rage=Math.min(100,g.rage+victims.length*8)
  g.emit('divine',{a,level,angle,origin:posePoint(h),impact,points:victims.map(posePoint)})
  for(const v of victims){
   if(a===1&&!v.boss&&!v.structure)v.stopped=Math.max(v.stopped||0,1.1+level*.18)
   if(!auto)g.stagger(v,25)
   g.hit(v,Math.round(power*[1.23,.75,.84,1,.52,.89][a]),true)
   if(duel&&g.social.duel!==duel)break
  }
  return true
 }
 tick(){
  const {g,pool,echo}=this
  if(pool&&pool.until<=g.clock)this.pool=null
  if(echo&&echo.until<=g.clock)this.echo=null
  if(this.pool&&pool.next<=g.clock){
   pool.next=g.clock+.6
   for(const m of this.nearby(pool,2.45))g.hit(m,pool.power,false)
  }
  if(this.echo&&echo.next<=g.clock){
   echo.next=g.clock+.87
   const group=this.nearby(g.hero,5.5),mark=group.includes(g.target)?g.target:group[0]
   if(!mark)return
   for(const side of [-1,1]){
    const v=side===1?group.find(m=>m!==mark)||mark:mark
    if(!this.echo||!this.valid(v))continue
    g.emit('echoHit',{v,side})
    g.hit(v,echo.power,false)
   }
  }
 }
}

const chapterCaps=[40,65,90,120,150,180]
// V18 每級只要 80 + 16 × 等級。若直接寫入超凡經驗，舊版會每次撿取都升一級。
// 只在存檔邊界縮放，另存精確餘額，戰鬥及離線結算一直用同一套數值。
// 等級越高，中間的乘積越容易超出精確整數範圍。只有換算用大整數，存檔仍然用數字。
const legacyProgress=(level,xp)=>Number(BigInt(xp)*BigInt(baseCost(level))/BigInt(cost(level)))
function ascendedProgress(level,xp){
 const base=BigInt(baseCost(level))
 return Number((BigInt(xp)*BigInt(cost(level))+base-1n)/base)
}
function storeProgress(s){
 const {level,xp}=s
 if(!Number.isSafeInteger(level)||!Number.isSafeInteger(xp)||xp<0||xp>=cost(level))return s
 if(level<chapterCaps.at(-1)||level===chapterCaps.at(-1)&&s.journey?.chapter<6)return s
 return {...s,xp:legacyProgress(level,xp),ascendedXp:{level,xp}}
}
function readProgress(s){
 if(!Number.isSafeInteger(s.level)||!Number.isSafeInteger(s.xp)||s.xp<0)return
 const last=s.ascendedXp
 if(last===undefined){
  // 未有江湖誌及版本標記的 V18 超凡角色，用原本百分比接續，絕不把儲備當成多級。
  if(s.chosen&&!s.build&&!s.journey&&s.level>chapterCaps.at(-1)&&s.xp>0&&s.xp<baseCost(s.level)){
   s.xp=ascendedProgress(s.level,s.xp)
  }
  return
 }
 delete s.ascendedXp
 if(!Number.isSafeInteger(last?.level)||last.level<chapterCaps.at(-1)||last.level>s.level||
    !Number.isSafeInteger(last.xp)||last.xp<0||last.xp>=cost(last.level))return
 const same=last.level===s.level,delta=s.xp-(same?legacyProgress(last.level,last.xp):0)
 if(delta<0)return
 // V24.1 會更新 build，用新版單位。V18 升級後只換算新一級的餘額。
 const earned=s.build==='24.1'||s.xp>=baseCost(s.level)?delta:ascendedProgress(s.level,delta)
 const total=(same?last.xp:0)+earned
 if(Number.isSafeInteger(total))s.xp=total
}
function startJourney(s,legacy=false){
 if(s.journey)return s.journey
 let chapter=0
 if(legacy){
  while(chapter<6&&(s.level>chapterCaps[chapter]||s.quests['f'+(chapter*6+5)]?.wins))chapter++
  for(const kit of Object.values(s.growth||{}))kit.inherited=kit.highest||0
 }
 return s.journey={chapter,seals:[],dust:legacy?500:0,stones:0,voucher:legacy,legend:legacy,executed:false,moon:0}
}
function offlineCredit(seconds){return Math.floor(Math.min(28800,seconds)+Math.min(14400,Math.max(0,seconds-28800))*.4)}
// The worker and the screen advance the same simulation. Positions kept for
// interpolation live outside the game and never enter a save or a hit test.
class BattleClock{
 static step=.05
 constructor(){this.left=0;this.previous=new WeakMap();this.stops=[];this.frozenUntil=0}
 advance(dt,tick){
  this.left+=dt
  while(this.left+1e-9>=BattleClock.step){
   this.left=Math.max(0,this.left-BattleClock.step)
   if(tick(BattleClock.step)){this.left=0;break}
  }
  return this.left/BattleClock.step
 }
 remember(game){
  const keep=o=>{
   if(!o)return
   let at=this.previous.get(o)
   if(!at)this.previous.set(o,at={})
   at.x=o.x;at.y=o.y
  }
  keep(game.hero);keep(game.beast)
  const R=game.roads
  if(R?.visible){
   // Interpolate the people who share the player's camera. Never put the
   // previous display positions or paths in the save.
   const h=game.hero,near=v=>!v.dead&&Math.abs(v.x-h.x)<15&&Math.abs(v.y-h.y)<15
   for(const v of R.civilians)if(near(v))keep(v)
   for(const v of R.army)if(near(v))keep(v)
   for(const v of R.friends)if(near(v))keep(v)
   for(const v of R.shots)keep(v)
   for(const v of R.fx)if(v.kind==='body')keep(v)
  }
  for(const m of game.mobs)keep(m)
  for(const v of game.social.list)keep(v)
  if(game.social.street)for(const v of game.social.street.visiblePatrol)keep(v)
 }
 interpolate(o,k){
  const p=this.previous.get(o)
  if(!p||Math.abs(p[k]-o[k])>=1.5)return o[k]
  return p[k]+(o[k]-p[k])*this.left/BattleClock.step
 }
 // Count an overlapping interval in full until it leaves the rolling window.
 // Simultaneous hits extend the same freeze instead of stacking.
 stop(now,duration){
  this.stops=this.stops.filter(s=>s.end>now-1)
  const used=this.stops.reduce((n,s)=>n+s.length,0)
  const start=Math.max(now,this.frozenUntil)
  const length=Math.max(0,Math.min(now+duration-start,.14-used))
  if(length>1e-8){
   this.frozenUntil=start+length
   this.stops.push({length,end:this.frozenUntil})
  }
  return length
 }
}
class Adventure{
 get acc(){return this.timer.left}
 set acc(v){this.timer.left=v}
 // 舊版可以在已有江湖誌時升過 180。保留未完成章節及封印，唔好鎖死超凡角色。
 get levelCap(){return this.s.level>chapterCaps.at(-1)?Infinity:chapterCaps[this.s.journey?.chapter]??Infinity}
 // 超凡只加成新拾取的經驗。沿用原經驗單位，避免讀檔時把多年儲備一次過兌成幾千級。
 get xpRate(){
  const l=this.s.level
  return l>=chapterCaps.at(-1)&&l<this.levelCap?Math.max(1,Math.round(cost(l)/baseCost(l))):1
 }
 get killsToLevel(){return Math.ceil(Math.max(0,cost(this.s.level)-this.s.xp)/((10+this.tier)*this.xpRate))}
 get needsSeal(){return sealedGate(this.s,{n:this.s.n,d:this.s.raid})}
 gainLevels(){
  const s=this.s,start=s.level
  while(s.level<this.levelCap&&s.xp>=cost(s.level)){s.xp-=cost(s.level);s.level++}
  if(s.level!==start){this.rerate();this.hp=this.max;this.emit('level',s.level)}
 }
 breakthrough(region){
  const j=this.s.journey
  if(!j)return
  if(region!=null){j.seals[region]=true;j.stones++}
  const before=j.chapter
  while(j.chapter<6&&j.seals[j.chapter]){
   if(j.chapter===1&&!j.executed)break
   if(typeof Relics!=='undefined'&&!Relics.canPass(j))break
   j.chapter++
  }
  if(before!==j.chapter){this.gainLevels();this.rerate();this.emit('message','突破成功 · 儲備經驗已釋放')}
 }
 constructor(state,notify=()=>{}){
 readProgress(state)
 upgradeSave(state)
 if(state.chosen&&state.time)startJourney(state,true)
 this.timer=new BattleClock()
 this.s=state;this.emit=notify;this.clock=0;this.lastHit=-100;this.serial=0
 state.job??=0;state.chosen??=false;state.loadouts??={};state.jobKills??=state.k
 discardMismatchedUndo(state)
 state.practice??=[0,0,0,0,0];state.autoSkills??=[true,true,true,true,false]
 catalogGear(state);growthPlan(state)
 state.wild??={};recoverBestiary(state);state.relic??=-1;state.revivedAt??=-200
 this.resetEdge();this.auto=0;this.joy=point(0,0);this.press=false;this.face=1;this.rest=0;this.direction=0
 this.enter(state.n,state.raid,state.hard,true)
 if(typeof Roads!=="undefined"&&this.land)this.roads=new Roads(this)
 }
 quest(n=this.s.n,d=this.s.raid,h=this.s.hard){return this.s.quests[qKey(n,d,h)]??newQuest()}
 get kingReady(){return awaitsKing(this.s.n,this.s.raid,this.s.hard,this.q)}
 get gateRank(){return throneRank(this.s.raid,this.s.hard)}
 get sweepBoss(){return !this.needsSeal&&canSweep(this.kit,this.bossRule)}
 get sweepWild(){return canSweep(this.kit,this.wildRule)}
 get waitingBoss(){return this.type===8&&!this.q.done&&!this.sweepBoss}
 get idleMode(){return this.auto===2&&this.waitForGear?1:this.auto}
 get vaultFull(){return storedSpares(this.s)>=spareReserve}
 pauseIfFull(){
  if(!this.vaultFull)return false
  if(this.auto){
   this.cancel()
   this.emit('message','保管空間已滿 · 已停掛機，請去神裝寶庫整理散件')
  }
  return true
 }
 checkpoint(){
  // The worker, the main thread fallback and the live hero have exactly
  // one owner of unclaimed loot. The city scene has its own drop ledger.
  const s=this.s
  if(this.roads)s.roads=this.roads.save()
  s.pendingDrops=s.roads?.state?[]:this.pickups.map(o=>({...o}))
  s.pos=this.social.war?.returnPos||this.social.duel?.returnPos||{seed:this.land.seed,x:this.hero.x,y:this.hero.y}
  return s
 }
 farmTarget(m){return m.legend==null&&!m.dead&&(m.overlord?!!this.contest?.canAuto:!m.boss||(m.wild?this.sweepWild:this.sweepBoss))}
 open(n,d=false,h=false){
 if(n<0||n>=36)return false
 if(h)return !!this.quest(n,true,false).wins
 return n%6===0||!!this.quest(n-1,d,false).wins||!!this.quest(n,d,false).wins||(d&&!!this.quest(n,false,false).wins)
 }
 enter(n,d=false,h=false,restore=false){
 if(this.contest||this.social?.street?.battle||this.roads?.active)return false
 const s=this.s;if(!this.open(n,d,h))return false
 if(this.pickups)for(let o of this.pickups)if(!o.event)this.collect(o)
 if(!restore&&s.journey?.depth&&typeof Realm!=='undefined')Realm.extract(this,true)
 // A finished walk-in hunt stays in its map until the player chooses an exit.
 // Explicit travel must leave that terrain before building the destination.
 if(this.expedition?.walked)this.expedition=null
 this.selectRegion(n,d,h)
 this.build(restore)
 if(restore&&!s.roads?.state&&s.pendingDrops?.length){for(let o of s.pendingDrops)this.collect(o)}
 s.pendingDrops=[]
 return true
 }
 selectRegion(n,d,h){
 const s=this.s
 this.realm=null;this.legend=null;this.worldEvent=-1
 s.n=n;s.raid=d;s.hard=h
 if(!d)s.returnTo=n
 this.q=s.quests[qKey(n,d,h)]??=newQuest()
 this.region=Math.floor(n/6);this.r=Realms[this.region]
 this.wildId=wildIndex(n)
 this.effect=Frontiers[this.region]
 this.tier=tier(n,d,h);this.title=areaName(n,d)
 this.steps=d?9:7
 }
 build(restore=false,walking=false){
 if(!walking)this.resetEdge()
 const {s,q,r}=this,i=s.n%6,seed=this.expedition?.seed??(2741+s.n*127+(s.raid?7703+q.step*277:0)+(s.hard?99991:0))
 let t=this.expedition?.tile??r.terrain[s.raid?(i+q.step)%6:i]
 this.land=walking&&this.roads?.tile?.seed===seed?this.roads.tile:new Terrain(seed,r,t,s.raid,s.n);let L=this.land
 if(!walking)this.hero={...L.start}
 this.home={...L.start}
 this.roamer=null;this.contest=null;this.lordWatch=null;this.lordPlans=null;this.campKing=null
 this.waitForGear=false;if(!walking)this.manualUntil=0;this.bossReminder=-1
 this.bossRule=bossNeed(s.n,s.raid,s.hard);this.wildRule=bossNeed(s.n,false,false,'wild')
 if(restore&&s.pos?.seed===seed&&L.pass(s.pos.x,s.pos.y))this.hero=point(s.pos.x,s.pos.y)
 this.mobs=[];this.pickups=[];if(!walking)this.zones=[];this.nodes=[];this.way=[];this.target=null;this.follow=null;this.goTo=null;this.chasing=null
 if(!walking){
 this.cds=[0,0,0,0,0];this.rage=50;this.invul=1.6;this.guard=0;this.strike=0;this.repath=0;this.healCd=0;this.streak=0;this.stun=0;this.wait=0;this.petCd=0
 this.escort=null;this.defense=null;this.combo=0;this.blizzard=0;this.pulse=16;this.fire=0;this.cuts=0;this.souls=0;this.wild=null;this.hunting=false;this.braziers=[];this.refill=0;this.arrived=false;this.intent=null;this.danger=3
 this.resetClass();this.compute();this.hp=this.max
 }else{
  this.escort=this.defense=this.focus=this.wild=null;this.hunting=false;this.braziers=[]
  this.refill=0;this.arrived=false;this.intent=null;this.danger=3;this.compute()
 }
 // A warmed block owns its inhabitants. Adopting it never constructs another hero.
 if(walking&&L.population){
  Object.assign(this,L.population);delete L.population
 }else this.populate()
 if(s.raid&&this.region===1){
 for(let j=0;j<14;j++)this.braziers.push(this.randPoint(2))
 }
 if(this.expedition){this.type=9;this.quota=1;this.leader=null;this.nodes=[]}
 else this.assign()
 this.social=new Fellowship(this)
 this.roads?.connect()
 if(q.count>=this.quota&&!q.done)this.wait=.9
 if(!this.expedition&&!walking)this.emit('enter')
 }
 populate(){
 const {land:L,s,q,r}=this,seed=L.seed,i=s.n%6
 const rand=rng(seed*37)
 this.randPoint=(min=6,away=L.start)=>{
 let p;for(let j=0;j<200;j++){p=L.free[Math.floor(rand()*L.free.length)];if(dist(p,away)>=min&&dist(p,L.start)>5.4)break}return {...p}}
 this.npc={x:L.start.x-1.8,y:L.start.y-.7}
 for(let k=0;k<9;k++){
 let p=this.randPoint(8)
 if(!q.found.includes(k))this.nodes.push({...p,type:'chest',index:k,name:'秘寶箱'})
 }
 this.fieldDay=huntDay(Date.now())
 for(let k=0;k<46;k++){
 let p=k<3?point(10+k,L.start.y-1+(k%2)*2):this.randPoint(6)
 const m=this.spawn(p,0,k)
 m.spawnSeed=L.seed;m.slot=k
 if(!this.expedition){
  const slot=k%16
  // Repeated packs preserve every legacy species, even on short visits.
  if(slot<6){
   m.id=27+this.region*6+(slot+i+this.fieldDay)%6
  }else if(slot<9){
   const id=this.region*3+slot-6
   m.sprite='guard'+id;m.name=sentryNames[id];m.ranged=id%3===1
   continue
  }else m.id=r.mobs[(slot-9+i)%r.mobs.length]
  m.name=Beasts[m.id];m.ranged=bowBeasts.has(m.id)
 }
 }
 if(!this.expedition){
  const p=L.closest(point(L.start.x+8,L.start.y+(i%2?4:-4)))
  this.setRare(this.spawn(p,3,i),this.fieldDay)
 }
 }
 compute(){
 const s=this.s
 let power=0,mods=[0,0,0,0,0,0],sets=Array(setCount).fill(0)
 s.equipped.forEach(g=>{if(g){power+=g.power;mods[g.mod]++;sets[g.set]++}})
 let forge=s.forge.reduce((a,b)=>a+b,0),level=Math.min(180,s.level)
 this.growth=initGrowth(s)
 power+=bladeGain(this.growth,s.equipped[0])
 let gear=gearState(s)
 this.kit=bossKit(s,gear.resolve)
 this.stars=gear.stars;this.starCount=gear.total;this.resolve=gear.resolve;this.form=gear.form;this.currentJob=s.job
 this.outfit=updateMantle(this.growth,this.form)
 this.divine??=new DivineLoadout(this)
 this.divine.sync()
 let mix=1+(power+gear.total*1.5)/650+Math.sqrt(forge)*.038+Math.sqrt(level-1)*.085+Math.min(s.legacy,9)*.01
 let bonus=Math.max(...sets),extra=this.traits=wornTraits(sets)
 this.power=power;this.mods=mods;this.setBonus=bonus
 this.atk=mix*(s.equipped[0]?1+(this.growth.temper||0)*.025:1)*(1+extra.atk)*(1+Math.sqrt(this.growth.turns)*.009)*(1+this.q.bless[0]*.18+mods[5]*.04+(bonus>=4?.1:0))
 this.max=Math.round([12500,9650,10500][s.job]*mix*(1+extra.hp)*(1+.08*mods[2]+(bonus>=2?.1:0)))
 this.speed=3.55*(1+extra.move+this.q.bless[2]*.2+mods[0]*.05)
 this.vamp=(.004+extra.drain+this.q.bless[1]*.03+mods[1]*.004)*(this.expedition ? .25 : 1)
 if(typeof Relics!=='undefined')Relics.sync(this)
 this.rating=Math.round(9999*this.atk+this.max*.32)
 this.scale=1+this.tier*.096
 }
 rerate(){
 const before=this.form,beforeTurn=this.growth?.turns,same=this.currentJob===this.s.job,frac=this.hp/this.max
 this.compute();this.hp=clamp(frac*this.max,1,this.max)
 if(this.waitForGear&&this.auto===2&&waitingKings(this.s).some(gate=>autoGate(this.s,this.kit,gate))){
  this.waitForGear=false;this.auto=1;this.focus=null
 }
 if(this.contest&&this.auto&&!this.contest.canAuto)this.cancel()
 if(this.leader?.throne&&!this.sweepBoss&&this.kingReady){
  this.roamer=this.leader.roamer||null
  this.mobs=this.mobs.filter(m=>m!==this.leader)
  this.leader.remove=true;this.leader.dead=1;this.leader=this.focus=this.target=null
  this.cancelNav()
 }
 if(same&&this.form!==before)this.emit('transform',{before,after:this.form})
 else if(same&&beforeTurn!==this.growth.turns)this.emit('mantle',this.growth.turns)
 }
 get costume(){return this.growth.look>=0?this.growth.look:this.outfit}
 get palette(){return this.traits.tone||this.divine?.active?.art||allLooks[this.outfit]}
 get classic(){return this.s.job===0?this.growth.classic??-1:-1}
 artLevel(i){return spiritLevel(this.form,this.s.practice[i])}
 get companionName(){return BeastTitles[this.artLevel(2)]}
 setRare(m,day){
 const kind=rareIndex(this.s.n,day),id=63+kind
 this.fieldDay=day
 Object.assign(m,{id,rare:true,name:'珍獸・'+Beasts[id],ranged:kind!==0,logged:false,wind:0,attacking:0})
 }
 spawn(p,elite=0,k=rand(100)){
 const n=this.s.n%6,boss=elite===2
 const leaderId=n===5?KingIds[this.region]:this.s.raid?(this.s.n+this.region+this.q.step)%9:this.r.boss[n]
 const id=boss?leaderId:this.r.mobs[(k+n+this.q.step)%this.r.mobs.length]
 let strength=this.scale*(this.s.raid?1.14:1)*(this.s.hard?1.15:1)
 let life=Math.round((boss?920000:elite?211000:72000+(k%4)*6600)*strength*(this.s.n===0&&!this.s.raid&&this.q.step===0?.44:1))
 if(boss&&this.s.hard)life*=4
 if(elite===1&&this.tier>=32&&this.roads?.onFoot)life=Math.round(life*1.75)
 const random=this.fieldRandom||rnd
 let m={...p,origin:{...p},id,uid:++this.serial,elite,name:boss?Kings[id]:(elite?'精英・':'')+Beasts[id],boss,life,max:life,swing:1+random(),cd:1.6+random(),walk:random()*4,face:-1,flash:0,attacking:0,stopped:0,route:[],timer:0,patrol:null,dead:0,ranged:!boss&&bowBeasts.has(id)}
 if(!this.s.k&&!this.s.raid&&!this.s.n&&!elite&&k===0)m.life=m.max=9999
 this.mobs.push(m);return m
 }
 order(){
 const i=this.s.n%6,region=Math.floor(this.s.n/6)
 if(this.s.raid){
 let a=[0,1,2,3,4,5,6,7]
 return [...a.slice((i*3+region)%8),...a.slice(0,(i*3+region)%8),8]
 }
 return [0,...[[2,3,4,5,7],[1,2,5,6,7],[3,1,4,6,7],[6,4,2,5,7],[5,3,6,1,7],[1,6,2,4,7]][(i+region)%6],8]
 }
 assign(){
 const {q,s,land:L}=this
 this.type=this.order()[q.step]
 this.nodes=this.nodes.filter(a=>a.type==='chest')
 this.escort=null;this.defense=null
 this.mobs=this.mobs.filter(m=>m.wild||m.rare||!m.elite&&!m.quest&&!m.summon)
 this.focus=null;this.leader=null;this.target=null;this.chasing=null;this.way=[];this.follow=null;this.goTo=null
 this.hazard=(s.n+q.step)%6
 this.quota=([33,32,10,8,6,6,9,8,1])[this.type]+(s.raid?[9,8,2,2,2,2,2,2,0][this.type]:0)
 if(s.n===0&&!s.raid&&q.step===0)this.quota=8
 if(!s.raid&&!this.wild){
 let v=this.spawn(L.closest(point(L.w-7,L.h-9)),2)
 this.wild=v;v.wild=true;v.id=this.wildId;v.name=WildNames[v.id];v.life=v.max=Math.floor(1350000*this.scale)
 }
 if(q.done){this.type=9;this.quota=1;this.leader=this.spawn(L.gate,2);return}
 let r=rng(L.seed*61+q.step)
 const place=(k,far=6)=>{
 let p
 for(let j=0;j<100;j++){
 p=L.free[Math.floor(r()*L.free.length)]
 if(dist(p,L.start)>far&&!this.nodes.some(t=>dist(p,t)<3))break
 }
 return {...p}
 }
 const node=(p,name,type='goal')=>this.nodes.push({...p,name,type})
 switch(this.type){
 case 1:for(let i=0;i<6;i++)node(place(i),'伏兵營');break
 case 2:case 3:case 6:
 for(let j=0;j<this.quota;j++){
 let p=place(j)
 if(j>=q.count)node(p,['失落寶匣','被困村民','','','鎮魔石'][this.type-2])
 }
 break
 case 4:this.makeEscort();break
 case 5:node({...L.gate},'守護靈碑');break
 case 7:for(let i=q.count;i<this.quota;i++)this.spawn(place(i),1,i);break
 case 8:if(!this.kingReady)this.leader=this.spawn(L.gate,2);break
 }
 if([1,3,4,5,6].includes(this.type)&&!q.done&&q.sub){
 if(this.type===5||this.type===4)this.nodes=this.nodes.filter(n=>n.type!=="goal");else if(this.type!==1)this.nodes.splice(this.nodes.findIndex(n=>n.type==="goal"),1)
 this.wave(this.hero,q.sub)
 }
 }
 makeEscort(){
 const L=this.land
 this.escort={...this.hero}
 const k=this.q.count,r=rng(L.seed+51*k)
 const end=k===this.quota-1?L.gate:L.closest(point((k%2?.12:.87)*L.w,(.08+.84*r())*L.h))
 this.nodes.push({...end,name:'接應點 '+(k+1),type:'goal'})
 if(!this.q.sub)for(let i=0;i<3;i++){
 let sentry=this.spawn(L.closest(point(end.x+i-1,end.y+1)))
 sentry.summon=true
 }
 }
 wave(p,num){
 this.q.sub=num
 for(let j=0;j<num;j++){
 let a=Math.PI*2*j/num
 let m=this.spawn(this.land.closest({x:p.x+Math.cos(a)*2.5,y:p.y+Math.sin(a)*2.5}),0,j)
 m.quest=true;m.alert=12
 }
 }
 get label(){
 if(this.contest)return this.contest.boss.name
 if(this.social?.war)return this.social.mission
 if(this.social?.duel)return '擊敗 '+this.social.duel.v.name
 let t=this.type,q=this.q
 if(q.done)return '地區已平定 · 前往下一站'
 if(this.kingReady)return (this.sweepBoss?'可掛機 · ':'親自迎戰 ')+Kings[KingIds[this.region]]
 if(this.waitingBoss)return '手動斬殺 '+this.leader?.name
 if(q.sub)return '清剿守衛 · 餘下 '+q.sub+' 隻'
 return [ '擊倒妖獸','搜剿伏兵','尋找寶匣','救出村民','護送鏢車','守護靈碑','破除魔石','追殺精英','斬殺'+this.leader?.name ][t]+'　'+q.count+'/'+this.quota
 }
 get extra(){
 let w=this.social?.war,u=this.social?.duel
 if(u?.tell)return ['打橫閃避','斜行避火','離開吸血陣'][u.tell.job]+'　或格擋'
 if(u?.open>0)return '破綻 '+u.open.toFixed(1)+' 秒 · 傷害 +38%'
 if(w?.boost>0)return '擂鼓助戰 '+Math.ceil(w.boost)+' 秒 · 傷害 +42%'
 if(w)return w.aim?'點地面瞄準 · 10 格內':(w.contested?'敵軍佔優 · 清場！':'擊敗 '+w.kills+' 人 · 點此指揮')
 if(u)return u.round?'手動連擊 · 三擊重創':'單挑 · 每日首勝獲神裝'
 if(this.kingReady||this.waitingBoss)return this.sweepBoss?'神裝達標 · 可掛機或親自迎戰':this.needsSeal&&canSweep(this.kit,this.bossRule)?'神裝達標 · 要親手突破':'裝備未達標 · 點任務睇差幾多'
 return this.s.raid?'第 '+(this.q.step+1)+' 層 · '+floorNames[this.q.step]+' · '+Hazards[this.hazard]:this.r.scenes[this.s.n%6]
 }
 nearest(a,p=this.hero,ok=()=>true){
 let best=null,d=Infinity
 for(let o of a)if(ok(o)){let len=dist(o,p);if(len<d){d=len;best=o}}
 return best
 }
 objective(){
 if(this.contest)return this.contest.guide
 if(this.social?.war)return this.social.siegeGoal
 if(this.social?.duel)return this.social.duel.v
 if(this.q.done||this.kingReady&&!this.leader)return this.land.gate
 if(this.q.sub)return this.nearest(this.mobs,this.hero,m=>m.quest&&!m.dead)
 if(this.type===8)return this.leader
 if(this.type===7)return this.nearest(this.mobs,this.hero,m=>m.elite===1&&!m.dead)
 if(this.type===0)return this.nearest(this.mobs,this.hero,m=>!m.dead&&!m.wild)
 return this.nearest(this.nodes,this.hero,a=>a.type==='goal')
 }
 move(who,dx,dy,amount){
 const length=Math.hypot(dx,dy)
 if(!length)return false
 const k=Math.min(amount/length,1)
 let x=who.x+dx*k,y=who.y+dy*k,oldx=who.x,oldy=who.y
 if(this.land.pass(x,y)){who.x=x;who.y=y}else if(this.land.pass(x,oldy))who.x=x
 if(this.land.pass(who.x,y))who.y=y
 if(Math.abs(dx)>.025)who.face=Math.sign(dx)
 return oldx!==who.x||oldy!==who.y
 }
 followPath(actor,path,amt){
 if(!path.length)return false
 let p=path[0]
 if(dist(actor,p)<=waypointReach){path.shift();p=path[0]}
 if(!p)return false
 return this.move(actor,p.x-actor.x,p.y-actor.y,amt)
 }
 route(p){
 this.goTo=p;this.way=this.land.path(this.hero,p);this.repath=.75
 }
 cancel(){
 this.auto=0;this.waitForGear=false;this.focus=null;this.hunting=false;this.chasing=null;this.goTo=null;this.way=[];this.follow=null;this.intent=null;this.press=false
 }
 manualAttack(){if(!this.auto)this.manualUntil=this.clock+4.5}
 tap(p,m=null,action=null){
 this.cancel()
 if(m){this.target=m;this.chasing=m;this.manualAttack()}
 else{this.intent=action;this.route(this.land.closest(p))}
 }
 get job(){return Jobs[this.s.job]}
 changeJob(id){
 const s=this.s
 if(!Jobs[id]||this.social?.street?.battle||this.social?.war||this.social?.duel||this.contest)return
 startJourney(s);s.chosen=true
 if(s.job===id){this.rerate();return}
 for(let o of this.pickups)if(!o.event)this.collect(o)
 this.pickups=this.pickups.filter(o=>o.event);s.pendingDrops=[]
 s.loadouts[s.job]=Object.fromEntries(loadoutFields.map(k=>[k,s[k]]))
 s.job=id
 let kit=s.loadouts[id]
 if(!kit)kit={equipped:Array(6).fill(null),library:{},bag:[],forge:Array(6).fill(0),practice:[0,0,0,0,0],autoSkills:[true,true,true,true,false],wear:true,jobKills:0,pity:0,first:true}
 delete s.vaultGear
 delete s.recycled // New jobs and older saves may have no undo record.
 Object.assign(s,kit)
 delete s.loadouts[id];growthPlan(s);this.growWait=0
 this.resetClass()
 if(!this.roads?.active){this.guard=0;this.strike=0;this.rage=50;this.cds=[0,0,0,0,0]}
 this.cancelNav();this.rerate()
 this.emit('profession',id)
 }
 trainBlade(){
 if(this.s.equipped[0])this.growth.bladeKills=Math.min(TemperKills.at(-1),(this.growth.bladeKills||0)+1)
 }
 temper(){
 const offer=temperOffer(this.s)
 if(!offer.ready)return false
 this.s.gold-=offer.cost;this.s.jade-=offer.jade
 this.growth.temper=offer.n+1
 this.rerate()
 return true
 }
 resetClass(){
 this.walls=[];this.beast=null;this.castId=0;this.petCd=1.25
 for(let e of this.mobs){e.poison=0;e.dot=0}
 }
 train(i){
 const p=this.s.practice
 const previous=this.artLevel(i)
 if(skillRank(++p[i])>skillRank(p[i]-1))this.emit('practice',i)
 if(this.artLevel(i)>previous)this.emit('skillUp',i)
 this.castId=i
 }
 improve(all=false){
 const r=autoSpend(this.s,all)
 if(r){this.rerate();this.emit('improved',r)}
 return r
 }
 factor(i){return (1+lessonBonus(this.s.studies[this.s.job][i]))*(1+(skillRank(this.s.practice[i])-1)*.07)*(1+.03*this.artLevel(i))}
 empowered(){return this.setBonus>=6}
 automate(victim){
 const flags=this.s.autoSkills,h=this.hero,j=this.s.job
 const danger=this.zones.some(z=>z.left<.64&&(z.path?.action==='lane'?pathDistance(h,z.path.from,z.path.to):dist(z,h))<z.radius)
 if(flags[1]&&!this.cds[1]&&(this.hp<this.max*(j===2?.72:.68)||danger||victim?.elite&&j===1))this.skill(1)
 if(flags[4]&&!this.cds[4]&&danger&&!this.guard)this.skill(4)
 if(flags[2]&&!this.cds[2]&&(j===2||victim)&&(j||!this.s.first))this.skill(2)
 if(flags[3]&&victim&&!victim.dead&&this.rage>=100)this.skill(3)
 }
 castWall(at){
 const h=this.hero
 let p=at||this.aim()||this.nearest(this.mobs,h,e=>!e.dead&&dist(e,h)<6&&this.land.clear(h,e))||point(h.x+this.face*1.65,h.y)
 let dx=p.x-h.x,dy=p.y-h.y,angle=Math.atan2(dy,dx),len=Math.min(Math.hypot(dx,dy),5.6)
 let center=point(h.x,h.y)
 for(let d=0;d<=len+.0001;d+=.15){
 let next=point(h.x+d*Math.cos(angle),h.y+d*Math.sin(angle))
 if(!this.land.pass(next.x,next.y))break
 center=next
 }
 const level=this.artLevel(2)
 const segments=wallOffsets(level,this.empowered()).map(([along,side])=>point(
 center.x+Math.cos(angle)*along-Math.sin(angle)*side,
 center.y+Math.sin(angle)*along+Math.cos(angle)*side)).filter(a=>this.land.clear(center,a))
 this.walls.push({segments,ttl:8,pulse:0,level,form:this.outfit,radius:(this.empowered()?1.36:1.14)+level*.045,damage:Math.round((3220+this.mods[3]*430)*this.atk*this.factor(2)*(this.empowered()?1.35:1))})
 this.emit('firewall',center)
 }
 summon(){
 const h=this.hero
 if(!this.beast){
 this.beast={...h,face:this.face,path:[],cd:0,fury:0,hit:0,run:false,timer:0,swings:0}
 this.emit('message',this.companionName+' 出戰')
 }else{
 this.beast.fury=6;this.beast.cd=0
 this.emit('message',this.companionName+' 狂暴！')
 }
 this.emit('summon',this.beast)
 }
 targets(){return this.roads?.d.red?this.mobs.concat(this.roads.near(this.hero,12)):this.mobs}
 classTick(dt){
 const h=this.hero,j=this.s.job
 if(j===1){
 for(let w of this.walls){
 w.ttl-=dt;w.pulse-=dt
 if(w.pulse<=0){
 w.pulse+=.5
 for(let m of [...this.targets()])if(!m.dead&&w.segments.some(a=>dist(a,m)<w.radius&&this.land.clear(a,m)))this.hit(m,Math.round(w.damage*this.divine.skillBonus),false)
 }
 }
 this.walls=this.walls.filter(a=>a.ttl>0)
 }
 if(j!==2)return
 for(let m of [...this.mobs])if(!m.dead&&m.poison>0){
 m.poison-=dt;m.dot-=dt
 if(m.dot<=0){m.dot+=.75;this.hit(m,Math.round(4880*this.atk*this.factor(3)*this.divine.skillBonus),false)}
 }
 const b=this.beast
 if(!b)return
 b.cd-=dt;b.fury=Math.max(0,b.fury-dt);b.hit=Math.max(0,b.hit-dt);b.timer-=dt
 if(dist(b,h)>9){Object.assign(b,point(h.x,h.y));b.path=[];b.timer=0}
 let target=this.target
 if(!target||target.dead||dist(target,h)>6.75)target=this.nearest(this.targets(),b,m=>!m.dead&&dist(m,h)<5&&this.land.clear(h,m))
 let dest=target||h,d=dist(b,dest),clear=this.land.clear(b,dest)
 b.run=false
 if(Math.abs(dest.x-b.x)>.05)b.face=Math.sign(dest.x-b.x)
 if(d>(target?1.54:1.26)||!clear){
 if(clear)b.run=this.move(b,dest.x-b.x,dest.y-b.y,dt*5.4)
 else{
 if(b.timer<=0||!b.path.length){b.path=this.land.path(b,dest);b.timer=.45}
 b.run=this.followPath(b,b.path,dt*5.4)
 }
 }
 if(target&&d<1.99&&clear&&b.cd<=0){
 const stage=this.artLevel(2)
 b.cd=(b.fury?.48:.78)-stage*.024;b.hit=.32;b.swings++
 let aoe=b.swings%(stage>=2?2:3)===0||b.fury>0||stage===4
 const power=(aoe?12200:9650)+this.mods[3]*840
 this.emit('beastHit',{b,target,aoe,stage})
 for(let m of [...this.targets()]){
 if(m.dead||m!==target&&(!aoe||dist(target,m)>beastRadius(stage)||!this.land.clear(target,m)))continue
 const resist=m.overlord&&this.expedition?.depth>=3 ? .67 : 1
 if(b.venom>this.clock){m.poison=6;m.dot=.5}
 this.hit(m,Math.round(power*this.atk*this.factor(2)*(this.empowered()?1.5:1)*resist*this.divine.skillBonus),aoe)
 }
 if(this.empowered()&&aoe)this.hp=Math.min(this.max,this.hp+this.max*(this.expedition ? .009 : .035))
 }
 }
 aim(){
 let m=this.target
 if(this.roads?.d.red&&!this.auto){
  const enemy=this.nearest(this.roads.near(this.hero,this.job.range),this.hero,v=>this.land.clear(this.hero,v))
  if(enemy)return enemy
 }
 if(m?.world===true)m=null
 const squad=this.social.street?.battle?.squad
 if(squad&&(!m?.hunter||m.dead||dist(this.hero,m)>this.job.range||!this.land.clear(this.hero,m))){
  const v=this.nearest(squad.members,this.hero,a=>!a.dead&&dist(this.hero,a)<this.job.range&&this.land.clear(a,this.hero))
  if(v)return v
 }
 if(!m||m.dead||this.auto&&!this.farmTarget(m)||dist(this.hero,m)>this.job.range||!this.land.clear(this.hero,m))m=this.nearest(this.mobs,this.hero,a=>!a.dead&&(!this.auto||this.farmTarget(a))&&dist(this.hero,a)<this.job.range&&this.land.clear(a,this.hero))
 return m
 }
 callKing(){
 if(!this.kingReady||this.leader||!this.sweepBoss)return
 const m=this.spawn(this.land.gate,2)
 m.id=KingIds[this.region];m.name=Kings[m.id];m.throne=true
 m.life=m.max=Math.round(m.max*(1.6+this.gateRank*.4))
 m.roamer=this.roamer;this.roamer=null
 this.leader=m;this.focus=null
 this.emit('kingArrived',m)
 }
 navigate(dt){
 let h=this.hero,m,p,range=0,spd=this.speed*dt*(this.blizzard>0?.62:1)
 if(this.divine.surge>this.clock)spd*=1.10+this.divine.level(4)*.04
 let manual=this.joy.x||this.joy.y
 if(manual){
 this.cancelNav();this.moving=this.move(h,this.joy.x,this.joy.y,spd)
 this.direction=this.joy.y;this.face=h.face||1
 }else{
 if(this.press&&!this.roads?.city&&!this.roads?.d.red&&!this.chasing&&!this.aim())this.chasing=this.nearest(this.mobs,h,a=>!a.dead)
 if(this.auto&&this.contest){
 if(!this.contest.canAuto){this.cancel();return}
 if(!this.contest.boss.dead)m=this.contest.boss
 else p=this.contest.nearestDrop()
 }else if(this.auto&&(this.social.war||this.social.duel)){
 const objective=this.objective()
 if(objective?.life)m=objective
 else p=objective
 }else if(this.auto){
 if(this.hunting&&!this.sweepWild){this.cancel();this.emit('message','越境首領要親自打 · 點技能追擊');return}
 if(this.auto===1&&!this.hunting){
  if(this.q.done||this.kingReady&&!this.sweepBoss){this.next();return}
  if(this.kingReady)this.callKing()
 }
 const farming=this.auto===2||this.waitingBoss
 if(this.hunting&&this.wild&&!this.wild.dead)this.focus=this.wild
 else if(!this.focus||(this.focus.uid?!this.farmTarget(this.focus)||this.focus.remove||this.q.sub&&!this.focus.quest||!farming&&this.type===8&&this.focus!==this.leader:!this.nodes.includes(this.focus)||this.q.sub)){
 this.focus=farming?this.nearest(this.mobs,h,a=>this.farmTarget(a)):this.objective()
 }
 let goal=this.focus
 if(goal?.life)m=goal
 else if(goal)p=goal
 else m=this.nearest(this.mobs,h,a=>this.farmTarget(a))
 if(this.auto===1&&!this.hunting&&this.type!==0&&this.aim()&&!this.q.sub&&this.type!==8){
 const near=this.nearest(this.mobs,h,a=>this.farmTarget(a)&&a.alert>0&&dist(h,a)<1.65&&this.land.clear(h,a))
 if(near){m=near;p=null}
 }
 }else if(this.chasing&&!this.chasing.dead)m=this.chasing
 else p=this.goTo
 if(m){
 this.target=m;p=m;range=this.s.job?this.job.range-.55:1.62
 }
 const reach=m?range+.09:waypointReach
 if(p&&dist(h,p)>reach||m&&!this.land.clear(h,m)){
 if(!this.way.length||this.follow!==p||this.repath<=0){
 this.route(p);this.follow=p
 if(dist(h,p)<1.6&&this.land.clear(h,p))this.way=[point(p.x,p.y)]
 }
 let v=this.way[0]
 if(v)this.direction=(v.y-h.y)/(dist(h,v)||1)
 this.moving=this.followPath(h,this.way,spd*(this.type===4&&this.auto===1&&!this.social.war?.75:1))
 this.face=h.face||this.face
 }else{
 this.moving=false;this.way=[];this.goTo=null;this.follow=null
 if(this.intent){this.emit('interact',this.intent);this.intent=null}
 }
 }
 if(this.chasing?.dead)this.cancelNav()
 if(this.auto||this.press||this.chasing){
 const victim=this.aim()
 if(this.auto){
  this.automate(victim)
  if(this.auto&&victim&&!victim.dead&&!this.social.duel)this.divine.cast(true)
 }
 if((victim&&!victim.dead||this.roads?.d.red&&this.press)&&!this.cds[0]){
  const manualRing=this.social.duel?.round
  if(this.press&&!this.auto)this.manualAttack()
  this.skill(0,null,this.press)
  if(manualRing)this.cancelNav()
 }
 }
 }
 cancelNav(){this.hunting=false;this.chasing=null;this.goTo=null;this.way=[];this.follow=null;this.intent=null}
 resetEdge(){
 this.divine?.clear()
 this.slides?.clear();this.sweepAngle=null;this.nextDodge=0;this.link=-1;this.ember=null;this.slowUntil=0;this.comboId=-1;this.chargedUntil=0
 this.parryUntil=this.counterUntil=this.chainUntil=-1;this.chain=0
 }
 // Only fresh input and a held attack may build the chain. Chasing and
 // farming use the same skill code but cannot bank counters.
 manualSkill(i,at=null){
 this.manualAttack()
 this.skill(i,at,true)
 this.roads?.limitHealing()
 }
 edge(target){
 const counter=this.counterUntil>=this.clock
 this.chain=this.clock<=this.chainUntil?this.chain+1:1
 this.chainUntil=this.clock+1.35
 if(this.chain<3&&!counter)return 1
 this.chain=0;this.counterUntil=-1
 const finish=target.player&&target.side===-1&&target.life<=target.max*.18
 this.rage=Math.min(100,this.rage+(counter?22:9))
 const bonus=counter?2.45:1.75
 if(counter&&this.dodge){this.stagger(target,35);this.emit('edge',{target,kind:'極限反擊',strong:true});return bonus}
 this.emit('edge',{target,kind:finish?'斬決':counter?'破招反擊':['三連斬','連珠焰','追魂符'][this.s.job],strong:counter||finish})
 return bonus
 }
 skill(i,at=null,manual=false){
 if(this.stun||this.wait||this.cds[i]>0)return
 const h=this.hero,j=this.s.job
 manual=manual&&!this.auto
 if(i===3&&this.rage<100){this.emit('message','怒氣儲滿先可以施放'+this.job.skills[3]);return}
 let m=this.aim()
 if(i===0&&!m&&!this.roads?.d.red&&!this.joy.x&&!this.joy.y){
 this.chasing=this.roads?.city?null:this.nearest(this.mobs,h,a=>!a.dead)
 if(this.chasing){this.target=this.chasing;return}
 this.cds[0]=.32;this.strike=.22;this.emit(j?'miss':'cut',h);return
 }
 const link=manual?this.linkSkill(i):-1
 if(i===3)this.rage=this.traits.rage
 this.cds[i]=this.job.cd[i]*(1-(i===4?Math.min(.6,this.traits.dash):i?this.traits.haste:0))
 if(i===4&&this.divine.empowered===4)this.cds[i]*=.5
 if(i===0&&this.divine.empowered===5)this.cds[i]*=.65
 if(!i)this.cds[i]=Math.max(.01,this.cds[i]-(this.overrun||0))
 if(manual&&this.s.journey){
  const recent=this.s.journey.fights??=[]
  recent.push(i,this.hp<this.max*.35?5:6,m?7+Math.min(4,Math.floor(dist(m,this.hero))):11)
  if(recent.length>150)recent.splice(0,3)
 }
 if(this.bonuses)Relics.cast(this,i)
 if(i!==0||m)this.train(i)
 let mult=this.factor(i),stage=this.artLevel(i)
 if(i===2||i===3)mult*=this.divine.skillBonus
 const field=manual&&this.roads?.openField,streak=field?this.roads.d.chain:0
 if(field&&!this.roads.d.red){
  if(!i&&streak>=50)this.cds[0]*=.75
  if(i&&streak>=300)this.cds[i]*=.72
 }
 if(manual&&this.roads?.d.red){
  this.roads.swing(i,mult,at?aimAngle(h,at):null)
  if(m?.world===true)m=null
 }
 if(manual&&(i===1||i===4)){
  this.dodge=i===4
  this.parryUntil=this.clock+(this.acc||0)+(i===1?GuardTime.shield:GuardTime.dash)+(this.bonuses?.[17]||0)/10
  if(this.dodge&&this.clock<this.nextDodge)this.parryUntil=-1
 }
 if(i===4){
 let from=this.departure=point(h.x,h.y)
 let dx=this.joy.x||(!this.joy.y?this.face:0),dy=this.joy.y
 let length=[13,17,12][j]
 // An untargeted follow-up in a held field combo should not shove its
 // owner across the town entrance after the last monster falls. Steering,
 // ordinary traversal, a standalone dash and a wanted pursuit stay free.
 if(manual&&this.press&&!at&&!this.joy.x&&!this.joy.y&&dx<0&&h.x>=0&&h.x<.24*length&&
    this.roads?.enabled&&!this.roads.active&&!this.s.raid&&!this.expedition&&!this.contest){
  const foe=m||this.chasing||this.nearest(this.mobs,h,v=>!v.dead&&v.x>=0&&!v.player&&!v.structure)
  if(foe&&!foe.dead&&foe.x>=0){
   const dist=Math.hypot(foe.x-h.x,foe.y-h.y)
   dx=(foe.x-h.x)/(dist||1);dy=(foe.y-h.y)/(dist||1)
   length=Math.min(length,Math.floor(dist/.24))
  }
 }
 let vaulted=false
 for(let k=0;k<length;k++){
 if(!this.move(h,dx,dy,.24)&&manual&&!vaulted&&this.roads?.vault(dx,dy)){
  vaulted=true;k+=5
 }
 if(j===0)for(let a of this.mobs)if(!a.dead&&dist(a,h)<1.25&&!a.boss)a.stopped=1.45*mult
 }
 if(this.beast){this.beast.x=h.x;this.beast.y=h.y;this.beast.path=[]}
 this.invul=.65*mult
 if(this.divine.level(4))this.divine.surge=this.clock+2
 if(this.s.relic===3)this.erupt(h,2.4,28000)
 this.emit('dash',{...h,from});return
 }
 if(i===1){
 this.divine.defend()
 if(this.contest&&manual)this.contest.guardAt=this.clock+(this.acc||0)
 if(this.s.relic===1)for(let e of this.mobs)if(!e.dead&&dist(h,e)<4)e.stopped=3
 this.guard=[2.7,4,1.6][j]*mult;this.hp=Math.min(this.max,this.hp+this.max*(this.expedition?.depth>=3?[.2,.1,.24]:[.2,.1,.4])[j]*mult)
 this.emit('block',h);if(j===2)this.emit('heal',h);return
 }
 this.strike=i===3?.55:.24
 if(m){this.face=m.x>=h.x?1:-1;this.target=m}
 if(i===2){
 if(!m)m=this.nearest(this.mobs,h,a=>!a.dead&&dist(a,h)<5.8&&this.land.clear(a,h))
 if(j===1){
  this.castWall(at)
  const wall=this.walls.at(-1)
  if(manual)for(const v of this.mobs)
   if(!v.dead&&wall.segments.some(p=>dist(p,v)<wall.radius&&this.land.clear(p,v)))this.stagger(v,12)
 }
 if(j===2){
  this.summon()
  if(manual&&m)this.stagger(m,12)
 }
 if(this.s.relic===5)for(let e of this.mobs.filter(e=>!e.dead&&dist(h,e)<6&&this.land.clear(h,e)).slice(0,3)){
 this.emit('lightning',e);this.hit(e,Math.round(this.atk*14000),true)
 }
 if(j){this.rage=Math.min(100,this.rage+10);return}
 }
 const extreme=manual&&this.dodge&&this.counterUntil>=this.clock&&(!this.contest||this.clock<=this.manualUntil)
 let center=j&&m?m:h,crit=extreme||this.combo%5===0||rnd()<.17+this.traits.crit+this.mods[4]*.04
 let damage=0,list=[]
 const around=(p,r)=>this.mobs.filter(e=>!e.dead&&dist(p,e)<r&&this.land.clear(p,e))
 if(!j){
 if(i===0){
 list=around(h,2.38+stage*.12);damage=crit?13999:8950;this.emit('cut',h)
 }else if(i===2){
 let a=m?Math.atan2(m.y-h.y,m.x-h.x):this.face>0?0:Math.PI
 this.face=Math.cos(a)>=0?1:-1
 let reach=cleaveReach(stage),lanes=cleaveLanes(stage)
 let angles=Array.from({length:lanes},(_,n)=>a+(n-(lanes-1)*.5)*.23)
 list=around(h,reach).filter(o=>{
 let dx=o.x-h.x,dy=o.y-h.y
 return angles.some(t=>dx*Math.cos(t)+dy*Math.sin(t)>-.6&&Math.abs(dx*Math.sin(t)-dy*Math.cos(t))<1.4)
 })
 damage=(36600+this.mods[3]*2300)*(this.empowered()?1.5:1)
 if(list.length&&this.empowered())this.hp=Math.min(this.max,this.hp+this.max*(this.expedition ? .05 : .12))
 this.emit('cleave',{...h,a,angles,reach})
 }else{list=around(h,skillRange(0,stage));damage=67500;this.emit('ultimate',h)}
 }else if(i===0){
 if(m){
 list=j===1?around(m,1.35+stage*.1):[m]
 damage=(j===1?9950:7160)*(crit?1.6:1)
 this.emit(j===1?'fireball':'charm',{...m,from:{...h}})
 if(stage){
 const extra=around(h,this.job.range+.1).filter(e=>!list.includes(e)).sort((a,b)=>dist(m,a)-dist(m,b))
 for(let e of extra.slice(0,Math.ceil(stage/2))){
 list.push(e);this.emit(j===1?'fireball':'charm',{...e,from:{...h}})
 }
 }
 }
 }else if(j===1){
 list=around(center,skillRange(1,stage));damage=41800
 for(let e of list)e.stopped=e.boss?.8:2.75
 this.emit('blizzard',center)
 }else{
 list=around(center,skillRange(2,stage));damage=14600
 for(let e of list){e.poison=8;e.dot=.5}
 this.emit('poison',center)
 }
 if(!i&&streak>=100&&list.length){
  // Extend the actual hit list once. The shockwave cannot go through
  // a blocked tile or schedule a second drop from the same victim.
  const center=j&&m?m:h
  const radius=(j?1.35+stage*.1:2.38+stage*.12)+(streak>=3000?2.8:1)
  for(const e of around(center,radius))if(!e.player&&!e.structure&&!e.world&&!list.includes(e))list.push(e)
  if(streak>=3000)this.emit('fieldWave',{x:center.x,y:center.y,radius})
 }
 if(list.length){
 const front=list.includes(m)?m:list[0]
 const duel=this.social.duel
 const ready=manual&&(!this.contest||this.clock<=this.manualUntil)
 const edge=ready?this.edge(front):1
 const bonus=ready?this.divine.bonus():1
 this.combo++;this.lastHit=this.clock;this.rage=Math.min(100,this.rage+7+(i===2?8:0))
 for(let e of list){
 const instant=!j&&i===0&&e===m&&!e.elite
 const execute=this.divine.empowered===0&&e.life<e.max*.4?1.45:1
 let d=Math.round(damage*this.atk*mult*edge*bonus*execute*(i===0&&m&&e!==m?.62:1))
 if(field&&!e.player&&!e.structure&&!e.world){
  d=Math.round(d*(streak>=500?1.48:1)*(i===3&&streak>=1000?1.4:1)*(this.roads.d.invincible?1.08:1))
 }
 if(this.bonuses)d=Relics.strike(this,e,d,crit,i)
 if(ready&&i===0&&!e.elite&&!e.player&&!e.structure&&e===m&&(this.roads?.onFoot||this.s.level>=4*this.tier)){
  if(this.tier*3<this.s.level&&this.s.level>=40)d=Math.max(d,Math.ceil(e.life))
  else if(this.tier>=32){
   // Follow through faster against a regular field target. A strong weapon can still one-shot it.
   d*=[1.63,1.48,1.96][j]
   this.cds[0]=Math.min(.38,this.cds[0])
  }
 }
 if(instant&&(!ready||!this.roads?.onFoot||this.tier<32||e.player||e.structure))d=this.s.first?Math.max(9999,Math.ceil(e.life)):Math.max(d,Math.ceil(e.life))
 if(edge>1&&e===front&&e.player&&e.side===-1&&e.life<=e.max*.18)d=Math.max(d,Math.ceil(e.life))
 if(link===5&&e.stopped>0)d=Math.round(d*2.2)
 if(link===7&&e.poison>0){d+=Math.round(.7*e.poison/.75*4880*this.atk*this.factor(3));e.poison=0}
 if(ready){
  this.stagger(e,i===3?40:i===2?12:edge>1?14:4)
  if(i===3&&e.broken>this.clock&&!e.player&&!e.structure&&e.life<=e.max*(e.boss?.18:.25)){
   d=Math.max(d,Math.ceil(e.life*3));this.invul=Math.max(this.invul,.6)
   this.hp=Math.min(this.max,this.hp+.12*this.max);this.rage=Math.min(100,this.rage+30)
   if(this.s.journey){this.s.journey.executed=true;this.breakthrough()}
   this.slowUntil=Math.max(this.slowUntil,this.clock+.25)
   this.emit('finishMove',{m:e,job:j,seconds:this.s.noCinema?.18:this.s.seenFinish?.35:.6})
   this.s.seenFinish=true
  }
 }
 this.hit(e,d,instant||crit||i>0||edge>1,instant,false,field)
 if(ready&&(i===3&&!j||link===0||!i&&edge===1.75)){
  this.impulse(e,this.sweepAngle??aimAngle(h,e),link===2?14:i===3||link===0?10:7,d,undefined,link===2?.7:.35)
  if(!j&&!i&&e===front&&!e.dead)this.move(h,e.x-h.x,e.y-h.y,.5)
 }else if(ready&&!j&&!i&&e.dead&&!e.elite&&!e.player)this.impulse(e,this.sweepAngle??aimAngle(h,e),5.1,0)
 }
 if(i===0){
 if(duel&&duel!==this.social.duel)return
 this.s.first=false;this.cuts++
 if(this.fire>=8||this.s.relic===0&&this.cuts%8===0){this.fire=0;this.erupt(h,3.5,12200)}
 }
 }
 }
 erupt(p,r,d){
 this.emit('explode',p)
 for(let m of this.mobs.filter(e=>!e.dead&&dist(e,p)<r))this.hit(m,Math.round(d*this.atk),true)
 }
 hit(m,d,crit,instant=false,ally=false,hand=false){
 if(m.world===true&&this.roads)return this.roads.hit(m,d,ally)
 if(m.dead)return
 encounter(this.s,m)
 if(this.contest&&(m===this.contest.boss||m.invader)){
  this.contest.hit(m,d,crit,ally)
  if(m.dead&&!ally)this.divine.kill()
  return
 }
 if(m.legend!=null){
  if(this.auto||this.clock>this.manualUntil)return
  if(m.shieldUntil>this.clock&&!(m.broken>this.clock))d=Math.round(d*.25)
 }
 if(m.boss&&!(m.wild?this.sweepWild:this.sweepBoss)){
  if(this.auto||this.clock>this.manualUntil||m.throne){
   if(!this.auto&&!ally&&this.clock>this.bossReminder){
    this.bossReminder=this.clock+2.5
    this.emit('message','手動破盾 · 點普攻或技能繼續打')
   }
   return
  }
 }
 if(m.player||m.structure){
 if(m.side!==-1&&!m.structure)return
 if(m.poison>0)d=Math.round(d*1.22)
 const war=this.social.war
 if(!ally&&(this.social.street?.battle||war||this.social.duel))d=Math.round(d*BotBrain.ratio(this.atk/BotBrain.budget(this)))
 if(war?.boost>0)d=Math.round(d*1.42)
 if(m.hunter&&!ally)d=Math.round(d*this.social.squad.multiplier)
 if(this.social.duel?.open>0)d=Math.round(d*1.38)
 m.life-=d;m.flash=.12
 if(!ally)this.emit('damage',{m,d,crit,instant:false})
 if(m.structure&&this.social.war)this.social.war.hits+=d
 if(m.life<=0){
  if(!ally&&m.player)this.divine.kill()
  this.social.takeDown(m,!ally)
 }
 return
 }
 if(m.broken>this.clock)d=Math.round(d*1.45)
 if(m.boss&&!m.wild&&m.id===4&&m.cd>3)d=Math.round(d*.45)
 if(m.poison>0)d=Math.round(d*1.22)
 this.social.record(m,d)
 m.life-=d;m.flash=.11;m.alert=8
 if(!ally){
 this.hp=Math.min(this.max,this.hp+d*this.vamp*(1+(this.bonuses?.[15]||0)))
 this.emit('damage',{m,d,crit,instant})
 }
 if(m.life>0)return
 if(m.boss&&!m.wild&&m.id===3&&!m.reborn){m.life=m.max*.32;m.reborn=true;this.emit('message','朱雀浴火重生！');return}
 if(m.wild&&this.social.claim(m)!==-1){
 this.social.rivalWin(this.social.list[this.social.claim(m)],m)
 return
 }
 m.life=0;m.dead=m.elite?45:12+rnd()*6
 if(this.target===m)this.target=null
 if(!ally)this.divine.kill()
 this.kill(m,hand&&!ally)
 }
 kill(m,hand=false){
 let {s,q}=this
 encounter(s,m,true)
 if(hand&&this.roads?.openField&&m.x>=0&&!m.player&&!m.world&&!m.structure&&!m.summon&&!m.ghost)this.roads.advanceStreak(18)
 this.trainBlade()
 if(this.auto)this.growth.idleDry=(this.growth.idleDry||0)+1
 s.k++;s.jobKills++;if(m.boss){s.boss++;if(this.bonuses&&!m.depth)Relics.victory(this,m.artifact)}
 if(this.social.clan>=0){
 if(m.boss||m.elite||s.k%15===0)this.social.data.marks[this.social.clan]+=m.boss?15:m.elite?2:1
 }
 this.emit('down',m)
 if(s.raid){
 if(this.region===0)this.fire++
 if(this.region===2&&!m.ghost&&++this.souls%5===0){
 let v=this.spawn(this.land.closest(m));v.id=5;v.ghost=true;v.summon=true;v.name='追魂鬼';v.alert=12
 }
 }
 let amount=m.wild?6:m.boss?4+rand(2):m.elite?2:1
 for(let j=0;j<amount;j++)this.drop(m,m.rare?2:m.ghost?1:m.elite,true)
 if(this.auto&&this.growth.idleDry>=idleGuarantee)this.huntPrize(m)
 if(this.realm)Realm.won(this,m)
 if(m.legend!=null)return
 if(m.wild){
 s.wild[m.id]=(s.wild[m.id]||0)+1;if(this.hunting)this.cancel()
 this.emit('message','越境首領伏誅 · 六份戰利品！');return
 }
 if(m.quest&&q.sub){
 q.sub--
 if(!q.sub){
 if(this.type===1)this.advance(8)
 else this.advance(1)
 if(this.type===4&&!this.wait)this.makeEscort()
 if(this.type===5&&!this.wait)this.wave(this.hero,6+rand(3))
 }
 }else if(!q.done&&(this.type===0||this.type===7&&m.elite===1||this.type===8&&m===this.leader))this.advance(1)
 }
 huntGrade(){
  const p=this.growth
  // This ledger advances only for genuine AFK kills. Opening a chest,
  // earning a trophy or invoking the ordinary drop table cannot redeem it.
  p.idleDry=0
  if(p.idleStreak>=4){p.idleStreak=0;return 5}
  p.idleStreak=(p.idleStreak||0)+1
  return 4
 }
 huntPrize(m){
  const s=this.s,p=this.growth
  if(!this.auto||p.idleDry<idleGuarantee)return
  // An independent equipment roll, with no additional coins, XP, spending
  // or soul points. Its affix must not consume the field's combat RNG.
  const next=rng(Math.imul(s.jobKills,2654435761)^this.land.seed^s.job)
  const grade=this.huntGrade(),slot=p.huntSlot>=0&&p.huntSlot<6?p.huntSlot:Math.floor(next()*6)
  const rank=this.tier+Math.floor(next()*4)+(s.raid?1:0)
  const g={job:s.job,slot,set:Math.floor(s.n/6),rank,grade,mod:Math.floor(next()*6),
   power:Math.round((rank*8+18+Math.floor(next()*12))*(.68+grade*.13))}
  if(this.bonuses){
   const roll=next()
   g.affix={type:Math.floor(next()*24),rank:roll<.34?1:roll<.62?2:roll<.82?3:4}
  }
  this.pickups.push({...posePoint(m),age:0,g,gold:0,xp:0,jade:0,autoLoot:true,huntPrize:true,name:itemLabel(g)})
 }
 drop(m,rarity=0,fieldReward=false){
 let s=this.s
 let chance=rnd(),g=null
 const idle=!!this.auto,p=this.growth
 if(rarity||chance<(idle?.09:.14)||s.jobKills===1){
 let roll=rnd(),grade=idle?(roll<.003?4:roll<.06?3:roll<.29?2:roll<.64?1:0):(roll<.004?5:roll<.034?4:roll<.14?3:roll<.38?2:roll<.70?1:0)
 if(s.jobKills===1)grade=4;else if(rarity===2)grade=Math.max(rnd()<(idle?.03:.30)?4:3,grade)
 else if(rarity===1)grade=Math.max(rnd()<(idle?.008:.10)?4:2,grade)
 if(this.worldEvent===0&&!idle&&rnd()<.08)grade=Math.min(5,grade+1)
 if(++s.pity>=(idle?150:60))grade=Math.max(4,grade)
 if(grade>=4)s.pity=0
 let set=Math.floor(s.n/6),slot=rand(6)
 if(rarity===2){let unowned=[0,1,2,3,4,5].filter(i=>!s.library[set*6+i]);if(unowned.length)slot=choose(unowned)}
 if(idle&&grade>=4){
  if(fieldReward)grade=this.huntGrade()
  if(p.huntSlot>=0&&p.huntSlot<6)slot=p.huntSlot
 }
 if(s.jobKills===1&&!s.equipped[4]&&!(idle&&p.huntSlot>=0&&p.huntSlot<6))slot=4
 let rank=this.tier+rand(4)+(this.s.raid?1:0)
 g={job:s.job,grade,slot,set,rank,mod:rand(6),power:Math.round((rank*8+18+rand(12))*(.68+grade*.13))}
 }
 this.pickups.push({x:m.x+rnd()*.7-.35,y:m.y+rnd()*.7-.35,age:0,g,...(g?{autoLoot:idle}:{}),gold:(rarity+1)*(14+this.tier*2+rand(22)),xp:(rarity+1)*(10+this.tier),jade:rarity*3+(rnd()<.18?1:0),name:g?itemLabel(g):'金幣'})
 }
 collect(o){
 if(o.claimed||o.event&&this.roads&&!this.roads.collect(o))return
 o.claimed=true
 let s=this.s,g=o.g
 s.gold+=o.gold;s.jade+=o.jade;s.xp+=o.xp*this.xpRate
 this.gainLevels()
 if(!g)return
 const idle=o.autoLoot??!!this.auto
 if(this.bonuses&&!g.affix&&g.grade>=3&&!g.uid)Relics.roll(s,g,idle)
 identify(s,g)
 rememberGear(s,g)
 if(g.grade>=4){
  if(idle||o.event||o.trophy)g.kept=true
  receipt(this.growth,g,idle)
 }
 s.drops++;let id=itemId(g),old=s.equipped[g.slot]
 let soul=this.growth.soul,prev=this.stars[g.slot],before=this.resolve
 if(!o.huntPrize)soul[g.slot]+=[1,1,2,4,9,20][g.grade]
 const next=soulRank(soul[g.slot]),up=next>prev
 const previous=s.library[id]
 const better=!previous||previous.power<g.power,wear=s.wear&&(!old||old.power<g.power)
 if(better)s.library[id]=g
 if(wear)s.equipped[g.slot]=g
 const hadRoom=s.bag.length<40
 if(better)letGo(s,previous,hadRoom)
 if(wear&&!sameEquipment(old,previous))letGo(s,old,hadRoom)
 if(wear){
 this.rerate();this.emit('loot',{g,wear:true,increase:this.resolve-before})
 }else{
 this.rerate()
 if(!s.wear||o.pk||o.trophy||g.kept||g.grade===5||g.sigil!=null)stash(s,g,hadRoom)
 else{s.gold+=g.power;s.jade+=g.grade>=3?2:0
  if(s.journey)s.journey.dust+=[1,1,2,4,9,20][g.grade]
 }
 if(g.grade>=4)this.emit('loot',{g,wear:false,stored:owns(s,g)})
 }
 if(up)this.emit('star',{slot:g.slot,n:next})
 if(this.auto&&g.grade>=4)this.pauseIfFull()
 }
 advance(num){
 let q=this.q;if(this.wait||q.done)return
 if(this.kingReady&&!(this.sweepBoss&&this.leader?.throne&&this.leader.dead))return
 q.count=Math.min(this.quota,q.count+num)
 if(q.count>=this.quota){
 if(this.contest){this.contest.pendingQuest=true;return}
 if(this.social?.street?.battle){this.social.street.battle.pending=true;return}
 if(this.roads?.active){this.finish();return}
 this.wait=1.55
 this.emit('message',this.type===8?'首領伏誅 · 神裝掉落！':'目標完成 · '+Trials[this.type])
 }
 }
 finish(){
 let q=this.q,s=this.s
 if(q.done||this.kingReady)return
 if(!this.roads?.active&&!this.roads?.d.walked){
  for(let o of this.pickups)this.collect(o)
  this.pickups=[]
 }
 this.wait=0;this.cancelNav()
 if(this.type===8){
 q.wins++;q.done=true;
 if(s.raid&&s.relic===-1)s.relic=this.region
 s.gold+=5000+100*this.tier;s.jade+=60
 this.emit('clear',this.title)
 if(this.auto===1)this.next()
 }else{
 q.count=0;q.sub=0;q.step++;this.groupSize=0
 if(s.raid){
 q.found=[];let choice=q.step%3
 q.bless[choice]++
 if(this.roads&&(this.roads.active||this.roads.d.walked&&!this.auto)){
  this.roads.cross({...posePoint(this.hero),n:s.n,raid:true,hard:s.hard,floor:true})
 }else{this.build();if(!this.auto)this.emit('bless',choice)}
 }else{
 this.assign();this.emit('progress')
 }
 }
 }
 next(){
 const {s}=this
 let next=(s.n+1)%36
 const canVisit=(n,d,h)=>{
  const q=this.quest(n,d,h)
  return !q.wins&&this.open(n,d,h)&&(!awaitsKing(n,d,h,q)||autoGate(s,this.kit,{n,d,h}))
 }
 for(let i=0;i<36;i++){
 let n=(next+i)%36
 if(canVisit(n,s.raid,s.hard)){this.enter(n,s.raid,s.hard);return}
 }
 if(!s.raid){
 for(let n=0;n<36;n++)if(canVisit(n,true,false)){this.enter(n,true,false);return}
 }
 if(!s.hard)for(let n=0;n<36;n++)if(canVisit(n,true,true)){this.enter(n,true,true);return}
 const pending=waitingKings(s)
 const unlocked=pending.find(gate=>autoGate(s,this.kit,gate))
 if(unlocked){
  this.enter(unlocked.n,unlocked.d,unlocked.h)
  return
 }
 this.focus=null;this.auto=2;this.waitForGear=!!pending.length
 this.emit('message',pending.length?'尾王等你迎戰 · 繼續刷裝':'已掃清可挑戰地區 · 轉為原地刷怪')
 }
 touch(){
 const h=this.hero,q=this.q
 if(this.type===4&&this.escort&&!q.sub){
 let e=this.escort
 if(dist(e,h)>.9){
 if(!e.path?.length||e.path.length>3&&rnd()<.04)e.path=this.land.path(e,h)
 this.followPath(e,e.path,3.7*this.dt)
 }
 }
 for(let i=this.nodes.length-1;i>=0;i--){
 let a=this.nodes[i]
 if(dist(h,a)>1.2||!this.land.clear(h,a))continue
 if(a.type==='chest'){
 q.found.push(a.index);this.nodes.splice(i,1);if(this.s.raid&&this.region===4&&a.index%2){
 for(let j=0;j<2;j++){let m=this.spawn({...a});m.id=21;m.name='守寶妖狐';m.alert=10;m.summon=true;m.ghost=true}
 this.emit('message','假寶箱 · 小心守寶妖狐！')
 }else{
 // A real chest can contribute to the same streak as combat. Never
 // label a legendary item as a divine or consume a roll for the notice.
 this.drop(a,2,true)
 let grade=this.pickups.at(-1).g.grade
 if(this.s.raid&&this.region===4){
  this.drop(a,2,true)
  grade=Math.max(grade,this.pickups.at(-1).g.grade)
 }
 this.emit('message','發現秘寶 · 獲得'+Qual[grade]+'裝備')
 }
 continue
 }
 if(q.sub||this.wait)continue
 if(this.type===4&&dist(this.escort,a)>2.1)continue
 this.nodes.splice(i,1)
 if(this.type===2){this.drop(a,1,true);this.advance(1)}
 if(this.type===4){this.wave(a,4);this.emit('message','鏢隊遇襲 · 清除伏兵')}
 if(this.type===1||this.type===3||this.type===5||this.type===6){
 let number=this.type===1?8:this.type===5?7:this.type===3?3:4
 this.groupSize=number;this.wave(a,number)
 if(this.type===1&&!this.nodes.some(t=>t.type==='goal'))this.nodes.push({...this.randPoint(),name:'伏兵營',type:'goal'})
 }
 }
 }
 // 完美格擋及極限閃避都由這裏判定。when 是敵招真正落下的時刻，可以早於這一步的結尾。
 perfect(m,when=this.clock){
  if(this.stun||this.wait||this.auto||this.parryUntil<when-1e-6)return false
  // 格擋窗內先到的雜兵攻擊照樣擋住，保留反擊畀已預告的重擊。
  // 八將落招前會先清除 tell，屆時才消耗這次格擋或極限閃避。
  if(this.roads?.tell?.left<=GuardTime.shield||this.social.squad?.tell?.left<=GuardTime.shield)return true
  this.parryUntil=-1;this.counterUntil=this.clock+(this.dodge?1.2:2)
  if(this.dodge){
   this.nextDodge=this.clock+2.5;this.slowUntil=this.clock+.35
   this.emit('decoy',this.departure||this.hero)
  }else this.stagger(m,35)
  this.invul=Math.max(this.invul,.33)
  this.cds[0]=0;this.emit('edge',{target:this.hero,kind:this.dodge?'極限閃避':'完美格擋',block:true})
  return true
 }
 // 瞬步離開後，敵招落在原來位置，同樣算極限閃避。
 slip(m,inside,when){return !!this.dodge&&!!this.departure&&inside(this.departure)&&this.perfect(m,when)}
 harm(d,m,when){
 if(this.roads?.d.rising||this.roads?.d.cuffs)return
 if(d>0&&this.perfect(m,when))return
 if(this.invul>0||this.wait>0||this.stun>0)return
 let taken=Math.round(d*(1-this.traits.guard)*(this.guard>0?.12:1)*(this.s.pet===6?.84:1))
 taken=this.divine.absorb(taken)
 if(this.bonuses)taken=Relics.defend(this,m,taken)
 this.hp-=taken;this.rest=3
 this.emit('hurt',taken)
 if(this.hp<=0&&this.s.relic===2&&this.s.seconds-this.s.revivedAt>120){
 this.s.revivedAt=this.s.seconds;this.hp=this.max*.5;this.invul=3;this.emit('message','長明燈 · 原地還魂')
 }else if(this.hp<=0){
 if(this.roads?.active)return this.roads.capture(m)
 if(this.social.street?.lastStand())return
 for(const m of this.mobs)if(m.assault&&!m.overlord)this.cancelStrike(m)
 const streetDefeat=!!this.social.street?.battle
 if(this.social.street?.red)this.social.street.fell(m)
 if(this.s.journey?.depth&&typeof Realm!=='undefined')Realm.extract(this,true)
 this.hp=0;this.stun=3*(1-Math.min(.75,this.bonuses?.[12]||0));this.resetEdge();this.press=false;this.zones=[];this.cancelNav()
 if(this.contest)this.contest.knockout(m)
 else if(!streetDefeat&&!this.social.duel?.round)this.emit('message','力竭 · 3 秒後回營復活')
 if(this.social.duel)this.social.finishPK(false)
 }else if(this.hp<this.max*.42&&this.healCd<=0&&!this.social.street?.battle){
 this.healCd=15;this.hp=Math.min(this.max,this.hp+this.max*(this.expedition ? .22 : .44));this.emit('heal')
 }
 }
 zone(p,rad,d,seconds,kind=0,m=null){
  const z={x:p.x,y:p.y,radius:rad,d,left:seconds,total:seconds,kind,m}
  this.zones.push(z)
  return z
 }
 cancelStrike(m){
  m.air=0;m.pose=-1;m.assault=null
 }
 // Build targeted strikes here so a live fight and the offline worker make
 // identical choices. The renderer never asks for extra hits or movement.
 leaderStrike(m,quick=false){
  const h=this.hero,L=this.land,track=m.track,id=m.id
  const rage=m.life<=m.max*.5
  const distance=dist(m,h),from=posePoint(m),to=track.forecast(h,quick?.18:.73)
  if(!L.pass(to.x,to.y)||!L.clear(m,to))Object.assign(to,posePoint(h))
  const covered=this.walls.some(w=>w.segments.some(s=>dist(s,m)<w.radius))
  let action=quick?'swipe':covered||track.kiting>.54||id===1&&distance>2.84?'lane':
   distance>3.48||m.lastMove==='fire'||track.streak>=2?'shot':'fire'
  if(!quick&&action===m.lastMove)action=action==='shot'?'fire':distance>2.44?'lane':'shot'
  if(action==='lane'){
   const beyond=radialPoint(to,aimAngle(m,to),1.32)
   if(L.clear(from,beyond)&&L.pass(beyond.x,beyond.y))Object.assign(to,beyond)
   if(dist(m,to)<1.9)action='fire'
  }
  if(!L.clear(m,to))return false
  if(!quick)m.lastMove=action
  const pace=rage?.85:1
  const total=(quick?.59:action==='lane'?1.48:1.72)*pace
  const flight=(quick?.23:action==='lane'?.52:.85)*pace
  const radius=quick?.97:action==='lane'?1:m.wild?(id===3?2.33:1.64):id===6?3.1:1.85
  const power=quick?1580*(this.s.hard?1.25:1):m.wild?(id===6?3000:1900):id===6?4600:3050
  const z=this.zone(to,radius,power*this.scale,total,m.wild?(id===1?3:id===2?4:1):0,m)
  z.path=m.assault={blue:((m.casts=(m.casts||0)+1)%3===1),action,from,to,original:posePoint(h),face:to.x>=from.x?1:-1,progress:0,charge:0,flight}
  m.pose=0;m.moving=false;m.air=0;m.face=z.path.face
  m.swing=quick?(rage?1.24:1.51):total+.53
  if(quick)return true
  m.cd=rage?4.58:5.72
  this.emit('bossTell',z)
  const secondary=(pos,size,dmg,delay,kind=1)=>{
   const effect=this.zone(pos,size,this.scale*dmg,total+delay,kind,m)
   effect.lob={from:action==='shot'?from:posePoint(to),flight:.75}
  }
  if(m.wild){
   if(id===5)m.life=Math.min(m.max,m.life+m.max*.035)
   for(let j=1;j<=2;j++)secondary(radialPoint(h,j*2.094+id*.55,2),id===3?2.4:1.65,id===6?3000:1900,.38*j,id===1?3:id===2?4:1)
  }else{
   if(id===8||id===1)for(let j=1;j<(id===8?4:2);j++)secondary(point(h.x+(j-1)*1.6,h.y+1),1.75,1350,.48*j)
   if(id===2)for(let j=0;j<6;j++)secondary(radialPoint(h,j*1.047,2.5),1.25,1350,.31,2)
   if(id===0||id===5)for(let j=0;j<2&&this.mobs.length<90;j++){
    const v=this.spawn(L.closest(point(m.x+2*j-1,m.y+1)))
    v.summon=true;v.alert=6
   }
  }
  return true
 }
 advanceStrike(z,prev,dt,step){
  const {path:p,m}=z
  const old=p.progress,h=this.hero
  p.charge=clamp((z.total-z.left)/(z.total-p.flight),0,1)
  p.progress=clamp(1-z.left/p.flight,0,1)
  if(!old&&p.progress)this.emit('bossLaunch',z)
  if(p.progress&&(p.action==='fire'||p.action==='lane')){
   const next=lungePose(p.from,p.to,p.progress,p.action,p.face)
   if(this.land.pass(next.x,next.y))Object.assign(m,next)
  }else{
   m.pose=p.charge<.46?0:!p.progress?1:p.progress<.65?2:3
   m.attacking=p.progress>0?.13:0
  }
  if(p.action==='lane'&&p.progress>0&&!p.struck){
   const ray={start:p.from,end:p.to}
   const contact=(from,to)=>flightContact(ray,old,p.progress,from,to,z.radius,z.left,p.flight,dt)
   const t=contact(prev,h)
   if(t<=1){
    p.struck=true
    this.strikeDamage(z,this.clock-(1-t)*step)
    this.emit('bossHit',{...z,x:h.x,y:h.y,hit:true})
   }else if(this.dodge&&this.departure){
    const echo=contact(this.departure,this.departure)
    if(echo<=1&&this.perfect(m,this.clock-(1-echo)*step))p.struck=true
   }
  }
 }
 strikeDamage(z,when){
  const {m}=z
  const received=this.invul<=0&&this.guard<=0&&this.stun<=0&&!this.wait
  this.harm(z.d,m,when)
  if(z.kind===9&&this.guard>0)this.rage=100
  if(z.kind===3)this.cds[4]+=2
  if(z.kind===4)this.rage=Math.max(0,this.rage-25)
  if(z.path&&m&&!m.wild&&m.id===7&&this.guard<=0&&z.path.action==='swipe')m.life=Math.min(m.max,m.life+m.max*.009)
  if(received&&!this.stun&&z.path&&z.path.action!=='swipe'){
   const a=aimAngle(z.path.from,z.path.to)
   for(let i=0;i<4;i++)this.move(this.hero,Math.cos(a),Math.sin(a),.12)
  }
 }
 resolveZones(dt,prev,step=dt){
  const h=this.hero
  for(let i=this.zones.length-1;i>=0;i--){
   const z=this.zones[i]
   if(!z)break
   const m=z.m
   if(m?.dead||m?.remove||m?.boss&&(this.auto&&!this.farmTarget(m)||z.path&&m.assault!==z.path)){
    if(m?.boss)this.cancelStrike(m)
    this.zones.splice(i,1);continue
   }
   z.left-=dt
   if(z.path)this.advanceStrike(z,prev,dt,step)
   if(z.left>0)continue
   this.zones.splice(i,1)
   const hit=dist(z,h)<=z.radius&&z.path?.action!=='lane'
   const when=this.clock+z.left*step/dt
   if(hit)this.strikeDamage(z,when)
   else if(z.path?.action!=='lane')this.slip(m,at=>dist(z,at)<=z.radius,when)
   if(z.path){
    this.cancelStrike(m)
    m.pose=3;m.attacking=.23;m.route=[];m.timer=0
    if(!hit&&!z.path.struck)m.track.note(z.path.original,h)
   }
   if(m?.boss)this.emit('bossHit',{...z,hit})
   else this.emit('explode',z)
  }
 }
 monster(m,dt){
 if(m.player||m.structure||m.overlord||this.slides?.has(m))return
 let h=this.hero,L=this.land,d=dist(m,h)
 if(m.dead>0){
 if(m.assault)this.cancelStrike(m)
 m.dead-=dt
 if(m.dead<=0){
 if(!m.wild&&(m.quest||m.summon||m.elite===1||m.boss&&!this.q.done)){m.remove=true;m.dead=1;return}
 let p=m.boss&&!m.wild?L.gate:m.origin
 Object.assign(m,{x:p.x,y:p.y,life:m.max,alert:0,dead:0,poison:0,stopped:0,wind:0,attacking:0,reborn:false,route:[],flash:0,cd:2,ours:0,shares:null})
 }
 return
 }
 if(d>12&&!m.quest)return
 if(!m.logged&&d<5.8&&L.clear(m,h))encounter(this.s,m)
 if(m.legend!=null){if(this.auto)return;Realm.tick(this,m,dt)}
 if(this.auto&&m.boss&&!this.farmTarget(m)){m.moving=false;m.alert=0;return}
 if(m.stopped>0&&!m.assault){m.stopped-=dt;return}
 if(m.boss){
  m.track??=new HunterTrack(h)
  m.track.follow(h,dt,d)
  if(m.assault){m.flash=Math.max(0,m.flash-dt);m.cd-=dt;m.swing-=dt;return}
  if(!m.attacking)m.pose=-1
 }
 m.flash=Math.max(0,m.flash-dt);m.attacking=Math.max(0,m.attacking-dt);m.swing-=dt;m.cd-=dt;m.timer-=dt;m.walk-=dt
 m.alert=Math.max(0,(m.alert||0)-dt)
 if(d<(m.boss?5:m.elite?3.7:2.9)&&L.clear(m,h))m.alert=5
 let chase=m.alert>0||m.quest
 if(!chase){
 if(m.walk<=0){
 m.walk=2+rnd()*4
 let p=point(m.origin.x+rand(5)-2,m.origin.y+rand(5)-2)
 m.patrol=L.pass(p.x,p.y)&&L.clear(m,p)&&dist(p,L.start)>4?p:null
 }
 m.moving=!!m.patrol&&dist(m,m.patrol)>.15&&this.move(m,m.patrol.x-m.x,m.patrol.y-m.y,.62*dt)
 return
 }
 m.face=h.x>=m.x?1:-1
 let line=d<5.5&&L.clear(m,h),range=m.ranged?3.65:m.boss?1.85:1.2
 if(m.rare){
  if(m.wind>0){
   m.wind-=dt;m.moving=false
   if(m.wind<=0){m.attacking=.37;m.swing=1.4;this.emit('volley',m)}
   return
  }
  if(line&&d<5&&m.cd<=0){
   const kind=m.id-63,a=aimAngle(m,h)
   m.wind=.84;m.cd=6.4;m.moving=false
   if(kind===0)this.zone(m,2.65,this.scale*1680,.91,0,m)
   if(kind===1)for(let i=0;i<4;i++)this.zone(radialPoint(m,a,1.35+i*1.23),.88,this.scale*720,.94+.15*i,2,m)
   if(kind===2)for(let i=-1;i<=1;i++)this.zone(radialPoint(h,a+Math.PI/2,i*1.65),1.15,this.scale*970,1.08+i*.17,1,m)
   return
  }
 }
 if(m.boss&&line&&d<5&&m.cd<=0&&this.leaderStrike(m))return
 if(d>range||!line){
 let speed=(m.boss?1.52:m.elite?2.28:1.64)*(this.s.raid&&this.hazard===3?1.45:1)*dt
 if(line)m.moving=this.move(m,h.x-m.x,h.y-m.y,speed)
 else{
 if(m.timer<=0){m.route=L.path(m,h);m.timer=.8}
 m.moving=this.followPath(m,m.route,speed)
 }
 }else{
 m.moving=false
 if(m.swing<=0){
 if(m.boss){this.leaderStrike(m,true);return}
 m.attacking=.24;m.swing=1.85+rnd()*.6
 let d=this.scale*(m.elite?820:405)*(this.s.hard?1.25:1)
 if(m.sentinel)d=this.max*(m.ranged?.095:.07)
 if(m.ranged)this.zone(h,.87,d,.66,1,m)
 else this.harm(d,m)
 }
 }
 if(m.elite&&!m.boss&&!m.rare&&d<5&&m.cd<=0){
 m.cd=5.7
 this.zone(h,1.9,m.sentinel?this.max*.115:this.scale*1260,1.6,0,m)
 }
 }
 frontier(dt){
 if(!this.s.raid)return
 this.blizzard=this.blizzard&&this.braziers.some(p=>dist(p,this.hero)<4.8)?0:Math.max(0,this.blizzard-dt)
 if((this.pulse-=dt)>0)return
 let h=this.hero
 this.pulse=[20,20,20,14,20,12][this.region]
 if(this.region===1){
 if(!this.braziers.some(p=>dist(p,h)<4.8)){this.blizzard=3;this.emit('message','寒潮 · 靠近暖爐可解凍')}
 }else if(this.region===3){
 let a=rnd()*6.28
 for(let j=-2;j<=2;j++)this.zone(point(h.x+j*1.55*Math.cos(a),h.y+j*1.55*Math.sin(a)),1.27,this.scale*1350,1.8+j*.16,2)
 }else if(this.region===5){
 for(let j=0;j<3;j++)this.zone(h,1.55,this.scale*920,1.2+j*.48,j===2?9:1)
 }
 }
 frameStep(dt,paused=()=>false){
  this.timer.advance(dt,step=>{
   this.timer.remember(this)
   this.update(step)
   return paused()
  })
 }
 freeze(seconds,t=this.clock){return this.timer.stop(t,seconds)}
 impulse(m,a,force,damage,chain=new Set(),wall=.35){
  if(!m||m.structure||m.dead&&(m.boss||m.player)||m.boss&&!(m.broken>this.clock)||chain.has(m))return
  const slides=this.slides??=new Map()
  if(slides.size>=12&&!slides.has(m))return
  chain.add(m)
  slides.set(m,{a,force,damage,chain,wall,v:force/(m.boss?6:m.player?1.6:m.elite?2.5:1),age:0})
 }
 slide(dt){
  if(!this.slides?.size)return
  for(const [m,s] of this.slides){
   // 被一刀秒殺的普通怪仍要飛出去：屍體滑行最多 0.35 秒，照樣撞倒其他怪。
   const corpse=m.dead>0
   if(!this.mobs.includes(m)||corpse&&(m.boss||m.player||s.age>=.35)){this.slides.delete(m);m.lift=0;continue}
   const next=Math.max(0,s.v-14*dt),d=(s.v*s.v-next*next)/28
   const n=Math.ceil(d/.09)
   let wall=false
   for(let i=0;i<n;i++){
    const x=m.x+d/n*Math.cos(s.a),y=m.y+d/n*Math.sin(s.a)
    if(!this.land.pass(x,y)){wall=true;break}
    m.x=x;m.y=y
    if(s.force>=4){
     const v=this.mobs.find(v=>!v.dead&&!v.structure&&!s.chain.has(v)&&dist(m,v)<.57)
     if(v){
      s.chain.add(v);if(s.damage)this.hit(v,Math.round(s.damage*.2),true)
      s.chain.delete(v)
      this.impulse(v,s.a,s.force*.6,s.damage*.2,s.chain)
     }
    }
   }
   s.age+=dt;m.lift=s.force>=9?Math.sin(Math.min(1,s.age/.45)*Math.PI)*.72:0
   if(wall&&s.v>3){
    if(!corpse){
     m.stopped=Math.max(m.stopped||0,.8);this.stagger(m,30)
     this.hit(m,Math.round(s.damage*s.wall),true)
    }
    this.emit('edge',{target:m,kind:'撞牆',strong:true})
   }
   if(wall||!next){this.slides.delete(m);m.lift=0}
   s.v=next
  }
 }
 stagger(m,amount){
  if(this.bonuses)amount*=1+this.bonuses[4]
  if(!m||m.dead||m.player||m.structure||!m.elite||m.broken>this.clock)return
  const world=m.overlord&&this.contest
  const max=m.balance??=world?420*(1+.12*(1+world.fighters.length)):m.boss?260:100
  const lag=this.clock-(m.postureAt??this.clock)
  const decay=m.boss?lag*(world?5:6):Math.max(0,lag-3)*8
  m.posture=Math.max(0,(m.posture||0)-decay)+amount;m.postureAt=this.clock
  const cue=world?world.skills.cue:m.assault||m.wind>0&&m
  if(cue&&(!m.boss||cue.blue)){
   cue.disrupt=(cue.disrupt||0)+amount
   if(cue.disrupt>=20){
    if(world){world.skills.cancel();world.skills.cool=.9}
    else{m.wind=0;m.disrupt=0;this.cancelStrike(m);this.zones=this.zones.filter(z=>z.m!==m)}
    m.stopped=.9;this.emit('edge',{target:m,kind:'打斷',strong:true})
   }
  }
  if(m.posture>=max){
   const t=world?3:m.boss?2.6:2.2
   m.posture=0;m.broken=this.clock+t
   if(world)world.skills.breakTime=t
   this.emit('edge',{target:m,kind:'破防',strong:true})
  }
 }
 charge(seconds,a){
  if(this.stun||this.wait||this.auto||this.clock<this.chargedUntil)return
  if(!Number.isFinite(a))return
  const full=seconds>=.85,counter=this.counterUntil>=this.clock
  if(counter){this.counterUntil=-1;this.rage=Math.min(100,this.rage+22)}
  this.manualAttack();this.cds[0]=this.job.cd[0];this.strike=.32;this.chargedUntil=this.clock+1.1
  this.emit('cleave',{...this.hero,a,angles:[a],reach:4})
  this.roads?.swing(0,1,a,full?48000:22500)
  for(const v of this.mobs){
   if(v.dead||dist(v,this.hero)>4||Math.cos(aimAngle(this.hero,v)-a)<.35||!this.land.clear(this.hero,v))continue
   let d=Math.round((full?48000:22500)*this.atk*(counter?2.45:1))
   if(this.bonuses)d=Relics.strike(this,v,d,counter,0)
   this.stagger(v,full?60:30);this.hit(v,d,true);this.impulse(v,a,full?13:9,d)
  }
 }
 linkSkill(i){
  const h=this.hero,j=this.s.job,last=this.linkUntil>=this.clock?this.link:-1
  const patterns=[[[4,2],[1,3],[2,0]],[[4,0],[2,3],[3,0]],[[2,3],[3,0],[4,1]]]
  const index=patterns[j].findIndex(([a,b])=>a===last&&b===i)
  if(i!==0||last!==2||j!==0||this.chain>=2){this.link=i;this.linkUntil=this.clock+1.35}
  if(index<0||!j&&index===1&&this.counterUntil<this.clock||!j&&index===2&&this.chain!==2)return -1
  const id=this.comboId=j*3+index
  this.emit('edge',{target:h,kind:['破陣','迴天','斷岳','餘燼','蒸汽爆','碎冰','毒獸','引爆','替身'][id],strong:true})
  if(id===1)for(const m of this.mobs)if(!m.dead&&!m.boss&&dist(h,m)<4&&this.land.clear(h,m))this.move(m,h.x-m.x,h.y-m.y,2.4)
  if(id===3&&this.departure)this.ember={...this.departure,at:this.clock+.8}
  if(id===4){
   for(const w of this.walls)for(const m of this.mobs)if(!m.dead&&w.segments.some(p=>dist(p,m)<w.radius)){
    m.stopped=1.5;this.hit(m,Math.round(.6*w.ttl*2*w.damage),true)
   }
   this.walls=[]
  }
  if(id===6&&this.beast)this.beast.venom=this.clock+6
  if(id===8&&this.beast){
   const p=posePoint(h);Object.assign(h,posePoint(this.beast));Object.assign(this.beast,p)
   this.invul=Math.max(1.5,this.invul);this.emit('decoy',p)
  }
  return id
 }
 update(dt){
 this.dt=dt;this.clock+=dt;this.s.seconds+=dt
 if(this.roads?.hold(dt))return
 if(this.s.journey?.depth?.exit&&typeof Realm!=='undefined')Realm.leaving(this,dt)
 // Shared by touch play, auto-battle and the offline worker. Do not spend on
 // construction, in the wardrobe preview or when loading an inactive job.
 if((this.growWait=(this.growWait||0)-dt)<=0){
  if(typeof Realm!=='undefined'&&this.s.journey)Realm.init(this)
  this.growWait=.65
  this.improve()
  const day=huntDay(Date.now())
  if(day!==this.fieldDay&&!this.expedition){
   const m=this.mobs.find(m=>m.rare)
   if(m&&!m.wind&&!m.alert&&!m.dead&&m.life===m.max)this.setRare(m,day)
  }
 }
 const contest=this.contest
 if(this.stun>0){
 let social=this.social
 if(social.war){social.tick(dt);if(this.social!==social)return}
 if(contest){
  social.tick(dt)
  contest.tick(dt,posePoint(this.hero))
  if(!this.contest)return
 }
 this.stun=Math.max(0,this.stun-dt)
 if(this.stun===0){
  if(!this.social.street?.rise()){this.hero=contest?contest.respawn():{...this.home};this.hp=this.max;this.invul=contest?2.6:5}
  this.emit('revive')
 }
 return
 }
 const {hero:h,s}=this,prev=posePoint(h)
 for(let k of ['invul','guard','strike','healCd','repath','rest','petCd'])this[k]=Math.max(0,this[k]-dt)
 this.overrun=this.cds[0]>0?Math.max(0,dt-this.cds[0]):0
 for(let i=0;i<5;i++)this.cds[i]=Math.max(0,this.cds[i]-dt)
 if(this.clock-this.lastHit>2.6)this.combo=0
 if(!this.rest&&!this.roads?.active&&!this.social.duel&&!this.social.street?.battle)this.hp=Math.min(this.max,this.hp+dt*this.max*(this.expedition ? .009 : .06))
 for(let i=this.pickups.length-1;i>=0;i--){
 let o=this.pickups[i];o.age+=dt
 if(o.autoLoot&&!o.event&&o.g?.grade>=4&&o.age>.82){
  // A rare earned on auto remains reserved if the player takes over.
  // Physical street trophies and artifacts always require proximity.
  this.collect(o);this.pickups.splice(i,1);continue
 }
 if(o.event||this.roads?.active||this.roads?.d.walked&&!this.auto){
  if(o.g&&o.g.job!=null&&o.g.job!==s.job)continue
  if(o.age>.35&&dist(h,o)<(o.artifact?3.8:1.45)){this.collect(o);this.pickups.splice(i,1)}
  else if(o.age>90&&!o.artifact)this.pickups.splice(i,1)
  continue
 }
 if(o.age>.82&&dist(h,o)<(this.attuned?.includes(35)?17.5:7)||o.age>3){this.collect(o);this.pickups.splice(i,1)}
 }
 if(this.wait>0){
 this.wait-=dt
 if(this.wait<=0)this.finish()
 return
 }
 const social=this.social,duel=social.duel,enemyDt=this.slowUntil>this.clock?.35*dt:dt
 this.slide(dt)
 if(this.ember?.at<=this.clock){this.erupt(this.ember,2.4,22000);this.ember=null}
 social.tick(enemyDt)
 if(this.social!==social||this.wait||this.stun||duel&&!social.duel)return
 if(!social.war&&!duel)this.frontier(dt)
 this.classTick(dt)
 if(this.wait||duel&&!social.duel)return
 this.divine.tick()
 if(this.wait||duel&&!social.duel)return
 this.navigate(dt)
 if(duel&&!social.duel)return
 if(h!==this.hero||this.wait>0)return
 if(!social.war&&!duel&&!contest)this.touch()
 if(this.petCd<=0){
 this.petCd=1.65
 let m=this.aim()
 if(m&&(this.auto||m.alert>0||this.press||this.chasing)){this.emit('pet',m);this.hit(m,Math.round(this.atk*(s.pet===8?6080:2930)*(s.relic===4&&rnd()<.65?2:1)),false)}
 if(s.pet===7)this.hp=Math.min(this.max,this.hp+this.max*.036)
 }
 if(!social.war&&!duel&&s.raid&&(this.danger-=dt)<=0){
 this.danger=9.5
 if([0,1,2,5].includes(this.hazard))this.zone(h,1.9,this.scale*1800,1.9,this.hazard+2)
 if(this.hazard===4&&this.mobs.length<90){
 let a=this.spawn(this.land.closest(point(h.x+2,h.y)))
 a.summon=true;a.alert=5
 }
 }
 for(let m of this.mobs)this.monster(m,enemyDt)
 this.mobs=this.mobs.filter(a=>!a.remove)
 this.resolveZones(enemyDt,prev,dt)
 this.roads?.tick(dt)
 if(contest&&contest===this.contest)contest.tick(enemyDt,prev,dt)
 else if(this.lordWatch)tickLords(this,dt)
 this.roads?.limitHealing()
 }
}
// Historical boss ledgers overlap for chapter gates. Only import counts
// supported by those ledgers. Old s.k contains no per-species information.
function recoverBestiary(s){
 if(s.bestiary)return
 const book=s.bestiary={},chapter={},gate={}
 function add(key,count){
  if(count>0)(book[key]??={kills:0}).kills+=count
 }
 for(const [i,v] of Object.entries(s.wild))add('w'+i,v)
 for(const job of Object.values(s.hunts||{}))for(const [i,v] of Object.entries(job.wins||{}))add('b'+(9+Number(i)),v)
 for(const [i,v] of Object.entries(s.crown?.records||{})){
  const r=Math.floor(i/3)
  chapter[r]=(chapter[r]||0)+v.wins
 }
 for(const [n,wins] of Object.entries(s.fieldKings?.wins||{})){
  const r=Math.floor(n/6)
  chapter[r]=(chapter[r]||0)+wins
 }
 for(const [key,q] of Object.entries(s.quests)){
  if(!q.wins)continue
  const n=Number(key.slice(1)),r=Math.floor(n/6)
  if(n%6===5)gate[r]=(gate[r]||0)+q.wins
  else add('b'+(key[0]==='f'?Realms[r].boss[n%6]:(n+r+8)%9),q.wins)
 }
 for(let r=0;r<6;r++)add('b'+KingIds[r],Math.max(chapter[r]||0,gate[r]||0))
}
