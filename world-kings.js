'use strict'
// The six regions are offset by 20 seconds. Maps in a region also have their
// own offset. Only the map in view needs actors or pathfinding. Other maps
// resolve the same timed swings arithmetically, even across a browser restart.
const LORD_PERIOD=120
const lordBadge=i=>i===3?'crest6':'crest'+i
const lordClanColor=i=>GuildColors[i]||'#f7d17c'
const lordBanners=z=>z.rank.length>1?z.rank.map(t=>GuildNames[t.guild].slice(0,2)).join('、'):GuildNames[z.leader]
function lordBook(g){
 if(g.expedition)return g.expedition.book
 return g.s.worldKings??={epoch:Date.now(),salt:Math.floor(Math.random()*1000000),maps:{}}
}
function lordNow(g){
 if(g.lordTime)return g.lordTime()
 const real=(Date.now()-lordBook(g).epoch)/1000
 if(g.lordOrigin==null)g.lordOrigin=real-g.clock
 return Math.max(0,real,g.lordOrigin+g.clock)
}
function lordOffset(n){return (146-20*Math.floor(n/6)+19*(n%6))%LORD_PERIOD}
function lordRound(g,n,at=lordNow(g)){
 const wave=Math.floor((at+lordOffset(n))/LORD_PERIOD)
 const born=wave*LORD_PERIOD-lordOffset(n)
 return {n,wave,born,age:at-born,next:born+LORD_PERIOD}
}
// Walking campaigns use the map table even if the hero swaps all six pieces.
// Preserve the old lobby and unattended balance on existing saves.
function kingForce(g){
 const force=1+Math.min(51,g.tier)*.17
 return g.roads?.onFoot?force:force*(1+.04*clamp(g.atk-1,0,1))
}
function kingHealth(g,gate=false){
 const base=!gate&&(g.tier>=32||g.roads?.onFoot)?17200000:1910000
 return Math.round(base*kingForce(g)*(1+g.gateRank*.15+(gate?.09:0)+g.social.data.team.length*.047))
}
// A party sets out at a particular time and has named members. It does not
// consult player damage, distance to the king or the time the player joined.
function lordPlan(g,round,gate=false){
 const F=g.social,{n,wave}=round,book=lordBook(g)
 const key=[book.salt,wave,gate?g.gateRank+1:0,F.clan,...F.data.team].join('/')
 const cache=g.lordPlans??=[]
 if(cache[n]?.key===key)return cache[n]
 const r=rng(7111+n*8101+wave*19997+book.salt+123*Number(gate))
 // Draft in a fixed order, then substitute only a conflicting guild. Joining
 // a neutral banner during a hunt must not reroll its rivals on reload.
 const guilds=[0,1,2]
 const a=guilds.splice(Math.floor(r()*3),1)[0],b=guilds.splice(Math.floor(r()*2),1)[0]
 const lead=a===F.clan?guilds[0]:a,second=b===F.clan?guilds[0]:b
 const count=[2,3,3,4,5,5,6][Math.floor(r()*7)]
 const split=count>3&&r()<.8?Math.ceil(count*.55):count
 const first=gate?1+r()*3:7+Math.floor(r()*10)
 const finish=first+55+Math.floor(r()*14)
 const slots=[]
 let weight=0
 for(let i=0;i<count;i++){
  let guild=i<split?lead:second
  const role=[0,1,2,3,1,0][i]
  const want=[0,1,2,0][role]
  const eligible=v=>v.guild===guild&&!F.data.team.includes(v.id)&&!slots.some(o=>o.id===v.id)
  let pool=F.list.filter(eligible)
  if(!pool.length){guild=guild===lead?second:lead;pool=F.list.filter(eligible)}
  const experts=pool.filter(v=>v.job===want)
  const choices=experts.length?experts:pool
  if(!choices.length)continue
  const v=choices[Math.floor(r()*choices.length)]
  const start=first+(i===0?0:i===1?.5+r()*2.8:i===2?3+r()*6:8+(i-3)*3.5+r()*5)
  const slot={id:v.id,guild,index:i,role,start,hit:start+1.6+r()*.64,
   pace:.92+r()*.57,angle:3.26+i*2.39996+r()*.5,power:(role===0?1.25:role===2?.81:1)+r()*.26}
  weight+=lordSwings(slot,finish)*slot.power
  slots.push(slot)
 }
 return cache[n]={key,slots,first,lead,second,finish,weight:weight||1}
}
function lordSwings(slot,age){return Math.max(0,1+Math.floor((age-slot.hit)/slot.pace))}
function lordSample(g,n,at=lordNow(g),gate=false){
 const round=gate?{n,wave:g.social.data.gateAttempts||0,born:at,age:0,next:Infinity}:lordRound(g,n,at)
 const plan=lordPlan(g,round,gate)
 const record=gate?null:lordBook(g).maps[n]
 const last=record?.wave===round.wave?record:null
 const age=round.age
 const state={...round,plan,gate,slots:[],leader:plan.lead,rank:[],count:0,gone:!!last?.gone,
  ours:last?.ours||0,personal:last?.personal||0,rallied:!!last?.rallied,until:Math.ceil(round.next-at)}
 const past=last?.at??-1
 let remaining=last?.hp??1
 const groups=new Map()
 for(const slot of plan.slots){
  const saved=last?.slots?.[slot.index]
  const dead=!!saved?.dead
  const delta=dead?0:Math.max(0,lordSwings(slot,age)-lordSwings(slot,past))*slot.power/plan.weight
  const dealt=(saved?.damage||0)+Math.min(remaining,delta)
  remaining=Math.max(0,remaining-delta)
  const here=!!saved||slot.start<=age
  const before=saved?.life??1
  const life=dead?0:Math.max(Math.min(.4,before),before-Math.max(0,age-Math.max(past,slot.hit))*.006)
  state.slots.push({...slot,dead,here,life,dealt,swings:lordSwings(slot,age)})
  if(here){
   if(!dead)state.count++
   let team=groups.get(slot.guild)
   if(!team)groups.set(slot.guild,team={guild:slot.guild,score:0,count:0})
   team.score+=dealt
   if(!dead)team.count++
  }
 }
 state.rank=[...groups.values()].filter(o=>o.count).sort((a,b)=>b.score-a.score||b.count-a.count)
 state.leader=last?.winner??state.rank[0]?.guild??plan.lead
 state.gone=state.gone||remaining<1e-7
 state.hp=state.gone?0:remaining
 state.pct=Math.ceil(state.hp*100)
 state.active=state.count>0&&!state.gone
 state.upcoming=state.slots.filter(o=>!o.here&&!o.dead).sort((a,b)=>a.start-b.start)
 state.winner=last?.winner
 return state
}
// Normalise damage and health so a loadout change cannot heal a wounded king.
// Keep at most one entry per map. No rewards are paid by the background model.
function saveLord(f){
 if(!f||f.expedition||f.gate||!f.world)return
 const {g,world:w,boss:b}=f
 const book=lordBook(g),at=lordNow(g)
 const active=lordRound(g,w.n,at)
 const slots={}
 // Previously defeated units do not re-enter the live roster. Retain their
 // ledger entries across subsequent visits so they cannot be farmed again.
 for(const o of w.slots)if(o.dead)slots[o.index]={damage:o.dealt,life:0,dead:true}
 for(const v of f.rivals){
  if(v.seat==null)continue
  slots[v.seat]={damage:f.score(v)/b.max,life:Math.max(0,v.life/v.max),dead:!!v.dead||!!v.fled}
 }
 book.maps[w.n]={wave:w.wave,at:Math.max(0,at-w.born),hp:Math.max(0,b.life/b.max),
  ours:b.ours/b.max,personal:f.personal/b.max,slots,rallied:!!f.rallied,
  gone:!f.alive,winner:f.alive?undefined:f.winningGuild}
 // A prolonged live battle can cross a scheduled spawn. Never overwrite that
 // newer spawn with a reloaded copy of drops from the previous fight.
 if(active.wave!==w.wave)delete book.maps[w.n]
}
function lordAt(g,n,at=lordNow(g)){
 const gate=n===g.s.n&&g.kingReady||awaitsKing(n,false,false,g.quest(n,false,false))
 return lordSample(g,n,at,gate)
}
function hotLords(g,at=lordNow(g)){
 const list=[]
 for(let n=0;n<36;n++){
  if(!g.open(n,false,false))continue
  const z=lordAt(g,n,at)
  if(z.gone||z.gate)continue
  z.priority=(z.active?500:0)+(z.count>=2?35:0)+Math.min(35,z.until)-Math.abs(z.pct-66)*1.5
  list.push(z)
 }
 return list.sort((a,b)=>b.priority-a.priority)
}
function clearScouts(g){
 for(let v of g.social.list)if(v.outpost){
  v.outpost=null;v.path=[];v.goal=null;v.moving=false;v.think=0;v.cast=1;v.attack=.3
 }
}
function placeScouts(g,m,state){
 const F=g.social
 for(let v of F.list)if(v.outpost&&!state.slots.some(o=>o.here&&!o.dead&&o.id===v.id)){
  v.outpost=null;v.moving=false;v.think=0;v.goal=null;v.path=[]
 }
 for(let o of state.slots){
  if(!o.here||o.dead)continue
  const v=F.list[o.id]
  if(!v||v.side||v.dead||v.invader)continue
  if(!v.outpost){
   const entry=state.age-o.start<1.6
   const p=fieldExit(g.land,m,o.angle,entry?5.3:v.job?2.8:1.4)
   if(!m.watching||dist(v,g.hero)>8.5)Object.assign(v,p)
   Object.assign(v,{path:[],goal:null,seek:0,moving:false,attack:0,stopped:0,raidHunter:false})
   v.outpost={swing:o.swings}
  }
  if(o.swings>v.outpost.swing&&dist(g.hero,m)<11){
   F.swing(v,m);m.flash=.14
   if(o.swings%3===0)g.emit('fieldCast',{v,target:m})
  }
  v.outpost={swing:o.swings,slot:o,life:o.life}
 }
}
function outpostStep(g,v,dt){
 const m=g.roamer
 if(!m||!v.outpost||g.social.duel||g.social.war)return
 const {slot}=v.outpost
 if(!g.social.walk(v,m,v.job?3.2:1.66,dt,3.2))return
 v.face=m.x>v.x?1:-1
 if(dist(m,v)<.75){
  g.move(v,Math.cos(slot.angle),Math.sin(slot.angle),dt*1.35)
 }
}
// While the player is just watching, guilds trade visible blows at the same
// positions they will occupy if the player decides to step in.
function watchSkirmish(g,m,dt){
 const state=m.world
 if(!state?.active)return false
 m.moving=false
 if(dist(m,g.hero)>13)return true
 const seconds=state.age+Math.max(0,g.clock-m.synced)
 const live=state.slots.filter(o=>o.here&&!o.dead&&g.social.list[o.id]?.outpost)
 if(!live.length)return false
 const beat=Math.floor(seconds/2.65),p=seconds/2.65-beat
 const v=g.social.list[live[beat%live.length].id]
 m.face=v.x>=m.x?1:-1
 m.pose=p<.19?0:p<.33?1:p<.46?2:p<.61?3:-1
 m.air=p<.46?Math.sin(Math.PI*p/.46)*.39:0
 m.flash=Math.max(0,(m.flash||0)-dt)
 if(p>.405&&m.punch!==beat){
  m.punch=beat;v.flash=.12
  g.emit('fieldSmash',{at:posePoint(v),m,quick:true,hit:false,quiet:true})
 }
 return true
}
function tickLords(g,dt){
 if(g.contest||g.social.war||g.social.duel)return
 const watch=g.lordWatch
 if(!watch)return
 watch.poll-=dt
 if(watch.poll<=0){
  const previous=g.roamer,old=watch.wave,active=previous?.world?.active
  stockRoamer(g)
  if(!watch.gate){
   if(g.roamer&&(!previous||old!==g.lordWatch.wave))g.emit('kingSpawned',g.roamer)
   else if(previous&&!g.roamer&&g.lordWatch?.state?.gone)g.emit('kingLost',{...g.lordWatch.state,previous})
   else if(g.roamer?.world?.active&&!active&&!g.auto)g.emit('kingBesieged',g.roamer.world)
  }
 }
 if(g.roamer)patrolFieldKing(g,dt)
}
