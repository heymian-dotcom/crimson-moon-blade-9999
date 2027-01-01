'use strict'
class BotBrain {
 static budget(g){return 1+.17*g.tier}
 static ratio(n){return clamp(n**.625,.55,1.8)/n}
 static foe(g,list,v,eligible=()=>true){return g.nearest(list,v,t=>!t.dead&&eligible(t))}
 static ransom(item,tier){return tier<2?500:Math.round(500+item.power*(12+tier))}
}
const GuildNames=['赤虎盟','蒼龍會','碧羽堂']
const GuildColors=['#ff9872','#85caff','#89efba']
const WarriorNames='孤城客 紅袖夜行 斬風 刀下留情 小魚仙 秋水 道玄 天涯過客 流星雨 金刀王 不醉無歸 青衣客 煙雨江南 風滿樓 我係大佬 雪無痕 逆水行舟 霜月 阿七 龍城老兵 飛雲 夜半打鐵 紫電 真武'.split(' ')
// 國戰援軍只存在於當場，不擴充存檔內的奪寶和復仇名冊。
const WarNames='鐵騎 寒鴉 滄溟 望川 明燈 拂雪 驚鴻 朱砂 銀鉤 影刃 逐日 乘風 青檀 赤霄 疾雷 南星 石敢當 藏鋒 長河'.split(' ')
const RingFoes=[0,4,8,13,16,20]
const RivalArts=['裂地衝鋒','十字天火','噬魂陣']
// 決鬥平衡表：對手氣血倍率、傷害倍率（戰士、法師、道士）、各職業標準氣血。
const DuelBalance={young:[.5,30],life:4.2,force:[1.8,1.8,2.16],health:[13750,10615,11550]}
// 攻城平衡表：三個數依次是奪城、血戰、霸業。以後調校只改這裏。
const SiegeBalance={foe:[1,2.52,1.78],guard:[2,3.5,3],harm:[2,3.5,3],first:[[3,0],[3,1],[0,6]],later:[[0,0],[1,0],[0,1]],extra:3}
const SiegeNames=['奪城','血戰','霸業']
const RivalLevels=['新秀','好手','精銳','高手','名將','霸主']
const RivalThreat=[1,1.05,1.15,1.24,1.37,1.54]
const GuildRanks=['門徒','精英','堂主','長老','副會長']
const guildTag=(s,i)=>i<0?'散人':i===3?s.company.custom:GuildNames[i]
function companyData(s){
 const data=s.company??={guild:-1,custom:'',team:[],marks:[0,0,0,0],pk:0,loss:0,loot:[],owner:-1,wins:0,renown:0,tax:0,roster:WarriorNames.map(()=>({kills:0,pk:0,score:0})),log:[],order:0}
 data.claims??={}
 data.spoils??={}
 return data
}
const badge=(s,i)=>i===3?'crest6':'crest'+i
const battleTime=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
// 野外八將、赤沙城先鋒共用。每人佔一個方向，圍攻中只有一招重擊在蓄力。
// 只讀已經行過的路，預警亮起後不追蹤。臨陣角色及計時器一律不入檔。
class Encirclement{
 constructor(F,members){
  this.F=F;this.g=F.g;this.members=members
  this.track=new HunterTrack(F.g.hero)
  this.open=0;this.next=1.5;this.turn=0;this.tell=null
  const g=this.g,base=BotBrain.budget(g),ratio=g.atk/base
  const health=Math.max(920000*g.scale,470000*base*clamp(ratio**.625,.55,1.8))*(F.war?1:2.35)
  members.forEach((v,i)=>{
   v.hunter={angle:Math.PI*2*i/members.length,leader:!i,plan:0}
   v.max=v.life=Math.round(health*(i?1:1.5))
   v.attack=1.1+i*.19;v.dead=v.stopped=v.poison=v.flash=0;v.path=[];v.destination=null
  })
 }
 // 合陣的減傷隨人數下降。成功反制重擊，可讓整隊短暫失去護甲。
 get multiplier(){
  if(this.open>0)return 1.85
  if(this.F.war)return 1
  return this.members.filter(v=>!v.dead).length>=4?.25:.72
 }
 approach(v,dt){
  const {g,F}=this,h=g.hero,m=v.hunter,L=g.land
  if((m.plan-=dt)<=0){
   m.plan=.45
   const center=this.track.forecast(h,.85)
   const flank=radialPoint(center,m.angle,v.job?3.25:1.54)
   m.goal=L.pass(flank.x,flank.y)&&L.clear(flank,h)?flank:h
  }
  const dest=m.goal
  F.walk(v,dest,dest===h?(v.job?3.2:1.52):.32,dt,v.job?3.85:4.4)
  if(!v.moving)v.face=h.x>=v.x?1:-1
 }
 wind(v){
  const {g}=this,p=posePoint(g.hero),a=posePoint(v),lanes=[]
  const rage=v.hunter.leader&&v.life<v.max*.5
  if(!v.job){
   let b=p
   for(let d=.25;d<=1.75;d+=.25){
    const q=radialPoint(p,aimAngle(a,p),d)
    if(!g.land.clear(a,q))break
    b=q
   }
   lanes.push({a,b,r:rage?1.32:1.03})
  }else if(v.job===1){
   for(const [x,y] of [[3.5,0],[0,3.5]])lanes.push({a:point(p.x-x,p.y-y),b:point(p.x+x,p.y+y),r:.72})
  }else lanes.push({a:p,b:p,r:2.12})
  const total=rage?1:1.24
  this.tell={v,name:(rage?'狂暴 · ':'')+RivalArts[v.job],job:v.job,lanes,total,left:total,rage}
  v.moving=false;g.emit('windup',this.tell)
 }
 strike(t){
  const {g}=this,v=t.v,h=g.hero
  const inside=p=>t.lanes.some(l=>pathDistance(p,l.a,l.b)<=l.r)
  const hit=inside(h)&&g.land.clear(v,h)
  if(!v.job)Object.assign(v,t.lanes[0].b)
  v.attack=1.35;v.path=[];v.hunter.plan=0
  g.emit('rivalArt',t)
  if(hit?g.perfect(v):g.slip(v,inside,g.clock)){
   this.open=2;this.next=2.3
   g.rage=100;g.cds[2]=0
   for(const m of this.members){
    if(m.dead||dist(m,h)>6||!g.land.clear(m,h))continue
    m.stopped=Math.max(m.stopped,1.15);m.attack=1.45
    g.hit(m,Math.round(m.max*.075),true)
   }
   g.emit('edge',{target:h,kind:'破陣 · 滿怒',strong:true})
  }else if(hit){
   const hp=g.hp
   g.harm(g.max*(t.rage?.44:v.hunter.leader?.36:.29),v)
   if(v.job===2&&g.hp<hp&&v.hunter)v.life=Math.min(v.max,v.life+v.max*.08)
  }else{
   v.stopped=Math.max(v.stopped,1.2);this.open=1.2
  }
 }
 tick(dt){
  const {g,members}=this,h=g.hero
  if(g.stun){this.tell=null;this.next=1.5;return}
  this.track.follow(h,dt,dist(members[0],h))
  this.open=Math.max(0,this.open-dt);this.next-=dt
  if(this.tell?.v.dead){this.tell=null;this.next=1}
  // 既定落招時刻不受硬直影響。
  if(this.tell&&(this.tell.left-=dt)<=1e-8){
   const t=this.tell;this.tell=null;this.next=1.35
   this.strike(t)
   if(g.stun||this.F.squad!==this)return
  }
  for(const v of members){
   if(v.dead)continue
   v.attack-=dt;v.attacking=Math.max(0,v.attacking-dt);v.flash=Math.max(0,v.flash-dt)
   if(v.stopped>0){
    if(!this.open)v.stopped=Math.min(v.stopped,.64)
    v.stopped=Math.max(0,v.stopped-dt);continue
   }
   if(v===this.tell?.v)continue
   this.approach(v,dt)
   // 最後一個格擋窗留給紅光重擊，不讓小招提早消耗反擊。
   if(v.attack>0||this.tell?.left<=GuardTime.shield||dist(v,h)>(v.job?4.35:2.05)||!g.land.clear(v,h))continue
   this.F.swing(v,h)
   v.attack+=.48
   g.harm(g.max*(v.hunter.leader?.048:v.job===2?.019:.029),v)
   if(g.stun||this.F.squad!==this)return
  }
  if(!this.tell&&this.next<=0){
   for(let i=0;i<members.length;i++){
    const v=members[this.turn++%members.length]
    if(v.dead||v.stopped>0||dist(v,h)>5.7||!g.land.clear(v,h))continue
    this.wind(v);break
   }
  }
 }
}
class Fellowship{
 constructor(g){
 this.g=g;this.s=g.s;this.data=companyData(g.s);this.list=[];this.war=null;this.duel=null;this.thinkBoss=0
 this.field()
 // The offline worker never constructs a PvP encounter.
 this.street=typeof StreetBattle==='undefined'?null:new StreetBattle(this)
 }
 get clan(){return this.data.guild}
 get squad(){return this.war?.squad||this.street?.battle?.squad}
 get rank(){return Math.min(4,Math.floor((this.data.marks[this.clan]||0)/100))}
 get bonus(){return this.clan<0?1:1.05+this.rank*.035}
 log(text,notify=true){
 let a=this.data.log;a.unshift(text);if(a.length>35)a.pop()
 if(notify)this.g.emit('news',text)
 }
 member(i,p,random=rnd){
 const g=this.g,job=Math.floor(i/3)%3,lv=Math.max(1,g.s.level+i%11-4),guild=i%3
 const hp=Math.round(g.atk*(140000+11500*(i%6)))
 return {...p,origin:point(p.x,p.y),player:true,uid:500+i,id:i,name:WarriorNames[i],job,lv,guild,
 icon:job*3+(i%3+Math.floor(i/9))%3,elite:3,face:i%2?1:-1,life:hp,max:hp,dead:0,flash:0,stopped:0,attacking:0,
 path:[],goal:null,think:0,attack:random(),cast:2+random()*4,moving:false,side:0,patrol:0,healing:0}
 }
 field(){
 const g=this.g,L=g.land,D=this.data
 let spots=[[1,2.1],[-2.8,2.9],[1.7,-2.4],[4.2,3.4],[-1,-4.5],[5,-2]]
 this.list=[]
 for(let i=0;i<24;i++){
 let pos=spots[i]?L.closest(point(g.home.x+spots[i][0],g.home.y+spots[i][1])):g.randPoint(7)
 let v=this.member(i,pos)
 if(D.guild===3&&i%4===1)v.guild=3
 this.list.push(v)
 }
 this.sync()
 }
 sync(){
 const g=this.g
 for(let v of this.list){
 let index=this.data.team.indexOf(v.id)
 if(index>=0&&v.side!==1){
 let boss=g.wild
 if(boss?.shares?.[v.id]){
 boss.ours=(boss.ours||0)+boss.shares[v.id]
 delete boss.shares[v.id]
 }
 const p=g.land.closest(point(g.hero.x+(index%2?1:-1)*1.55,g.hero.y+1+Math.floor(index/2)))
 Object.assign(v,p,{dead:0,life:v.max,path:[],goal:null})
 }
 v.side=index<0?0:1
 }
 }
 join(i){
 if(this.street?.battle||this.war||this.duel||this.g.contest)return
 this.data.guild=i
 for(let v of this.list)v.guild=i===3&&v.id%4===1?3:v.id%3
 this.log(i<0?'已離開行會':'加入 '+guildTag(this.s,i))
 }
 invite(i){
 const team=this.data.team
 if(this.street?.battle||this.duel||this.war||this.g.contest||!this.list[i])return
 if(team.includes(i))team.splice(team.indexOf(i),1)
 else if(team.length<4)team.push(i)
 this.sync()
 }
 fill(){
 let ids=[...this.list].filter(v=>!v.dead&&!v.side)
 ids.sort((a,b)=>Number(b.guild===this.clan)-Number(a.guild===this.clan)||b.lv-a.lv)
 for(let i=0;i<4;i++){
 if(this.data.team.length>=4)break
 let want=[0,1,2,0][i]
 let v=ids.find(v=>v.job===want&&!v.side)||ids.find(v=>!v.side)
 if(v)this.invite(v.id)
 }
 }
 eligible(v){return v&&!this.street?.battle&&!this.g.contest&&!this.g.s.raid&&!v.side&&!this.war&&!this.duel&&!v.dead&&v.guild!==this.clan&&!this.g.stun&&!this.g.wait}
 parcel(id){return this.data.spoils[this.s.job+':'+id]}
 recoverParcel(v){
  const key=this.s.job+':'+v.id,parcel=this.data.spoils[key]
  if(!parcel)return []
  delete this.data.spoils[key]
  for(const g of parcel.items)this.g.collect({g,pk:true,gold:0,xp:0,jade:0})
  this.log('從 '+v.name+' 手上奪回 '+parcel.boss+' 嘅 '+parcel.items.length+' 件裝備')
  return parcel.items
 }
 recoverClaim(v,slot){
  const claim=this.data.claims[v.id],g=this.g
  if(!claim)return []
  const prizes=[]
  delete this.data.claims[v.id]
  for(let i=0;i<2;i++){
   const rank=claim.tier+4+i
   const extra={job:this.s.job,set:claim.set,grade:5,slot:(slot+1+(claim.slot+i)%5)%6,rank,mod:(i+v.id)%6,power:Math.round((rank*8+30)*1.48)}
   const token={x:v.x+(i?1:-1)*.73,y:v.y+.35,age:0,g:extra,gold:0,xp:0,jade:0,pk:true,name:itemLabel(extra)}
   prizes.push(extra);g.collect(token);token.claimed=true;g.pickups.push(token)
  }
  return prizes
 }
 // Open PK and formal duels share the same recoverable equipment ledger.
 loseTo(v){
  const a=this.s.equipped.filter(Boolean)
  if(!a.length)return null
  const gear=choose(a),index=itemId(gear)
  this.s.equipped[gear.slot]=null
  const copy=this.s.library[index]
  if(sameEquipment(copy,gear))delete this.s.library[index]
  this.data.loot.push({job:this.s.job,id:v.id,gear,fee:this.data.firstLoss?BotBrain.ransom(gear,this.g.tier):500})
  this.data.firstLoss=true
  this.g.rerate()
  return gear
 }
 // Six manual fights. The field, roster, and pending rewards are independent
 // of the combatants in the ring. A page reload always resumes on the field.
 ringReady(){
  let g=this.g
  return !(this.street?.battle||this.war||this.duel||g.contest||g.expedition||g.stun||g.wait)
 }
 ringStart(next=false){
  const g=this.g
  if(!this.ringReady()||next&&!this.purse)return false
  this.street?.clear()
  const round=next?this.purse.round+1:1
  if(round>RingFoes.length)return false
  const hp=next?Math.min(1,this.purse.hp+.28):1
  this.purse=null
  for(const item of g.pickups)g.collect(item)
  g.pickups=[];g.cancel()
  const home={}
  for(const key of ['land','hero','home','title','mobs','nodes','braziers','escort','beast','roamer','wild','leader','hp','healCd','rage','cds','invul','guard','walls','zones','rest','petCd'])home[key]=g[key]
  const L=new Terrain(853+round,g.r,6,true,0),cx=L.w>>1,cy=L.h>>1
  L.grid.fill(1);L.free=[];L.props=[];L.roads=[];L.ring=point(cx,cy)
  for(let x=-7;x<=7;x++)for(let y=-6;y<=6;y++){
   if(Math.abs(x)+Math.abs(y)>11)continue
   L.grid[cx+x+(cy+y)*L.w]=0;L.free.push(point(cx+x,cy+y))
  }
  for(const k of [-1,1]){
   for(const j of [-1,1])L.props.push({x:cx+k*6,y:cy+j*6,kind:'fort5',w:3.7})
   for(let y=-4;y<=4;y+=2)L.props.push({x:cx+8*k,y:cy+y,kind:'fort1',w:2.8})
  }
  L.start=point(cx-1,cy+1.4);L.gate=point(cx+1.65,cy-1.5)
  const v=this.member(RingFoes[round-1],L.gate)
  const roster=this.list;this.list=[v]
  this.duel={round,roster,home,v,seconds:45,mobs:g.mobs,returnPos:{seed:g.land.seed,x:g.hero.x,y:g.hero.y}}
  g.land=L;g.home=L.start;g.hero={...L.start};g.title='連斬擂台 · 第 '+round+' 戰'
  g.nodes=[];g.braziers=[];g.escort=g.leader=g.wild=g.roamer=null
  g.mobs=[v];g.cds=[0,0,0,0,0];g.rage=50;g.guard=0;g.invul=.3;g.rest=60
  g.hp=Math.ceil(g.max*hp);g.healCd=60;g.zones=[];g.target=v;g.combo=0
  g.resetClass();g.resetEdge()
  v.side=-1;v.attack=1;v.cast=1.45;v.force=.8+round*.115
  v.life=v.max=Math.round(BotBrain.budget(g)*(162000+round*39000))
  g.emit('enter')
  return true
 }
 ringFinish(won,timeout){
  const g=this.g,u=this.duel,D=this.data,round=u.round,hp=g.hp/g.max
  this.list=u.roster;this.duel=null
  g.cancel();g.resetEdge();g.target=null;g.stun=0;g.combo=0
  Object.assign(g,u.home)
  const record=D.ring??={wins:0,best:0}
  if(won){
   record.wins++;record.best=Math.max(record.best,round)
   this.purse={round,hp}
  }
  const prize=won&&round===RingFoes.length?this.bankRing():null
  g.emit('enter')
  g.emit('ringResult',{round,won,hp,timeout,prize,name:u.v.name})
 }
 bankRing(){
  if(!this.purse||this.duel)return null
  const {round}=this.purse,g=this.g,prizes=[]
  this.purse=null
  const gold=round*round*300,jade=round*7
  for(let i=0;i<Math.ceil(round/2);i++){
   const rank=g.tier+round+2,grade=round>=3?5:4
   const gear={job:g.s.job,set:g.region,grade,slot:(round+i*2)%6,rank,mod:rand(6),power:Math.round((rank*8+30)*(1.18+.06*round))}
   g.collect({g:gear,gold:i?0:gold,jade:i?0:jade,xp:0,pk:true})
   prizes.push(gear)
  }
  if(this.clan>=0)this.data.marks[this.clan]+=round*3
  this.log('擂台連勝 '+round+' 場 · 收下 '+prizes.length+' 件戰利品')
  return {prizes,gold,jade}
 }
 startPK(v){
 if(this.g.roads?.active)return false
 if(!this.eligible(v))return false
 this.street?.clear()
 const g=this.g
 g.cancel();g.walls=[];g.zones=[];g.guard=0
 this.duel={v,seconds:90,mobs:g.mobs}
 const challenge=v.id%6
 const factor=BotBrain.budget(g)
 // 新手期：Lv.1 時對手氣血及傷害約一半，逐級升到 Lv.30 十足。
 const young=Math.min(1,DuelBalance.young[0]+(1-DuelBalance.young[0])*g.s.level/DuelBalance.young[1])
 v.max=v.life=Math.round(factor*(195000+46500*challenge)*DuelBalance.life*young)
 // duelAI 的傷害是「玩家最大血量的百分比」。除以血量對本區標準的比例，裝備好壞才會影響承受力。
 v.force=young*RivalThreat[challenge]*DuelBalance.force[g.s.job]/clamp((g.max/(DuelBalance.health[g.s.job]*factor))**.625,.55,1.8)
 Object.assign(v,{side:-1,flash:0,attack:.6,cast:2,stopped:0,path:[],goal:null,poison:0,dead:0,origin:point(v.x,v.y)})
 if(dist(v,g.hero)>5.5){
  const spot=g.land.free.find(p=>dist(p,g.hero)>3&&dist(p,g.hero)<4.2&&g.land.clear(g.hero,p))
  if(spot)Object.assign(v,spot)
 }
 g.mobs=[v];g.target=v;g.resetEdge();g.invul=0;g.combo=0
 g.hp=g.max;g.healCd=0;g.cds.fill(0)
 this.log('挑戰 '+v.name+' · 每日首勝獲神裝')
 return true
 }
 // 每名對手每日計一次獎勵；全日首勝一件神裝，其餘只有金幣。欄位可選，舊存檔照讀。
 duelReward(v){
 const D=this.data,day=huntDay(Date.now())
 if(D.duels?.day!==day)D.duels={day,foes:[],gear:0}
 const fresh=!D.duels.foes.includes(v.id),gear=fresh&&!D.duels.gear
 if(fresh)D.duels.foes.push(v.id)
 if(gear)D.duels.gear=1
 return {fresh,gear}
 }
 finishPK(won,timeout=false){
 if(!this.duel)return
 if(this.duel.round)return this.ringFinish(won,timeout)
 this.g.resetEdge()
 const v=this.duel.v,g=this.g,D=this.data
 if(this.duel.oldName){this.duel.v.name=this.duel.oldName;delete this.duel.v.echoStyle}
 g.mobs=this.duel.mobs;this.duel=null;g.cancel();g.target=null;g.walls=[];g.zones=[]
 v.side=0;v.goal=null;v.path=[];v.poison=0;v.life=v.max;v.dead=won?16:0
 let note='時間到，和局，雙方保留裝備。',prizes=[]
 if(!timeout&&won){
 const reward=this.duelReward(v),slot=v.id%6
 D.pk++;if(reward.fresh&&this.clan>=0)D.marks[this.clan]+=10
 g.emit('peerDown',v)
 if(reward.gear){
 const rank=g.tier+4+(v.id%3)
 let item={job:this.s.job,set:g.region,grade:4,slot,rank,mod:v.id%6,power:Math.round((rank*8+30)*1.36)}
 const packet={x:v.x,y:v.y,age:0,g:item,gold:800,xp:100,jade:10,pk:true,name:itemLabel(item)}
 prizes.push(item);g.collect(packet);packet.claimed=true;g.pickups.push(packet)
 note='今日首勝！擊敗 '+v.name+'，爆出 '+Qual[item.grade]+'・'+itemLabel(item)
 }else if(reward.fresh){this.s.gold+=800;note='擊敗 '+v.name+' · 金幣 800'}
 else note='擊敗 '+v.name+' · 今日已領過這位對手的獎勵'
 const claims=this.recoverClaim(v,slot)
 if(claims.length){prizes.push(...claims);note+='，奪回兩件至尊裝備'}
 const parcel=this.recoverParcel(v)
 if(parcel.length){prizes.push(...parcel);note+='，奪回 '+parcel.length+' 件野外戰利品'}
 const stolen=D.loot.findIndex(l=>l.id===v.id&&l.job===this.s.job)
 if(stolen>=0){this.reclaim(stolen,true);note+='，追回失裝'}
 }else if(!timeout){
 D.loss++;D.roster[v.id].pk++
 const gear=this.loseTo(v)
 if(gear){
 prizes.push(gear)
 g.pickups.push({x:g.hero.x,y:g.hero.y,age:0,g:gear,claimed:true,taken:true,name:itemLabel(gear)})
 note=v.name+' 奪走 '+itemLabel(gear)+'，復仇或贖回可取回'
 }else note='敗畀 '+v.name+'，身上冇穿戴裝備，無損失'
 }
 this.log(note);g.emit('pkResult',{won,timeout,note,prizes})
 }
 reclaim(index,free=false){
 let v=this.data.loot[index],s=this.s
 if(!v||v.job!==s.job||!free&&s.gold<(v.fee||500))return
 if(!free)s.gold-=v.fee||500
 this.data.loot.splice(index,1)
 let m=v.gear,i=itemId(m)
 const previous=s.library[i]
 if(!previous||previous.power<m.power)s.library[i]=m
 if(!s.equipped[m.slot])s.equipped[m.slot]=m
 else s.bag.unshift(m)
 letGo(s,previous)
 this.g.rerate();this.log('取回 '+itemLabel(m))
 }
 walk(v,p,range,dt,speed){
 const g=this.g,L=g.land,d=dist(v,p)
 if(d<=range&&L.clear(v,p)){v.moving=false;return true}
 let step=dt*speed
 if(d<6&&L.clear(v,p)){
 v.moving=g.move(v,p.x-v.x,p.y-v.y,step)
 }else{
 if(!v.path.length||v.destination!==p||v.seek<=0){
 v.destination=p;v.path=L.path(v,p);v.seek=1.35
 }
 v.seek-=dt;v.moving=g.followPath(v,v.path,step)
 }
 return false
 }
 rivalHit(v,m,damage){
 const g=this.g
 if(m.dead||m.player||m.structure)return
 if(v.side===1||m.wild&&v.guild===this.clan&&dist(g.hero,m)<8){
 g.hit(m,damage,false,false,true)
 return
 }
 if(m.boss){
 m.shares??={}
 m.shares[v.id]=(m.shares[v.id]||0)+Math.min(m.life,damage)
 }
 m.life-=damage;m.flash=.1
 if(m.life>0)return
 if(m.boss){
 if(m.id===3&&!m.wild&&!m.reborn){m.reborn=true;m.life=m.max*.32;return}
 let best=this.claim(m)
 if(best===-1){m.life=1;g.hit(m,1,false,false,true);return}
 v=this.list[best]
 }
 this.rivalWin(v,m)
 }
 rivalWin(v,m){
 const g=this.g
 if(m.wild){
 if(g.hunting){g.hunting=false;g.cancel()}
 if(v.guild!==this.clan&&(m.ours>0||dist(g.hero,m)<8)){
 this.data.claims[v.id]={boss:m.name,tier:g.tier,set:g.region,slot:rand(6)}
 g.emit('message',v.name+' 奪走首領掉落 · 去行會追討')
 }
 }
 this.data.roster[v.id].kills++
 this.data.roster[v.id].score+=m.boss?100:1
 m.life=0;m.dead=m.boss?28:9+rnd()*6
 if(g.target===m)g.target=null
 if(m.boss||m.ours>0||dist(g.hero,m)<4)this.log(v.name+' 搶走 '+m.name+(m.boss?' 嘅神裝！':''))
 if(dist(g.hero,m)<9)g.emit('snatch',{v,m})
 g.emit('rivalDown',m)
 }
 claim(m){
 let score=m.ours||0,id=-1
 for(let k in m.shares)if(m.shares[k]>score){score=m.shares[k];id=Number(k)}
 return id
 }
 record(m,d){
 if(m.player||m.structure)return
 m.ours=(m.ours||0)+Math.min(d,m.life)
 }
 fieldAI(v,dt){
 let g=this.g,h=g.hero,d=dist(v,h),team=v.side===1
 if(g.s.raid&&!team)return
 if(!team&&d>13&&!v.raidHunter&&v.id%4!==0&&v.id!==17){
 if(v.patrol<=0){
 v.patrol=7+rnd()*4;v.goal=g.randPoint(5)
 }
 if(v.goal&&v.goal.life===undefined)this.walk(v,v.goal,.8,dt,1.4)
 return
 }
 // The party follows the same terrain as the hero. Catch up behind a
 // flank if separated. Only recover an invalid position, not a long path.
 if(team&&d>10&&!g.land.pass(v.x,v.y)){
  Object.assign(v,g.land.closest(v));v.path=[];v.goal=null
 }
 if(team&&g.roads?.d.red&&!g.auto&&g.roads.active){
  this.escort(v,dt,d);return
 }
 if(v.think<=0||v.goal?.dead||v.goal?.remove){
 v.think=.85+rnd()*.6
 if(team){
 let target=g.target
 let leader=target&&!target.dead&&!target.player&&!target.world&&dist(target,h)<7?target:null
 v.goal=leader||BotBrain.foe(g,g.mobs,h,m=>!m.dead&&!m.player&&dist(m,h)<(this.data.order===1?2:4.5)&&(!m.wild||m.alert>0))
 }else{
 let wild=g.wild
 if(wild&&!wild.dead&&((v.id===8||v.id===17)&&this.thinkBoss>28||wild.alert>0&&v.id%5===0)){
 v.raidHunter=true;v.goal=wild
 }else{
 v.raidHunter=false
 let next=BotBrain.foe(g,g.mobs,v,m=>!m.dead&&!m.quest&&!m.player&&!m.elite&&dist(m,v)<6.5&&dist(m,g.home)>3.8)
 if(next)v.goal=next
 else if(!v.goal||v.goal.life!==undefined||dist(v,v.goal)<1)v.goal=g.randPoint(6)
 }
 }
 }
 let enemy=v.goal
 if(team&&(!enemy||enemy.dead||d>6.5)){
 this.followCaptain(v,dt,d)
 return
 }
 if(!enemy||enemy.dead)return
 if(!enemy.life){this.walk(v,enemy,.4,dt,1.95);return}
 if(!this.walk(v,enemy,v.job===0?1.38:3.2,dt,team?4.5:2.25))return
 if(v.attack<=0){
 this.swing(v,enemy)
 const damage=Math.round((team?g.atk*4150*this.bonus:g.scale*7400)*(v.job===0?1.22:1))
 this.rivalHit(v,enemy,damage)
 }
 if(team&&v.job===2&&v.cast<=0&&g.hp<g.max*.8){g.hp=Math.min(g.max,g.hp+g.max*.12);v.cast=9;g.emit('heal')}
 }
 followCaptain(v,dt,d){
  const g=this.g,h=g.hero,slot=this.data.team.indexOf(v.id)
  v.support=false
  // A pair to either side and a second pair staggered behind. The empty
  // lane in the middle is always available for a dodge or a charge.
  const side=slot%2?1:-1,back=slot>1,guard=this.data.order===1
  const dx=side*(back?1.55:guard?1.99:2.37),dy=back?2.66:-.72
  const x=h.x+dx,y=h.y+dy
  let end=v.rallyAt
  if(!end||Math.abs(x-end.x)+Math.abs(y-end.y)>.68||!g.land.pass(end.x,end.y))
   end=v.rallyAt=g.land.pass(x,y)?point(x,y):g.land.closest(point(x,y))
  const gap=dist(v,end)
  if(gap>.66){
   const speed=Math.min(9,Math.max(2.2,Math.min(4.9,gap*3),d>5?d*.9:0))
   this.walk(v,end,.55,dt,speed)
  }else{v.moving=false;v.face=g.face}
 }
 escort(v,dt,d){
  const g=this.g,r=g.roads,h=g.hero
  // An open stance never gives companions permission to start a fight
  // with a bystander. They support attacks against the active troops.
  if(d>6.5||g.stun||!r.d.stars&&!r.siege){this.followCaptain(v,dt,d);return}
  const mark=r.mark,range=this.data.order===1?3.7:5.8
  const valid=m=>m&&m.hostile&&!m.dead&&!m.friend&&!m.structure&&!m.challenge&&dist(m,h)<range
  let target=valid(mark)&&!mark.home?mark:null
  if(!target)target=g.nearest(r.vanguard||[],v,valid)
  if(!target){v.support=false;this.followCaptain(v,dt,d);return}
  v.support=true
  const reach=v.job===0?1.65:3.65
  if(d<1.25||dist(v,target)<reach*.42){
   const slot=this.data.team.indexOf(v.id),side=slot%2?1:-1
   const x=target.x+side*reach*.72,y=target.y+(slot>1?.38:-.38)*reach
   if(g.land.pass(x,y)&&g.land.clear(v,{x,y})){
    const gap=Math.hypot(x-v.x,y-v.y)
    if(gap>.32)v.moving=g.move(v,x-v.x,y-v.y,Math.min(gap,dt*3.6))
   }
  }
  if(!this.walk(v,target,reach,dt,4.35))return
  v.face=target.x>=v.x?1:-1
  if(v.attack<=0){
   this.swing(v,target)
   r.hit(target,Math.round(g.atk*(v.job?2600:3550)*this.bonus),true)
  }
  if(v.job===2&&v.cast<=0&&g.hp<g.max*.65){
   v.cast=9;g.hp=Math.min(g.max,g.hp+.08*g.max);g.emit('heal')
  }
 }
 // A cross-strike is an assist on a resolved sweep. It never applies a
 // second hit or grants the team a second drop. The positions have to form
 // an actual triangle and both companions must see the same enemy.
 flanks(target){
  const g=this.g,h=g.hero,r=g.roads,d=r.d
  if(g.auto||!d.red||!d.stars||d.flankReady>d.seconds||this.data.team.length<2||
     !target.hostile||target.dead||target.friend||target.structure||target.home&&!target.battle||!r.here(target))return
  const x=target.x-h.x,y=target.y-h.y,length=Math.hypot(x,y)
  if(length<.4)return
  let left,right,bestL=0,bestR=0
  for(const id of this.data.team){
   const a=this.list[id]
   if(!a||a.side!==1||a.dead||a.life<=0||a.stopped>0||dist(a,h)>6||dist(a,target)>5.8||!g.land.clear(a,target))continue
   const side=((a.y-h.y)*x-(a.x-h.x)*y)/length
   if(side>.54&&side>bestL){left=a;bestL=side}
   if(side<-.54&&-side>bestR){right=a;bestR=-side}
  }
  if(!left||!right)return
  for(const a of [left,right]){
   a.face=target.x<a.x?-1:1;a.attacking=.34;a.attack=Math.max(.56,a.attack);a.support=true
  }
  d.flankReady=d.seconds+2.4
  r.log('pincer',{uid:target.uid,left:left.id,right:right.id})
  return {points:[posePoint(left),posePoint(right),posePoint(target)],uid:target.uid}
 }
 swing(v,target){
 v.attack=.99+rnd()*.43;v.attacking=.34;v.face=target.x>=v.x?1:-1
 if(dist(v,this.g.hero)<12)this.g.emit('peerSwing',{v,target})
 }
 duelAI(v,dt){
  const g=this.g,u=this.duel,h=g.hero,rage=v.life<v.max*.4
  const t=u.tell
  if(t){
   if((t.left-=dt)>0)return
   u.tell=null;v.cast=rage?3.05:4.15
   const hit=t.lanes.some(p=>pathDistance(h,p.a,p.b)<=p.r)
   if(!v.job)Object.assign(v,t.lanes[0].b)
   this.swing(v,h)
   g.emit('rivalArt',t)
   const before=g.hp
   if(hit)g.harm(g.max*(rage?.39:.32)*v.force,v)
   if(this.duel!==u)return
   if(v.job===2&&g.hp<before)v.life=Math.min(v.max,v.life+v.max*.085)
   if(!hit||g.hp>=before||g.guard>0){u.open=1.28;v.attack=1.45;g.emit('news','避開殺招 · 追擊！')}
   return
  }
  if(u.open>0){u.open-=dt;return}
  if(v.cast<=0&&dist(v,h)<5.6&&g.land.clear(v,h)){
   // All impact checks use these frozen endpoints, including the displayed width.
   const a=point(v.x,v.y),p=point(h.x,h.y),lanes=[]
   if(!v.job){
    let b=p
    const angle=Math.atan2(p.y-a.y,p.x-a.x)
    for(let i=.2;i<2;i+=.2){
     const q=point(p.x+i*Math.cos(angle),p.y+i*Math.sin(angle))
     if(!g.land.pass(q.x,q.y)||!g.land.clear(a,q))break
     b=q
    }
    lanes.push({a,b,r:1.04})
   }else if(v.job===1){
    for(const [x,y] of [[3.3,0],[0,3.3]])lanes.push({a:point(p.x-x,p.y-y),b:point(p.x+x,p.y+y),r:.74})
   }else lanes.push({a:p,b:p,r:2.25})
   const total=(rage?.92:1.23)+(v.job===2?.15:0)
   u.tell={name:RivalArts[v.job],left:total,total,lanes,job:v.job}
   v.face=h.x>=v.x?1:-1;v.moving=false
   g.emit('windup',u.tell)
   return
  }
  if(v.job&&dist(v,h)<2+(v.echoStyle?.[4]||0)*.02&&v.attack>.4){
   g.move(v,v.x-h.x,v.y-h.y,dt*2.55);return
  }
  if(!this.walk(v,h,v.job?3.55+(v.echoStyle?.[1]||0)*.012:1.92,dt,rage?4.1:3.5))return
  if(v.attack<=0){
   this.swing(v,h)
   g.harm(g.max*(rage?.137:.102)*v.force,v)
  }
 }
 tick(dt){
 const g=this.g
 if(this.duel&&(this.duel.seconds-=dt)<=0)return this.finishPK(false,true)
 if(this.war)return this.battle(dt)
 if(this.street?.red)this.street.tick(dt)
 else if(!this.duel&&!g.contest)this.street?.patrolStep(dt)
 this.thinkBoss+=dt
 if(!this.duel)this.spread(dt)
 for(let v of this.list){
 if(!v.side&&g.s.raid&&!v.invader)continue
 if(v.dead){if(!v.street)v.dead=Math.max(0,v.dead-dt);continue}
 v.attack-=dt;v.think-=dt;v.patrol-=dt;v.cast-=dt
 v.attacking=Math.max(0,v.attacking-dt);v.flash=Math.max(0,v.flash-dt)
 if(v.stopped>0&&!this.duel?.tell){v.stopped-=dt;continue}
 if(v.street)this.street.act(v,dt)
 else if(g.contest&&(v.invader||v.side===1))g.contest.act(v,dt)
 else if(v.outpost&&!v.side&&!this.duel)outpostStep(g,v,dt)
 else if(v.side===-1)this.duelAI(v,dt)
 else if(!this.duel){
 if(!v.side&&dist(v,g.hero)>13){
 v.slept=(v.slept||0)+dt
 if(v.slept>=.32){this.fieldAI(v,v.slept);v.slept=0}
 }else this.fieldAI(v,dt)
 }
 }
 }
 spread(dt){
 const {g,war}=this
 this.delay=(this.delay||0)-dt
 if(this.delay>0)return
 this.delay=.071
 const near=this.list.filter(v=>!v.dead&&(war||(!g.s.raid||v.side||v.invader)&&Math.abs(v.x-g.hero.x)<10&&Math.abs(v.y-g.hero.y)<14))
 let step=.26
 for(let i=0;i<near.length;i++){
 let v=near[i]
 for(let j=-1;j<i;j++){
 let q=j<0?g.hero:near[j],dx=v.x-q.x,dy=v.y-q.y
 if(Math.abs(dx)>1.5||Math.abs(dy)>1.6)continue
 let min=j<0?1.42:v.side===q.side?1.12:1.02
 let d=Math.hypot(dx,dy*.86)
 if(d<min){
 if(d<.01){dx=Math.cos(i*3.4);dy=Math.sin(i*3.4)}
 let amount=Math.min(step,(min-d)*(j<0?.76:.49))
 let a=v.face,b=q.face
 g.move(v,dx,dy,amount);v.face=a
 if(j>=0){g.move(q,-dx,-dy,amount);q.face=b}
 }
 }
 }
 }
 // 介面用同一個函數顯示「未能攻城」的原因。
 get siegeLock(){
 const s=this.s
 return this.clan<0?'先加入行會':s.level<40?'攻城要 Lv.40':s.journey&&s.journey.chapter<1?'先親手突破第一章':''
 }
 siegeLoot(difficulty,limited=false,claim=false){
 const day=huntDay(Date.now()),D=this.data
 const log=D.sieges?.day===day?D.sieges:{day,first:[0,0,0],later:0}
 const first=!log.first[difficulty]
 const items=first?SiegeBalance.first[difficulty]:log.later<SiegeBalance.extra?SiegeBalance.later[difficulty]:[0,0]
 if(claim){
  D.sieges=log
  if(first)log.first[difficulty]=1
  else log.later++
 }
 return limited?items.map(n=>Math.floor(n*.6)):items
 }
 get massDefault(){return this.s.level>=180}
 siege(difficulty=0,defend=false,large=this.massDefault){
 if(this.g.roads?.active)return false
 if(this.g.contest||this.siegeLock)return false
 const g=this.g,s=this.s,D=this.data
 if(this.street?.battle||this.clan<0||this.duel||this.war||g.stun||g.wait||defend&&D.owner!==this.clan)return false
 this.street?.clear()
 difficulty=clamp(difficulty,0,2)
 for(let o of g.pickups)g.collect(o)
 g.cancel()
 const L=new Terrain(613,g.r,6,true,0)
 L.grid.fill(0);L.free=[];L.props=[]
 const block=(x,y)=>{L.grid[x+y*L.w]=1}
 const decor=(x,y,f,w)=>L.props.push({x,y,kind:'fort'+f,w})
 const c=Math.floor(L.w/2)
 for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){
 if(x<5||x>L.w-6||y<=1||y>=L.h-2)block(x,y)
 }
 for(let y=3;y<=42;y+=2){
 for(let x of [4,L.w-5])decor(x,y,1,2.7)
 }
 for(let y of [27,15]){
 for(let x=5;x<=L.w-6;x++){
 if(y===15&&Math.abs(x-c)<=3)continue
 block(x,y)
 if(Math.abs(x-c)>2&&x%2===0)decor(x,y,1,2.85)
 }
 for(let x of [c-4,c+4])decor(x,y,5,3.7)
 }
 for(let x of [9,L.w-10]){
 for(let y of [8,19,31,37]){
 decor(x,y,y>32?4:5,4.1)
 for(let i=-1;i<=1;i++)block(x+i,y)
 }
 }
 // Construction only affects the wings. Keep the central corridor and gate clear.
 if(D.fort){
  for(let y=10;y<=24;y+=4)for(const sign of [-1,1]){
   const x=c+sign*(D.fort===1?5:7)
   block(x,y);decor(x,y,D.fort===1?1:5,2.6)
  }
 }
 decor(c,4,2,8.5)
 for(let x=c-3;x<=c+3;x++)block(x,4)
 decor(c-6,37,3,3.4);decor(c+6,37,3,3.4)
 L.start=point(c,37);L.gate=point(c,27)
 for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++)if(L.pass(x,y))L.free.push(point(x,y))
 const limit=defend?[95,130,160][difficulty]:[240,210,185][difficulty]
 const w=this.war={seconds:limit,limit,difficulty,defend,large,band:large?8:4,volley:0,fired:0,stage:0,c,
 boost:0,drums:0,handy:0,personal:0,best:0,streak:0,last:-100,drum:null,hold:0,flag:point(c,20),throne:point(c,8),kills:0,downs:0,hits:0,command:0,
 rival:D.owner>=0&&D.owner!==this.clan?D.owner:(this.clan+1)%3,returnPos:{x:g.hero.x,y:g.hero.y,seed:g.land.seed},returnMode:g.s.raid,fire:8}
 if(defend)L.start=point(c,29)
 g.land=L;g.title='赤沙城';g.hero={...L.start};g.home={...L.start};g.hp=g.max;g.invul=3;g.rage=100
 g.guard=0;g.stun=0;g.blizzard=0;g.cds.fill(0);g.nodes=[];g.mobs=[];g.pickups=[];g.zones=[];g.wild=null;g.target=null;g.escort=null;g.braziers=[];g.resetClass()
 // 隊友強度跟玩家，最多到本區標準：新角色不能再靠隊友包辦。
 w.mate=Math.min(1,g.atk/BotBrain.budget(g))
 const foe=defend?SiegeBalance.guard[difficulty]:SiegeBalance.foe[difficulty]
 let hp=Math.round((defend?2150000:2970000*foe)*BotBrain.budget(g)*(defend?1:1+difficulty*.45))
 if(large)hp=Math.round(hp*1.7)
 if(defend&&D.fort===1)hp=Math.round(hp*1.25)
 if(D.fort===2)w.boost=15
 w.gate={x:c,y:28,uid:999,life:hp,max:hp,name:'赤沙城門',elite:3,structure:true,dead:0,flash:0}
 if(!defend)g.mobs.push(w.gate);g.leader=null
 const team=D.team,allies=[...team]
 for(let v of this.list)if(v.guild===this.clan&&!allies.includes(v.id)&&allies.length<team.length+5)allies.push(v.id)
 for(let v of this.list)if(allies.length<team.length+5&&!allies.includes(v.id))allies.push(v.id)
 let defenders=this.list.filter(v=>!allies.includes(v.id)).sort((a,b)=>Number(b.guild===w.rival)-Number(a.guild===w.rival)).slice(0,11).map(v=>v.id)
 if(large){
  for(const v of this.list)if(!allies.includes(v.id)&&!defenders.includes(v.id))allies.push(v.id)
  for(let i=0;i<WarNames.length;i++)(allies.length<19?allies:defenders).push(WarriorNames.length+i)
 }
 this.list=[]
 for(let side of [1,-1]){
 for(let [i,id] of (side===1?allies:defenders).entries()){
 const p=large?this.battalionSlot(side,i):L.closest(point(c+(i%5-2)*1.48,defend?(side===1?29+Math.floor(i/5)*1.4:37+Math.floor(i/5)*1.5):side===1?38+Math.floor(i/5)*1.2:i<4?30:i<8?20:8))
 let v=this.member(id,p)
 if(id>=WarriorNames.length)v.name=WarNames[id-WarriorNames.length]
 v.side=side;v.guild=side===1?this.clan:w.rival;v.party=team.includes(id);v.slot=i
 v.max=v.life=Math.floor((side===1?173000*w.mate:198000*(1+.31*difficulty)*foe)*BotBrain.budget(g)*(v.party?1.32:1))
 v.dead=0;this.list.push(v)
 if(side===-1)g.mobs.push(v)
 }
 }
 if(large){
  w.friends=this.list.filter(v=>v.side===1)
  w.enemies=this.list.filter(v=>v.side===-1)
  const leaders=w.enemies.slice(0,4)
  for(const [i,v] of leaders.entries()){
   v.job=i%3;v.icon=v.job*3+v.icon%3
  }
  w.squad=new Encirclement(this,leaders)
 }
 this.placeDrum();g.resetEdge();g.manualUntil=0;g.auto=0;g.emit('enter');this.log('戰鼓響起！'+guildTag(s,this.clan)+(defend?' 鎮守赤沙城':' 進攻赤沙城'))
 return true
 }
 battalionSlot(side,i,respawn=false){
  const w=this.war,row=Math.floor(i/8),ally=side===1
  const x=w.c+[-2,1,-1,2,-5,4,-4,5][i%8]
  // 守軍分駐城門、旗圈和王庭。攻方由城外三排同時出擊。
  const line=w.defend?ally?[29,17,6][w.stage]+row*2:[36,31,20][w.stage]+row*2:
   ally?(w.stage===2?20:respawn?35:37)+row*2:[31,20,8][Math.max(row,w.stage)]+Math.min(0,row-w.stage)
  return this.g.land.closest(point(x,line))
 }
 get waypoint(){
 const w=this.war
 return [w.gate,w.flag,w.throne][w.stage]
 }
 get mission(){
 let w=this.war
 if(w.defend)return ['守城門　'+Math.ceil(w.gate.life/w.gate.max*100)+'%','保護戰旗　'+Math.floor(w.hold)+'/8 秒','保衞王座　'+Math.floor(w.hold)+'/15 秒'][w.stage]
 return ['擊破城門　'+Math.ceil(w.gate.life/w.gate.max*100)+'%','奪取戰旗　'+Math.floor(w.hold)+'/8 秒','佔領王座　'+Math.floor(w.hold)+'/15 秒'][w.stage]
 }
 get siegeGoal(){
 let g=this.g,w=this.war,p=this.waypoint
 if(w.defend){
 let protect=w.stage===0?point(w.c,29):p
 let enemy=BotBrain.foe(g,this.list,protect,v=>v.side<0&&!v.dead&&dist(v,protect)<5&&g.land.clear(v,protect))
 return enemy||protect
 }
 let m=BotBrain.foe(g,this.list,g.hero,v=>v.side<0&&!v.dead&&dist(v,g.hero)<(w.stage===0?4.5:3.2)&&g.land.clear(v,g.hero))
 if(w.stage&&dist(g.hero,p)>3.1)return p
 return m||p
 }
 placeDrum(){
  const w=this.war
  const x=w.c+(w.stage===1?3.5:-3.5),y=[31,22,10][w.stage]
  w.drum={x,y,stage:w.stage,progress:0,blocked:false}
 }
 drumStep(dt){
  const g=this.g,w=this.war
  w.boost=Math.max(0,w.boost-dt)
  if(w.drum.stage!==w.stage)this.placeDrum()
  const d=w.drum
  if(d.claimed)return
  const inside=!g.stun&&!g.auto&&dist(g.hero,d)<=1.55
  d.blocked=inside&&this.list.some(v=>v.side<0&&!v.dead&&dist(v,d)<=1.55)
  d.progress=clamp(d.progress+(inside&&!d.blocked?dt:-dt*.55),0,1.6)
  if(d.progress<1.6)return
  d.claimed=true;w.drums++;w.boost=12;w.volley=0
  g.hp=Math.min(g.max,g.hp+g.max*.35)
  for(const v of this.list)if(!v.dead&&v.side===1)v.life=Math.min(v.max,v.life+v.max*.35)
  g.emit('warCry',d);g.emit('message','戰鼓！全軍回血 · 齊射就緒 · 12 秒強攻')
 }
 seekDrum(){
  const w=this.war,d=w?.drum
  if(!d||d.claimed||this.g.stun)return false
  this.g.tap(d)
  return true
 }
 takeDown(m,personal=false){
 if(m.street)return this.street.down(m,personal)
 const w=this.war,g=this.g
 if(!w){if(this.duel?.v===m)this.finishPK(true);return}
 if(m.dead)return
 m.life=0;m.poison=0;m.stopped=0;m.moving=false
 if(g.target===m)g.target=null
 if(m.structure){
 m.dead=999;w.stage=1;g.focus=null;g.cancelNav()
 for(let i=-2;i<=2;i++){
 g.land.grid[27*g.land.w+w.c+i]=0;g.land.free.push(point(w.c+i,27))
 }
 for(let v of this.list){v.path=[];v.destination=null}
 if(w.defend){g.home={...w.flag};this.log('城門已破 · 退守戰旗！');g.emit('message','擊退旗圈內敵人！')}
 else{this.log('城門已破 · 衝入內城奪旗！');g.emit('message','破門！進入旗圈守住 8 秒')}
 }else{
 m.dead=m.side===1?8:[13,10,7][w.difficulty]
 if(m.hunter)m.dead+=16
 g.emit('peerDown',m)
 if(m.side<0){
 if(personal&&!g.auto){
  w.personal++
  w.streak=g.clock-w.last<=7?w.streak+1:1
  w.best=Math.max(w.best,w.streak);w.last=g.clock
  if(w.streak>=2){
   g.rage=Math.min(100,g.rage+25);g.cds[4]=0
   g.emit('edge',{target:m,kind:w.streak+' 連殺',strong:true})
   g.emit('message',w.streak+' 連殺！身法重置 · 怒氣 +25')
  }
 }
 // 國戰兵力約兩倍，依相同數量的戰功派發一次掉落。
 w.kills++;g.emit('news',m.name+' 戰敗 · 戰功 +'+(w.large?1:2))
 if(w.kills%(w.large?6:3)===0)g.drop(m,1)
 }else w.downs++
 }
 }
 battleAI(v,dt){
 const g=this.g,w=this.war,h=g.hero,L=g.land,ally=v.side===1,p=this.waypoint
 if(v.dead){
 v.dead=Math.max(0,v.dead-dt)
 if(!v.dead){
 let spawnY=w.defend?(ally?[29,17,6][w.stage]:[36,31,20][w.stage]):(ally?(w.stage===2?20:35):w.stage===0&&v.slot<4?32:w.stage<2?17:5)
 let pos=w.large?this.battalionSlot(v.side,v.slot,true):L.closest(point(w.c+v.slot%5-2,spawnY))
 Object.assign(v,pos,{life:v.max,goal:null,path:[],attack:.7})
 if(v.hunter){v.hunter.plan=0;v.destination=null}
 }
 return
 }
 if(v.hunter)return
 v.attack-=dt;v.cast-=dt;v.attacking=Math.max(0,v.attacking-dt);v.flash=Math.max(0,v.flash-dt)
 if(v.stopped>0){v.stopped-=dt;return}
 if(!w.defend&&!ally&&v.slot>=(w.stage+1)*w.band&&dist(h,v)>6)return
 const opponents=w.large?(ally?w.enemies:w.friends):this.list
 let target=BotBrain.foe(g,opponents,v,a=>a.side!==v.side&&dist(v,a)<5.4&&L.clear(v,a))
 if(!ally&&!g.stun&&dist(v,h)<5&&L.clear(v,h)&&(!target||dist(v,h)<dist(target,v)||v.slot%3===0))target=h
 if(ally&&w.command===1&&g.target&&!g.target.dead&&dist(g.target,v)<6&&L.clear(v,g.target))target=g.target
 if(!w.defend&&ally&&w.stage===0&&!target&&w.command!==2)target=w.gate
 if(w.defend&&!ally&&w.stage===0&&(!target||v.slot%3===0))target=w.gate
 if(ally&&w.command===2&&dist(v,h)>4)target=null
 if(v.job===2&&v.cast<=0){
 let allyTarget=ally&&g.hp<g.max*.8&&dist(h,v)<5&&!g.stun?h:this.list.find(a=>!a.dead&&a.side===v.side&&a.life<a.max*.62&&dist(v,a)<5)
 if(allyTarget){
 if(allyTarget===h){g.hp=Math.min(g.max,g.hp+g.max*.1);g.emit('heal')}
 else allyTarget.life=Math.min(allyTarget.max,allyTarget.life+allyTarget.max*.17)
 v.cast=8
 }
 }
 if(!target){
 let dest=ally&&w.command===2?h:p
 if(!v.rally||v.base!==dest){
 const angle=v.slot*2.4+(ally?0:1.1)
 v.base=dest;v.rally=L.closest(point(dest.x+Math.cos(angle)*2,dest.y+Math.sin(angle)*1.8))
 if(w.stage===0&&v.rally.y<28)v.rally.y=29
 }
 this.walk(v,ally&&w.command===2?h:v.rally,ally&&w.command===2?1.5:.32,dt,ally?3.2:2.44);return
 }
 if(!this.walk(v,target,v.job===0?1.7:3.52,dt,ally?3.3:2.6)||v.attack>0)return
 this.swing(v,target)
 const crit=v.cast<=0
 if(crit)v.cast=5
 // 霸業守軍近身時同時打散神獸。手動掩護或拉開距離可保住神獸。
 if(!ally&&!w.defend&&w.difficulty===2&&g.beast&&dist(v,g.beast)<4&&L.clear(v,g.beast)&&g.clock>g.manualUntil+3){
  g.emit('beastDown',g.beast);g.beast=null
 }
 if(target===h){
 g.harm(13750*BotBrain.budget(g)*(crit?.128:.056)*(1+w.difficulty*.22),v)
 }else{
 let damage=BotBrain.budget(g)*(crit?18500:10200)*(ally?this.bonus*w.mate:(1.3+w.difficulty*.34)*(w.defend?SiegeBalance.harm[w.difficulty]:1))*(v.party?1.27:1)
 if(ally&&w.boost>0)damage*=1.42
 if(target.structure)damage*=.71
 target.life-=damage;target.flash=.12
 if(target.life<=0)this.takeDown(target)
 }
 }
 volley(at=null){
 const {g,war:w}=this
 if(!w||w.volley>0||g.stun)return false
 const gateFirst=!w.stage&&!w.defend
 if(at&&(!Number.isFinite(at.x+at.y)||dist(at,g.hero)>10))return false
 let mark=at||(g.target&&!g.target.dead&&dist(g.target,g.hero)<7?g.target:gateFirst?w.gate:BotBrain.foe(g,this.list,g.hero,e=>e.side===-1&&!e.dead))
 if(!mark)mark=this.waypoint
 w.volley=18;w.fired++
 const center=point(mark.x,mark.y)
 g.emit('volley',center)
 for(let foe of [...g.mobs])if(!foe.dead&&dist(foe,center)<4.25){
 g.hit(foe,Math.round(g.atk*(foe.structure?430000:119000)),true,false,true)
 }
 this.log('投石車齊射 · '+(mark.name||'集火目標'),false)
 return true
 }
 battle(dt){
 const w=this.war,g=this.g
 if(w.ended)return
 if(g.stun){w.aim=false;w.streak=0}
 w.seconds-=dt;w.volley=Math.max(0,w.volley-dt)
 if(!g.auto&&g.clock<=g.manualUntil)w.handy+=dt
 if(w.seconds<=0){this.end(w.defend);return}
 this.drumStep(dt)
 w.squad?.tick(dt)
 for(let v of this.list)this.battleAI(v,dt)
 this.spread(dt)
 if(w.stage===0)w.gate.flash=Math.max(0,w.gate.flash-dt)
 if((w.fire-=dt)<=0){
 w.fire=6-w.difficulty*.8
 g.zone(g.hero,2.25,g.max*(.22+.045*w.difficulty),1.65,0)
 if(w.difficulty>0)g.zone(point(g.hero.x+1,g.hero.y+1),1.5,g.max*.13,2.4,0)
 }
 if(w.stage){
 let p=this.waypoint,a=0,b=0
 for(let v of this.list)if(!v.dead&&dist(v,p)<3.2)v.side===1?a++:b++
 let inside=!g.stun&&dist(g.hero,p)<3
 w.contested=b>=a+2
 if(w.defend){
 if(b>a+(inside?1:0))w.hold+=dt
 else w.hold=Math.max(0,w.hold-dt*.6)
 }else if(inside&&!w.contested)w.hold+=dt
 else if(!inside)w.hold=Math.max(0,w.hold-dt*.35)
 if(w.hold>=8&&w.stage===1){
 w.hold=0;w.stage=2;g.home={...w.flag};g.focus=null;g.cancelNav()
 if(w.defend){g.home={...w.throne};this.log('戰旗失守 · 退守王座！');g.emit('message','保住王座，擊退敵軍！')}
 else{this.log('戰旗已奪 · 復活點移至內城');g.emit('message','攻入王庭 · 守住王座 15 秒')}
 }else if(w.hold>=15)this.end(!w.defend)
 }
 }
 end(won){
 const g=this.g,D=this.data,w=this.war
 if(!w||w.ended)return
 w.ended=true;g.cancel()
 let reward=w.difficulty+1,merit=w.kills*(w.large?1:2)+w.drums*12+w.best*2+(won?80*reward:w.defend?0:w.stage*10)
 D.marks[this.clan]+=merit;D.renown+=merit
 D.owner=won?this.clan:w.rival
 const prizes=[]
 if(won){
 D.wins++;D.tax+=3000*reward
 this.s.gold+=8000*reward;this.s.jade+=100*reward
 // 每個難度每日首勝有整批戰利品，其後每日最多三場各一件；全程自動只得六成。欄位可選。
 const [divine,supreme]=this.siegeLoot(w.difficulty,w.handy<.3*Math.max(.05,w.limit-w.seconds),true)
 for(let i=0;i<divine+supreme;i++){g.drop(g.hero,2);g.pickups.at(-1).trophy=true;let item=g.pickups.at(-1).g;item.slot=i;item.grade=i<divine?4:5;item.power=Math.min(Math.ceil((g.tier*8+32)*1.6),item.power);prizes.push(item)}
 }
 for(let o of g.pickups)g.collect(o)
 g.pickups=[]
 const summary={won,prizes,merit,drums:w.drums,best:w.best,personal:w.personal,kills:w.kills,downs:w.downs,time:w.limit-w.seconds,hits:w.hits,reward,defend:w.defend,large:w.large}
 this.log(won?(w.defend?'成功守城！':'赤沙城易主！')+guildTag(this.s,D.owner)+' 稱王':w.defend?'守城失敗 · 城池失守':'攻城失敗 · 守軍保住赤沙城')
 this.s.pos=w.returnPos;this.s.pendingDrops=[]
 this.war=null
 g.enter(this.s.n,this.s.raid,this.s.hard,true)
 g.emit('siegeResult',summary)
 }
}
