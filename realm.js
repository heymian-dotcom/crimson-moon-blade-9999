'use strict'
const legendNames=["無首將軍・關朔", "鏡中人", "連弩攻城樓", "霜嗥狼群", "墨淵冰鯨", "時霜鐘魂", "判官・墨無赦", "擺渡骨舟", "無面戲班", "吞舟沙鯊", "煉獄鑄師", "雙生日蝕", "夢蝶夫人", "千藤公主", "狐市莊家", "天罰量尺", "天機棋聖", "墜星巨神", "赤月吞日", "屠城魔將・斷罪", "黃泉獵頭人", "無名劍客", "貪食寶箱・饕餮", "影盟主"]
const Realm={
 limit:24,
 events:['血月','首領攻城','商隊過境','天降隕鐵','走失靈獸','雙旗對峙','瘟疫商人','地裂'],
 weather:['晴','雷雨','霜雪','沙塵'],
 state(s,n=s.n,now=Date.now()){
  const j=startJourney(s),table=j.maps??={}
  const m=table[n]??={time:now,mist:12,wealth:50,heat:0,flags:[0,0,0,0],wins:0}
  const hours=Math.floor((now-m.time)/3600000)
  if(hours>0){
   m.time+=hours*3600000;m.mist=Math.min(100,m.mist+4*hours);m.heat=Math.max(0,m.heat-15*hours)
   m.flags=m.flags.map(v=>Math.max(0,v-hours))
  }
  const period=Math.floor(now/1800000)
  m.period=period;m.event=m.mist===100?1:(period+3*n)%8
  m.weather=(Math.floor(period/2)+n)%4
  m.boss=(period+n*5)%this.limit
  return m
 },
 // 赤月深入：第一、二層只有赤魂及神鑄石，第三層起才有機會得神器。
 depthOdds:[0,0,0,.08,.14,.22,.35],
 // 難度跟本人去過的最高階級減一，回到低級地圖也不會變易。
 depthTier(g){
  let top=g.tier
  for(const [d,h] of [[false,false],[true,false],[true,true]])for(let n=0;n<36;n++)if(g.open(n,d,h))top=Math.max(top,tier(n,d,h)-1)
  return top
 },
 delve(g){
  const j=g.s.journey,d=j.depth
  if(g.s.raid||g.contest||g.social.war||g.social.duel||g.social.street?.battle||g.stun||g.wait||d&&!d.ready&&g.legend&&!g.legend.dead)return false
  g.cancel()
  g.realm=this.state(g.s)
  if(!d){
   const day=huntDay(Date.now())
   if(j.delves?.day!==day)j.delves={day,count:0}
   j.delves.count++
  }
  // 重新載入後本層首領滿血重打；同一層只容許一次，避免靠重新載入避死。
  if(d&&!d.ready&&!g.legend&&(d.again=(d.again||0)+1)>1){this.extract(g,true);return false}
  const depth=j.depth??={floor:0,loot:[],stones:0,dust:0,paid:j.delves.count<=3,map:g.s.n,ready:true}
  if(depth.map!==g.s.n||depth.floor>=10&&depth.ready)return false
  if(depth.ready)depth.floor++
  if(depth.ready)depth.again=0
  depth.ready=false;delete depth.exit
  const pos=g.land.free.find(p=>dist(g.hero,p)>4&&dist(g.hero,p)<6&&g.land.clear(g.hero,p))||g.land.gate
  const rank=this.depthTier(g),m=g.legend||this.summon(g,pos,(g.realm.boss+depth.floor)%this.limit,depth.floor,rank)
  m.max=Math.round(1500000*(1+.18*rank)*(1+depth.floor*.28))
  m.depth=depth.floor;m.name='附身 '+legendNames[m.legend];m.max=m.life=Math.round(m.max*(1+.22*depth.floor))
  g.tap(m,m);return true
 },
 // 撤離：打贏本層後，走到撤離點企滿五秒；受傷就重新計。
 leave(g){
  const d=g.s.journey?.depth
  if(!d?.ready)return false
  const far=g.land.free.filter(p=>dist(p,g.hero)>6&&dist(p,g.hero)<10&&g.land.pass(p.x,p.y)),p=far[Math.floor(rnd()*far.length)]||g.land.gate
  d.exit={x:p.x,y:p.y,left:5,hp:g.hp}
  g.emit('message','撤離點已亮起 · 企滿五秒');return true
 },
 leaving(g,dt){
  const e=g.s.journey?.depth?.exit
  if(!e)return
  if(g.stun||g.hp<e.hp||dist(g.hero,e)>=1.5)e.left=5
  else e.left-=dt
  e.hp=g.hp
  if(e.left<=0)this.extract(g)
 },
 extract(g,lost=false){
  const j=g.s.journey,d=j?.depth
  if(!d||!lost&&d.ready===false)return false
  delete j.depth
  if(!lost){
   for(const id of d.loot)Relics.grant(g,id)
   j.stones+=d.stones||0;j.dust+=d.dust||0;g.emit('message','撤離成功 · 帶回 '+d.loot.length+' 件神器、'+(d.stones||0)+' 神鑄石')
  }else g.emit('message','深入失敗 · 只失去未撤離戰利品')
  return true
 },
 taskLock(s,kind){
  const j=startJourney(s),day=huntDay(Date.now())
  if(j.tasks?.day!==day)j.tasks={day,war:0,escort:0,next:j.tasks?.next||0}
  if(j.tasks[kind]>=3)return '今日三次已完成'
  return s.seconds<j.tasks.next?'冷卻 '+Math.ceil(j.tasks.next-s.seconds)+' 秒':''
 },
 contract(g,kind){
  const f=g.social.clan,r=this.state(g.s)
  if(this.taskLock(g.s,kind))return false
  if(f<0||g.s.raid||g.social.war||g.social.duel||g.contest||g.stun||g.social.street?.battle||r.contract)return false
  r.contract={kind,need:kind==='war'?12:6,clan:f,ends:g.s.seconds+120}
  g.realm=r
  for(let i=0;i<3;i++)this.raider(g,kind,i)
  g.cancel();return true
 },
 // 任務敵人有記號；倒下一個補一個，直到夠數。
 raider(g,kind,i=0){
  const marker=g.land.free.find(p=>dist(g.hero,p)>4&&dist(g.hero,p)<6)||g.land.gate,foe=g.spawn(marker,1,i)
  foe.name=kind==='war'?'敵會哨兵':'劫鏢刀客';foe.alert=8;foe.summon=true;foe.contract=g.realm.contract
 },
 finishContract(g,r,m){
  const t=r.contract
  if(!t||g.s.seconds>=t.ends){delete r.contract;return}
  if(m?.contract!==t||g.social.clan!==t.clan)return
  if(g.auto){this.raider(g,t.kind);return}
  if(this.taskLock(g.s,t.kind)){delete r.contract;return}
  if(--t.need>0){if(t.need>=3)this.raider(g,t.kind);return}
  const j=g.s.journey;j.tasks[t.kind]++;j.tasks.next=g.s.seconds+600
  if(t.kind==='war'){
   r.flags[t.clan]=Math.min(100,r.flags[t.clan]+35)
   if(r.rival!=null)r.flags[r.rival]=Math.max(0,(r.flags[r.rival]||0)-20)
  }else{r.wealth=Math.min(100,r.wealth+15);g.s.gold+=40000+r.wealth*300}
  g.social.data.renown+=15;delete r.contract
  g.emit('message',t.kind==='war'?'佔領度增加 35':'護鏢成功 · 金幣入帳')
 },
 crime(g,v,lost){
  const j=g.s.journey
  if(!j)return
  const r=this.state(g.s),ledger=j.foes??={}
  const enemy=ledger[v.id]??={kills:0,loss:0,bounty:0}
  if(lost){enemy.loss++;enemy.bounty+=800}
  else{
   enemy.kills++;g.s.gold+=enemy.bounty;enemy.bounty=0
   if(r.event!==0)r.heat=Math.min(100,r.heat+15)
  }
 },
 init(g,now=Date.now()){
  if(!g.s.journey||g.s.raid||g.expedition||g.social.war||g.social.duel)return
  const r=g.realm=this.state(g.s,g.s.n,now)
  g.worldEvent=r.event
  if(r.contract&&r.contract.ends<=g.s.seconds)delete r.contract
  if(r.contract&&!g.mobs.some(m=>m.contract===r.contract&&!m.dead))
   for(let i=0;i<Math.min(3,r.contract.need);i++)this.raider(g,r.contract.kind,i)
  if(r.event===5&&r.flags[g.social.clan]>=60&&g.hp<g.max*.25&&r.rescue!==r.period){r.rescue=r.period;g.hp+=g.max*.25;g.emit("message","領地守軍救援")}
  if(r.mist>=60&&g.moreAt!==r.period){g.moreAt=r.period;g.spawn(g.land.free[r.period%g.land.free.length],1)}
  if(!g.s.journey.depth&&r.last!==r.period&&!g.legend&&!g.auto&&!g.contest&&!g.social.street?.battle&&g.s.k>9){
   const free=g.land.free.filter(p=>dist(p,g.home)>7)
   if(free.length)this.summon(g,free[r.period%free.length])
  }
 },
 summon(g,spot,id=g.realm.boss,level=1,rank=g.tier){
  if(g.legend&&!g.legend.dead)return g.legend
  const m=g.spawn(spot,2)
  m.name=legendNames[id];m.legend=id;m.summon=true;m.pulse=3;m.wave=0;m.history=[]
  m.max=m.life=Math.round(1500000*(1+.18*rank)*(1+level*.28))
  const source=treasures.findIndex(a=>a&&m.name.startsWith(a.source))
  m.artifact=source>0?source:1+id%Relics.limit
  g.legend=m
  return m
 },
 tick(g,m,dt){
  if(g.auto||dist(g.hero,m)>10||m.broken>g.clock||m.dead)return
  const stage=m.life/m.max<=.35?2:m.life/m.max<=.7?1:0
  const h=g.hero,n=m.legend
  m.pulse-=dt
  if(m.pulse>0)return
  m.pulse=5.2-stage*.7;m.wave++
  const mark=m.history.shift()||{x:h.x,y:h.y}
  m.history.push({x:h.x,y:h.y})
  const zone=(p,rad=1.25,time=1.3)=>g.zone(p,rad,g.max*(.22+stage*.05),time,n%5,m)
  const ray=(a,count=5)=>{for(let i=0;i<count;i++)zone({x:m.x+1.5*i*Math.cos(a),y:m.y+1.5*i*Math.sin(a)},1,.7+i*.14)}
  const angle=aimAngle(m,h)
  switch(n%8){
   case 0:ray(angle,7);if(n===0)m.shieldUntil=g.clock+1.6;break
   case 1:zone(mark,2);zone(h,1.6,2.4);break
   case 2:for(const a of [-.65,0,.65])ray(angle+a);break
   case 3:for(let k=0;k<2+stage;k++){
    const wolf=g.spawn(g.land.closest({x:m.x+2*Math.cos(k*3),y:m.y+2*Math.sin(k*3)}))
    wolf.summon=true;wolf.alert=10
   }break
   case 4:for(let k=0;k<7;k++)zone({x:h.x+Math.sin(k*.9)*2.5,y:h.y+Math.cos(k*.9)*2.5},1.25);break
   case 5:if(m.wave%3===0&&g.land.pass(mark.x,mark.y))Object.assign(h,mark);zone(mark,2.1);break
   case 6:zone(h,3.3,1.8);break
   case 7:for(let i=-3;i<=3;i++)if(i!==stage-1)zone({x:h.x+i*1.65,y:h.y},1.15);break
  }
  if(n>=8)zone({x:h.x+Math.cos(angle)*2,y:h.y+Math.sin(angle)*2},1.6,1.7)
  if(n>=16)ray(angle+Math.PI,4)
  if(g.realm.weather===1)zone(h,1,2.1)
  g.emit('message',m.name+' · '+['衝鋒','照影','散射','召援','冰環','時返','處決','裂地'][n%8]+' '+(stage+1))
 },
 won(g,m){
  const r=g.realm
  if(!r)return
  if(r.contract)this.finishContract(g,r,m)
  r.mist=Math.max(0,r.mist-(m.boss?30:1))
  if(m.legend==null)return
  if(m.depth&&g.s.journey.depth){
   const d=g.s.journey.depth
   if(d.paid!==false){
    d.stones=(d.stones||0)+1;d.dust=(d.dust||0)+10*d.floor
    if(d.floor===5&&!(33 in(g.s.journey.artifacts||{})))d.loot.push(33)
    else if(rnd()<this.depthOdds[Math.min(6,d.floor)])d.loot.push(d.floor===5?33:m.artifact)
   }
   d.ready=true;g.emit('message','深入第 '+d.floor+' 層 · 到江湖誌選擇撤離或深入')
  }
  r.wins++;r.last=r.period;r.wealth=Math.min(100,r.wealth+6)
  const f=g.social.clan
  if(f>=0)r.flags[f]=Math.min(100,r.flags[f]+25)
  const j=g.s.journey,log=j.kings??={}
  log[m.legend]=(log[m.legend]||0)+1
  g.legend=null
 },
 paint(p){
  const {c,g,w,h}=p,r=g.realm
  if(!r||g.social.war||g.contest)return
  c.save();c.fillStyle=r.event===0?'#9c142933':['#ffde8e08','#13648826','#b0e5ff18','#aa67322a'][r.weather]
  c.fillRect(0,0,w,h)
  if(r.weather){
   c.strokeStyle=['','#abe4ff88','#e4f9ff99','#edc96b66'][r.weather]
   c.beginPath()
   for(let i=0;i<50;i++){
    const x=(i*359+g.clock*(r.weather===3?150:13))%w,y=(i*71+g.clock*(r.weather===1?370:49))%h
    c.moveTo(x,y);c.lineTo(x+(r.weather===3?11:2),y+(r.weather===1?13:2))
   }
   c.stroke()
  }
  const e=g.s.journey?.depth?.exit
  if(e){const a=p.screen(e);p.ellipse(a.x,a.y,1.5*p.u,.95*p.v,'#ffe38a33','#ffe38a',3)}
  c.restore()
 }
}
