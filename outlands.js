'use strict'
// The calendar and first-win ledger use the same Hong Kong date on every
// device. A hunt keeps the day it started on, even if it crosses midnight.
const huntDay=now=>Math.floor((now+8*3600000)/86400000)
const featuredIds=day=>[0,6,12].map(i=>(day*5+i)%18)
const huntOmen=(id,day)=>['rain','wheel','pincer','train','tide','sword','mirage'][(day+id*3)%7]
const sentryNames=['熔岩小鬼','赤甲蟲','炭尾狐','霜背狼','深寒怨靈','白角氂牛','溺亡水手','紫鱗惡魚','鬼火骷髏','黃沙巨蠍','金翅隼','青砂毒蟒','枯木精','緋翼花妖','靈芝鹿','雷紋豹','托塔夜叉','玉獅子']
const sentryEffect=['護王減傷','遠程狙擊','封鎖吸血']
const sealNames=['順破三印','辨真身','金光反擊','逆轉三印','連破靈核','鏡中符']
function huntLedger(s,job=s.job){
 s.hunts??={}
 return s.hunts[job]??={depth:{},wins:{},days:{},orders:0}
}
function firstHunts(s,day){
 return huntLedger(s).days[day]||[]
}
// A returning collector can skip introductory depths. Defeating a king
// still gates its rewards, including the self-select token.
function permittedDepth(s,id){
 const book=s.codex[s.job]
 const veteran=Array.from({length:36},(_,i)=>book[i]).every(Boolean)
 return Math.max(veteran?6:1,(huntLedger(s).depth[id]||0)+1)
}
function enterOutland(g,id,depth,now=Date.now()){
 const s=g.s,def=Outlands[id]
 if(!def||!s.chosen||g.wait||g.stun||g.contest||g.social.war||g.social.duel||g.expedition)return false
 const day=huntDay(now),record=huntLedger(s)
 if(!Number.isInteger(depth)||depth<1||depth>permittedDepth(s,id))return false
 const home={n:s.n,raid:s.raid,hard:s.hard,returnTo:s.returnTo,pos:{...posePoint(g.hero),seed:g.land.seed}}
 const featured=featuredIds(day).includes(id),seed=day*103+id*877+1491
 g.cancel()
 for(const o of g.pickups)g.collect(o)
 s.pendingDrops=[]
 const steps=depth>=3?[.76,.5,.23]:[.68,.31]
 const run=g.expedition={id,day,def,depth,home,featured,seed,passed:0,misses:0,steps,
  tile:Realms[def.region].terrain[(day+id)%6],book:{salt:seed,epoch:now,maps:{}},prizes:[]}
 s.n=def.region*6;s.raid=s.hard=false
 g.region=def.region;g.r=Realms[def.region];g.title=def.map;g.effect=Frontiers[def.region]
 g.q={...newQuest(),done:true};g.steps=7
 // Ambient monsters use the local chapter's ordinary loot table.
 g.tier=tier(s.n,false,false)
 g.build()
 for(const m of g.mobs){
  m.sprite='guard'+id;m.name=sentryNames[id]
  m.ranged=id%3===1
 }
 locateRoamer(g,false)
 const age=5+(day+13*id+(record.wins[id]||0)*7)%13
 const world=lordSample(g,s.n,120-lordOffset(s.n)+age,false)
 const strength=.7*Math.min(g.atk,16)+.3*Math.sqrt(g.atk)
 const max=Math.round(3230000*strength*(1+.245*(depth-1)+.055*g.social.data.team.length))
 Object.assign(g.roamer,{id:id+9,world,name:def.boss,max,life:Math.round(max*world.hp)})
 return FieldHunt.start(g)
}
function leaveOutland(g){
 const home=g.expedition.home
 g.expedition=null
 Object.assign(g.s,home)
 g.enter(home.n,home.raid,home.hard,true)
}
// Bound the equipment curve separately from monster scaling. Rank comes
// from hero level and depth cleared, never the last piece that dropped.
function makeRelic(s,id,slot,depth){
 const rank=24+Math.min(38,Math.floor(s.level/4))+Math.floor(8*Math.sqrt(depth))
 return {job:s.job,grade:5,set:id+6,slot,rank,mod:rand(6),depth,power:Math.round((rank*8+26+rand(17))*1.36)}
}
function forgeRelic(f,slot){
 const {id,depth}=f.expedition
 return makeRelic(f.g.s,id,slot,depth)
}
function bankRelic(g,item){
 g.collect({g:item,xp:0,jade:0,gold:0,trophy:true})
}
function rewardOutland(f){
 const {g,expedition:r}=f,{id,day,depth}=r,s=g.s,record=huntLedger(s)
 if(r.passed!==r.steps.length||f.personal<f.boss.max*.16)return
 r.credit=true
 record.depth[id]=Math.max(record.depth[id]||0,depth)
 record.wins[id]=(record.wins[id]||0)+1
 const list=record.days[day]??=[]
 r.first=r.featured&&!list.includes(id)
 if(r.first){
  list.push(id)
  if(list.length===3){record.orders++;r.order=true}
 }
 for(const key of Object.keys(record.days))if(+key<day-2)delete record.days[key]
 for(let i=0;i<(r.first?2:1);i++){
  const key=(id+6)*6
  const need=[0,1,2,3,4,5].filter(slot=>!s.library[key+slot])
  const weakest=[0,1,2,3,4,5].sort((a,b)=>(s.library[key+a]?.power||0)-(s.library[key+b]?.power||0))
  const piece=forgeRelic(f,need.length?choose(need):weakest[0])
  bankRelic(g,piece);r.prizes.push(piece)
 }
 s.jade+=30+depth*5+(r.misses?0:20)
 f.log('破印成功 · '+r.prizes.map(gearTitle).join('、')+(r.order?' · 自選令 +1':''))
}
function redeemRelic(g,id,slot){
 const r=huntLedger(g.s)
 if(!Outlands[id]||!r.depth[id]||r.orders<1||g.contest||!Number.isInteger(slot)||slot<0||slot>=6)return false
 const piece=makeRelic(g.s,id,slot,r.depth[id])
 r.orders--;bankRelic(g,piece)
 return true
}
// Clamp damage before recording contribution, including pet, teammate,
// block counters and hostile guild damage. No source can skip a seal.
function sealDamage(f,d){
 const r=f.expedition,m=f.boss
 if(r.seal||f.retired||!f.alive)return 0
 const floor=Math.ceil(m.max*(r.steps[r.passed]||0))
 const reduction=r.id%3===0&&r.sentry&&!r.sentry.dead ? .65 : 1
 const amount=Math.max(0,Math.min(Math.round(d*reduction),m.life-floor,Math.ceil(m.max*.075)))
 if(floor&&m.life-amount<=floor)raiseSeal(f)
 return amount
}
function raiseSeal(f){
 const r=f.expedition
 r.storm=null;r.nextStorm=f.time+6
 f.skills.cancel();f.boss.pose=1;f.skills.breakTime=0
 const type=r.passed<2?r.def.seals[r.passed]:(r.day+r.id+r.depth)%6
 const letters=['乾','坤','離','坎']
 const order=[0,1,2,3]
 for(let i=3;i;i--){const k=rand(i+1),a=order[k];order[k]=order[i];order[i]=a}
 const target=rand(4)
 const limit=5.6-Math.min(1.85,.16*(r.depth-1))
 const seal=r.seal={type,order,target,time:limit,limit,done:0,letters,needed:[3,1,1,3,5,2][type]}
 seal.keys=type===0?[0,1,2]:type===3?[2,1,0]:type===5?[order[0],order[1]]:[target]
 f.g.rest=4
 f.log('封印 · '+sealNames[type])
}
const windowOpen=p=>Math.abs(((p.limit-p.time)%1.6)-.88)<.33
function strikeSeal(f,key){
 const r=f?.expedition,p=r?.seal,g=f?.g
 if(!p||p.time<=0||g.stun||f.retired||!Number.isInteger(key)||key<0||key>3)return
 if(p.type===5&&p.limit-p.time<1.28)return
 const valid=p.type===2?windowOpen(p):p.type===4?key===p.target:key===p.keys[p.done]
 if(!valid){
  p.time-=.72;p.wrong=.3
  if(p.type===5)p.done=0
  return
 }
 if(++p.done<p.needed){
  if(p.type===4)p.target=(p.target+1+rand(3))%4
  return
 }
 r.passed++;r.seal=null
 g.rage=100;g.manualAttack();g.invul=Math.max(g.invul,.65)
 f.skills.breakTime=1.9;f.skills.cool=.32;f.boss.pose=3
 g.emit('fieldParry',f.boss)
 f.log('破印 '+r.passed+'/'+r.steps.length+' · 怒氣已滿')
}
function callSentry(f){
 const g=f.g,r=f.expedition,i=r.id
 const spot=fieldExit(g.land,f.boss,aimAngle(f.boss,g.hero)+1.55,2.2)
 const guard=r.sentry=g.spawn(spot,1)
 guard.max=guard.life=Math.round((71000+Math.min(6,r.depth)*5800)*Math.min(16,g.atk))
 Object.assign(guard,{sprite:'guard'+i,sentinel:true,name:sentryNames[i],ranged:i%3===1,summon:true,alert:999})
 g.emit('lightning',guard)
 f.log(guard.name+' · '+sentryEffect[i%3])
}
// At depth six standing in place through a rotation is dangerous. The
// marked spot is fixed and readable for 2s, even during a moving attack.
function huntStorm(f,dt){
 const {g,expedition:r}=f
 if(g.stun){r.storm=null;r.nextStorm=f.time+5;return}
 if(f.time>=(r.nextStorm??8)&&!r.storm){
  r.storm={...posePoint(g.hero),left:2,radius:2.23}
  f.log('追魂雷 · 離開雷印')
 }
 const z=r.storm
 if(!z||(z.left-=dt)>0)return
 r.storm=null;r.nextStorm=f.time+Math.max(5,9-r.depth*.24)
 const hit=dist(g.hero,z)<z.radius
 if(hit)g.harm(g.max*.49,f.boss)
 else g.rage=Math.min(100,g.rage+18)
 g.emit('fieldSmash',{at:z,m:f.boss,hit})
}
class OutlandArts extends FieldArts{
 choice(p){
  const r=this.f.expedition
  if(r.featured&&this.turn%5===1)return huntOmen(r.id,r.day)
  if(this.turn%5===4)return super.choice(p)
  return r.def.deck[(this.turn-Math.floor(this.turn/5))%4]
 }
 tick(dt,prev){
  const f=this.f,g=this.g,r=f.expedition,p=r.seal
  if(!p){
   if(r.depth>=6)huntStorm(f,dt)
   if(f.time>=(r.nextGuard??7)&&(!r.sentry||r.sentry.dead)){
    callSentry(f);r.nextGuard=f.time+Math.max(12,22-r.depth)
   }
   return super.tick(dt,prev)
  }
  if(g.stun)return
  p.time-=dt;p.wrong=Math.max(0,(p.wrong||0)-dt)
  if(p.time>0)return
  r.misses++
  if(r.misses>=2){r.seal=null;f.retired=true;r.broken=true;return}
  g.hp=Math.max(1,g.hp-g.max*.34);g.emit('hurt',Math.round(g.max*.34))
  raiseSeal(f)
  f.log('封印反噬 · 再失手就撤退')
 }
}
