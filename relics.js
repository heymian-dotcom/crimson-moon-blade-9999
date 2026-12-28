'use strict'
const affixes=[["鋒銳", [2.0, 3.0, 4.2, 5.6, 7.2]], ["會心", [1.5, 2.2, 3.0, 4.0, 5.0]], ["裂空", [6.0, 9.0, 13.0, 18.0, 24.0]], ["破勢", [5.0, 8.0, 12.0, 17.0, 22.0]], ["追獵", [3.0, 4.5, 6.5, 9.0, 12.0]], ["斬將", [1.5, 2.2, 3.0, 4.0, 5.0]], ["餘震", [4.0, 6.0, 9.0, 12.0, 15.0]], ["連鎖", [6.0, 9.0, 13.0, 18.0, 24.0]], ["綿延", [4.0, 6.0, 9.0, 13.0, 18.0]], ["金剛", [3.0, 4.5, 6.5, 9.0, 12.0]], ["血契", [0.1, 0.15, 0.22, 0.3, 0.4]], ["不動", [4.0, 6.0, 9.0, 13.0, 18.0]], ["反震", [2.0, 3.0, 4.5, 6.0, 8.0]], ["護心", [3.0, 4.5, 6.0, 8.0, 10.0]], ["回春", [4.0, 6.0, 9.0, 13.0, 18.0]], ["靈動", [3.0, 4.5, 6.5, 9.0, 12.0]], ["心眼", [10.0, 14.0, 18.0, 24.0, 30.0]], ["破招", [5.0, 8.0, 12.0, 17.0, 22.0]], ["疾風", [1.0, 1.6, 2.2, 3.0, 4.0]], ["戰意", [4.0, 6.0, 9.0, 13.0, 18.0]], ["馴獸", [4.0, 6.0, 9.0, 13.0, 18.0]], ["炎心", [4.0, 6.0, 9.0, 13.0, 18.0]], ["雷殛", [4.0, 6.0, 9.0, 13.0, 18.0]], ["蝕骨", [4.0, 6.0, 9.0, 13.0, 18.0]]]
const treasures=[null,
 {name:'飲血狂刀',slot:'神兵',source:'無首將軍'},
 {name:'血獄修羅甲',slot:'戰甲',source:'屠城魔將'},
 {name:'渴血指環',slot:'神戒',source:'霜嗥狼群'},
 {name:'冥河之翼',slot:'羽翼',source:'擺渡骨舟'},
 {name:'一刀九九九九',slot:'神兵',source:'無名劍客'},
 {name:'孤星冠',slot:'戰盔',source:'鏡中人'},
 {name:'裂魄戒',slot:'神戒',source:'天機棋聖'},
 {name:'殘月佩',slot:'戰佩',source:'夢蝶夫人'},
 {name:'鎮嶽重刀',slot:'神兵',source:'墨淵冰鯨'},
 {name:'荊棘帝鎧',slot:'戰甲',source:'連弩攻城樓'},
 {name:'不退之冠',slot:'戰盔',source:'墜星巨神'},
 {name:'回山佩',slot:'戰佩',source:'吞舟沙鯊'},
 {name:'燎原法杖',slot:'法杖',source:'煉獄鑄師'},
 {name:'不滅火種',slot:'魔戒',source:'雙生日蝕'},
 {name:'焚天法袍',slot:'法袍',source:'貪食寶箱'},
 {name:'灰燼之翼',slot:'冰翼',source:'千藤公主'},
 {name:'九霄雷杖',slot:'法杖',source:'天罰量尺'},
 {name:'導電魔戒',slot:'魔戒',source:'時霜鐘魂'},
 {name:'雷池法冠',slot:'法冠',source:'天罰量尺'},
 {name:'蓄雷靈鏈',slot:'靈鏈',source:'雷雨天精英'},
 {name:'玄冰鏡冠',slot:'法冠',source:'墨淵冰鯨'},
 {name:'絕對零度',slot:'法杖',source:'時霜鐘魂'},
 {name:'霜語之戒',slot:'魔戒',source:'霜嗥狼群'},
 {name:'百獸令',slot:'道劍',source:'霜嗥狼群'},
 {name:'獸魂道袍',slot:'道袍',source:'千藤公主'},
 {name:'血脈靈戒',slot:'靈戒',source:'貪食寶箱'},
 {name:'雙生道符',slot:'道符',source:'影盟主'},
 {name:'千蛛毒劍',slot:'道劍',source:'判官'},
 {name:'瘟疫道冠',slot:'道冠',source:'無面戲班'},
 {name:'化骨道袍',slot:'道袍',source:'黃泉獵頭人'},
 {name:'鴆羽仙翼',slot:'仙翼',source:'判官'},
 {name:'赤月殘鐮',slot:'神兵',source:'隱藏條件'},
 {name:'奪命鎖鏈',slot:'戰佩',source:'赤月深入第五層'},
 {name:'無面鬼面',slot:'戰盔',source:'隱藏條件'},
 {name:'貪狼之戒',slot:'神戒',source:'狐市莊家'},
 {name:'破界天工佩',slot:'戰佩',source:'賽季首領'},
]
const Relics={
 limit:36,
 effects:['','殘血增傷，最多六成','滿血攻擊積血盾','每擊加快普攻','致命時回四成血，冷卻 90 秒',
 '每九秒斬出 9999 倍數','單敵暴傷增幅','五重裂痕爆發','反擊加倍','護體推敵','反震傷害','護體減傷','破防增傷',
 '火牆延壽','擊中點燃','火牆護體','瞬移留火','連鎖雷擊','雷印爆發','重擊暈眩','衝刺充能',
 '寒冰護盾','凍結擴散','碎冰暴傷','雙獸追擊','神獸護主','養獸增傷','遁術治療','毒針','瘟疫蔓延','化毒回氣','毒霧','月蝕增傷','主技拉怪','先手重擊','戰利增傷','第三件共鳴'],
 family:id=>[4,8,12,16,20,23,27,31,36].findIndex(n=>id<=n),
 book(s){
  const j=startJourney(s)
  j.artifacts??={};j.bound??=[];j.pity??=0
  return j
 },
 canPass(j){return j.chapter===3?Object.keys(j.artifacts||{}).length>0:j.chapter!==5||Object.values(j.artifacts||{}).some(n=>n>=3)},
 grant(g,id){
  if(!Number.isInteger(id)||!treasures[id]||id>this.limit)return false
  const j=this.book(g.s)
  if(id in j.artifacts)j.stones+=2
  else{j.artifacts[id]=0;if(j.bound.length<2)j.bound.push(id)}
  g.emit('message','神器開光 · '+treasures[id].name)
  g.emit('lightning',g.hero);g.breakthrough();g.rerate()
  return true
 },
 victory(g,id){
  if(g.auto||!g.s.journey)return
  const j=this.book(g.s);j.stones++;j.dust+=15
  if(++j.pity>=6||rnd()<.18){
   j.pity=0;this.grant(g,id||1+(g.s.n+g.s.boss)%this.limit)
  }
 },
 bind(s,id){
  const j=this.book(s)
  if(!(id in j.artifacts)||!treasures[id])return
  if(j.bound.includes(id))j.bound=j.bound.filter(n=>n!==id)
  else j.bound.unshift(id)
  j.bound.length=Math.min(j.bound.length,j.bound.includes(36)?3:2)
 },
 roll(s,item,idle=false){
  const r=rnd(),affix={type:rand(24),rank:r<.34?1:r<.62?2:r<.82?3:r<.94||idle?4:5}
  item.affix=affix
  for(const v of [...s.bag,...Object.values(s.library)])if(sameEquipment(item,v))v.affix=affix
 },
 sync(g){
  const s=g.s,j=s.journey
  if(!j)return
  const a=g.bonuses=Array(25).fill(0)
  for(const v of s.equipped){
   const f=v?.affix
   if(f&&affixes[f.type]&&Number.isInteger(f.rank)&&f.rank>=1&&f.rank<=5)a[f.type+1]+=affixes[f.type][1][f.rank-1]/100
  }
  const ids=g.attuned=(j.bound||[]).filter(id=>treasures[id]&&id<=this.limit&&j.artifacts?.[id]!=null)
  g.resonance=ids.length>1&&this.family(ids[0])===this.family(ids[1])
  g.atk*=1+j.moon*.02+a[1]+.03*ids.reduce((n,id)=>n+j.artifacts[id],0)+(g.resonance?.09:0)
  g.max=Math.round(g.max*(1+a[10]));g.vamp+=a[11];g.speed*=1+a[19];g.traits.crit+=a[2]
 },
 cast(g,i){
  const ids=g.attuned||[],a=g.bonuses
  if(!a)return
  if(i===4)g.cds[i]*=1-Math.min(.5,a[16])
  if(i===4&&ids.includes(16))g.castWall(g.departure||g.hero)
  if(i===4&&ids.includes(20))g.chargedUntil=g.clock+4
  if(i===4&&ids.includes(27))g.hp=Math.min(g.max,g.hp+g.max*.1)
  if(i===4&&ids.includes(31))for(const m of g.mobs)if(!m.dead&&dist(m,g.hero)<4){m.poison=6;m.dot=.2}
 },
 strike(g,m,d,crit,i){
  const a=g.bonuses,ids=g.attuned
  if(!a)return d
  let k=1+(crit?a[3]:0)+(m.elite||m.boss?a[5]:0)+(m.player?a[6]:0)+(g.combo%3===0?a[7]:0)+(m.poison>0?a[9]+a[24]:0)
  if(g.counterUntil>g.clock)k+=a[18]
  if(g.s.job===1)k+=i===0?a[23]:a[22]
  if(g.s.job===2)k+=a[21]
  g.rage=Math.min(100,g.rage+a[20]*5)
  if(a[8]&&rnd()<a[8])this.chain(g,m,d)
  for(const id of ids)switch(id){
   case 1:k+=.6*(1-g.hp/g.max);break
   case 2:if(g.hp>=g.max)g.blood=Math.min((g.blood||0)+d*.02,g.max*.35);break
   case 3:g.cds[0]*=.9;break
   case 5:if(!(g.intentAt>g.clock)){g.intentAt=g.clock+9;d=Math.ceil(d*1.9/9999)*9999}break
   case 6:if(crit&&g.mobs.filter(t=>!t.dead&&dist(t,g.hero)<5).length===1)k+=.45;break
   case 7:if(crit){m.cracks=(m.cracks||0)+1;if(m.cracks%5===0)k+=1.75}break
   case 8:if(g.counterUntil>g.clock)k++;break
   case 9:if(g.guard)g.impulse(m,Math.atan2(m.y-g.hero.y,m.x-g.hero.x),2,d);break
   case 12:if(m.broken>g.clock)k+=.55;break
   case 13:for(const w of g.walls)w.ttl=Math.min(12,w.ttl+.4);break
   case 14:m.poison=3;m.dot=.5;break
   case 17:this.chain(g,m,d);break
   case 18:if(m.volt>g.clock)k+=.3;m.volt=g.clock+4;break
   case 19:if(i===3&&!m.boss)m.stopped=1.5;break
   case 20:if(g.chargedUntil>g.clock){k+=.85;g.chargedUntil=0}break
   case 22:if(m.stopped>0)for(const v of g.mobs)if(!v.dead&&!v.boss&&dist(m,v)<2.8)v.stopped=.8;break
   case 23:if(m.stopped>0)k+=.48;break
   case 24:if(g.s.job===2){k+=.26;g.emit('pet',m)}break
   case 26:k+=Math.min(12,g.combo)*.018;break
   case 28:m.poison=8;m.dot=.25;break
   case 29:if(m.poison>0)for(const v of g.mobs)if(!v.dead&&dist(m,v)<3.5){v.poison=4;v.dot||=.5}break
   case 30:if(m.poison>0)g.rage=Math.min(100,g.rage+6);break
   case 32:k+=g.worldEvent===0?.3:.05;break
   case 33:if(i===2&&!(g.hookAt>g.clock)){g.impulse(m,Math.atan2(g.hero.y-m.y,g.hero.x-m.x),3,d);g.hookAt=g.clock+8}break
   case 34:if(m.life>=m.max)k+=.25;break
   case 35:k+=Math.min(.3,.015*((g.s.journey.depth?.loot.length||0)+g.pickups.length));break
   case 36:if(ids.length===3)k+=.05;break
  }
  return Math.round(d*k)
 },
 chain(g,m,d){
  const t=g.mobs.find(t=>t!==m&&!t.dead&&!t.player&&!t.structure&&dist(t,m)<4&&g.land.clear(t,m))
  if(t){g.emit('lightning',t);g.hit(t,Math.round(d*.45),true,false,true)}
 },
 defend(g,m,taken){
  const a=g.bonuses,ids=g.attuned
  if(!a)return taken
  if(g.hp<g.max*.4)taken*=1-a[14]
  if(ids.includes(21)&&g.guard)taken*=.5
  if(ids.includes(25)&&g.s.job===2)taken*=.65
  if(ids.includes(11)&&g.guard)taken*=.6
  if(ids.includes(15)&&g.walls.length)taken*=.75
  if(ids.includes(2)&&g.blood){const block=Math.min(g.blood,taken);g.blood-=block;taken-=block}
  const reflect=a[13]+(ids.includes(10)?.18:0)
  if(reflect&&m&&!m.dead&&g.mobs.includes(m))g.hit(m,Math.round(taken*reflect),true,false,true)
  if(ids.includes(4)&&taken>=g.hp&&!(g.reviveAt>g.clock)){g.hp=g.max*.4;g.reviveAt=g.clock+90;taken=0}
  return Math.round(taken)
 }
}
