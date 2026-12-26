'use strict'
// Each entry is a sequence of attack chains. A whole chain opens one HP segment.
const CrownLords=[
 {bg:'bg',tile:0,color:'#ff773c',art:'焚天龍息',line:'龍王盯住你腳下。等火圈定咗，先一口氣衝出去。',final:'龍息熄滅，鏡碎裏面傳來一陣敲門聲。',chains:['fire','lane','fire lane'],extra:['fire fire','cross fire']},
 {bg:'bg1',tile:2,color:'#8be6ff',art:'霜牙獵陣',line:'狼神伏低身嗰一刻，打橫避開冰爪。十字爪要斜走。',final:'狼神鬆開牙關，雪地上留下六個失蹤獵人嘅名字。',chains:['lane','fire lane','cross'],extra:['lane cross','lane lane']},
 {bg:'bg2',tile:7,color:'#6cffe1',art:'幽海引魂',line:'潮水會淹沒全場。搵到青色「生」字，行入去等潮退。',final:'引魂燈漂到對岸，有個女仔第一次見到自己嘅影。',chains:['haven','lane','fire haven','haven lane'],extra:['haven fire','cross haven']},
 {bg:'bg3',tile:4,color:'#ffbd4b',art:'浴火鳳卵',line:'鳳卵一孵化，成個火山都會爆。快手逐粒點熄佢哋。',final:'最後一粒鳳卵化成爐火，守住沙漠唯一一口井。',chains:['eggs','fire','lane eggs','eggs fire'],extra:['fire eggs','eggs cross']},
 {bg:'bg2',tile:5,color:'#ffa0df',art:'千面幻境',line:'三個分身入面，得一個腳下有金色「真」字。揀錯即刻中招。',final:'狐后摘下面具，將你失落嘅名字寫返入族譜。',chains:['mirror','fire mirror','haven','mirror cross'],extra:['mirror haven','cross mirror']},
 {bg:'bg4',tile:3,color:'#ffda76',art:'九霄天罰',line:'天帝識晒前五王嘅招。天雷落嚟之前，等防技掣亮金光先撳。',final:'天帝嘅劍跌落雲海。通往人間嘅橋，又一次有人敢行。',chains:['guard','cross','eggs haven','mirror lane','fire guard'],extra:['guard cross','haven guard']}
]
const CrownRanks=['試煉','修羅','煉獄']
const CrownSeals=[
 {name:'護心',text:'多一條命',lives:4},
 {name:'破軍',text:'反擊多 1 秒',lives:3},
 {name:'貪狼',text:'多爆兩件',lives:2}
]
const CrownMoves={
 fire:{name:'天火',order:'走出紅圈',tip:'紅圈鎖定嗰刻，點圈外空地或推搖桿走出去。'},
 lane:{name:'突襲',order:'橫移避開紅線',tip:'向紅線兩邊走，沿住條線跑會中招。'},
 cross:{name:'十字斬',order:'避開兩條紅線',tip:'搵兩條紅線之間嘅空地，斜向走出去。'},
 haven:{name:'海嘯',order:'走入「生」字圈',tip:'直接點青色「生」字，留喺圈內直至浪退。'},
 eggs:{name:'鳳卵',order:'點熄全部鳳卵',tip:'直接點每粒著火嘅鳳卵，唔使行過去。電腦用數字鍵 1 至 3。'},
 mirror:{name:'狐影',order:'點金色「真」身',tip:'睇清楚腳下嘅字，淨係點金色「真」身。電腦用數字鍵 1 至 3。'},
 guard:{name:'天雷',order:'等金光再擋',tip:'防技掣亮起金光先撳一次。太早撳會擋唔住。'}
}
const ringCenter=point(12,12),ringRadius=4.15
function inRing(p,r=ringRadius){
 const k=Math.min(1,r/(dist(p,ringCenter)||1))
 return point(12+(p.x-12)*k,12+(p.y-12)*k)
}
function crownRecord(s,region,rank){return s.crown?.records[region*3+rank]}
function crownStars(record){return record?1+Number(record.clean)+Number(record.swift):0}
function crownTotal(s){return Object.values(s.crown?.records||{}).reduce((a,r)=>a+crownStars(r),0)}
const rushOrder=[0,0,0,1,1,2]
const swiftGoal=(region,rank)=>[8,10,11][rank]*(CrownLords[region].chains.length+rank)
function crownUnlocked(s,region,rank){
 return rank===0||!!crownRecord(s,region,rank-1)
}
function crownSchedule(region,rank,random){
 const lord=CrownLords[region],list=lord.chains.concat(lord.extra.slice(0,rank))
 return list.map((moves,index)=>{
  let chain=moves.split(' ')
  if(rank>=1&&chain.length===1)chain.push(chooseVariation(chain[0]))
  if(rank===2&&index>0)chain.unshift(chooseVariation(chain[0]))
  return chain
 })
 function chooseVariation(current){
  const a=['fire','lane','haven','cross',lord.chains[0]].filter(t=>t!==current)
  return a[Math.floor(random()*a.length)]
 }
}

