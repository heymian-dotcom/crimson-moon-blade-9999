'use strict'
// 赤沙西街同野外共用一套座標。舊 Terrain 嘅正數格、種子及任務位置不變。
// 戰事只由 Adventure.update 推進。所有時間以秒計，UI 唔參與結算。
const Pursuit={
 heat:[0,1,9,24,49,96,175,278], strength:[0,7,30,80,160,300,500,1000],
 names:['太平','巡兵','六扇門','鐵騎','八將','禁軍封城','御駕親征','六境聯軍'],
 moves:['裂陣槍','赤炎劍','斷山斧','夜雨箭','狼牙衝','焚城','七星拳','冰河掌'],
 bonus:[50,100,300,500,1000,3000,10000], gifts:['疾風','刀氣','回轉','狂暴','無雙覺醒','震波','天下無敵']
}
const cityPoint=(x,y,name)=>({x,y,name})
const cityKey=(x,y)=>Math.round(x)+64+160*(Math.round(y)+4)
class Roads{
 constructor(g){
  this.g=g
  const saved=g.s.roads||{}
  this.d={version:1,id:0,stars:0,heat:0,red:false,seconds:0,chain:0,total:0,best:0,lifeKills:0,
   chainLeft:0,unseen:0,rise:false,starAge:0,counters:0,cuffs:0,why:'和平',broken:{},paid:{},...saved}
  this.army=[];this.friends=[];this.civilians=[];this.shots=[];this.fx=[];this.events=[]
  this.blocks=new Map();this.props=[];this.bins=new Map();this.cadence=0;this.changes=0;this.masonry=0;this.step=0;this.nextTell=0
  this.landmarks=[cityPoint(-8,41,'東城門'),cityPoint(-15,41,'赤沙市集'),cityPoint(-21,41,'醉月樓')]
  const nextId=this.d.id
  this.town();this.palace();this.districts()
  if(saved.state||saved.residents)this.d.id=nextId
  this.connect()
  if(this.d.walked)this.grade()
  if(saved.residents)this.civilians=saved.residents
  if(this.d.crowned||this.d.war?.flag)this.landmarks.find(a=>a.name==='戰旗').art='fort7'
  delete this.d.residents
  if(saved.moment&&saved.trails)for(const trail of Object.values(saved.trails))trail.time-=saved.state?0:saved.moment
  if(saved.state){
   const p=saved.state
   if(p.outland)this.resumeOutland(p.outland)
   if(p.seed===g.land.seed||p.retreat){
    if(!g.land.pass(p.x,p.y))Object.assign(p,this.closest(p))
    Object.assign(g.hero,posePoint(p))
    for(const k of Roads.vitals)if(p[k]!=null)g[k]=p[k]
    g.hp=Math.min(g.max,g.hp)
    g.divine.ready=p.ready||0;g.divine.until=p.until||0
    g.pickups.push(...p.drops)
    this.army=p.army.map(row=>Roads.unpack(row,this.d.stars));this.friends=p.friends;this.shots=p.shots
    this.civilians=p.civilians
    this.cadence=p.cadence||0
    this.tell=p.tell;this.nextTell=p.nextTell
    this.step=p.step||0
    g.face=p.face||g.face
    if(p.scene)this.thawScene(p)
    if(p.fx)this.fx=p.fx
   }
  }
  delete this.d.state
  // Older saves placed Frost Moon in the guild's north wall. Correct only
  // that home tile, never reset a rival already pursuing the player.
  const hunter=this.civilians.find(v=>v.hunterAI)
  if(hunter?.home?.x===-32&&hunter.home.y===39){
   hunter.home.x=-34
   if(hunter.x===-32&&hunter.y===39){hunter.x=-34;hunter.trip=[]}
  }
  const c=this.d.city
  this.d.issued??={}
  c.fronts??={}
  // A district belongs to the character, including when a field or a save is reloaded.
  // A legacy resident already alive at upgrade remains alive. Never import a substitute.
  this.civilians=this.civilians.filter(v=>!v.subFor)
  this.legacyRanks=!c.roll&&this.army.length>0
  const roll=c.roll??={stage:this.army.length?this.d.stars:0,rest:[],posted:this.army.length,
   lost:0,off:0,fallen:{},guard:[],invaders:[],escorts:{},banners:0}
  this.roll=roll;this.spacing=new Map();this.spare=[]
  this.pending=new Map((saved.state?.warnings||[]).map(o=>[o.uid,o]))
  this.nextWind=saved.state?.nextWind||0
  this.places=new Map()
  let post=0
  for(const v of this.civilians){
   if(v.battle){v.post??=post++;v.defending??=!!this.d.war?.defend;continue}
   if(v.temporary||v.role==='provinceGuard')continue
   if(v.role==='emperor'&&(this.d.crowned||this.d.seal))v.dead=true
   if(v.dead||roll.fallen[v.uid]){
    v.dead=true;v.life=0;v.hostile=false;v.recover=null;roll.fallen[v.uid]=1
   }
   if(v.home&&v.role!=='peer')this.places.set(cityKey(v.home.x,v.home.y),v)
  }
  if(this.d.firstCrown&&this.d.crowned)roll.disbanded=true
  for(const m of this.army)if(m.rank>=0)roll.banners|=1<<m.rank
  for(const m of this.civilians)if(m.battle)this.battalion(m.defending)[m.post]=m.dead?null:m
  this.recordTown(true)
  if(c.front&&!c.fronts[c.front.region]){
   c.fronts[c.front.region]={age:0,loss:0,column:[],order:0,morale:100,next:0,gate:posePoint(g.land.gate),...c.front}
  }
  c.front=this.front||this.theatres[0]||null
 }
 // Lossless sparse rows for local/cloud snapshots, no paths, render caches or object references.
 static fields='uid role rank x y face life max armour cd speed faction broken stopped poison dot vx vy air down lift engaged attack cracks'.split(' ')
 static pack(m){
  const row=Roads.fields.map(k=>m[k]||0)
  while(!row.at(-1)&&row.length>12)row.pop()
  return row
 }
 static unpack(row,stars){
  if(!Array.isArray(row))return row
  const m={world:true,hostile:true,flash:0,dead:false}
  Roads.fields.forEach((k,i)=>m[k]=row[i]??0)
  m.elite=m.rank>=0;m.icon=m.elite?m.rank:m.uid%9
  m.name=m.elite?PatrolNames[m.rank]:m.role==='bow'?'弓手':m.role==='horse'?'鐵騎':Pursuit.names[stars]
  return m
 }
 static four=V.slice(0,4)
 static vitals=['clock','hp','rage','cds','guard','strike','healCd','rest','petCd','invul','stun','counterUntil','nextDodge','chargedUntil','combo','lastHit','blood','fire','cuts','blizzard','walls','beast']
 districts(){
  const d=this.d
  d.city??={rescued:0,stolen:0,rackets:0,duels:0,fame:0,lessons:0,regions:[],hours:{},role:'劍客'}
  d.city.provinces??=Realms.map((a,i)=>({name:a.name,order:i,defeats:0,loyalty:d.city.regions.includes(i)?80:0}))
  d.rival??={level:40,rank:14,hates:0,returns:0}
  const shops=[
   [-31,41,'赤鴉總舵','guild','堂主',2],[-41,41,'藏鋒武館','dojo','武師',0],
   [-27,33,'大牢','prison','獄吏',3],[-37,33,'黑市','fence','鬼市牙人',8],
   [-44,33,'青樓酒館','spy','柳三娘',4],[-26,19,'御林軍營','camp','都尉',2],
   [-37,19,'萬兩賭坊','dice','莊家',7],[-44,19,'府衙','officer','知府',5]]
  for(const [x,y,name,role,person,icon] of shops){
   this.landmarks.push({...cityPoint(x,y,name),art:role==='camp'?'fort4':'a1',shop:true})
   // Open front entrance and a breakable rear door. Rooms stay in the city mesh.
   for(let i=-2;i<=2;i++){
    this.prop(x+i,y-2,i?'木牆':'木門',i?150000:34000)
    if(i)this.prop(x+i,y+2,'木牆',150000)
    if(Math.abs(i)<2)for(const s of [-2,2])this.prop(x+s,y+i,'木牆',150000)
   }
   this.prop(x+1,y-1,role==='prison'?'木椅':'木桌',16000)
   if(role==='prison')this.jail=point(x,y)

   this.citizen(x,y,person,role,role==='guild'||role==='dojo'?430000:90000,icon)
  }
  if(d.city.dissolved)this.landmarks.find(a=>a.name==='赤鴉總舵').name='義軍總舵'
  this.citizen(-20,41,'說書人','inn',22000,6)
  this.citizen(-6,42,'巡將・嚴秋','guard',220000,1)
  this.citizen(-14,43,'貨郎','cart',35000,5)
  this.landmarks.push(cityPoint(-46,26,'西關小徑'),cityPoint(-8,31,'暗道'),cityPoint(-15,34,'北上皇城'))
  const v=this.citizen(-34,39,'宿敵・霜月','nemesis',320000,7)
  v.peer=17;v.hostile=false;v.hunterAI=true
 }
 // Count people by their permanent home. Patrols, animals, visitors and the emperor
 // are accounted separately so somebody running away never counts as a kill.
 recordTown(loading=false){
  const locals=[...this.places.values()].filter(m=>m.role!=='emperor'&&m.role!=='peer')
  this.locals=locals
  this.living=locals.filter(v=>!v.dead)
  this.empty=this.living.length===0
  const town=this.d.city
  if(this.empty&&!town.deserted){
   town.deserted=true
   if(loading)return
   this.log('deserted',{residents:locals.length})
   this.say('赤沙已成空城 · 店舖永久停業')
  }
 }
 get pacified(){
  return this.empty&&this.king.dead&&!this.army.some(m=>!m.dead)&&
   !this.civilians.some(m=>!m.dead&&(m.battle||m.temporary)&&!m.friend)
 }
 finishCity(){
  const {d,roll}=this
  // The flag and the throne remain usable until the coronation actually completes.
  if(d.city.cleared||!this.empty||!d.crowned||d.war||!this.pacified)return
  d.city.cleared=true;d.nextRaid=0
  roll.disbanded=true;roll.rest.length=0;roll.off=roll.posted-roll.lost
  if(d.stars)this.star(0)
  this.pending.clear();this.shots.length=0;this.mark=null;this.g.cancel()
  this.friends=this.friends.filter(v=>!v.until)
  this.log('cleared',{residents:this.locals.length,lost:roll.lost})
  this.say('赤沙空城 · 全城肅清，無人再來')
 }
 get countLine(){
  return (this.empty?'空城':'城民 '+this.living.length+'/'+this.locals.length)+' · 守軍 '+this.army.length
 }
 battalion(defend=this.d.war?.defend){return defend?this.roll.invaders:this.roll.guard}
 // Store only survivors on withdrawal. Null marks a lost post, not a vacancy to fill.
 withdraw(){
  for(const v of this.civilians)if(v.battle)this.battalion(v.defending)[v.post]=v.dead?null:v
  this.civilians=this.civilians.filter(v=>!v.battle)
  this.friends=this.friends.filter(v=>!v.battle)
 }
 room(p=this.g.hero){
  return this.landmarks.find(a=>a.shop&&Math.abs(p.x-a.x)<1.8&&Math.abs(p.y-a.y)<1.8)
 }
 get identity(){
  const {d}=this,c=d.city
  return d.crowned?(c.rackets>=3?'暴君':'國君'):c.rackets>=3?'地下皇帝':c.guild?'行會霸主':c.stolen>=3?'山賊首領':d.lifeKills>=500?'魔頭':c.rescued?'大俠':'劍客'
 }
 get service(){
  const {g}=this
  return g.nearest(this.civilians,g.hero,m=>!m.battle&&!m.dead&&m.role!=='provinceGuard'&&dist(m,g.hero)<2.25)
 }
 serviceName(m=this.service){
  const d=this.d
  if(d.crowned&&dist(this.g.hero,this.drum)<2.5)return '擂鼓 · 六境出征'
  if(d.crowned&&dist(this.g.hero,this.throne)<2.6)return '徵稅'
  if(d.crowned&&!this.city&&!this.g.s.raid&&!this.g.expedition&&this.g.q.wins&&dist(this.g.hero,this.g.land.gate)<3){
   const f=d.city.fronts[this.g.region]
   if(d.city.regions.includes(this.g.region))return '查看民心'
   if(f&&f.n!==this.g.s.n)return '查詢守將'
   return f?f.remaining?'迎戰守軍 ⚔':'受降':'征討守將 ⚔'
  }
  return ({cart:'劫貨 ⚔',merchant:d.lifeKills>=50||d.city.guild||d.crowned?'收保護費':'飲涼茶',camp:'挑軍 ⚔',prison:'劫獄 ⚔',guild:d.city.dissolved?'召集義軍':d.city.guild?'滅會 ⚔':'踢館 ⚔',dojo:'挑武師 ⚔',master:'挑酒仙 ⚔',spy:'情報 −80',inn:'情報 −80',dice:'下注 100',fence:d.city.goods?'銷贓':this.identity==='地下皇帝'?'僱人 −400':'僱人 −800',officer:d.stars?'投降':'問路'})[m?.role]
 }
 spend(gold){
  if(this.g.s.gold<gold){this.say('金幣唔夠');return false}
  this.g.s.gold-=gold;return true
 }
 aid(n,role='assassin'){
  for(let i=0;i<n&&this.friends.length<36;i++){
   const p=this.closest(radialPoint(this.g.hero,i*2.4,1.6))
   this.friends.push({...p,role,friend:true,uid:++this.d.id,icon:8,cd:0,life:240000,max:240000,until:this.d.seconds+45})
  }
 }
 serviceAt(m=this.service){
  const {d,g}=this,c=d.city,h=g.hero,role=m?.role
  if(d.crowned&&dist(h,this.drum)<2.5)return this.mobilize()
  if(d.crowned&&dist(h,this.throne)<2.6){
   if(d.taxAt>d.seconds)return this.say('徵稅冷卻 '+Math.ceil(d.taxAt-d.seconds)+' 秒')
   for(const i of c.regions.slice()){
    const p=c.provinces[i]
    p.loyalty=Math.max(0,p.loyalty-(this.identity==='暴君'?40:10))
    if(!p.loyalty){
     p.owner='叛軍';p.garrison=0
     c.regions.splice(c.regions.indexOf(i),1);d.nextRaid=Math.min(d.nextRaid,d.seconds+20)
     g.social.log(p.name+' 抗稅起兵 · 20 秒內反攻')
    }
   }
   const tax=(this.identity==='暴君'?1700:900)+400*c.regions.length
   d.taxAt=d.seconds+180;g.s.gold+=tax
   return this.say('徵稅 +'+tax)
  }
  if(!this.city&&!g.s.raid&&!g.expedition&&d.crowned&&dist(g.land.gate,h)<3&&g.q.wins){
   if(!c.regions.includes(g.region)){
    const f=c.fronts[g.region]
    if(!f)this.challenge()
    else if(f.n===g.s.n){if(!d.red&&f.remaining){d.red=true;g.cancel()}this.annex()}
    else this.say('先去 '+areaName(f.n,false)+' 完成討伐')
   }else this.say(g.r.name+' 效忠 '+d.owner+' · 民心 '+c.provinces[g.region].loyalty)
   return
  }
  if(!m||m.dead||dist(h,m)>3)return this.say('行近少少再交談')
  if(c.hours[role]>d.seconds)return this.say(m.name+'：等多 '+Math.ceil(c.hours[role]-d.seconds)+' 秒')
  const risk=()=>g.s.level>=40&&this.enabled&&!g.stun&&!g.wait&&!d.cuffs&&!d.rising
  if(['prison','camp','cart','guild','dojo','master'].includes(role)&&!risk())return this.say('開紅要 Lv.40')
  switch(role){
   case 'prison':
    this.draw(m);this.crime(42,'劫獄');c.rescued++;this.aid(4,'rescued');this.say('救出四名義士 · 隨行 45 秒');break
   case 'merchant':
    if(d.lifeKills>=50||c.guild||d.crowned){g.s.gold+=500;c.rackets++;this.say('收到保護費 500 金')}
    else{g.hp=Math.min(g.max,g.hp+g.max*.2);this.say('飲碗涼茶 · 回復兩成氣血')}
    break
   case 'cart':
    this.draw(m);this.crime(9,'劫貨');c.stolen++;c.goods=(c.goods||0)+2;this.say('劫到兩箱貨 · 黑市可銷贓');break
   case 'spy':case 'inn':
    if(!this.spend(80))return
    c.intel=d.seconds+90;g.cds[4]=0;this.say('城牆暗道喺東門以北十格 · 90 秒隱跡');break
   case 'dice':{
    if(!this.spend(100))return
    if(rnd()>.52){g.s.gold+=200;this.say('贏咗 100 金')}
    else if(d.red){this.crime(16,'賭坊尋仇');d.rival.hates++;this.say('賭坊串通霜月追債')}
    else this.say('輸咗 100 金 · 失手喇')
    break
   }
   case 'fence':
    if(c.goods){const money=c.goods*(this.identity==='山賊首領'?550:320);g.s.gold+=money;c.goods=0;this.say('銷贓 +'+money+' 金')}
    else if(this.spend(this.identity==='地下皇帝'?400:800)){this.aid(3);this.say('僱咗三名刺客 · 45 秒')}
    else return
    break
   case 'camp':this.draw(m);this.crime(450,'闖營');this.startWar();break
   case 'guild':
    if(c.dissolved){this.aid(5);this.say('五名義軍隨行 · 45 秒');break}
    this.draw(m,true);return
   case 'master':case 'dojo':this.draw(m);return
   case 'officer':if(d.stars)this.capture();else this.say('官府：'+this.identity+'，城內要守規矩。');return
   default:return this.say(m.name+'：'+(d.crowned?'恭迎陛下！':d.stars?'唔好殺我！':'長按先會拔刀。'))
  }
  if(role==='prison')for(const v of this.civilians)if(['crowd','cart','inn'].includes(v.role))this.remember(v,26,'救人')
  if(role==='merchant'&&c.rackets)this.remember(m,-26,'勒索')
  if(role==='fence'||role==='spy'||role==='inn')this.remember(m,22,'照顧生意')
  c.hours[role]=d.seconds+(role==='dice'?1:60)
 }
 // One independent force per region. Local damage, remote attrition and
 // surrender operate on the very same guards, never a computed kill total.
 get front(){
  const {g,d}=this
  if(g.s.raid||g.expedition)return
  const f=d.city.fronts[g.region]
  if(f?.n===g.s.n)return f
 }
 get theatres(){return Object.values(this.d.city.fronts)}
 mobilize(){
  const {g,d}=this,c=d.city
  if(!d.crowned||dist(g.hero,this.drum)>2.5||d.war)return
  let total=0
  for(let region=0;region<6;region++){
   if(c.fronts[region]||c.regions.includes(region))continue
   // Only won, unlocked fields qualify. Never unlock or finish a quest here.
   const n=Array.from({length:6},(_,i)=>region*6+i).find(n=>g.open(n,false,false)&&g.quest(n,false,false).wins)
   if(n==null)continue
   this.raiseFront(n);total++
  }
  if(total)this.dispatch()
  this.say(total?'擂鼓分兵 · '+total+' 路出征':'各境要先打通一張野外圖')
 }
 challenge(){
  const {g,d}=this,c=d.city
  if(!d.crowned||d.stars||c.fronts[g.region]||c.regions.includes(g.region)||g.s.raid||g.expedition||!g.q.wins||dist(g.hero,g.land.gate)>=3)return
  this.raiseFront(g.s.n)
  g.cancel();d.red=true;this.say('討伐 '+g.r.name+' · C 分兵，清場後回城門受降')
 }
 raiseFront(n){
  const {g,d}=this,c=d.city,region=Math.floor(n/6),p=c.provinces[region]
  const L=n===g.s.n&&!g.s.raid?g.land:this.parked.get(qKey(n,false,false))?.land||new Terrain(2741+n*127,Realms[region],Realms[region].terrain[n%6],false,n)
  const f=c.fronts[region]={n,region,remaining:6+region*2,age:0,order:0,loss:0,morale:100,column:[],gate:posePoint(L.gate),next:0}
  c.front=f
  for(let i=0;i<f.remaining;i++){
   const a=L.closest(radialPoint(L.gate,i*2.4,i?3:1.5))
   const m=this.citizen(a.x,a.y,i?p.name+'衛':p.name+'守將','provinceGuard',i?86000+region*22500:960000+region*310000,(region+i)%9)
   m.hostile=true;m.province=region;m.captain=!i;m.armour=i?region%3:6
   m.broken=0;m.speed=2.4+region*.3
  }
  this.log('challenge',{n,region})
  return f
 }
 dispatch(){
  const {d,g}=this,c=d.city
  const lines=this.front&&!this.city?[this.front]:this.theatres
  if(!lines.length)return
  for(const f of lines){
   if(!f.remaining)continue
   if(f.column.length)f.order=(f.order+1)%3
   else if(f.next<=d.seconds){
    f.next=d.seconds+90
    const n=5+c.regions.length+(c.guild?3:0)
    for(let i=0;i<n;i++){
     const a=radialPoint(f.gate,1.9+i*.23,5.5)
     f.column.push({...a,role:'column',friend:true,uid:++d.id,icon:(i+f.region)%9,life:138000,max:138000,face:1})
    }
    f.dispatched=true
   }
   this.log('order',{n:f.n,order:f.order,troops:f.column.length})
  }
  this.say(lines.length+' 路 · '+['圍攻','斬將','結盾'][lines[0].order])
 }
 advanceFronts(dt){
  const {g,d}=this,c=d.city
  // Keep the fractional remainder in the save. One command tick per 10 world steps.
  const local=this.front
  if(local&&!this.city)for(const a of local.column){
   if(a.attack>0)a.attack=Math.max(0,a.attack-dt)
   if(a.stride>0)a.stride=Math.max(0,a.stride-dt)
  }
  c.frontClock=(c.frontClock||0)+dt
  if(c.frontClock<.5-1e-8)return
  c.frontClock=Math.max(0,c.frontClock-.5)
  for(const f of this.theatres){
   f.age+=.5
   if(!f.remaining)continue
   const men=this.civilians.filter(m=>m.province===f.region&&!m.dead)
   const p=c.provinces[f.region],line=f.column
   const local=this.front===f&&!this.city
   const captain=men.find(m=>m.captain)
   const attack=f.order===1,wall=f.order===2
   if(!line.length){
    if(f.dispatched&&d.seconds>=f.next){
     this.endChallenge(f.region)
     p.losses=(p.losses||0)+1
     d.nextRaid=Math.min(d.nextRaid||Infinity,d.seconds+30)
     g.social.log(p.name+' 擊退義軍 · 守軍南下反攻')
    }
    continue
   }
   for(let i=0;i<line.length;i++){
    const a=line[i]
    const m=attack&&captain&&!captain.dead?captain:g.nearest(men,a,v=>!v.dead)
    if(!m)break
    const r=dist(a,m)
    if(local&&!g.land.pass(a.x,a.y))Object.assign(a,this.closest(a))
    if(r>1.65){
     const length=Math.min(1.15,r)
     if(local){
      a.stride=.5;a.startX=a.x;a.startY=a.y
      const path=g.land.clear(a,m)?m:g.land.path(a,m)[0]||m
      g.move(a,path.x-a.x,path.y-a.y,Math.min(length,dist(a,path)))
     }else{a.x+=(m.x-a.x)*length/r;a.y+=(m.y-a.y)*length/r}
     a.face=Math.sign(m.x-a.x)||1
    }else{
     a.attack=.27;a.stride=0;a.face=m.x<a.x?-1:1
     this.hit(m,(wall?3500:attack?7500:6000)*(1+.04*c.regions.length),true)
     if(m.dead)f.morale=Math.max(0,f.morale-(m.captain?48:5))
    }
   }
   for(const m of men){
    if(m.dead)continue
    const a=g.nearest(line,m,v=>v.life>0)
    if(!a)break
    const range=dist(m,a)
    if(range>2.8&&range<8){
     const speed=m.captain?.7:.5
     if(local)g.move(m,a.x-m.x,a.y-m.y,speed)
     else{m.x+=(a.x-m.x)*speed/range;m.y+=(a.y-m.y)*speed/range}
    }else if(range<=2.8){
     a.life-=Math.round((m.captain?5200:1320+f.region*95)*(wall?.42:attack?1.28:1))
     if(a.life<=0)f.loss++
    }
   }
   f.column=line.filter(a=>a.life>0)
   if(f.remaining&&f.morale<=25&&!men.some(v=>v.captain&&!v.dead)){
    for(const m of men)if(!m.dead){m.surrendered=true;m.dead=true;f.remaining--}
    this.log('surrender',{region:f.region})
   }
   if(!f.remaining)g.social.log(p.name+' 守軍已降 · '+areaName(f.n,false)+' 城門受降')
  }
 }
 annex(){
  const {g,d}=this,c=d.city,f=this.front
  if(!f||!d.crowned||dist(g.hero,g.land.gate)>=3)return
  if(f.remaining)return this.say('仍有 '+f.remaining+' 名守軍 · C 分兵')
  const p=c.provinces[f.region]
  if(c.regions.includes(f.region))return
  c.regions.push(f.region);p.loyalty=80;p.owner=d.owner
  p.garrison=4+f.column.length
  const jade=p.defeats++?0:80
  g.s.jade+=jade;this.aid(2);this.endChallenge(f.region)
  g.social.log(p.name+' 歸順 '+d.owner+' · 靈玉 +'+jade);this.say(p.name+' 歸順 · 靈玉 +'+jade)
  this.log('annex',{region:f.region,jade})
 }
 endChallenge(region){
  const c=this.d.city
  if(region==null)c.fronts={}
  else delete c.fronts[region]
  this.civilians=this.civilians.filter(m=>m.role!=='provinceGuard'||region!=null&&m.province!==region)
  c.front=this.front||this.theatres[0]||null
  if(!this.d.stars&&!this.d.war&&!this.front)this.d.red=false
 }
 bond(m){
  if(!m?.home||m.battle||m.temporary||m.role==='provinceGuard'||m.subFor)return
  return m.bond??={trust:0,fear:0,debt:0,loyalty:50,seen:0,
   clan:['guild','nemesis','rival','fence','dice'].includes(m.role)?'赤鴉':
    ['officer','guard','prison','camp','emperor'].includes(m.role)?'皇軍':'街坊'}
 }
 remember(m,delta,reason){
  const b=this.bond(m)
  if(!b)return
  b.trust=clamp(b.trust+delta,-100,100)
  b.fear=clamp(b.fear-Math.min(0,delta),0,100)
  b.loyalty=clamp(b.loyalty+delta,0,100)
  b.reason=reason
  if(delta>0)b.debt+=delta
  if(delta<0)b.seen++
  this.log('memory',{uid:m.uid,reason,trust:b.trust})
 }
 witness(m){
  const {g,d}=this
  this.remember(m,-30,'遇襲')
  for(const v of this.civilians){
   if(v===m||v.dead||v.friend||dist(m,v)>6||!g.land.clear(m,v))continue
   const b=this.bond(v)
   if(!b)continue
   this.remember(v,b.clan===m.bond?.clan?-16:-6,'目擊')
   if(!v.hostile&&!v.alarm){v.alarm=d.seconds+1.6;v.flee=true}
  }
 }
 citizens(){
  const {d,g}=this,c=d.city
  if((this.civicAt||0)>d.seconds)return
  this.civicAt=d.seconds+.5
  const opposition=[],here=this.city,angry=this.identity==='暴君'
  for(const v of this.civilians){
   if(v.dead)continue
   const b=this.bond(v)
   if(!b||v.role==='emperor')continue
   if(b.debt>=20&&(d.stars||d.war)&&!v.hostile&&here&&dist(v,g.hero)<12&&!(b.helpAt>d.seconds)){
    b.debt-=20;b.helpAt=d.seconds+90
    this.aid(1,'rescued')
    g.hp=Math.min(g.max,g.hp+.08*g.max)
    g.social.log(v.name+' 報恩 · 帶藥來援')
    this.log('repay',{uid:v.uid})
   }
   if(!v.friend&&b.loyalty<=34&&b.trust<0)opposition.push(v)
   if(!d.stars&&!v.hostile&&here&&v.role!=='rival'&&!v.hunterAI){
    const patrol=v.role==='guard'||v.role==='crowd'||v.role==='cart'
    const x=v.home.x+(patrol?Math.sin(d.seconds*.4+v.uid)*2:Math.sin(d.seconds*.33+v.uid)*.45)
    const y=v.home.y+Math.cos(d.seconds*.37+v.uid)*(patrol?1.8:.5)
    v.task=patrol?'巡街':'值守'
    // Planning can run at 2 Hz. Travel and facing advance on each 20 Hz
    // world step so pedestrians do not visibly jump between waypoints.
    v.errand=point(x,y)
    if(b.fear>0)b.fear=Math.max(0,b.fear-.08)
   }
   if(!d.crowned)v.sworn=false
   if(d.crowned&&b.clan==='皇軍'&&!v.hostile&&!d.war){
    v.sworn=!angry&&b.loyalty>=30
    if(v.sworn&&d.red&&d.stars&&!v.sent){v.sent=true;this.aid(1,'vanguard')}
    if(!d.stars)v.sent=false
   }
  }
  const houses=new Set(opposition.map(m=>m.bond.clan))
  if(houses.size>=2&&!(c.treaty>d.seconds)&&(d.red&&d.stars>=3||d.crowned&&angry)){
   c.treaty=d.seconds+90;c.alliance=[...houses]
   for(const v of opposition){v.bond.allies=c.alliance;v.bond.loyalty=Math.max(0,v.bond.loyalty-6)}
   if(d.crowned)d.nextRaid=Math.min(d.nextRaid||Infinity,d.seconds+20)
   else{
    for(const [i,clan] of c.alliance.entries()){
     if(this.roll.escorts[clan])continue
     this.roll.escorts[clan]=true
     const p=this.closest(radialPoint(g.hero,i*2.2,7))
     const a=this.citizen(p.x,p.y,clan+'討伐使','escort',160000,i+2)
     Object.assign(a,{hostile:true,temporary:true,speed:4,armour:2,broken:0})
    }
   }
   g.social.log(c.alliance.join('、')+' 結盟討伐')
   this.log('alliance',{clans:c.alliance})
  }
 }
 serviceNameFor(v){
  return ['cart','merchant','camp','prison','guild','dojo','master','spy','inn','dice','fence','officer'].includes(v.role)
 }
 grudge(dt){
  const {d,g}=this,c=d.city,r=d.rival,F=g.social
  const v=this.civilians.find(a=>a.hunterAI)
  if(!v||v.dead)return
  const item=F.data.loot.find(o=>o.id===17&&o.job===g.s.job)?.gear
  // Hunt in the same region. Off-screen practice uses the chapter's difficulty
  // and the rival's own weapon. A visible rival must actually reach the dojo.
  if(!v.hostile&&!d.stars&&!v.flee){
   const dojo=this.civilians.find(a=>a.role==='dojo'&&!a.dead)
   if(this.city&&dojo&&dist(v,dojo)>1.8){
    if(!v.trip?.length)v.trip=this.path(v,dojo)
    const p=v.trip[0]
    if(p){if(dist(v,p)<.22)v.trip.shift();else g.move(v,p.x-v.x,p.y-v.y,dt*2.5)}
   }else{
    r.practice=(r.practice||0)+dt*(1+(item?.power||0)/1500)
    if(r.practice>=6){
     r.practice-=6;r.hunts=(r.hunts||0)+1;r.xp=(r.xp||0)+18+g.region*4
    }
   }
  }
  if(r.next==null||r.xp>=100||v.weapon!==(item?.uid||0)){
   if(r.xp>=100){r.xp-=100;r.level=Math.min(850,r.level+3);r.rank=Math.min(90,r.rank+1)}
   r.next=d.seconds+45
   v.max=320000+r.level*1000+(item?.power||0)*600
   v.life=Math.min(v.max,v.life+12000)
   v.icon=item?2:r.rank%3+6
  }
  v.weapon=item?.uid||0
  v.name='霜月 Lv.'+r.level+(item?'・'+gearTitle(item):'・'+r.rank+'階')
  if((item||r.hates)&&d.red&&!v.hostile&&!(r.nextHunt>d.seconds)){
   const p=this.closest(radialPoint(g.hero,2.4,6))
   Object.assign(v,p,{hostile:true,cd:.7,speed:4.4})
   r.returns++;r.nextHunt=d.seconds+90;r.region=g.region;v.trip=[]
   if(!this.roll.escorts.frost)for(let i=0;i<2;i++){
    const a=this.citizen(p.x,p.y+i,'霜衛','escort',90000,2)
    a.hostile=true;a.temporary=true
   }
   this.roll.escorts.frost=true
   F.log('霜月帶隊跨區尋仇'+(item?' · 奪回 '+itemLabel(item):''))
  }
  if(this.step%20===0){
   if(this.identity==='大俠'&&d.red&&!this.friends.length)this.aid(1)
   if(this.identity==='行會霸主'&&d.war&&!d.war.called)this.call()
   if(c.role!==this.identity){c.role=this.identity;F.log('江湖稱號 · '+c.role)}
  }
 }
 palace(){
  for(let x=-48;x<-8;x++)if(x!==-15&&x!==-46)this.prop(x,26,'宮牆',1560000)
  this.prop(-15,26,'皇城門',2350000)
  for(let x of [-19,-11])this.prop(x,27,'箭樓',560000)
  this.landmarks.push({...cityPoint(-15,20,'戰旗'),art:'fort6'},{...cityPoint(-15,10,'龍座'),art:'fort8'},
   {...cityPoint(-15,6,'太極殿'),art:'fort2'},{...cityPoint(-18,32,'戰鼓'),art:'fort4'})
  const king=this.citizen(-15,12,'赤霄帝','emperor',8500000,1)
  king.armour=12;king.broken=0
  this.standard=point(-15,20);this.throne=point(-15,10);this.drum=point(-18,32)
 }
 get king(){return this.civilians.find(a=>a.role==='emperor')}
 get siege(){return this.d.war}
 startWar(defend=false){
  const {d,g}=this
  if(d.city.cleared||d.war||!defend&&d.crowned||defend&&(this.empty||this.roll.counterSent))return
  if(defend)this.roll.counterSent=true
  d.war={id:++d.id,flag:defend,hold:0,defend,order:0,drum:0,cannon:0,age:0,merit:0}
  const w=d.war
  const posts=this.battalion(defend)
  for(let i=0;i<24;i++){
   if(posts[i]===null)continue
   const y=defend?29+Math.floor(i/6)*2:23-Math.floor(i/6)*3
   const x=-20+2*(i%6)
   let m=posts[i]
   if(m){
    if(m.dead)continue
    this.civilians.push(m)
   }else{
    const pos=this.closest({x,y})
    m=this.citizen(pos.x,pos.y,(defend?'反攻軍・':i<4?'先鋒・':'')+WarriorNames[i],'garrison',i<4?970000:155000,i%9)
    m.post=i;m.defending=defend;m.captain=i<4;m.speed=i<4?4:2.9
    posts[i]=m
   }
   m.hostile=true;m.battle=w.id
  }
  if(defend){d.red=true;this.call()}
  g.social.log(defend?'聯軍反攻 · 回防戰旗':'王城決戰 · 破門奪旗')
  this.log('war',{id:w.id,defend})
 }
 call(){
  const {g,d}=this,w=d.war
  if(!w||w.called)return
  w.called=true
  for(let i=0;i<19;i++){
   const p=this.closest(radialPoint(g.hero,i*2.4,3+i%4))
   this.friends.push({...p,world:true,friend:true,name:WarNames[i],role:'ally',uid:++d.id,icon:i%9,life:168000,max:168000,cd:i*.07,battle:w.id})
  }
  this.say((g.social.clan<0?'義軍':guildTag(g.s,g.social.clan))+' 來援 · 20 對 24')
 }
 command(){
  const w=this.d.war
  if(!w){
   if(this.d.crowned&&this.theatres.length)return this.dispatch()
   if(this.d.stars===6&&!this.d.rallied){
    this.d.rallied=true;this.aid(6,'vanguard')
    this.say((this.g.social.clan<0?'義軍':guildTag(this.g.s,this.g.social.clan))+' 六騎來援')
   }
   return
  }
  if(!w.called)return this.call()
  w.order=(w.order+1)%3
  this.say(['推進','集火','護主'][w.order])
 }
 stone(){
  const {d,g}=this,w=d.war
  if(!w||w.cannon>0)return
  w.cannon=8
  const p=w.defend?this.standard:this.block(-15,26)||this.king
  this.fxAt(p,'crack',5);this.smash(p.structure?p:null,760000)
  for(let m of this.near(p,5))this.hit(m,220000,true)
  this.say('投石破陣')
 }
 allyStep(dt){
  const {g,d}=this,w=d.war,h=g.hero
  let index=0
  for(let f of this.friends){
   if(f.dead)continue
   f.attack=Math.max(0,(f.attack||0)-dt)
   if(f.role==='ghost'&&f.raid>d.seconds){f.cd=Math.min(f.cd,.22);this.fxAt(f,'rush',.7)}
   if(f.until&&f.until<=d.seconds){f.dead=true;continue}
   const goal=w?.order===2||!w?h:w.order===1?this.mark&&!this.mark.dead?this.mark:h:w.flag?this.throne:this.standard
   let m=g.nearest(this.civilians,goal,v=>this.here(v)&&v.hostile&&!v.dead&&dist(v,f)<5)
   if(!m)m=g.nearest(this.vanguard||[],f,v=>!v.dead&&dist(v,f)<4.4)||this.closestEnemy
   if(m?.dead)m=null
   const slot=index++
   const flank=goal===h?radialPoint(h,slot*2.4,3.15+slot%4*.93):goal
   const near=m&&dist(m,f)<4,p=near?m:flank
   const gap=dist(f,p),speed=f.role==='ghost'?8:3.7+(f.uid%6)*.17
   f.walking=gap>(near?1.58:.84)&&g.move(f,p.x-f.x,p.y-f.y,Math.min(dt*speed,gap-.6))
   if(!f.walking||near)f.face=p.x>=f.x?1:-1
   if(dist(f,h)<10)this.separate(f)
   if((f.cd-=dt)<=0&&m&&dist(f,m)<2.5&&g.land.clear(f,m)){
    f.cd=.85;f.attack=.27;f.face=m.x>=f.x?1:-1
    this.hit(m,f.role==='ghost'?g.atk*(f.raid>d.seconds?8900:4600):24600,true)
    if(w)w.merit++
    f.life-=m.captain?23000:4800;if(f.life<=0)f.dead=true
   }
  }
  if(this.friends.length)this.friends=this.friends.filter(f=>!f.dead)
 }
 decree(){
  const {g,d}=this,w=d.war,F=g.social
  if(!w||!w.flag||!w.defend&&!this.king.dead)return
  d.crowned=true;d.owner=F.clan<0?'赤月義軍':guildTag(g.s,F.clan)
  d.nextRaid=d.seconds+180;d.war=null;d.why=w.defend?'守城成功':'登基';d.taxAt=d.seconds+60
  const receipt='siege-'+w.id
  if(F.clan>=0&&!F.siegeLock&&!d.issued[receipt]){
   d.issued[receipt]=huntDay(Date.now())
   F.data.owner=F.clan;F.data.wins++;F.data.marks[F.clan]+=Math.min(80,10+w.merit)
   const [a,b]=F.siegeLoot(2,false,true)
   for(let i=0;i<a+b;i++){
    g.drop(this.throne,2)
    const o=g.pickups.at(-1);o.g.grade=i<a?4:5;o.trophy=true;o.event='war-'+w.id+'-'+i
   }
  }
  if(!d.firstCrown){
   d.firstCrown=true;g.drop(this.throne,2)
   const o=g.pickups.at(-1);o.g.grade=5;o.event='first-crown';o.trophy=true
  }
  const survivors=this.army.filter(a=>!a.dead)
  const surrender=survivors.filter(m=>m.role==='shield'||m.rank>=0).slice(0,6)
  d.routed=survivors.length-surrender.length;d.surrendered=surrender.length
  for(const m of survivors.slice(0,32))if(!surrender.includes(m))this.fxAt(m,'flee')
  for(const m of surrender){
   Object.assign(m,{role:'sworn',friend:true,hostile:false,rank:-1,face:1,until:d.seconds+60,cd:0})
   this.friends.push(m)
   this.army.splice(this.army.indexOf(m),1)
  }
  this.log('rout',{fled:d.routed,surrendered:d.surrendered})
  this.withdraw()
  this.roll.disbanded=true;this.roll.rest.length=0;this.roll.off=this.roll.posted-this.roll.lost
  this.army.length=0;this.vanguard=this.closestEnemy=null
  this.star(0);this.fill();this.shots=[];g.social.log(d.owner+' 接管赤沙城 · '+d.why)
  this.landmarks.find(a=>a.name==='戰旗').art='fort7'
  this.log('crown',{owner:d.owner,id:w.id});this.finishCity()
 }
 fallen(m,ally){
  const {g,d}=this
  if(!ally){
   const c=d.city
   if(m.role==='guild'&&!m.dead){
    if(c.guild){
     c.dissolved=true
     for(const a of this.civilians)if(a.role==='rival'&&!a.dead){
      a.name='歸順刀客';a.hostile=false;a.friend=true
     }
     this.landmarks.find(a=>a.name==='赤鴉總舵'||a.name==='義軍總舵').name='義軍總舵'
     m.name='義軍管事';m.friend=true;g.social.log('赤鴉幫解散，總舵易主')
    }
    c.guild=true;this.aid(5);this.say(c.dissolved?'赤鴉幫解散 · 義軍進駐':'赤鴉幫歸降 · 五人倒戈')
   }
   if(m.role==='dojo'||m.role==='master'){
    c.lessons=Math.min(5,c.lessons+1);g.train(2);this.say('悟得裂勁 · 戰陣傷害 +'+c.lessons*4+'%')
   }
   if(m.role==='rival'||m.role==='peer')d.rival.hates++
   if(m.role==='nemesis'){d.rival.hates=0;g.social.log('霜月伏誅 · 恩怨清算')}
  }
  if(m.role==='provinceGuard'){
   const f=d.city.fronts[m.province]
   m.recover=null
   if(f&&f.remaining&&!--f.remaining&&this.front===f)this.say('守軍投降 · 回城門按 H 受降')
  }
  if(m.role==='emperor'){
   m.recover=null
   if(!d.seal&&!d.paid['jade-seal']&&!g.pickups.some(o=>o.artifact)){
    g.pickups.push({...posePoint(m),age:0,artifact:true,name:'神器・赤霄龍璽',event:'jade-seal',xp:0,gold:0,jade:0})
   }
   this.log('emperor',{uid:m.uid});this.say('赤霄帝伏誅 · 執龍璽，佔龍座')
   if(!g.s.noCinema)g.slowUntil=g.clock+.28
  }
  if(m.battle){m.recover=null;if(d.war&&!ally)d.war.merit+=3}
  if(!ally&&m.role==='guard'&&!m.home&&d.convert>d.seconds&&this.friends.filter(f=>f.role==='ghost').length<12){
   this.friends.push({...posePoint(m),role:'ghost',friend:true,name:'鬼兵',uid:++d.id,icon:7,life:50000,max:50000,cd:0,until:d.seconds+8})
  }
 }
 battle(dt){
  const {g,d}=this,h=g.hero,k=this.king
  if(d.crowned&&d.nextRaid<=d.seconds&&this.city&&!d.war&&!this.empty&&!this.roll.counterSent)this.startWar(true)
  if(d.stars===7||this.city&&d.red&&h.y<29)this.startWar()
  const w=d.war
  if(d.stars===7&&d.starAge>=6&&this.step%100===0){
   const p=d.city.provinces[Math.floor(d.starAge/5)%6]
   this.say(p.name+' · '+['結盾','鐵騎','萬箭','火炮','重甲','突襲'][p.order])
  }
  if(d.stars>=5&&this.city&&this.step%35===0)for(const o of this.props)if(o.name==='箭樓'&&!o.dead&&dist(o,h)<14)this.shoot(o,h,5600)
  if(!k.dead){
   if(d.stars>=6||w){
    // The emperor and his escort have keys to the imperial gate.
    // A wounded emperor falls back before the seven-star recall. Use
    // the same body and gate route. There is no heal or damage immunity.
    const defend=w?!w.flag:k.life<=k.max*.35
    const outbound=!w&&!defend&&k.y<28&&h.y>28
    if(outbound||defend&&k.y>24){
     const dir=outbound?1:-1
     k.x+=clamp(-15-k.x,-dt*5,dt*5)
     if(Math.abs(k.x+15)<.5)k.y+=dt*5*dir
     k.recall=true;k.hostile=true
    }else{
    k.hostile=true
    if(defend){
     k.recall=true;g.move(k,k.home.x-k.x,k.home.y-k.y,dt*6)
    }else k.recall=false
    }
   }else if(!d.stars){k.recall=false;k.hostile=false}
  }
  if(!w)return
  w.age+=dt;w.cannon-=dt;w.drum-=dt
  if(dist(h,this.drum)<1.4&&w.drum<=0){w.drum=14;this.say('擂鼓 · 傷害 +42%')}
  const banner=this.landmarks.find(m=>m.name==='戰旗')
  if(banner)banner.art=w.flag?'fort7':'fort6'
  if(w.defend){
   const men=this.civilians.filter(v=>v.battle&&!v.dead)
   if(!men.length){w.flag=true;this.decree();return}
   const p=w.flag?this.standard:this.throne
   for(let m of men){
    if(dist(h,m)<3)continue
    const gate=this.block(-15,26)
    if(gate&&dist(m,gate)<4)this.smash(gate,dt*120000,m)
    const aim=gate||p
    g.move(m,aim.x-m.x,aim.y-m.y,dt*3)
   }
   if(men.some(v=>dist(p,v)<2)&&dist(p,h)>2)w.hold+=dt
   else w.hold=0
   if(w.hold>=8){
    if(w.flag){w.hold=0;w.flag=false;this.say('戰旗失守 · 退守王座')}
    else this.lose()
   }
   return
  }
  if(!w.flag){
   if(this.block(-15,26))return
   if(dist(h,this.standard)<2.2)w.hold+=dt
   else w.hold=0
   if(w.hold>=1.5){w.flag=true;w.hold=0;this.say('戰旗易主 · 北上斬帝');this.log('flag')}
  }else if(k.dead){
   if(dist(h,this.throne)<2.3)w.hold+=dt
   else w.hold=0
   if(w.hold>=2)this.decree()
  }
 }
 lose(){
  const {d,g}=this
  this.endChallenge();d.war=null;d.crowned=false;d.owner='赤霄軍';d.why='官軍收復';g.social.data.owner=-1
  this.withdraw()
  const k=this.king
  if(!k.dead){k.hostile=false;k.recall=false}
  this.landmarks.find(a=>a.name==='戰旗').art='fort6'
  this.star(0);this.fill();this.log('retaken')
 }
 goal(){
  const w=this.d.war
  const f=this.front
  if(!w&&f&&!this.city)return this.g.s.n!==f.n?'返回 '+areaName(f.n,false):f.remaining?'討伐 '+this.d.city.provinces[f.region].name+' · 剩 '+f.remaining:'回城門受降 '+this.arrow(this.g.land.gate)
  if(!w&&this.d.crowned&&this.theatres.length)return '六境 '+this.theatres.length+' 線 · '+this.theatres.filter(a=>!a.remaining).length+' 待降'
  if(!w)return this.d.crowned?this.d.owner+' · 已稱王':null
  const s=w.defend?w.flag?'保戰旗':'守龍座':this.block(-15,26)?'北上破皇城門':!w.flag?'奪旗':!this.king.dead?'斬帝':'佔龍座'
  const p=w.defend?w.flag?this.standard:this.throne:!w.flag?this.block(-15,26)||this.standard:this.throne
  return s+' '+this.arrow(p)+' '+Math.ceil(dist(this.g.hero,p))+' 格'+(w.hold?' · '+w.hold.toFixed(1)+'s':'')
 }
 arrow(p){return '→↘↓↙←↖↑↗'[(Math.round(aimAngle(this.g.hero,p)*4/Math.PI)+8)%8]}
 awaken(){
  const {g,d}=this,j=g.s.job
  d.burst={job:j,age:0,beat:0,origin:posePoint(g.hero)}
  g.invul=Math.max(g.invul,.74)
  this.say(['血獄崩天','末日星隕','萬鬼夜行'][j])
  this.log('burst',{job:j})
  g.emit('awakenRoad',j)
  if(!j){
   const a=g.sweepAngle??Math.atan2(g.joy.y,g.joy.x||(!g.joy.y?g.face:0))
   for(let i=0;i<7;i++)g.move(g.hero,Math.cos(a),Math.sin(a),.2)
  }
  if(j===2){g.summon();d.convert=d.seconds+6}
 }
 burst(dt){
  const {g,d}=this,b=d.burst
  if(!b)return
  const h=g.hero,j=b.job
  const times=[[.05,.45,.75],[.05,.25,.5,.75,1,1.3],[.05,.35,.7,1.05]][j]
  if((b.age+=dt)<times[b.beat])return
  const beat=b.beat++,last=b.beat===times.length,start=d.total
  const p=j===1&&!last&&beat>=2?radialPoint(b.origin,beat*2.1,2.7):h
  const r=last?9:beat===0?7:4.6
  if(!j&&beat===1){
   this.fxAt(h,'slam',6)
   for(const m of this.near(h,6))if(m.air>0){m.down=.85;m.air=m.lift=0;m.broken=g.clock+1.6}
  }
  if(j===1&&beat===1){
   g.castWall(p)
   for(const a of g.walls.at(-1)?.segments||[])this.fxAt(a,'fire',1.5)
  }
  if(j===1&&beat>1)for(const wall of g.walls){
   for(const m of this.near(h,9))if(wall.segments.some(a=>dist(m,a)<wall.radius)){
    this.hit(m,wall.damage*1.8)
    this.fxAt(m,'fire',.6)
   }
  }
  if(j===2&&g.beast&&beat===1){
   const v=g.nearest(this.army,h,m=>!m.dead)
   if(v){
    const beast=g.beast
    beast.fury=5
    const touched=new Set(),a=aimAngle(beast,v)
    for(let i=0;i<14;i++){
     if(!g.move(beast,Math.cos(a),Math.sin(a),.42))break
     if(i%4===0)this.fxAt(beast,'rush',1.2)
     for(const m of this.near(beast,1.48))if(!touched.has(m)){
      touched.add(m);m.stopped=.65;this.hit(m,g.atk*13800)
     }
    }
    this.log('beastCharge',{hits:touched.size})
   }
  }
  if(j===2&&beat===2){
   // Only living targets can carry contagion. Each one is struck once per link.
   const victims=this.near(h,9),linked=new Set()
   let prev=h
   for(let i=0;i<14;i++){
    const v=g.nearest(victims,prev,a=>!a.dead&&!linked.has(a.uid)&&dist(prev,a)<4)
    if(!v)break
    linked.add(v.uid);v.poison=6;v.dot=.12
    if(this.fx.length<90)this.fx.push({...posePoint(v),kind:'link',age:0,from:posePoint(prev)})
    this.hit(v,g.atk*7900);prev=v
   }
   this.log('contagion',{hits:linked.size})
   for(const f of this.friends)if(f.role==='ghost'){f.cd=0;f.raid=d.seconds+1.25}
  }
  if(j===1&&last)this.fxAt(p,'scorch',r)
  this.fxAt(p,j===1?'meteor':j?'ghost':'crack',r)
  for(const v of this.near(p,r)){
   if(!g.land.clear(p,v))continue
   if(!j&&beat===0){v.air=.44;v.armour=0;v.broken=g.clock+1.4}
   if(j===1&&!beat){for(let i=0;i<8&&dist(v,h)>.9;i++)g.move(v,h.x-v.x,h.y-v.y,.32);v.stopped=1.25;this.fxAt(v,'frost',.9)}
   if(j===2){v.poison=6;v.dot=.2}
   this.hit(v,g.atk*g.factor(3)*g.divine.skillBonus*(last?39000:14500)*(d.chain>=1000?1.4:1))
   if(last)this.knock(v,aimAngle(p,v),j===2?10:14)
  }
  this.pulse={...posePoint(p),at:g.clock,j,r,last,beat}
  if(d.total-start>1)this.volley={kills:d.total-start,at:g.clock}
  if(last)d.burst=null
 }
 get onFoot(){return this.d.walked||this.active||this.city}
 // The current wound limits all healing in pursuit. In particular, a
 // late assist or siphon must not refill the bar for one rendered frame.
 limitHealing(){
  const {d,g}=this
  if(d.wound&&d.stars)g.hp=Math.min(g.hp,Math.max(1,g.max-d.wound))
 }
 get active(){const d=this.d;return d.stars||d.red||d.cuffs||d.rising||d.war}
 get city(){return this.g.hero.x<0&&!this.g.s.raid&&!this.g.expedition}
 get enabled(){const g=this.g;return !g.social.war&&!g.social.duel&&!g.social.street?.red}
 get visible(){return this.enabled&&(this.active||this.city||this.g.hero.x<5||this.d.crowned&&!this.g.auto&&!!(this.d.city.front||dist(this.g.hero,this.g.land.gate)<7))}
 // A single reference table preserves owner, target, summons, projectile sources,
 // shared boss and loot references. It never contains the terrain or a second hero.
 static session='mobs legend zones walls beast target wild leader roamer lordWatch campKing escort nodes braziers defense contest expedition serial manualUntil direction hazard type quota danger refill castId ember pulse souls slowUntil lastHit lastSkill'.split(' ')
 freezeScene(){
  const g=this.g,rows=[],shapes=[],keys=new Map(),refs=new Map([[g,-1],[g.hero,-2],[g.social,-3],[g.s,-4],[g.land,-5]])
  const encode=v=>{
   if(v==null||typeof v!=='object')return v
   if(refs.has(v))return [refs.get(v)]
   const id=rows.length
   refs.set(v,id)
   const row=[]
   rows.push(row)
   if(v instanceof Map){row.push(-2);for(const [k,o] of v)row.push(encode(k),encode(o))}
   else if(v instanceof Set){row.push(-3);for(const o of v)row.push(encode(o))}
   else if(Array.isArray(v)){
    row.push(-1)
    for(const o of v)row.push(encode(o))
   }else{
    const names=Object.keys(v).filter(k=>v[k]!==undefined&&typeof v[k]!=='function')
    const signature=JSON.stringify(names)
    if(!keys.has(signature)){keys.set(signature,shapes.length);shapes.push(names)}
    row.push(keys.get(signature))
    for(const k of names)row.push(encode(v[k]))
   }
   return [id]
  }
  const scene=Object.fromEntries(Roads.session.map(k=>[k,g[k]]))
  encode({...scene,peers:g.social.list,slides:[...(g.slides||[])],pool:g.divine.pool,echo:g.divine.echo,mark:this.mark?.uid})
  return {shapes,rows}
 }
 thawScene(state){
  const g=this.g,{rows,shapes}=state.scene
  if(!Array.isArray(rows)||rows.length>18000||!Array.isArray(shapes))throw Error('scene')
  const external=[null,g,g.hero,g.social,g.s,g.land]
  const items=rows.map(r=>r[0]===-2?new Map():r[0]===-3?new Set():r[0]===-1?[]:{})
  for(let i=0;i<rows.length;i++){
   const [shape,...values]=rows[i],names=shapes[shape]
   let mapKey
   if(shape>=0&&(!Array.isArray(names)||names.length!==values.length))throw Error('shape')
   for(let j=0;j<values.length;j++){
    const key=shape<0?j:names[j],v=values[j]
    let mapKey
   if(shape>=0&&(typeof key!=='string'||['__proto__','constructor','prototype'].includes(key)))throw Error('field')
    if(Array.isArray(v)&&(!Number.isInteger(v[0])||v[0]<-5||v[0]>=items.length))throw Error('ref')
    const value=Array.isArray(v)?v[0]<0?external[-v[0]]:items[v[0]]:v
    if(shape===-2){if(j%2)items[i].set(mapKey,value);else mapKey=value}
    else if(shape===-3)items[i].add(value)
    else items[i][key]=value
   }
  }
  const a=items[0]
  for(const k of Roads.session)if(Object.hasOwn(a,k))g[k]=a[k]
  if(g.legend)g.realm=Realm.state(g.s)
  g.slides=new Map(a.slides);g.social.list=a.peers;g.divine.pool=a.pool;g.divine.echo=a.echo
  this.mark=this.civilians.find(v=>v.uid===a.mark)||this.army.find(v=>v.uid===a.mark)
  if(g.target?.world)g.target=this.army.find(v=>v.uid===g.target.uid)||this.civilians.find(v=>v.uid===g.target.uid)
  const f=g.contest
  if(f){
   Object.setPrototypeOf(f,FieldHunt.prototype)
   Object.setPrototypeOf(f.skills,g.expedition?OutlandArts.prototype:FieldArts.prototype)
   Object.setPrototypeOf(f.skills.track,HunterTrack.prototype)
   f.g=g;f.F=g.social;f.record=fieldStats(g.s)
   f.skills.g=g;f.skills.f=f;f.skills.b=f.boss
   f.expedition=g.expedition
   // The loot list and the objects on the ground share identity during the claim window.
   if(f.drops?.length)for(let i=0;i<g.pickups.length;i++){
    const o=g.pickups[i]
    const claim=f.drops.find(v=>v.x===o.x&&v.y===o.y&&v.g?.uid===o.g?.uid)
    if(claim)g.pickups[i]=claim
   }
  }
 }
 trailState(){
  const g=this.g,trails={...this.d.trails}
  for(const [key,a] of this.parked){
   const units=[],gone=[],foreign=[],L=a.land,extras=[]
   for(const m of a.mobs){
    if(m.spawnSeed!==L.seed&&m.spawnSeed!=null){foreign.push(m);continue}
    if(m.slot==null){
     if(m.life!==m.max||m.dead||m.alert)extras.push([m.uid,m.id,m.x,m.y,m.life,m.dead,m.cd,m.alert])
     continue
    }
    units.push([m.slot,m.uid,+m.x.toFixed(3),+m.y.toFixed(3),m.life,m.dead,m.alert||0,+m.swing.toFixed(3),+m.cd.toFixed(3)])
   }
   for(let i=0;i<46;i++)if(!units.some(v=>v[0]===i))gone.push(i)
   trails[key]={time:a.parkTime,drops:a.pickups,units,gone,foreign,extras,seed:L.seed}
  }
  for(const [key,v] of Object.entries(trails)){
   if(!v.drops.length&&!v.units?.length&&!v.foreign?.length&&!v.extras?.length)delete trails[key]
  }
  return trails
 }
 resumeOutland(meta){
  const {g,d}=this,def=Outlands[meta.id]
  if(!def||!d.portal)throw Error('outland')
  this.archive=d.portal;g.roads=this
  g.expedition={...meta,def}
  g.selectRegion(def.region*6,false,false);g.title=def.map
  g.q={...newQuest(),done:true}
  g.build(false,true)
  this.prepare(g.land);this.grade()
 }
 save(){
  const g=this.g,d=this.d
  const data={...d,residents:this.civilians.filter(m=>!m.battle&&!m.temporary),id:d.id}
  data.moment=g.clock;data.trails=this.trailState();data.revision=2
  if(this.enabled&&(this.active||this.city||d.walked&&!g.auto||g.pickups.some(o=>o.event))){
   const state=data.state={...posePoint(g.hero),seed:g.land.seed,ready:g.divine.ready,until:g.divine.until,
    drops:g.pickups,army:this.army.filter(m=>!m.dead&&m.life>0).map(Roads.pack),friends:this.friends,shots:this.shots,civilians:this.civilians,tell:this.tell,nextTell:this.nextTell,cadence:this.cadence,step:this.step,face:g.face}
   state.warnings=[...this.pending.values()];state.nextWind=this.nextWind
   for(const k of Roads.vitals)state[k]=g[k]
   delete data.residents
   state.scene=this.freezeScene();state.fx=this.fx
   if(g.expedition?.walked){
    const {id,tile,seed,day,home}=g.expedition
    state.outland={id,tile,seed,day,home,walked:true}
   }
  }
  return data
 }
 log(type,details={}){
  const e={seq:this.seq=(this.seq||0)+1,time:this.g.clock,type,...details}
  if(this.events.length>=128)this.events.splice(0,64)
  this.events.push(e);this.observe?.(e)
 }
 say(text){this.g.emit('message',text)}
 prop(x,y,name,hp=0){
  const o={x,y,name,max:hp,life:hp,key:cityKey(x,y),structure:true,world:true}
  const old=this.d.broken[o.key]
  if(old){o.life=old.life;o.dead=!o.life}
  this.props.push(o);this.blocks.set(o.key,o);return o
 }
 citizen(x,y,name,role,hp=12000,icon=3){
  const m={x,y,name,role,icon,world:true,home:point(x,y),face:1,max:hp,life:hp,uid:++this.d.id,cd:1,flash:0,attack:0,stopped:0,air:0,down:0,lift:0}
  this.civilians.push(m);return m
 }
 town(){
  for(let y=2;y<=49;y++)if(Math.abs(y-41)>1&&y!==31)this.prop(-8,y,'城牆',960000)
  this.prop(-8,41,'東城門',420000)
  for(let y=38;y<=44;y++)this.prop(-19,y,y===41?'木門':'木牆',y===41?24000:170000)
  for(let x=-25;x<-19;x++)for(let y of [38,44])this.prop(x,y,'木牆',170000)
  this.prop(-22,42,'酒桌',16000);this.prop(-23,42,'木椅',6000)
  this.prop(-13,43,'貨攤',18000)
  this.citizen(-17,41,'赤鴉幫・狂刀','rival',76000,2)
  this.citizen(-13,42,'布商阿貞','merchant',18000,4)
  this.citizen(-12,40,'賣花娘','crowd')
  this.citizen(-10,42,'東門校尉','guard',165000,0)
  this.citizen(-21,40,'酒仙','master',264000,8)
 }
 connect(){
  const L=this.g.land
  if(!L||L.road===this)return
  L.road=this
  this.prepare(L)
 }
 // The current field stays in Adventure. Park only local references on the far side of a seam.
 static local='land home npc nodes mobs pickups braziers escort defense leader groupSize type quota wild randPoint fieldDay social roamer lordWatch lordPlans campKing legend realm worldEvent focus refill arrived danger hazard bossRule wildRule hunting'.split(' ')
 routes(L=this.g.land){
  const g=this.g,{n,raid,hard}=g.s
  if(g.expedition||raid){
   const back=g.expedition?this.archive:this.d.raidReturn
   return [{...cityPoint(7,1,g.expedition?'回程':'返回野外'),side:'R',n:back?.n??n,door:back?.x??(hard?8:5)}]
  }
  const list=[]
  const road=(x,y,id,side,name,raid=false,hard=false)=>{
   if(id<0||id>35)return
   list.push({x,y,n:id,side,name:name||areaName(id,false),raid,hard,locked:!g.open(id,raid,hard)})
  }
  if(n%6)road(1,32,n-1,'W')
  if(n%6<5)road(L.w-2,32,n+1,'E')
  road(12,1,(n+6)%36,'N')
  road(12,L.h-2,(n+30)%36,'S')
  road(5,L.h-2,n,'D','副本',true)
  road(8,L.h-2,n,'D','噩夢',true,true)
  if(typeof Outlands!=='undefined')for(let i=0;i<3;i++){
   const id=g.region*3+i
   list.push({...cityPoint(16+i*4,L.h-2,Outlands[id].map),out:id,side:'D'})
  }
  list.push({...cityPoint(28,L.h-2,'深入'),delve:true})
  return list
 }
 prepare(L){
  const g=this.g
  this.exits=this.routes(L)
  this.flow=null
  this.pendingTiles??=new Map()
  this.parked??=new Map()
  this.d.trails??={}
  this.d.crossed??=0
  if(!g.expedition&&!g.s.raid&&this.onFoot)this.approach(L)
 }
 approach(L){
  if(L.approach)return
  L.approach=true
  for(let y=40;y<=42;y++)for(let x=1;x<=7;x++)L.grid[x+y*L.w]=0
 }
 // Roads are opened as the player approaches the junction. Keep AFK and legacy challenges on their original navmesh.
 grade(){
  const L=this.g.land
  if(L.graded)return
  const clear=(x,y)=>{if(x>0&&x<L.w-1&&y>0&&y<L.h-1)L.grid[x+y*L.w]=0}
  if(!this.g.s.raid&&!this.g.expedition){
   for(let x=1;x<L.w-1;x++)for(let y=31;y<=33;y++)clear(x,y)
   for(let y=1;y<L.h-1;y++)for(let x=11;x<=13;x++)clear(x,y)
   for(let x=4;x<=29;x++)for(let y=45;y<=47;y++)clear(x,y)
   for(let y=41;y<46;y++)clear(7,y)
  }else{
   for(let y=1;y<L.h-1;y++)for(let x=6;x<9;x++)clear(x,y)
   for(let x=6;x<=L.start.x+1;x++)clear(x,Math.round(L.start.y))
  }
  L.graded=true;this.flow=null
 }
 offset(e,L){
  const a=this.g.land
  if(e.side==='D')return point(e.x-7,a.h-4.5)
  if(e.side==='R')return point(7-e.door,4.5-L.h)
  return e.side==='E'?point(a.w-4.5,0):e.side==='W'?point(4.5-L.w,0):
   e.side==='N'?point(0,4.5-L.h):e.side==='S'?point(0,a.h-4.5):null
 }
 warm(e){
  const g=this.g
  if(e.delve||e.floor||e.locked||this.pendingTiles.has(e))return
  const out=e.out!=null,day=huntDay(Date.now())
  const n=out?Outlands[e.out].region*6:e.n
  if(n==null)return
  const region=Math.floor(n/6),r=Realms[region],q=out?newQuest():g.quest(n,!!e.raid,!!e.hard)
  const seed=out?day*103+e.out*877+1491:2741+n*127+(e.raid?7703+q.step*277:0)+(e.hard?99991:0)
  const t=r.terrain[out?(day+e.out)%6:e.raid?(n%6+q.step)%6:n%6]
  const key=qKey(n,!!e.raid,!!e.hard),local=!out&&this.parked.get(key)
  const L=local?.land||new Terrain(seed,r,t,!!e.raid,n)
  if(!local){
   // Only the deterministic field generator runs here. No new Adventure, reward,
   // quest, player, AI clock or global random stream is allocated by prefetch.
   const zone={land:L,s:{n,raid:!!e.raid,hard:!!e.hard,k:g.s.k},region,r,q,expedition:out,
    scale:1+tier(n,!!e.raid,!!e.hard)*.096,fieldRandom:rng(seed*113),serial:g.serial,
    spawn:g.spawn,setRare:g.setRare,mobs:[],nodes:[]}
   g.populate.call(zone)
   g.serial=zone.serial
   const {mobs,nodes,randPoint,fieldDay,npc}=zone
   if(out)for(const m of mobs){m.sprite='guard'+e.out;m.name=sentryNames[e.out];m.ranged=e.out%3===1}
   L.population={mobs,nodes,randPoint,fieldDay,npc}
   if(!out)this.recall(L.population,this.d.trails[key])
  }
  this.pendingTiles.set(e,L)
  const sprites=[...new Set((local||L.population).mobs.map(m=>m.sprite||(m.wild?'w':m.boss?'b':'m')+m.id))]
  g.emit('neighbour',{theme:t,r,sprites})
 }
 adjacent(e,L){
  if(L.population)return L.population
  return this.parked.get(qKey(e.n,!!e.raid,!!e.hard))
 }
 // One second patrols while far away, and a quarter second near the seam.
 // Only already-visited zones can own effects and drops.
 remote(dt){
  if((this.farWait=(this.farWait||0)-dt)>0)return
  this.farWait=.25
  const g=this.g,t=g.clock,near=new Set(this.pendingTiles.values())
  const patrol=(L,a,step)=>{
   if(!a)return
   for(const m of a.mobs){
    if(m.dead){m.dead=Math.max(.05,m.dead-step);continue}
    if(m.quest||m.boss||m.elite||m.player||m.alert>0)continue
    const angle=m.uid+Math.floor(t/4)
    const x=m.x+Math.cos(angle)*step*.55,y=m.y+Math.sin(angle)*step*.55
    if(L.pass(x,y)&&Math.hypot(x-m.origin.x,y-m.origin.y)<3){m.x=x;m.y=y;m.face=Math.sign(Math.cos(angle))}
   }
  }
  for(const [e,L] of this.pendingTiles)if(L.population)patrol(L,L.population,.25)
  for(const [k,a] of this.parked){
   const age=t-a.parkTime
   if(!near.has(a.land)&&age<1)continue
   patrol(a.land,a,age)
   const h=this.d.trails[k]
   if(h){h.drops=a.pickups=a.pickups.filter(o=>o.artifact||(o.age+=age)<90);h.time=t}
   a.parkTime=t
  }
 }
 recall(a,h){
  if(!h||!h.units)return
  const units=new Map(h.units.map(row=>[row[0],row]))
  a.mobs=a.mobs.filter((m,i)=>{
   const row=units.get(i)
   if(!row)return !h.gone?.includes(i)
   const [,uid,x,y,life,dead,alert,swing,cd]=row
   Object.assign(m,{uid,x,y,life,dead:dead?Math.max(.05,dead-(this.g.clock-h.time)):0,alert,swing,cd})
   return true
  })
  if(h.foreign)a.mobs.push(...h.foreign)
 }
 crossroads(){
  const {g,d}=this,h=g.hero
  if(g.auto||g.stun||g.wait||!this.enabled||!this.exits||!g.joy.x&&!g.joy.y&&(!g.goTo||g.chasing||g.goTo.life))return
  if(!g.s.raid&&!g.expedition&&h.x<9&&h.y>=39&&h.y<=43)this.approach(g.land)
  if(h.x>=0&&(h.y<=35||h.y>43||g.expedition||g.s.raid))this.grade()
  for(const e of this.exits){
   const r=dist(e,h)
   if(r<9)this.warm(e)
   if(r>.72||this.protection>g.clock||!g.moving)continue
   if(e.locked){this.say('未解鎖 · 先打通前一區');this.protection=g.clock+1;return}
   if(g.s.journey?.depth){
    if(e.delve&&g.s.journey.depth.ready&&g.s.journey.depth.floor<10&&!g.s.journey.depth.exit)Realm.delve(g)
    else if(g.s.journey.depth.ready&&!g.s.journey.depth.exit)Realm.leave(g)
    else this.say('先完成本層同撤離')
    this.protection=g.clock+1;return
   }
   if(e.delve){d.walked=true;Realm.delve(g);this.protection=g.clock+2;return}
   if(g.contest){g.contest.end('retired');return}
   if(g.expedition){this.back();return}
   this.cross(e);return
  }
 }
 park(){
  const {g}=this,id=qKey(g.s.n,g.s.raid,g.s.hard)
  const local=Object.fromEntries(Roads.local.map(k=>[k,g[k]]))
  local.parkTime=g.clock
  this.parked.set(id,local)
  this.d.trails[id]={time:g.clock,drops:local.pickups}
  return local
 }
 cross(e){
  const {g,d}=this,s=g.s
  if(e.locked||s.journey?.depth||g.contest||g.social.duel||g.social.war||e.n!=null&&!e.floor&&!e.ret&&!g.open(e.n,!!e.raid,!!e.hard))return false
  this.warm(e)
  const from=e.ret?{mobs:[],social:g.social,pickups:g.pickups}:this.park(),old=posePoint(g.hero),title=g.title
  const offset=this.offset(e,this.pendingTiles.get(e))
  const back={n:s.n,raid:s.raid,hard:s.hard,x:e.x,y:e.y-1.5}
  if(e.side==='D'&&e.out==null)d.raidReturn=back
  this.transit=true;d.walked=true
  if(e.out!=null){
   this.archive=d.portal=back;this.tile=this.pendingTiles.get(e)
   if(!enterOutland(g,e.out,permittedDepth(s,e.out))){this.transit=false;return false}
   g.expedition.walked=true
  }else{
   this.tile=this.pendingTiles.get(e)
   g.selectRegion(e.n,!!e.raid,!!e.hard)
   const key=qKey(s.n,s.raid,s.hard),local=this.parked.get(key)
   if(local&&!e.floor){
    const {parkTime,...fields}=local
    Object.assign(g,fields)
    for(const m of g.mobs){
     if(m.dead)m.dead=Math.max(.05,m.dead-(g.clock-parkTime))
    }
    this.prepare(g.land)
    this.parked.delete(key)
    g.compute()
   }else{
    g.build(false,true)
    const rest=d.trails[key]?.extras
    if(rest&&!e.floor)for(const [uid,id,x,y,life,dead,cd,alert] of rest){
     const m=g.mobs.find(v=>v.slot==null&&v.id===id&&!v.restored)
     if(m)Object.assign(m,{uid,x,y,life,dead,cd,alert,restored:true})
    }
   }
   const saved=d.trails[key]
   if(saved&&!e.floor)g.pickups=saved.drops.filter(o=>o.artifact||(o.age+=Math.max(0,g.clock-saved.time))<90)
   delete d.trails[key]
  }
  this.pendingTiles.clear()
  const L=g.land
  this.grade()
  const dest=offset&&dist(old,e)<1?point(old.x-offset.x,old.y-offset.y):
   e.side==='E'?point(1.9,32):e.side==='W'?point(L.w-2.9,32):
   e.side==='N'?point(12,L.h-2.9):e.side==='S'?point(12,1.9):
   e.side==='D'?point(7,2.6):e.side==='R'?point(e.door,L.h-3.5):point(e.x,e.y>46?45.4:e.y)
  if(!e.side&&!e.floor&&!g.expedition&&!e.ret)Object.assign(dest,d.raidReturn||point(5,45))
  if(e.floor)Object.assign(dest,L.closest(old))
  this.translate(from,old,dest)
  if(offset)for(const a of this.exits){
   if(e.side==='R'?a.x===e.door&&a.side==='D':a.side==='R'||a.n===back.n&&a.side!=='D')this.warm(a)
  }
  this.protection=g.clock;this.transit=false
  if(d.crowned&&d.city.front){
   d.city.front=this.front||this.theatres[0]||null
   if(this.front?.remaining)d.red=true
  }
  d.crossed++;d.walked=true
  this.log('region',{from:title,to:g.title,old,dest});g.emit('cross',g.title)
  return true
 }
 back(){
  const g=this.g
  g.expedition=null
  return this.cross({...this.exits[0],ret:true})
 }
 translate(from,old,dest){
  const {g,d}=this
  const dx=dest.x-old.x,dy=dest.y-old.y
  const seen=new Set()
  const shift=(o,solid=false)=>{
   if(!o||seen.has(o)||!Number.isFinite(o.x))return
   seen.add(o);o.x+=dx;o.y+=dy
   const prev=g.timer.previous.get(o)
   if(prev){prev.x+=dx;prev.y+=dy}
   if(solid&&!g.land.pass(o.x,o.y))Object.assign(o,this.closest(o))
  }
  shift(g.hero,true);g.emit('scrollWorld',{dx,dy});shift(g.beast,true);if(g.beast)g.beast.path=[]
  for(const o of [...this.civilians.filter(m=>m.role!=='provinceGuard'&&m.hostile&&dist(m,old)<8),...this.army,...this.shots,...this.fx,...this.friends,this.blade,this.pulse,this.tell,d.last,g.ember,g.departure,g.divine.pool])shift(o,o?.world)
  for(const w of g.walls)for(const p of w.segments)shift(p)
  for(const v of this.fx)shift(v.from)
  for(const v of this.blade?.contacts||[])shift(v)
  for(const v of this.blade?.flank?.points||[])shift(v)
  for(const v of this.pincer?.points||[])shift(v)
  for(const a of this.pending.values())shift(a)
  shift(d.burst?.origin);shift(g.divine.pool?.at)
  for(const z of g.zones){shift(z);shift(z.from);shift(z.to);shift(z.path?.from);shift(z.path?.to)}
  for(const m of from.social.list)if(m.side===1){
   shift(m,true);m.path=[];m.goal=null
   const idx=g.social.list.findIndex(v=>v.id===m.id)
   if(idx>=0){
    const replacement=g.social.list[idx]
    g.social.list[idx]=m
    if(g.contest)g.contest.allies=g.contest.allies.map(a=>a===replacement?m:a)
   }
  }
  for(const m of from.mobs.slice())if(!m.boss&&!m.quest&&!m.player&&!m.legend&&(m.alert>0||g.slides?.has(m))&&dist(m,old)<5){
   from.mobs.splice(from.mobs.indexOf(m),1);shift(m,true)
   m.origin=posePoint(m);m.route=[];m.patrol=null;g.mobs.push(m)
  }
  for(let i=from.pickups.length-1;i>=0;i--){
   const o=from.pickups[i]
   if(dist(o,old)<5){shift(o);g.pickups.push(o);from.pickups.splice(i,1)}
  }
  g.cancelNav();g.target=null;g.hp=Math.min(g.hp,g.max);this.flow=null
 }
 // A directed dash can vault a single wall tile. Never bypass an actual gate or land in a prop.
 vault(dx,dy){
  const g=this.g,h=g.hero
  if(!this.city||Math.max(Math.abs(dx),Math.abs(dy))<.75)return false
  const x=Math.round(h.x),y=Math.round(h.y)
  const sx=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,sy=sx?0:Math.sign(dy)
  const a=this.block(x+sx,y+sy)
  if(!a||!['城牆','宮牆'].includes(a.name)||!g.land.pass(x+2*sx,y+2*sy))return false
  h.x=x+2*sx;h.y=y+2*sy
  this.fxAt(h,'wood');this.say('翻牆');this.log('vault',{name:a.name});return true
 }
 block(x,y){
  const o=this.blocks.get(cityKey(x,y))
  if(!o||o.dead||o.name==='東城門'&&this.d.stars<5)return
  return o
 }
 pass(x,y){
  if(this.g.s.raid||this.g.expedition||x<-48||y<2||y>49)return false
  if(x===-8&&Math.abs(y-41)===1&&this.block(-8,41))return false
  return !this.block(x,y)
 }
 closest(p){
  for(let r=0;r<12;r++)for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++){
   if(Math.max(Math.abs(x),Math.abs(y))!==r)continue
   const a=Math.round(p.x)+x,b=Math.round(p.y)+y
   if(this.g.land.pass(a,b))return point(a,b)
  }
  return posePoint(this.g.hero)
 }
 // One reverse flood for the advancing formation. Path clicks use a separate scratch buffer.
 flood(p,field=new Int16Array(160*64)){
  const L=this.g.land,q=this.queue??=new Int16Array(field.length)
  field.fill(-1)
  let n=1;q[0]=cityKey(p.x,p.y);field[q[0]]=0
  for(let i=0;i<n;i++){
   const k=q[i],x=k%160-64,y=Math.floor(k/160)-4
   for(const [dx,dy] of Roads.four){
    const b=k+dx+dy*160
    if(field[b]===-1&&L.pass(x+dx,y+dy)){field[b]=field[k]+1;q[n++]=b}
   }
  }
  this.reached=n;return field
 }
 toward(p,flow){
  let k=cityKey(p.x,p.y),v=flow[k],best=k
  if(v<=0)return null
  for(let n of [k+1,k-1,k+160,k-160])if(flow[n]>=0&&flow[n]<v){v=flow[n];best=n}
  return best===k?null:point(best%160-64,Math.floor(best/160)-4)
 }
 path(a,b){
  const dest=this.closest(b),flow=this.flood(dest),out=[]
  let p=a
  while((p=this.toward(p,flow))&&out.length<300)out.push(p)
  return out
 }
 crime(n,why){
  const {d,g}=this
  if(d.city.cleared&&this.city)return
  d.why=why;d.heat+=n;d.unseen=0;d.last=posePoint(g.hero)
  if(!d.stars)this.star(1)
 }
 star(n){
  const {d,g}=this
  this.arrivals=n>d.stars
  d.stars=n;d.starAge=0
  if(!n){this.pending.clear();this.pincer=null;this.closestEnemy=null;this.vanguard=null;d.rallied=false;d.wound=0;this.shots=[];d.burst=null;d.heat=0;d.red=false;d.unseen=0;d.chain=0;this.tell=null}
  this.flow=null
  this.log('stars',{stars:n,why:d.why})
  this.say((n?'★'.repeat(n)+' ':'')+Pursuit.names[n]+' · '+d.why)
 }
 here(m){
  return m.role!=='provinceGuard'||this.front?.region===m.province
 }
 targetable(m){return m&&this.here(m)&&!m.dead&&!m.friend&&(m.hostile||m===this.mark)}
 near(p,r){
  if(!this.d.red)return []
  const list=[]
  for(let m of this.army)if(!m.dead){
   const x=m.x-p.x,y=m.y-p.y
   if(x*x+y*y<=r*r)list.push(m)
  }
  for(let m of this.civilians)if(this.targetable(m)&&dist(m,p)<=r)list.push(m)
  return list
 }
 draw(m,challenge=false){
  const {g,d}=this
  if(!this.enabled||!m||!this.here(m)||m.dead||m.friend&&!this.living.includes(m)||g.stun||g.wait||d.cuffs||dist(g.hero,m)>4.6)return false
  if(g.s.level<40){this.say('開紅要 Lv.40');return false}
  if(m.peer!=null&&m.role==='nemesis'&&(g.social.clan===2||g.social.data.team.includes(17)))return false
  if(m.player&&!m.world){
   if(!m.scout&&!g.social.street.hostile(m)){this.say('同門同隊受保護');return false}
   const peer=m
   if(this.city&&this.roll.peers?.[peer.id])return false
   m=this.citizen(m.x,m.y,m.name,m.scout?'guard':'peer',m.scout?360000:180000,m.icon)
   m.peer=peer.id;peer.dead=45
  }
  if(!d.stars&&!d.war){
   d.total=0;d.rise=false;d.counters=0
   if(!d.firstCrown||!(d.chainLeft>0))d.chain=0
  }
  const held=g.press;g.cancel();g.press=held
  if(m.home){
   // Only the explicit guild service is a non-lethal challenge. Drawing a blade is lethal.
   if(m.role==='guild')m.challenge=challenge
   if(m.friend)m.friend=false
   this.witness(m)
  }
  d.red=true;this.mark=m
  if(!m.structure)m.hostile=true
  this.crime(m.role==='guard'?7:2,m.structure?'破壞':'拔刀')
  g.face=m.x>=g.hero.x?1:-1
  if(m.role==='rival'&&dist(m,g.hero)<3&&m.cd>0){
   g.harm(6700,m)
   if(g.hp<g.max)d.wound=Math.min(g.max-g.hp,Math.round(.04*g.max))
  }
  if(d.stars<=1)this.say('開紅有跌裝風險 · 城民死亡永久生效')
  if(!g.cds[0])g.manualSkill(0)
  else this.buffer=g.clock+.6
  return true
 }
 talk(m){
  if(!m||m.dead)return
  if(m.structure)return this.say(m.name+' · 長按擊破')
  if(m.home){
   if(dist(this.g.hero,m)>3){this.g.tap(m);return}
   const b=this.bond(m)
   if(b&&(b.seen||b.reason||this.d.crowned)){
    const mood=m.sworn?'誓守王城':b.trust< -24?'仲記得你嗰刀':b.debt>=20?'有難我幫你':b.allies?'眾人會同你算帳':this.identity==='暴君'?'唔好再加稅！':this.identity
    return this.say(m.name+' · '+mood+' · 忠 '+Math.round(b.loyalty)+(this.serviceName(m)?' · H '+this.serviceName(m):''))
   }
   return this.say(m.name+'：'+(this.serviceName(m)?'撳左上角「'+this.serviceName(m)+'」或 H。':this.d.crowned?'恭迎陛下！':this.d.stars?'快走呀！':'向西醉月樓，向北入皇城。'))
  }
  this.say(m.name+'：'+(this.d.stars?'快走呀！':'往西係酒樓，往北入皇城。'))
 }
 sheath(){
  if(this.front&&!this.city)this.endChallenge(this.front.region)
  this.d.red=false;this.mark=null;this.g.cancel()
  this.say('已收刀 · 追兵未散，離開視線')
 }
 smash(o,damage,attacker){
  if(!o||!o.max||o.dead||o.name==='東城門'&&this.d.stars<5)return
  o.life=Math.max(0,o.life-damage)
  this.d.broken[o.key]={life:o.life,until:this.d.seconds+120}
  if(!o.life){
   o.dead=true;this.changes++;this.masonry++;this.flow=null
   this.fxAt(o,'wood',1)
   this.log('break',attacker?{name:o.name,attacker:attacker.uid}:{name:o.name})
   // Attackers can batter a rebuilt gate while the defender is half a
   // city away. Only the player's own unsheathed actions raise heat.
   if(!attacker&&this.d.red)this.crime(2,'撞破'+o.name)
  }
 }
 fxAt(p,kind,r=.6){
  if(this.fx.length<96)this.fx.push({...posePoint(p),kind,r,age:0})
 }
 hit(m,damage,ally=false){
  const {g,d}=this
  if(!m||m.dead||!d.red&&!ally)return
  if(m.structure)return this.smash(m,damage)
  if(m.armour&&!(m.broken>g.clock)){damage*=.55;m.armour=Math.max(0,m.armour-1);if(!m.armour)m.broken=g.clock+2}
  if(m.broken>g.clock||m.lift>0||m.down>0)damage*=1.48
  if(m.poison>0)damage*=1.21
  damage=Math.max(1,Math.round(damage))
  if(m.role==='emperor'&&!this.siege?.flag&&this.d.stars>=6)damage*=.16
  m.life-=damage;m.flash=.12;m.engaged=g.clock
  if(m.role!=='provinceGuard'||!ally||this.here(m)&&!this.city){
   this.damage=(this.damage||0)+damage;this.struck=(this.struck||0)+1
  }
  if(m.life>0)return
  if(m.challenge&&m.role==='guild'&&!ally){
   m.life=1;m.hostile=false;m.challenge=false;m.stopped=m.poison=0
   this.pending.delete(m.uid)
   if(this.mark===m)this.mark=null
   this.fallen(m,false);this.log('yield',{uid:m.uid})
   return
  }
  m.life=0;m.dead=true
  this.pending.delete(m.uid)
  if(m.home){
   if(g.goTo===m)g.cancelNav()
   m.recover=null
   if(m.battle)this.battalion(m.defending)[m.post]=null
   else if(!m.temporary&&m.role!=='provinceGuard'){
    this.roll.fallen[m.uid]=1;this.changes++
    if(m.role==='peer')this.roll.peers??={}
    if(m.role==='peer')this.roll.peers[m.peer]=true
    this.recordTown()
    this.log('death',{uid:m.uid,name:m.name,remaining:this.living.length})
   }
  }else if(m.rank!=null)this.roll.lost++
  this.fallen(m,ally)
  if(ally||m.role==='provinceGuard'||m.subFor)return
  g.trainBlade()
  d.total++;d.lifeKills++;this.advanceStreak(8)
  // Defeating this raid's invaders is legal. This is deliberately bound
  // to their battle ID, not a blanket exemption for a crowned character.
  if(!m.defending||!d.war?.defend||m.battle!==d.war.id)
   this.crime(m.rank>=0?5:m.home?3:1,m.rank>=0?'斬將':'斬殺')
  g.rage=Math.min(100,g.rage+2);g.divine.kill()
  this.reward(m)
 }
 // After the first coronation, live monsters on the six outdoor roads
 // can sustain the same streak. This never touches the city census,
 // the siege totals, experience, gear or crime.
 get openField(){
  const g=this.g
  return !!this.d.firstCrown&&this.enabled&&!this.city&&!g.auto&&!g.stun&&!g.s.raid&&
   !g.expedition&&!g.contest&&!this.d.cuffs&&!this.d.rising
 }
 advanceStreak(span){
  const {d,g}=this
  d.chain++;d.chainLeft=span;d.chainWindow=span
  d.best=Math.max(d.best,d.chain)
  if(d.chain===10000)d.invincible=true
  const index=Pursuit.bonus.indexOf(d.chain)
  if(index>=0){
   if(d.firstCrown)this.log('streak',{count:d.chain,gift:Pursuit.gifts[index]})
   this.say(d.chain+' 連斬 · '+Pursuit.gifts[index]);g.emit('lightning',g.hero)
  }
 }
 reward(m){
  const {d,g}=this,F=g.social
  const day=huntDay(Date.now())
  if(d.day!==day){
   d.day=day;d.coins=0;d.rare=0;d.credits=0
   for(const [id,when] of Object.entries(d.issued))if(when<day-7&&id.startsWith('soldier-'))delete d.issued[id]
  }
  const rare=m.rank>=0||m.home
  const next=(m.defeats||0)+1
  const event='soldier-'+m.uid+(rare?'-'+next:'')
  if(d.issued[event]||d.paid[event]){if(rare)m.defeats=next;return}
  let share=1
  if(m.peer!=null&&F.data.roster[m.peer]){
   const v={id:m.peer};share=F.street.share(v)
   F.data.roster[m.peer].defeats=(F.data.roster[m.peer].defeats||0)+1
   const lost=F.data.loot.findIndex(x=>x.id===v.id&&x.job===g.s.job)
   if(lost>=0)F.reclaim(lost,true)
   F.log('街頭擊倒 '+m.name+' · 第 '+d.total+' 斬')
  }else if(m.rank>=0||m.home){
   if(d.rare>=12)return
   d.rare++
  }else{
   if(d.total%8||d.coins>=240||d.credits>d.seconds)return
   d.credits=d.seconds+1.5
   d.coins++
  }
  if(!share)return
  d.issued[event]=day
  if(!m.home&&!(m.rank>=0)){
   g.pickups.push({...posePoint(m),age:0,name:'銅錢',gold:12,jade:0,xp:5,event:'soldier-'+m.uid})
   this.log('drop',{id:'soldier-'+m.uid});return
  }
  g.drop(m,m.rank>=0?2:m.home?1:0)
  const o=g.pickups.at(-1)
  if(m.rank>=0){o.g.grade=Math.max(4,o.g.grade);o.g.power=Math.round((o.g.rank*8+32)*1.32)}
  if(share<1){if(rnd()>=share)o.g=null;for(const k of ['gold','jade','xp'])o[k]=Math.floor(o[k]*share)}
  m.defeats=next;o.event=event
  this.log('drop',{id:o.event})
 }
 collect(o){
  const d=this.d
  if(d.paid[o.event])return false
  if(o.artifact){d.seal=true;this.say('神器 · 赤霄龍璽　戰陣傷害 +18%');this.g.emit('lightning',this.g.hero)}
  d.paid[o.event]=1
  this.log('loot',{id:o.event})
  return true
 }
 knock(m,a,force){
  if(m.structure||m.armour>0||m.role==='emperor')return
  m.vx=Math.cos(a)*force;m.vy=Math.sin(a)*force;m.air=force>8?.44:0
  if(m.dead&&this.fx.length<32)this.fx.push({...posePoint(m),kind:'body',icon:m.icon,role:m.role,rank:m.rank,
   uid:m.uid,home:!!m.home,face:m.face,force,vx:m.vx,vy:m.vy,age:0})
 }
 fly(m,dt){
  const x=m.x+m.vx*dt,y=m.y+m.vy*dt,L=this.g.land
  if(!L.pass(x,y)){
   const wall=this.block(x,y)
   if(wall&&!/城門|宮牆|城牆/.test(wall.name))this.smash(wall,Math.round(this.g.atk*24000))
   m.vx=m.vy=0;m.broken=this.g.clock+1.5
   if(m.world&&!m.dead)this.hit(m,this.g.atk*4800)
   this.fxAt(m,'wood');return
  }
  const other=this.bins.get(cityKey(x,y))
  if(other&&other!==m&&!other.dead&&!other.vx&&!other.vy&&!other.armour){
   other.vx=m.vx*.58;other.vy=m.vy*.58;other.stopped=.23
  }
  m.x=x;m.y=y;m.vx*=.82;m.vy*=.82
  if(Math.abs(m.vx)+Math.abs(m.vy)<1)m.vx=m.vy=0
 }
 swing(i,mult,angle,charge=0){
  const {g,d}=this,h=g.hero,j=g.s.job
  if(!d.red||g.auto||i===1)return
  const sweep=!i&&++this.cadence%3===0,heavy=sweep||i===3||charge>0
  if(i===3)this.awaken()
  const r=(!i&&d.chain>=3000?1.8:0)+(charge?4:i===3?8:i===2?5:i===4?2:sweep?4.6:[2.75,5,4.7][j])+(d.chain>=100?1:0)
  const m=this.mark&&!this.mark.dead?this.mark:g.nearest(this.near(h,r),h,()=>true)
  const a=angle??g.sweepAngle??(m?aimAngle(h,m):g.face>0?0:Math.PI)
  const power=(charge||[sweep?17600:[10600,9900,9280][j],0,27000,67500,12200][i])*g.atk*mult
  const crit=rnd()<.17+g.traits.crit+g.mods[4]*.04
  const scale=(1+d.city.lessons*.04)*(this.identity==='魔頭'?1.09:this.identity==='劍客'&&!i?1.04:1)*(1+Math.min(.32,Math.max(0,g.s.level-180)*.0004))*(d.war?.drum>0?1.42:1)*(d.seal?1.18:1)*(crit?1.6:1)*(d.chain>=500?1.48:1)*(d.invincible?1.08:1)*(g.counterUntil>=g.clock?2.45:1)
  const start=d.total,contacts=[]
  let hits=0,executed=false,pursued=false,flank
  const victims=this.near(h,r)
  // Only a deliberate directional swipe in red stance can catch bystanders.
  // A standing attack, an ally, an auto attack or a passive aura cannot do so.
  if(!i&&this.city&&g.sweepAngle!=null){
   for(const v of this.living){
    if(this.targetable(v)||v.friend||dist(h,v)>Math.min(r,4.6)||!g.land.clear(h,v))continue
    if(v.hunterAI&&(g.social.clan===2||g.social.data.team.includes(17)))continue
    if(Math.cos(aimAngle(h,v)-g.sweepAngle)<.67)continue
    this.witness(v);v.hostile=true;victims.push(v)
   }
  }
  for(const v of victims){
   if(!heavy&&!i&&Math.cos(aimAngle(h,v)-a)<-.14)continue
   if(!g.land.clear(h,v))continue
   if(sweep&&!flank&&g.social.data.team.length>=2)flank=g.social.flanks(v)
   let damage=power*scale*(flank&&v.uid===flank.uid?1.28:1)
   if(g.bonuses)damage=Relics.strike(g,v,damage,crit,i)
   const finisher=(sweep||charge)&&v.life<=v.max*.18&&!v.armour&&(!v.battle||!v.captain||v.broken>g.clock)
   if(finisher&&v.role!=='emperor'){
    damage=Math.max(damage,v.life*2)
    if(!executed&&(v.home||v.rank>=0)){
     executed=true
     if(!g.s.hideCinema)g.emit('finishMove',{m:posePoint(v),job:j,seconds:g.s.noCinema?.16:.32})
     this.log('execution',{uid:v.uid})
    }
   }
   const aerial=!v.armour&&v.air>0&&v.role!=='emperor'
   if(aerial){
    damage*=1.27
    if(!pursued){
     pursued=true;this.log('aerial',{uid:v.uid})
     this.fxAt(v,'sky',1.55)
    }
   }
   if(j===1&&i===2)v.stopped=1.25
   if(j===2){v.poison=4;v.dot=.3}
   if(contacts.length<7)contacts.push(posePoint(v))
   this.hit(v,damage);hits++
   if(aerial&&!v.dead){
    v.vx*=.22;v.vy*=.22;v.air=.25
    v.cracks=(v.cracks||0)+1
    if(heavy||v.cracks>=2){
     v.air=v.lift=v.cracks=0;v.down=.7;v.broken=g.clock+1.2
     this.hit(v,g.atk*7100)
     if(!this.nextSlam||this.nextSlam<=g.clock){
      this.nextSlam=g.clock+.18
      this.fxAt(v,'slam',2.25);this.log('slam',{uid:v.uid})
      for(const m of this.near(v,2.25))if(m!==v&&g.land.clear(v,m)){
       this.hit(m,g.atk*5200);this.knock(m,aimAngle(v,m),6)
      }
     }
    }
   }else this.knock(v,aimAngle(h,v),heavy?14:i===2||v===this.mark?12:2)
  }
  for(const o of this.props)if(!o.dead&&dist(h,o)<Math.min(r,3.2)&&(o===this.mark||/門|貨攤|椅|桌/.test(o.name))){
   this.smash(o,power*scale);hits++
  }
  // The artist uses this resolution record only. It cannot re-run a hit,
  // supply an out-of-range victim, advance the simulation or enter a save.
  this.blade={...posePoint(h),at:g.clock,j,i,a,r,heavy,crit,hits,contacts,flank,charged:!!charge,
   kills:d.total-start,side:this.cadence%2?1:-1,tempered:g.s.equipped[0]?g.growth.temper||0:0}
  if(flank)this.pincer={at:g.clock,points:[posePoint(h),...flank.points]}
  if(this.blade.kills>1)this.volley={kills:this.blade.kills,at:g.clock}
  if(!i)g.cds[0]*=d.chain>=50?.6:.8
  if(d.chain>=300&&i)g.cds[i]*=.72
  if(i===3)g.cds[3]=Math.max(2.5,g.cds[3])
  if(!hits)return
  g.rage=Math.min(100,g.rage+8);g.strike=.24;g.combo++;g.lastHit=g.clock
  g.hp=Math.min(g.max,g.hp+Math.min(g.max*.032,power*g.vamp*hits))
  if(heavy||pursued||executed)this.impact(i===3?7:r,crit)
  if(!i&&(j||charge))g.emit('cut',h)
 }
 impact(r,crit){
  const g=this.g
  this.fxAt(g.hero,'crack',r)
  g.emit('roadImpact',{pause:g.freeze(.055),crit})
 }
 enlist(rank=-1,post){
  const {g,d}=this,h=g.hero,id=++d.id,leader=rank>=0
  const p=post||this.entryPoints(1)[0]
  if(!p)throw new Error('無可用軍陣位置')
  this.roll.posted++
  const legion=d.stars===7&&!leader
  const role=legion?['shield','horse','bow',id%24===3?'engine':'guard','guard','guard'][id%6]:!leader&&d.stars>=5&&id%19===0?'engine':!leader&&d.stars>=5&&id%7===0?'shield':leader?'general':d.stars>=3&&id%5===0?'bow':d.stars>=3&&id%4===0?'horse':'guard'
  const max=leader?880000+rank*40000:role==='engine'?210000:legion&&id%6===4?144000:11000+6500*d.stars
  const m={}
  Object.assign(m,p,{uid:id,world:true,hostile:true,role,rank,icon:leader?rank:id%9,
   faction:d.stars===7?id%6:d.stars===6?6:0,name:leader?PatrolNames[rank]:role==='bow'?'弓手':role==='horse'?'鐵騎':Pursuit.names[d.stars],
   face:1,dead:false,life:max,max,armour:leader?5:role==='shield'?2:0,elite:leader,broken:0,
   cd:(role==='engine'?1.5:.55)+id%31*.06,speed:(role==='horse'?5.6:leader?3.9:2.45+id%19*.077),
   flash:0,stopped:0,lift:0,air:0,down:0,poison:0,dot:0,cracks:0,vx:0,vy:0,engaged:-10,attack:0})
  if(legion&&m.faction===5)m.speed*=1.55
  if(legion&&m.faction===4)m.armour=3
  this.army.push(m);return m
 }
 // One enlistment roll per city. Advancing to a new alert can bring a new
 // contingent. A kill never opens a spawn slot. At lower alerts the *living*
 // troops go off duty, retaining their identities, wounds and cooldowns.
 fill(){
  const {d,army,roll}=this,n=d.stars,limit=Pursuit.strength[n]
  let count=0,stoodDown=false
  for(const m of army){
   if(m.dead)continue
   if(count>=limit){
    stoodDown=true
    if(this.mark===m)this.mark=null
    this.pending.delete(m.uid)
    if(!roll.disbanded)roll.rest.push(Roads.pack(m))
   }else army[count++]=m
  }
  army.length=count
  if(stoodDown){this.vanguard=this.closestEnemy=null;this.nextRanks=0}
  const arrived=this.arrivals
  this.arrivals=false
  if(!n||roll.disbanded||d.unseen>=2)return
  const fresh=n>roll.stage
  if(!fresh&&!arrived)return
  const need=limit-count
  if(need<=0)return
  const slots=this.entryPoints(need)
  // Never stack or put a replacement on the hero if a custom map has too few tiles.
  const capacity=slots.length
  let i=0
  // A promotion opens a command only once. Dead generals cannot be renamed or rerolled.
  if(fresh&&n>=4)for(let j=0;j<8&&i<capacity;j++)if(!(roll.banners>>j&1)){
   this.enlist(j,slots[i++]);roll.banners|=1<<j
  }
  while(i<capacity&&roll.rest.length){
   const m=Roads.unpack(roll.rest.pop(),n)
   Object.assign(m,slots[i++]);army.push(m)
  }
  if(fresh){
   roll.stage=n
   while(i<capacity)this.enlist(-1,slots[i++])
   this.log('muster',{star:n,fielded:army.length,posted:roll.posted})
  }
  this.nextRanks=0
 }
 entryPoints(n){
  const {g}=this,h=g.hero
  // Reachable tiles, staggered by lane. No polar spawn band that moves with the hero.
  this.flow=this.flood(h,this.flow||undefined);this.flowCell=cityKey(h.x,h.y)
  const lanes=Array.from({length:8},()=>[]),back=[],open=[],taken=new Set()
  for(const a of [this.army,this.civilians,this.friends])
   for(const v of a)if(!v.dead)taken.add(cityKey(v.x,v.y))
  const min=this.d.stars===1?4.7:this.d.stars<4?5.9:6.9
  for(let i=1;i<this.reached;i++){
   const k=this.queue[i]
   if(taken.has(k))continue
   const x=k%160-64,y=Math.floor(k/160)-4,dx=x-h.x,dy=y-h.y
   if(dx*dx+dy*dy<min*min)continue
   // Keep the most direct approach clear for the first ranks.
   if((x+(y>>1))&1){open.push(k);continue}
   if(y&1){back.push(k);continue}
   const lane=Math.round(Math.atan2(dy,dx)*4/Math.PI)+4
   lanes[lane%8].push(k)
  }
  const points=[]
  const add=k=>points.push({x:k%160-64,y:Math.floor(k/160)-4})
  for(let j=0;points.length<n;j++){
   const last=points.length
   for(let i=0;i<8&&points.length<n;i++){
    const k=lanes[(i*3)%8][j]
    if(k!==undefined)add(k)
   }
   if(points.length===last)break
  }
  for(const row of [back,open])for(const k of row){if(points.length>=n)break;add(k)}
  // Small enclosed rooms never get enemies on top of the hero. The far side
  // of a closed gate is a real holding position until a passage is opened.
  if(points.length<n){
   for(let y=2;y<g.land.h&&points.length<n;y++)for(let x=-48;x<g.land.w&&points.length<n;x++){
    const k=cityKey(x,y)
    if(this.flow[k]<0&&!taken.has(k)&&g.land.pass(x,y)&&Math.hypot(x-h.x,y-h.y)>=min)add(k)
   }
  }
  return points
 }
 // A few melee slots, two bow lanes and a staggered second line. Waiters
 // have physical locations, take area damage and walk forward when a file opens.
 ranks(){
  const {g,d}=this,h=g.hero,ready=[]
  for(const m of this.army){
   const dx=m.x-h.x,dy=m.y-h.y,r=Math.sqrt(dx*dx+dy*dy)
   const steps=this.flow?.[cityKey(m.x,m.y)]??0
   if(m.dead||steps<0||r>26){m.line=3;m.relief=false;continue}
   // A soldier on the opposite side of a wall must queue by walking
   // distance. Otherwise all the melee slots can be stuck in a building.
   m.priority=r+Math.max(0,steps-1.4*r)-(m.line===0?2.3:0)-(m.rank>=0?3.6:0)-(this.tell?.uid===m.uid?20:0)
   ready.push(m)
  }
  // A packed reserve can still be outside the 26-tile tactical radius.
  // When the advance runs short of files, release the closest reachable
  // ones by walking distance. They still march through the gate and join
  // the normal formations on approach. No new soldier, warp or free hit.
  if(ready.length<16&&this.army.length>=40&&this.flow){
   const rear=[]
   for(const m of this.army)if(m.line===3&&!m.dead){
    const steps=this.flow[cityKey(m.x,m.y)]
    if(steps<0)continue
    m.priority=steps
    rear.push(m)
   }
   rear.sort((a,b)=>a.priority-b.priority||a.uid-b.uid)
   for(let i=0;i<rear.length&&i<16-ready.length;i++)rear[i].relief=true
  }
  ready.sort((a,b)=>a.priority-b.priority||a.uid-b.uid)
  this.vanguard=ready.slice(0,28)
  let melee=2+Math.min(3,Math.floor(d.stars/2)),ranged=d.stars<5?1:2,next=3+Math.min(5,d.stars)
  const used=new Set()
  // Let the nearest files reach vacancies even when a narrow doorway is
  // occupied by another file. They still yield to people in front at contact.
  let relief=56
  for(const m of ready){
   m.relief=relief-->0
   const bow=m.role==='bow'||m.role==='engine'
   if(bow?ranged>0:melee>0){
    if(bow)ranged--;else melee--
    m.line=0
    // Engage at different angles instead of piling into the same pixel.
    let lane=Math.round(Math.atan2(m.y-h.y,m.x-h.x)*4/Math.PI)+4
    for(const offset of [0,1,-1,2,-2,3,-3,4]){
     const index=(lane+offset+8)%8
     if(!used.has(index)){lane=index;break}
    }
    if(!bow)used.add(lane%8)
    m.bearing=lane*Math.PI/4-Math.PI
   }else m.line=next-->0?1:2
  }
  this.nextRanks=g.clock+.25
 }
 // Reserve space at the start of the step, including troops whose turn is
 // later and columns waiting outside the camera. This is distinct from the
 // contact hash below. Separation after movement alone lets a long queue
 // force everyone at a doorway into the same position.
 indexMarch(){
  const first=this.marchHead??=new Int16Array(64*32)
  if(!this.marchNext||this.marchNext.length<this.army.length)this.marchNext=new Int16Array(Math.max(1000,this.army.length))
  const next=this.marchNext
  first.fill(-1)
  for(let i=0;i<this.army.length;i++){
   const a=this.army[i]
   if(a.dead||a.down>0||a.air>0)continue
   const k=Math.floor(a.x/3)+24+(Math.floor(a.y/3)+4)*64
   next[i]=first[k];first[k]=i
  }
 }
 static marchCells=[-65,-64,-63,-1,0,1,63,64,65]
 yieldLane(m,x,y){
  const first=this.marchHead,next=this.marchNext
  const key=Math.floor(m.x/3)+24+(Math.floor(m.y/3)+4)*64
  const space=m.line===1?1.36:1.48,limit=space*space
  for(const off of Roads.marchCells){
   for(let i=first[key+off];i>=0;i=next[i]){
    const b=this.army[i]
    if(b===m)continue
    const dx=m.x-b.x,dy=(m.y-b.y)*.78,d=dx*dx+dy*dy
    if(d>=limit)continue
    const ox=x-b.x,oy=(y-b.y)*.78
    // Existing tight groups, e.g. an old save, may always spread out.
    if(d+.000001>=ox*ox+oy*oy)continue
    m.x=x;m.y=y
    return
   }
  }
 }
 // A local spatial hash separates actual feet, including actors passing through
 // a gate. Resolve in world space; the painter never moves a hit box.
 separate(m){
  const {g}=this,h=g.hero
  if(m.dead||m.air>0||m.down>0)return
  const dx=m.x-h.x,dy=m.y-h.y,L=Math.hypot(dx,dy)
  const size=L<6?1.56:L<10?1.26:1
  let sx=0,sy=0
  const push=(x,y,min)=>{
   const q=x*x+y*y
   if(q>=min*min)return
   if(q<.00001){sx+=Math.cos(m.uid*2.4)*min;sy+=Math.sin(m.uid*2.4)*min}
   else{const k=min/Math.sqrt(q)-1;sx+=x*k;sy+=y*k}
  }
  if(L<2)push(dx,dy*.82,1.56)
  const key=Math.floor(m.x/2)+40+96*(Math.floor(m.y/2)+3),bins=this.spacing
  for(const offset of Roads.blocks9){
   const a=bins.get(key+offset)
   if(a)for(const other of a)if(m!==other)push(m.x-other.x,(m.y-other.y)*.78,size)
  }
  if((sx||sy)&&!m.vx&&!m.vy){
   const face=m.face
   g.move(m,sx,sy,Math.min(.32,Math.hypot(sx,sy)*.76));m.face=face
  }
  const k=Math.floor(m.x/2)+40+96*(Math.floor(m.y/2)+3)
  let a=bins.get(k)
  if(!a){a=this.spare.pop()||[];bins.set(k,a)}
  a.push(m)
  if(!m.friend)this.bins.set(cityKey(m.x,m.y),m)
 }
 static blocks9=[-97,-96,-95,-1,0,1,95,96,97]
 cue(m){
  const {g}=this
  this.tell={...posePoint(g.hero),uid:m.uid,name:m.name+'・'+Pursuit.moves[m.rank],left:1.15,r:2.4+m.rank%3*.45}
 }
 resolve(dt){
  const {g,d}=this,t=this.tell
  if(!t)return
  const m=this.army.find(v=>v.uid===t.uid&&!v.dead)
  if(!m){this.tell=null;return}
  t.left-=dt
  if(t.left>1e-7)return
  this.tell=null;this.nextTell=g.clock+1.35
  const inside=p=>p&&dist(p,t)<t.r
  if((inside(g.hero)||g.dodge&&inside(g.departure))&&g.perfect(m,g.clock)){
   for(const v of this.near(g.hero,4)){
    v.broken=g.clock+2;v.armour=0
    this.hit(v,27000*g.atk);this.knock(v,aimAngle(g.hero,v),12)
   }
   g.rage=100;g.cds[3]=0;d.counters++
   this.log('counter',{uid:m.uid});this.say('破陣 · 滿怒！撳無雙')
  }else if(inside(g.hero)){
   g.harm(13500+m.rank*1600,m)
   if(d.cuffs||d.rising)return
   // Distinct follow-throughs. The green parry cancels the entire move.
   switch(m.rank){
    case 0:g.move(g.hero,g.hero.x-m.x,g.hero.y-m.y,.7);break
    case 1:this.shoot(m,t,3900);break
    case 2:g.guard=0;this.fxAt(t,'crack',3);break
    case 3:for(const a of [-.24,0,.24])this.shoot(m,radialPoint(m,aimAngle(m,t)+a,5),1700);break
    case 4:g.move(m,t.x-m.x,t.y-m.y,1.8);break
    case 5:this.fxAt(t,'meteor',2.4);g.rest=Math.max(g.rest,2);break
    case 6:m.armour=5;m.broken=0;break
    case 7:g.rage=Math.max(0,g.rage-9);break
   }
  }
 }
 unit(m,dt,target){
  const {g,d}=this,h=g.hero
  m.cd-=dt;m.flash-=dt;m.attack-=dt;m.stopped-=dt
  if(m.poison>0){
   m.poison-=dt;m.dot-=dt
   if(m.dot<=0){m.dot+=.75;this.hit(m,4880*g.atk*g.factor(3));if(m.dead)return}
  }
  if(m.air>0){
   m.air-=dt;m.lift=.95*Math.sin(Math.max(0,m.air)*Math.PI/.44)
   if(m.air<=0){m.down=.45;m.lift=0;m.cracks=0}
  }else if(m.down>0)m.down-=dt
  if(m.vx||m.vy){this.pending.delete(m.uid);this.fly(m,dt);return}
  if(m.stopped>0||m.down>0||m.air>0||this.tell?.uid===m.uid){this.pending.delete(m.uid);return}
  const dx=target.x-m.x,dy=target.y-m.y,r=Math.sqrt(dx*dx+dy*dy)
  m.face=dx<0?-1:1
  const ranged=m.role==='bow'||m.role==='engine',leader=m.rank>=0
  const reach=ranged?5.45:2.1
  const waiting=m.line>0&&target===h
  const pending=this.pending.get(m.uid)
  if(pending){
   if(pending.at>g.clock)return
   this.pending.delete(m.uid)
   if(target!==h||!g.land.clear(m,h)||r>(ranged?7:2.65))return
   m.attack=.27;m.engaged=g.clock
   const damage=m.role==='nemesis'?5000+d.rival.rank*110+(m.weapon?6500:0):m.role==='emperor'?16500:m.role==='engine'?2800:leader?2450:390+55*d.stars
   if(ranged){
    this.shoot(m,pending,damage)
    if(m.role==='engine'&&d.stars>=5){this.shots.at(-1).blast=1.25;m.cd+=1.8}
    if(d.stars===7&&m.faction===2&&m.uid%4===0)this.shoot(m,radialPoint(pending,1.5,.75),damage*.55)
   }else if(dist(h,pending)<1.18)g.harm(damage*(m.role==='horse'?1.45:1),m)
   return
  }
  if(leader&&!waiting&&r<4&&!this.tell&&this.nextTell<=g.clock&&g.land.clear(m,h)){this.cue(m);return}
  const hold=m.line===1?4.2+(m.uid%5)*.38:7.35+(m.uid%8)*.49
  const clear=r<6.2&&g.land.clear(m,target)
  if(waiting&&r<hold-.5){
   if(r<6.7&&clear)g.move(m,-dx,-dy,dt*2.6)
   return
  }
  if(waiting&&r<=hold+.1)return
  if(r>reach||!clear||waiting){
   const dest=this.flow&&r>2&&this.toward(m,this.flow)
   const flanking=r>3.5&&r<8&&d.stars>=2&&!leader&&!ranged&&m.uid%4===0
   const flank=flanking?(m.uid%8?-1:1)*(m.role==='horse'?.68:.38):0
   const step=(m.speed||3)*dt*(m.role==='horse'&&r<4?1.35:1)
   if(!waiting&&m.line===0&&r<4.7&&!ranged&&clear){
    const a=m.bearing
    g.move(m,dx+Math.cos(a)*1.74,dy+Math.sin(a)*1.87,step)
   }else if(!dest||r<5.8&&clear)g.move(m,dx-dy*flank,dy+dx*flank,step)
   else g.move(m,dest.x-m.x,dest.y-m.y,step)
  }else if(m.cd<=0&&target===h&&g.clock>=this.nextWind&&this.pending.size<2&&!this.tell){
   const duration=ranged?.84:m.role==='horse'?.46:.58
   this.pending.set(m.uid,{...posePoint(h),uid:m.uid,ranged,at:g.clock+duration,duration})
   this.nextWind=g.clock+(d.stars>=4?.36:.54)
   m.cd=duration+(m.role==='horse'?1.1:1.45)+m.uid%9*.11
  }
 }
 flightPath(o){
  if(this.g.land.pass(o.x,o.y))return true
  for(const [e,L] of this.pendingTiles){
   const a=this.offset(e,L)
   if(a&&dist(e,o)<5&&L.pass(o.x-a.x,o.y-a.y))return true
  }
  return false
 }
 shoot(m,h,damage){
  const a=aimAngle(m,h)
  this.shots.push({...posePoint(m),dx:Math.cos(a)*9,dy:Math.sin(a)*9,damage,ttl:1.2,uid:m.uid})
 }
 capture(m){
  const {g,d}=this
  if(d.cuffs||d.rising)return
  if(m&&d.stars>=4&&!d.rise){
   d.rise=true;d.rising=.85;g.hp=0;return
  }
  if(m&&['rival','peer','nemesis'].includes(m.role)&&g.s.equipped.some(Boolean)){
   const id=m.peer??17,item=g.social.loseTo({id})
   if(item){d.rival.hates++;d.rival.nextHunt=d.seconds+20}
   if(item)g.social.log(m.name+' 奪去 '+itemLabel(item))
  }
  if(d.war)this.lose()
  if(this.front&&!this.city)this.endChallenge(this.front.region)
  d.cuffs=12;d.red=false;g.cancel();g.hp=Math.max(1,g.hp);d.why='被捕'
  this.star(0);this.fill()
  d.escort=true
  if(d.escort){this.approach(g.land);this.grade()}
  this.escortPath=null
  this.say('被捕 · 服刑 12 秒或按突掙脫')
  g.s.gold-=Math.min(500,g.s.gold)
 }
 tick(dt){
  const {g,d}=this,h=g.hero
  d.seconds+=dt
  if(d.chain&&((d.chainLeft-=dt)<=0||d.firstCrown&&(g.stun||g.auto||!this.enabled||g.contest||g.s.raid||g.expedition))){
   d.chain=d.chainLeft=0
  }
  if(!this.enabled)return
  if(this.parked.size||this.pendingTiles.size)this.remote(dt)
  this.crossroads()
  const area=this.place()
  if(area!==this.area){if(this.area)this.log('cross',{from:this.area,to:area});this.area=area}
  this.limitHealing()
  if(d.crowned&&d.city.front)this.advanceFronts(dt)
  if(!this.active&&!this.city&&!this.army.length&&!this.fx.length&&!d.crowned){
   if(!g.auto&&d.walked){this.citizens();this.grudge(dt)}
   return
  }
  if(this.buffer&&g.clock<=this.buffer&&!g.cds[0]){this.buffer=0;g.manualSkill(0)}
  for(let i=this.fx.length-1;i>=0;i--){
   const o=this.fx[i];o.age+=dt
   if(o.vx||o.vy)this.fly(o,dt)
   if(o.age>(o.kind==='scorch'?3:o.kind==='crack'?1.6:o.kind==='body'?.52:.42))this.fx.splice(i,1)
  }
  if(++this.step%20===0)for(const key in d.broken){
   const o=this.blocks.get(+key)
   if(o&&d.broken[key].until<=d.seconds&&dist(o,h)>2){
    o.life=o.max;o.dead=false;this.changes++;this.masonry++;delete d.broken[key];this.flow=null
   }
  }
  this.bins.clear()
  for(const a of this.spacing.values()){a.length=0;this.spare.push(a)}
  this.spacing.clear()
  for(const [id,o] of this.pending)if(o.at+.12<g.clock)this.pending.delete(id)
  if(!d.stars&&this.step%20===0)this.civilians=this.civilians.filter(m=>!m.temporary)
  this.citizens();this.grudge(dt);this.battle(dt);this.burst(dt);this.allyStep(dt)
  for(const v of this.civilians){
   if(v.role==='provinceGuard'){
    if(!v.dead&&d.red&&this.here(v)&&dist(h,v)<12)this.unit(v,dt,h)
    continue
   }
   if(v.dead)continue
   if(v.recall||v.sworn&&!v.hostile||v.role==='nemesis'&&(g.social.clan===2||g.social.data.team.includes(17)))continue
   if(v.hostile&&(d.stars||d.war)){
    if(v.battle&&!v.captain&&dist(h,v)>7)continue
    if(!d.war?.defend||dist(h,v)<3){
     this.unit(v,dt,h)
     if(dist(h,v)<8)this.separate(v)
    }
   }
   else if(d.stars&&d.red&&dist(v,h)<6&&g.land.clear(v,h)&&!v.subFor){
    if(!v.alarm){
     v.alarm=d.seconds+1.6;v.flee=true
     if(['guard','officer','camp'].includes(v.role)&&!d.crowned){v.hostile=true;v.flee=false;this.crime(3,'襲官')}
    }
    if(v.alarm>0&&d.seconds>=v.alarm){this.crime(2,'目擊報官');v.alarm=-1}
    if(v.flee&&dist(v,v.home)<5.4)g.move(v,v.x-h.x,v.y-h.y,dt*2.3)
   }else if(!d.stars){
    v.challenge=false;v.alarm=0;v.flee=false;v.hostile=false
    if(v.hunterAI)continue
    const far=dist(v,v.home)>2.8
    if(far)g.move(v,v.home.x-v.x,v.home.y-v.y,dt)
    else if(this.city&&v.errand&&dist(v,h)>2.6){
     const dx=v.errand.x-v.x,dy=v.errand.y-v.y,step=Math.hypot(dx,dy)
     if(step>.025)g.move(v,dx,dy,Math.min(dt*1.3,step))
    }
   }
  }
  this.finishCity()
  if(!d.stars){if(this.army.length)this.fill();return}
  d.starAge+=dt
  if(!this.roll.disbanded&&d.heat>=Pursuit.heat[d.stars+1]&&d.starAge>[0,4,5,5,9,6,7][d.stars])this.star(d.stars+1)
  const tracked=d.unseen>1?d.last:h,targetCell=cityKey(tracked.x,tracked.y)
  // Doors, walls, star transitions and crossings invalidate flow at source.
  if(!this.flow||this.step%6===0&&targetCell!==this.flowCell){
   this.flow=this.flood(tracked,this.flow||undefined);this.flowCell=targetCell
  }
  let seen=false,nearest=Infinity,close=0
  this.closestEnemy=null
  if(this.legacyRanks){
   // Keep the exact loaded snapshot until the first simulation step. Only
   // unstack troops sharing a tile in old infinite-reinforcement saves.
   const used=new Set(),overlap=[]
   for(const m of this.army){
    const k=cityKey(m.x,m.y)
    if(used.has(k)&&this.tell?.uid!==m.uid)overlap.push(m)
    used.add(k)
   }
   if(overlap.length)this.entryPoints(overlap.length).forEach((p,i)=>Object.assign(overlap[i],p))
   this.legacyRanks=false
  }
  if(!this.nextRanks||this.nextRanks<=g.clock)this.ranks()
  this.resolve(dt)
  if(this.army.length>=40)this.indexMarch()
  for(const m of this.army){
   if(m.dead)continue
   const dx=m.x-h.x,dy=m.y-h.y,r=Math.sqrt(dx*dx+dy*dy)
   if(r<nearest){nearest=r;this.closestEnemy=m}
   if(r<3)close++
   if(!seen&&r<(d.city.intel>d.seconds?3:7.8)&&g.land.clear(m,h))seen=true
   if(r>12&&this.step%4!==m.uid%4)continue
   const x=m.x,y=m.y
   const queue=m.line>0&&!m.relief&&this.army.length>=40&&!m.vx&&!m.vy&&!m.down&&!m.air
   this.unit(m,r>12?dt*4:dt,d.unseen>1?d.last:h)
   if(queue&&(m.x!==x||m.y!==y))this.yieldLane(m,x,y)
   m.walking=Math.abs(x-m.x)+Math.abs(y-m.y)>.025
   if(r<=13)this.separate(m)
   if(d.rising||d.cuffs){this.fill();return}
  }
  this.close=close
  if(seen){d.last=posePoint(h);d.unseen=0}
  else if(d.war&&!d.war.defend&&this.city&&d.red&&h.y<29)d.unseen=0
  else if((d.unseen+=dt)>8){
   d.why='甩開追兵';d.heat=Pursuit.heat[d.stars-1];if(d.stars===1&&d.war&&!d.war.defend){
    this.withdraw();d.war=null
    this.log('withdraw')
   }
   this.star(d.stars-1);d.unseen=2
  }
  for(let i=this.shots.length-1;i>=0;i--){
   const o=this.shots[i];o.x+=o.dx*dt;o.y+=o.dy*dt
   const hit=dist(o,h)<(o.blast||.48)
   if(hit){g.harm(o.damage,o);if(d.cuffs)return;if(o.blast)this.fxAt(o,'crack',o.blast)}
   if(hit||!this.flightPath(o)||(o.ttl-=dt)<=0)this.shots.splice(i,1)
  }
  this.fill()
  if(this.damage){this.summary={damage:this.damage,hits:this.struck,until:g.clock+.26};this.log('damage',{sum:this.damage,hits:this.struck});this.damage=this.struck=0}
 }
 escape(){
  const {g,d}=this
  if(!d.cuffs)return
  const prison=this.room()?.name==='大牢'
  if(prison){
   const door=this.block(this.jail.x,this.jail.y-2)
   if(door)this.smash(door,door.life)
  }
  d.cuffs=0;d.escort=false;d.red=true;d.rise=false
  this.crime(38,prison?'破獄':'掙脫押解');g.hp=Math.max(1,g.max*.32)
  g.cds[4]=0
  this.log('escape',{prison})
 }
 escort(dt){
  const {d,g}=this,h=g.hero
  if(!d.escort)return
  const interior=g.s.raid||g.expedition
  const goal=interior?this.exits[0]:this.jail
  const path=this.escortPath??=this.path(h,goal)
  let left=dt*Math.max(5,(path.length+(interior?105:0))/Math.max(.35,d.cuffs-2))
  while(path.length&&left>0){
   const p=path[0],length=dist(h,p)
   g.face=Math.sign(p.x-h.x)||g.face
   if(length>left){g.move(h,p.x-h.x,p.y-h.y,left);return}
   Object.assign(h,p);path.shift();left-=length
  }
  if(dist(h,goal)>=1){this.escortPath=null;return}
  if(interior){
   this.escortPath=null
   if(g.contest)g.contest.end('retired')
   else if(g.expedition)this.back()
   else this.cross(goal)
   this.approach(g.land);this.grade()
  }else if(d.escort!==2){
   d.escort=2;this.say('已押入大牢 · 突進破門越獄');this.log('prison')
  }
 }
 hold(dt){
  const {g,d}=this
  if(d.rising){
   d.rising=Math.max(0,d.rising-dt)
   if(!d.rising){g.hp=.8*g.max;g.rage=100;g.invul=3;g.cds[3]=0;this.say('再起！三秒無敵')}
   return true
  }
  if(d.cuffs){
   if(!d.escort){d.escort=true;this.grade();if(!g.s.raid&&!g.expedition)this.approach(g.land)}
   d.seconds+=dt;this.escort(dt)
   d.cuffs=Math.max(0,d.cuffs-dt)
   if(!d.cuffs){d.escort=false;g.hp=.6*g.max;this.say('刑滿釋放')}
   return true
  }
 }
 place(){
  const h=this.g.hero
  return !this.city?this.g.title:this.room()?.name||(h.x>-8?'赤沙城郊':h.y<26?'皇宮':h.y<37?'朱雀大街':h.x<-19&&h.y>=38&&h.y<=44?'醉月樓':'赤沙市集')
 }
}