// A private combatant shares the character's real skills, gear and proficiency.
// No world updates, companions from the guild or idle automation enter the ring.
class CrownBattle{
 constructor(world,options,random=rnd){
  const {region,rank=0,seal=1,mode='single'}=options
  this.region=region;this.rank=rank;this.seal=seal;this.mode=mode
  this.lord=CrownLords[region];this.random=random
  this.chains=crownSchedule(region,rank,random)
  this.hearts=mode==='rush'?world.s.crown.run.hearts:CrownSeals[seal].lives
  this.startHearts=this.hearts
  this.segment=0;this.step=0;this.broken=0;this.combo=0;this.perfect=0
  this.elapsed=0;this.limit=[95,140,180][rank];this.result=null
  this.cue=null;this.lastMiss=null;this.destination=null
  this.phase='ready';this.duration=this.left=2
  this.notice=()=>{}
  const snapshot=JSON.parse(JSON.stringify(world.s))
  snapshot.pendingDrops=[]
  const g=this.g=new Adventure(snapshot)
  g.mobs=[];g.walls=[];g.zones=[];g.beast=null;g.pickups=[];g.wait=0
  g.auto=0;g.hero=point(12,14.35);g.face=1;g.invul=0;g.rage=0;g.speed=clamp(g.speed*1.24,4.4,5.65)
  g.land.grid.fill(0);g.land.theme=this.lord.tile
  const boss=this.boss=g.spawn(point(12,11.15),2)
  boss.id=KingIds[region];boss.name=Kings[boss.id]
  this.segmentHP=Math.round([62000,150000,320000][rank]*(1+region*.065))
  boss.max=boss.life=this.segmentHP*this.chains.length
  g.target=boss
  g.hit=(m,damage,critical)=>this.damage(m,damage,critical)
 }
 get active(){return !this.result}
 get chain(){return this.chains[this.segment]}
 get mark(){return this.cue?.kind}
 get remaining(){return Math.max(0,this.limit-this.elapsed)}
 get warning(){return this.phase==='tell'}
 get canParry(){return this.mark==='guard'&&this.warning&&this.left<=this.cue.window&&!this.cue.early&&!this.cue.blocked}
 get safe(){
  const c=this.cue,h=this.g.hero
  if(!this.warning)return true
  if(c.kind==='fire')return dist(c,h)>c.radius
  if(c.kind==='haven')return dist(c,h)<=c.radius
  if(c.kind==='lane'||c.kind==='cross'){
   const x=h.x-c.x,y=h.y-c.y
   return c.angles.every(a=>Math.abs(x*Math.sin(a)-y*Math.cos(a))>c.radius)
  }
  if(c.kind==='guard')return !!c.blocked
  if(c.kind==='eggs')return c.targets.every(p=>p.hit)
  return !!c.right
 }
 change(phase,seconds){
  this.phase=phase;this.duration=this.left=seconds
  if(phase!=='tell')this.cue=null
 }
 // Locks the footprint once. Paint and hit testing read the same unrounded coordinates.
 warn(){
  const {g,rank}=this,h=g.hero,k=this.chain[this.step]
  const c=this.cue={kind:k,x:h.x,y:h.y}
  const scale=[1,.84,.71][rank]
  let duration=2.35*scale
  g.cds[4]=0
  if(k==='fire'){
   c.radius=1.82+rank*.20
   if(this.region===0&&this.segment===0&&!rank)duration=3.1
  }else if(k==='lane'||k==='cross'){
   const a=Math.atan2(h.y-this.boss.y,h.x-this.boss.x)+(this.random()-.5)*.65
   c.angles=k==='lane'?[a]:[a,a+Math.PI/2]
   c.radius=k==='lane'?1.02+rank*.12:.84+rank*.095
   if(k==='cross')duration+=.38
  }else if(k==='haven'){
   let a=Math.atan2(12-h.y,12-h.x)+(this.random()-.5)*1.55
   const reach=Math.min(5.5,dist(ringCenter,h)+2.9)
   Object.assign(c,inRing(point(h.x+reach*Math.cos(a),h.y+reach*Math.sin(a)),3.08))
   c.radius=1.15-rank*.1
   duration=dist(c,h)/g.speed+[1.8,1.25,.86][rank]
  }else if(k==='guard'){
   g.cds[1]=g.guard=0
   c.window=[1.25,.92,.7][rank]
   duration=c.window+.87+this.random()*1.1
  }else if(k==='mirror'){
   c.real=Math.floor(this.random()*3)
   c.targets=[point(9.4,12.4),point(12,12.4),point(14.6,12.4)]
   duration=[3.7,2.65,1.85][rank]
  }else if(k==='eggs'){
   const n=rank===0?2:3,a=this.random()*Math.PI*2
   c.targets=Array.from({length:n},(_,i)=>point(12+2.7*Math.cos(a+i*2*Math.PI/n),12+2.55*Math.sin(a+i*2*Math.PI/n)))
   duration=[3.6,3.3,2.65][rank]
  }
  this.change('tell',duration)
  this.notice('warn',c)
 }
 tap(p){
  if(!this.active)return
  const {g,boss,cue}=this
  if(this.warning&&cue.targets){
   let best=Infinity,index=-1
   cue.targets.forEach((t,i)=>{
    const mirror=cue.kind==='mirror'
    const d=Math.hypot((p.x-t.x)/(mirror?1.26:1.03),(p.y-t.y+(mirror?.78:0))/(mirror?1.82:1.25))
    if(d<=1&&d<best){best=d;index=i}
   })
   if(index>=0)this.select(index)
   return
  }
  g.chasing=null
  if(this.phase==='open'&&Math.abs(p.x-boss.x)<1.5&&p.y>boss.y-3.45&&p.y<boss.y+.54){
   g.chasing=boss;this.destination=null;return
  }
  this.destination=inRing(p)
 }
 select(i){
  const c=this.cue
  if(!this.warning||!c.targets?.[i]||c.targets[i].hit)return
  if(c.kind==='mirror'){
   c.right=i===c.real
   this.resolve(c.right)
  }else{
   c.targets[i].hit=true
   this.notice('extinguish',c.targets[i])
   if(this.safe)this.resolve(true)
  }
 }
 cast(i,at=null){
  const {g,cue}=this
  if(!this.active||g.cds[i]>0)return
  if(i===4){
   this.destination=null;g.chasing=null
   const wasSafe=this.safe
   g.skill(4)
   Object.assign(g.hero,inRing(g.hero))
   if(g.beast)Object.assign(g.beast,g.hero)
   if(!wasSafe&&this.safe&&this.left<=.6)cue.perfect=true
   return
  }
  if(i===1){
   if(this.warning&&this.mark==='guard'){
    if(!this.canParry){if(!cue.blocked){cue.early=true;this.resolve(false)}return}
    cue.blocked=true;cue.perfect=this.left<.42
   }
   g.skill(1)
   return
  }
  if(this.phase!=='open')return
  if(i===0){this.destination=null;g.chasing=this.boss}
  // Tap an attack while out of reach to close in, then cast it once.
  const reach=i===0?g.job.range:i===2?(g.s.job===2?Infinity:5.45):g.s.job?g.job.range:skillRange(0,g.artLevel(3))
  if(!at&&dist(g.hero,this.boss)>reach-.04){
   this.queued=i;this.destination=null;g.chasing=this.boss;return
  }
  this.queued=null
  g.skill(i,at)
 }
 walk(dt){
  const {g,boss}=this,h=g.hero
  let dest=this.destination
  const manual=g.joy.x||g.joy.y
  if(manual){
   this.destination=null;g.chasing=null;this.queued=null
   dest=point(h.x+g.joy.x,h.y+g.joy.y)
  }else if(this.phase==='open'&&(g.chasing||g.press)&&!dest){
   if(dist(h,boss)>g.job.range-.45)dest=boss
   else if(this.queued!=null)this.cast(this.queued)
  }
  g.moving=false
  if(dest){
   const before=point(h.x,h.y)
   g.move(h,dest.x-h.x,dest.y-h.y,g.speed*dt)
   Object.assign(h,inRing(h))
   g.moving=dist(before,h)>.001;g.face=h.face||g.face
   if(dest===this.destination&&dist(h,dest)<.025)this.destination=null
  }
  if(!g.moving&&Math.abs(boss.x-h.x)>.08)g.face=Math.sign(boss.x-h.x)
  if(this.phase==='open'&&(g.chasing||g.press)&&!g.cds[0]&&g.aim())g.skill(0)
 }
 resolve(ok){
  const c=this.cue
  if(!this.warning)return
  this.notice('impact',{...c,ok})
  if(!ok){
   this.hearts--;this.combo=0
   this.lastMiss={kind:c.kind,early:!!c.early}
   this.step=0
   if(!this.hearts){this.finish(false,'fallen');return}
   this.change('wound',1.6)
   return
  }
  this.combo++
  if(c.perfect)this.perfect++
  if(++this.step<this.chain.length){
   this.change('link',.49)
   return
  }
  this.broken++
  this.step=0
  const g=this.g
  g.rage=100;g.cds.fill(0);g.target=this.boss;g.strike=0
  this.change('open',[5.1,4.3,3.7][this.rank]+(this.seal===1?1:0))
  this.notice('break',this.boss)
 }
 damage(m,d,critical){
  if(this.phase!=='open'||m!==this.boss||!this.active)return
  const minHP=(this.chains.length-this.segment-1)*this.segmentHP
  const mult=1+Math.min(5,this.combo)*.12+(this.seal===1?.25:0)
  const damage=Math.round(d*mult*(m.poison>0?1.22:1))
  m.life=Math.max(minHP,m.life-damage);m.flash=.14
  this.g.emit('damage',{m,d:damage,crit:critical||this.combo>=3})
  if(m.life>minHP)return
  this.segment++
  if(m.life===0)this.finish(true,'won')
  else this.recover(true)
 }
 recover(cleared){
  this.queued=null;this.g.chasing=null;this.g.rage=0
  this.change(cleared?'shatter':'missed',cleared?1.22:1.55)
  if(cleared)this.notice('shatter',this.boss)
 }
 finish(won,reason){
  if(!this.active)return
  this.result={won,reason,clean:this.hearts===this.startHearts,swift:this.elapsed<=swiftGoal(this.region,this.rank),time:this.elapsed}
  this.change('end',.9)
  this.notice(won?'won':'lost',this.boss)
 }
 tick(dt){
  if(!this.active)return
  const {g,boss}=this
  g.clock+=dt;this.elapsed+=dt
  if(!this.remaining){this.finish(false,'timeout');return}
  boss.flash=Math.max(0,boss.flash-dt)
  for(const key of ['strike','guard','invul'])g[key]=Math.max(0,g[key]-dt)
  for(let i=0;i<5;i++)g.cds[i]=Math.max(0,g.cds[i]-dt)
  this.walk(dt)
  g.classTick(dt)
  if(!this.active)return
  if((this.left-=dt)>0)return
  if(this.warning){this.resolve(this.safe);return}
  if(this.phase==='open'){this.recover(false);return}
  if(this.phase==='shatter'){
   boss.x=12+(this.random()-.5)*2.5
   boss.y=11+this.random()*.62
  }
  this.warn()
 }
}

function crownLedger(s){
 return s.crown??={records:{},run:null,best:0}
}
function startRush(s){
 const book=crownLedger(s)
 if(book.run||!crownTotal(s))return false
 // Final round always belongs to the emperor. The opening five change each run.
 let order=[0,1,2,3,4]
 for(let i=4;i>0;i--){let j=rand(i+1);[order[i],order[j]]=[order[j],order[i]]}
 book.run={order:[...order,5],index:0,hearts:3,pool:0,bonus:false}
 return true
}
function rushOptions(s){
 const r=s.crown.run
 return {region:r.order[r.index],rank:rushOrder[r.index],seal:1,mode:'rush'}
}
function prepareRush(s,risk){
 const run=s.crown?.run
 if(!run||!run.index||run.prepared)return false
 run.prepared=true
 run.bonus=!!risk
 if(!risk)run.hearts=Math.min(4,run.hearts+1)
 return true
}
function crownDrop(world,region,rank,supreme){
 const s=world.s
 world.drop(world.hero,2)
 const p=world.pickups.pop(),item=p.g
 item.set=region
 const empty=[0,1,2,3,4,5].filter(slot=>!s.library[region*6+slot])
 if(empty.length)item.slot=choose(empty)
 if(supreme)item.grade=5
 item.rank+=1+rank*3
 item.power=Math.round((item.rank*8+18+rand(12))*(.68+item.grade*.13))
 p.name=itemLabel(item)
 world.collect(p)
 return item
}
function cashRush(world){
 const book=crownLedger(world.s),run=book.run
 if(!run||!run.pool)return []
 book.run=null
 return Array.from({length:run.pool},(_,i)=>crownDrop(world,run.order[i%run.index],rushOrder[run.index-1],true))
}
function settleCrown(world,battle){
 if(!battle.result||battle.paid)return null
 const {region,rank,mode,result,seal,hearts}=battle,s=world.s
 const book=crownLedger(s),run=mode==='rush'?book.run:null
 if(mode==='gate'&&(!world.kingReady||world.region!==region||world.gateRank!==rank))return null
 if(mode==='rush'&&(!run||run.order[run.index]!==region))return null
 battle.paid=true
 s.seconds+=battle.elapsed
 if(!result.won){
  if(run)book.run=null
  return {lost:run?.pool||0}
 }
 const key=region*3+rank
 const rec=book.records[key]??={wins:0,best:Infinity,clean:false,swift:false,jobs:[]}
 const first=rec.wins===0,beat=result.time<rec.best,prevStars=crownStars(rec)
 rec.best=Math.min(result.time,rec.best);rec.wins++
 rec.clean||=result.clean;rec.swift||=result.swift
 rec.jobs[s.job]=(rec.jobs[s.job]||0)+1
 s.k++;s.jobKills++;s.boss++
 s.practice=battle.g.s.practice.slice()
 const oldGold=s.gold,oldJade=s.jade,oldPower=world.rating
 s.jade+=8+rank*6+(first?25:0)
 const count=3+rank+(first?1:0)+(seal===2?2:0)
 const items=Array.from({length:count},(_,i)=>crownDrop(world,region,rank,i===0&&first))
 if(result.clean)items.push(crownDrop(world,region,rank,true))
 if(battle.perfect)items.push(crownDrop(world,region,rank,true))
 if(mode==='gate'){
  world.cancel()
  world.q.count=1
  world.finish()
 }
 let banked=0
 if(run){
  run.index++;run.hearts=hearts;run.prepared=false
  run.pool+=1+(run.bonus?2:0);run.bonus=false
  book.best=Math.max(book.best,run.index)
  if(run.index===6){
   run.pool+=4;banked=run.pool
   items.push(...cashRush(world))
  }
 }
 return {first,beat,rec,items,banked,prevStars:first?0:prevStars,stars:crownStars(rec),
  gold:s.gold-oldGold,jade:s.jade-oldJade,power:world.rating-oldPower}
}
