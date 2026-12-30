'use strict'
function fieldLink(){
 const hash=window.location?.hash
 if(hash==='#field')return -1
 if(hash==='#rally')return -2
 const pick=fieldRegions.findIndex(slug=>hash==='#field-'+slug)
 return pick>=0?pick:null
}
let fieldRequest=fieldLink(),fieldMessage='',fieldMessageTime=0,fieldLoading=0,lastField=null
const fieldHere=i=>i===G.region&&(!S.raid||G.kingReady)
const fieldMapFor=i=>fieldHere(i)?S.n:i*6
const fieldMapName=i=>fieldHere(i)?G.title:areaName(i*6,false)
function fieldGuide(){
 let history=fieldStats(S).record
 open('爭王玩法','<p>六境所有野外地圖都有當區大王。小地圖嘅「王」字就係佢，行過去點佢開戰，或者由「野外爭王」傳過去。地形同附近怪物都會保留。</p>'+
 '<h2>行會爭王</h2><p>每張野外圖兩分鐘刷新一輪，轉圖、離場同重開遊戲都唔會補滿王血。其他行會可以先開打。見到「刷新」倒數，可以去守點，或者撳「截擊敵會」去第二張圖。</p>'+
 '<p>行近見到其他行會打緊王，未出手都可以撳右上「行會令」。每輪叫一次同門，唔佔組隊位。有戰士頂住、法師群攻、道士補血。開 PK 就一齊清場，撳「追王」改為集火大王。再撳行會指揮可以轉護主。</p>'+
 '<h2>先搶王，再執裝</h2><p>王倒地嗰刻，未出局而傷害最高嗰方奪王。同會同隊合計，全會倒地就出局。尾刀唔會搶走歸屬。王會爆六件，首兩件至尊頭三秒只限贏家執。行近執、點件裝，或者撳「搶神裝」追最近嘅靚裝。</p>'+
 '<h2>守住戰利品</h2><p>撳「開 PK」即場交手。追住帶寶嘅紅名，打低佢，原件裝備會再跌落地。對手走甩咗，喺行會「奪寶追擊」贏返佢，追返嗰袋裝。每個對手每個職業保留最近一袋。</p>'+
 '<div class="risk">畀對手擊敗會跌一件已穿戴嘅裝備。用原職業復仇或者按戰力付贖金取回。畀王打低唔會跌裝。</div>'+
 '<p>手動要每隔幾秒點王或用技能續破盾。對準金光撳防技反震，破防期間傷害加 45%。過章尾王要我方傷害第一，裝備未達標仲要親手打出至少 16% 傷害。</p>'+
 '<small>電腦用 G 召集同門、K 追王、P 開關 PK、T 轉對手、X 搶裝。離場或重載保留已執裝備，未執嘅會消失。</small>'+
 (history.length?'<hr><h2>近十場戰況</h2>'+history.map(s=>'<small class="block">'+s+'</small>').join(''):'')+
 main('fieldHall','揀地圖')+button('claims','奪寶追擊'),'fieldGuide')
}
async function enterField(i,rank=null,map=null,warp=true,{watchId=null,rally=false}={}){
 if(G.wait&&!S.raid&&!G.contest&&G.q.count>=G.quota){G.cancel();G.finish()}
 if(G.stun||G.wait){if(menu)close();toast('等復活或任務結算後再出發');return}
 if(G.contest||G.social.war||G.social.duel||crownFight||!Realms[i])return
 const gate=rank!==null
 const n=gate?kingMap(i):map??fieldMapFor(i)
 const current=n===S.n&&!gate&&map===null&&(!S.raid||G.kingReady)
 const d=gate?rank>0:current&&S.raid,h=gate?rank===2:current&&S.hard
 if(gate&&!waitingKings(S).some(o=>o.region===i&&o.rank===rank)||!G.open(n,d,h)){fieldHall();return}
 if(!d&&!gate&&lordAt(G,n).gone){waitingPost(n);return}
 const ticket=++fieldLoading
 G.cancel()
 if(n!==S.n||S.raid!==d||S.hard!==h||G.leader?.throne)G.enter(n,d,h)
 stockRoamer(G)
 if(!G.roamer){if(G.lordWatch?.state?.gone)waitingPost(n);else fieldHall();return}
 const needed=['b'+G.roamer.id,...huntAssets(G.roamer),'t'+G.land.theme,'a23']
 if(needed.some(k=>!art[k])){
  open('趕赴戰場','<h2>'+G.title+' · '+kingTitle(i)+'</h2><small>正在趕赴戰場…</small>'+button('stopField','取消'),'fieldLoad',false)
  await Promise.race([Promise.all(needed.map(loadAsset)),new Promise(resolve=>setTimeout(resolve,4200))])
  if(ticket!==fieldLoading||menu!=='fieldLoad')return
 }
 resetInputs()
 if(FieldHunt.start(G,warp,!warp&&!rally&&watchId===null)){
  if(watchId!==null&&G.social.list[watchId]?.invader){
   const f=G.contest
   G.cancel();f.watching=G.social.list[watchId];f.log('已標記 '+f.watching.name+' · 開 PK 先交手')
  }
  P.resize(P.w,P.h);P.draw(0)
  close();last=performance.now()
  if(rally)showCall(G.contest)
 }else if(G.lordWatch?.state?.gone)waitingPost(n)
 else{close();toast('而家未可以出戰')}
}
function fieldScore(f){
 const group=f.finalGroups||f.factions
 const own=f.F.clan>=0?guildTag(S,f.F.clan):'我方小隊'
 const ours={guild:-1,name:own,damage:f.boss.ours,hero:true,out:f.outAtKill?f.outAtKill.has(-1):!f.standing}
 const people=[ours,...group.map(v=>({name:guildTag(S,v.guild),guild:v.guild,damage:v.damage,out:!v.count,count:v.count}))]
 return '<div class="fieldScores">'+people.sort((a,b)=>a.out-b.out||b.damage-a.damage).map((o,i)=>{
  const pct=100*o.damage/f.boss.max
  const mark=o.hero?f.F.clan<0?'class'+S.job:lordBadge(f.F.clan):lordBadge(o.guild)
  return '<div class="'+(o.hero?'ours ':'')+(o.out?'out':'')+'"><b>'+(o.out?'×':i+1)+'</b><img alt="" src="'+mark+'.webp"><span>'+o.name+(o.out?' · 出局':o.hero?' · 我方':' · '+o.count+' 人')+
   '<i><em style="width:'+pct+'%"></em></i></span><strong>'+fmt(o.damage)+'<small>'+pct.toFixed(1)+'%</small></strong></div>'
 }).join('')+'</div>'
}
function fieldStatus(){
 const f=G.contest
 if(!f)return
 const sealed=f.gate&&G.needsSeal
 const danger=f.pk?'<div class="risk">PK 已開 · 畀紅名擊敗會跌一件身上裝備。</div>':'<small class="block">和平模式 · 其他人可以搶裝，唔會傷到你。</small>'
 open('戰況 · '+G.title,fieldScore(f)+danger+
 '<small class="block">你親手打咗 '+(100*f.personal/f.boss.max).toFixed(1)+'% · '+f.kills+' 殺 · 執到 '+f.taken.length+' 件</small>'+
 row(button('close','繼續爭奪','main'),button('guildCall',f.rallied?'行會指揮':'召集同門',''))+
 (f.expedition?'<small class="block">異境 '+f.expedition.depth+' 重 · 已破 '+f.expedition.passed+' 道封印 · 倒地 '+f.deaths+'/2<br>親手打出 16% 並奪王先有專屬獎勵。</small>':f.alive?loadoutCheck(f.rule,sealed)+'<small>'+(sealed?'':'達標並關閉 PK 後可以掛機。')+(f.gate?'我方傷害第一，裝備未達標要親手打出 16% 先可以通關。':'')+'</small>':'')+
 '<hr>'+f.timeline.slice(0,6).map(x=>'<small class="block">'+x+'</small>').join('')+
 row(button('sound',S.muted?'開聲':'靜音',''),button('withdrawField','離開戰場','')),'fieldStatus')
}
function fieldResult(f){
 if(f.expedition){huntResult(f);return}
 lastField=f
 const title=f.won?(f.cleared?'尾王伏誅':'我方奪王'):f.top?f.top+' 奪王':f.reason==='retired'?'重傷回營':'退出爭奪'
 const missing=f.gate&&!f.cleared
 const loss=f.escaped.reduce((n,v)=>n+v.items.length,0)
 const drops=f.taken.map(o=>'<div><img src="'+gearImg(o)+'.webp" alt="'+itemLabel(o)+'"><small style="color:'+Colors[o.grade]+'">'+Qual[o.grade]+'</small></div>').join('')
 open(title,'<div class="fieldPrize">'+
  '<small>'+f.map+' · '+f.boss.name+(f.lastBlow?' · 尾刀 '+f.lastBlow:'')+'</small>'+
  '<div class="fieldNotch"><span>執裝 <b>'+f.taken.length+'</b></span><span>PK <b>'+f.kills+'</b></span><span>反震 <b>'+f.parries+'</b></span></div>'+
  (drops?'<div class="fieldTray">'+drops+'</div>':'<small class="block">下次王倒地，撳「搶神裝」即刻追去執。</small>')+
  (f.cleared?'<small class="block good">本關已通過 · 金幣 +'+fmt(5000+100*G.tier)+' · 靈玉 +60</small>':missing?'<small class="block">尾王仲未通關 · 要傷害第一，未達標要親手打出 16%。</small>':'')+
  (loss?'<small class="block">'+f.escaped.map(v=>v.name+' 帶走 '+v.items.length+' 件').join(' · ')+'</small>':'')+
  (f.gate?'':'<small class="block" id="anotherPost">'+lordSummary(lordAt(G,f.world.n))+'</small>')+
  row(!f.gate&&!f.alive?button('ambush','再截一場','main'):button('fieldAgain',f.cleared&&S.raid?'去野外':'再戰','main'),button('fieldHall','換地圖',''),button('close','留喺原地',''))+
  (loss?button('claims','奪寶追擊 · '+loss+' 件'):'')+
  (G.social.data.loot.length?button('reclaim','失裝追討'):'')+
  fieldScore(f)+button('gear','睇神裝')+(f.cleared?button('next','前往下一區'):'')+'</div>','fieldResult')
}
function fieldMapPick(f,v){
 close()
 if(G.stun||!v||v.dead||!v.invader)return
 if(f.pk)f.pickRival(v)
 else{
  f.watching=v
  f.log('已標記 '+v.name+' · 開 PK 先會追擊')
 }
}
function activeHuntMap(f){
 const list=f.fighters.sort((a,b)=>b.pack.length-a.pack.length||f.score(b)-f.score(a))
 const choices=list.map(v=>{
  const pack=v.pack.length,life=Math.ceil(v.life/v.max*100)
  const info=guildTag(S,v.guild)+' · '+(pack?'帶寶 '+pack+' 件'+(v.escape?' · '+Math.ceil(v.escapeIn)+' 秒後逃走':''):'對王傷害 '+(100*f.score(v)/f.boss.max).toFixed(1)+'% · 氣血 '+life+'%')
  return entry('fieldPick:'+v.id,pack?gearImg(v.pack[0].g):'hero'+v.icon,v.name,info,f.pk?'追擊':'標記')
 }).join('')
 const info='點地圖行過去。淺藍係你，橙紅係對手，「寶」係帶寶嘅人。'+(f.pk?'點對手直接追擊。':'標記後撳「開 PK」先會交手。')
 const actions=row(button('mapTrack',f.alive?'追王':'返跌裝位置','main'),button('close','繼續爭王',''))
 showAreaMap(info,actions+choices,at=>{
  if(G.stun){close();return}
  const v=G.nearest(list,at,o=>dist(o,at)<1.75)
  if(f.alive&&dist(at,f.boss)<2&&(!v||dist(at,f.boss)<=dist(at,v))){
   close();f.attackBoss();return
  }
  if(v){fieldMapPick(f,v);return}
  close();G.tap(at);P.mark={...at,t:G.clock+1}
 })
}
function fieldAction(k,i,z){
 if(crownFight||G.social.war||G.social.duel)return false
 const f=G.contest
 if(f){
  if(k==='seal'){if(!menu)strikeSeal(f,i);sealHud(f);return true}
  if(guildControl(f,k,i))return true
  if(k==='sound'&&menu==='fieldStatus'){toggleSound();fieldStatus();return true}
  if(['close','sound','auto','autoStart','autoStop'].includes(k))return false
  if(k==='mini')activeHuntMap(f)
  else if(k==='fieldPick')fieldMapPick(f,G.social.list[i])
  else if(k==='mapTrack'){close();if(!G.stun)f.attackBoss()}
  else if(k==='trackKing'){
   f.attackBoss()
  }else if(k==='openPK'){f.togglePK();fieldHud(0)}
  else if(k==='switchRival'){
   if(f.pk)f.pickRival()
   else{
    const options=f.fighters
    f.watching=options[(options.indexOf(f.watching)+1)%options.length]
    f.log(f.watching?'留意 '+f.watching.name+' · 開 PK 追擊':'對手仲喺路上')
   }
  }else if(k==='grab'){
   if(!f.pickupTarget()){
    const wait=Math.ceil(Math.min(...f.drops.filter(o=>!o.claimed).map(o=>o.lock)))
    if(Number.isFinite(wait))f.log('對手優先 · '+wait+' 秒後可以執')
    else if(f.carrier())f.log(f.pk?'撳「截寶」追擊帶寶對手':'對手帶走咗 · 開 PK 截返佢')
    else f.log(f.alive?'擊倒'+f.boss.name+'會爆六件裝':'地上嘅神裝已經執晒')
   }
  }else if(k==='withdrawField'){
   open('退出爭奪？','<p>保留已經執到嘅裝備。未執嘅神裝會消失，帶寶嘅對手會離開。退出後可以喺行會追討。</p>'+main('close','返去戰場')+button('leaveField','確認退出'),'withdrawField')
  }else if(k==='leaveField')f.end('withdraw')
  else fieldStatus()
  return true
 }
 switch(k){
  case 'fieldHall':fieldHall();break
  case 'guildCall':
   if(canRallyHere())enterField(G.region,null,null,false,{rally:true})
   break
  case 'worldPosts':worldPosts();break
  case 'ambush':ambush();break
  case 'campAt':campAt(i);break
  case 'fieldGuide':fieldGuide();break
  case 'fieldWalk':{
   const ok=walkToRoamer(G)
   close()
   if(ok)toast('步行搵'+G.roamer.name+' · 點王先開戰')
   else toast('等復活或任務結算後再出發')
   break
  }
  case 'fieldGo':enterField(i);break
  case 'fieldGate':enterField(i,Number(z));break
  case 'fieldMap':enterField(Math.floor(i/6),null,i);break
  case 'fieldAgain':if(lastField)enterField(lastField.region);break
  case 'stopField':fieldLoading++;close();break
  default:return false
 }
 return true
}
function fieldTap(p,near){
 const f=G.contest
 if(!f){
  if(!G.social.duel&&!G.social.war&&G.roamer&&!near(G.roamer,2.64)){
   const guard=G.social.list.find(v=>v.outpost&&!v.dead&&near(v,1.38))
   if(guard){enterField(G.region,null,null,false,{watchId:guard.id});return true}
  }
  if(!G.social.duel&&!G.social.war&&G.roamer&&near(G.roamer,3.26)){
   enterField(G.region,null,null,false)
   return true
  }
  return false
 }
 if(G.stun)return true
 if(f.skills.egg(p))return true
 const loot=G.nearest(f.drops,p,o=>!o.claimed&&o.age>.39&&dist(point(o.x,o.y-.42),p)<.81)
 if(loot){
  if(loot.lock>0&&loot.owner!==-1)f.log('對手優先 · '+Math.ceil(loot.lock)+' 秒後先執得')
  else f.pickupTarget(loot)
  return true
 }
 const v=G.nearest(f.fighters,point(p.x,p.y+.73),v=>near(v,1.45))
 if(v&&(f.pk||!f.alive||!near(f.boss,2.78))){
  if(f.pk)f.pickRival(v)
  else{f.watching=v;f.log('留意 '+v.name+' · 撳「開 PK」截佢')}
  return true
 }
 if(f.alive&&near(f.boss,3.55)){f.attackBoss();return true}
 const mob=G.nearest(G.mobs,p,m=>!m.dead&&!m.player&&!m.boss&&near(m,1.3))
 if(mob)G.tap(mob,mob)
 else{const at=G.land.closest(p);G.tap(at);P.mark={...at,t:G.clock+1}}
 return true
}
function setFieldNews(text,seconds=2.6){
 fieldMessage=text;fieldMessageTime=seconds
}
function fieldEvent(k,z){
 const f=G.contest
 switch(k){
  case 'fieldNews':setFieldNews(z);return true
  case 'kingSpawned':
   loadAsset('b'+z.id);huntAssets(z).forEach(loadAsset);G.campKing=null
   toast(z.name+' 刷新 · 撳地圖搵「王」',3.6)
   if(!G.auto)monsterSound('roar',G.region,.42)
   break
  case 'kingLost':toast(guildTag(S,z.leader)+' 奪走 '+kingTitle(G.region)+' · '+battleTime(z.until)+' 刷新',3);break
  case 'kingBesieged':toast(guildTag(S,z.leader)+' 正在攻打 '+kingTitle(G.region),2.9);break
  case 'guildSignal':sound('level');save();break
  case 'guildArrived':sound('dash');break
  case 'huntBegins':
   feed=[];setFieldNews(z.world.active?guildTag(S,z.world.leader)+' 已經開打 · 撳行會令叫人':'巡邏中 · 你可以搶先出手',3.3);monsterSound('roar',z.region,.7)
   break
  case 'huntCue':
   if(z.k==='sword'||z.k==='tide'||z.k==='fire')monsterSound('roar',f.region,.4)
   break
  case 'huntLaunch':
   monsterSound(z.k==='claw'||z.k==='lane'?'claw':z.k==='sword'?'thunder':f.region===0||f.region===3?'fire':'rush',f.region,.61)
   break
  case 'fieldSmash':
   if(!z.quiet)monsterSound(f.region===1?'ice':'land',f.region,z.hit?.72:z.quick?.23:.39)
   break
  case 'fieldParry':monsterSound('parry',f.region,.81);break
  case 'fieldRage':monsterSound('roar',f.region,.73);break
  case 'fieldFell':sound('level');save();break
  case 'fieldPickup':save();break
  case 'fieldSnatch':sound('dash');break
  case 'fieldLoss':save();break
  case 'eggOut':sound('block');break
  case 'huntEnds':
   if(z.expedition?.walked||G.roads?.active||G.roads?.d.walked){
    toast(z.won?'奪王成功 · '+z.taken.length+' 件':'已退出爭奪');save();break
   }
   resetInputs();feed=[];setFieldNews('',0);toast('',0)
   P.resize(P.w,P.h);hud(0);fieldResult(z);save();break
  case 'message':if(f){setFieldNews(z);return true}return false
  case 'revive':if(f)setFieldNews('返到戰場 · 短暫無敵');return false
  default:return false
 }
 return true
}
function fieldHud(dt){
 const f=G.contest
 $('play').classList.toggle('inFieldHunt',!!f)
 rallyHud(f);sealHud(f)
 $('fieldHud').hidden=$('fightBelt').hidden=!f
 if(!f){$('shield').classList.toggle('huntsBlock',false);return}
 const b=f.boss,skills=f.skills,c=skills.cue,pk=f.pk,enc=f.alive
 const current=G.target?.invader?G.target:null,v=f.watching?.invader&&!f.watching.dead?f.watching:null
 const other=f.factions.find(a=>a.count),carrier=f.carrier(),n=f.drops.length
 const me=Math.floor(b.ours/b.max*100),theirs=other?Math.floor(other.damage/b.max*100):0
 const frac=Math.max(0,b.life/b.max)
 const portrait='b'+b.id+'.webp'
 if($('fieldPortrait').dataset.key!==portrait){
  $('fieldPortrait').dataset.key=portrait;$('fieldPortrait').src=portrait
  $('trackKing').firstElementChild.style.backgroundImage='url('+portrait+')'
 }
 $('trackKing').classList.toggle('remind',enc&&!f.canAuto&&!pk&&G.clock>G.manualUntil)
 el('fieldName',enc?b.name+(skills.rage?' · 狂暴':''):'神裝落地')
 el('fieldPercent',enc?Math.ceil(frac*100)+'%':'餘 '+n+' 件')
 el('fieldTime',battleTime(Math.ceil(enc?f.expire-f.time:f.lootTime)))
 $('fieldBlood').firstElementChild.style.width=(enc?frac:f.lootTime/20)*100+'%'
 const race=!f.standing?'倒地':f.winner!==-1?'落後':other&&b.ours===other.damage?'平手':'領先'
 const threat=other?race+' '+guildTag(S,other.guild)+' '+theirs+'%':f.parade.length?'敵會未到':'已經清場'
 el('fieldRace',enc?'我方 '+me+'%　'+threat:'我方執到 '+f.taken.length+' 件 · '+(carrier?carrier.name+' 攜寶逃走':f.top+' 奪王'))
 let prompt='',timer=''
 if(G.stun){prompt='倒地 · 其他人繼續搶王';timer=Math.ceil(G.stun)+'s'}
 else if(f.expedition?.seal){prompt=f.expedition.misses?'再失手就要撤退':'王已鎖血 · 快破印';timer=f.expedition.seal.time.toFixed(1)+'s'}
 else if(!enc){
  prompt=carrier?(pk?'點紅名截寶':'開 PK 可以截寶'):n?'行近執裝 · 或撳「搶神裝」':'爭奪結束'
  if(carrier?.escape)timer=Math.ceil(carrier.escapeIn)+'s'
 }else if(skills.breakTime>0){
  prompt='破防！追王傷害 +45%';timer=skills.breakTime.toFixed(1)+'s'
 }else if(c){
  const danger=skills.clear(c,G.hero)<=0
  prompt=skills.counter?'即撳「'+G.job.skills[1]+'」反震':(c.k==='fan'?CrownLords[f.region].salvo:fieldArtNames[c.k])+' · '+(c.target!==G.hero&&!danger?'追 '+c.target.name:fieldArtTip[c.k])
  timer=Math.max(0,c.total-c.age).toFixed(1)+'s'
 }else prompt=G.auto?'自動爭王':f.lastAttack<0?'撳「追王」開打':G.clock>G.manualUntil&&!f.canAuto?'撳普攻或技能續破盾':'趁空檔搶攻'
 el('fieldPrompt',prompt);el('fieldRemain',timer)
 $('fieldTell').classList.toggle('react',skills.counter)
 $('fieldTell').classList.toggle('safe',!!c&&skills.clear(c,G.hero)>0||skills.breakTime>0)
 $('shield').classList.toggle('huntsBlock',!!skills.counter)
 fieldMessageTime=Math.max(0,fieldMessageTime-dt)
 const focus=current||v,guard=f.expedition?.sentry
 el('fieldNews',fieldMessageTime>0?fieldMessage:guard&&!guard.dead?guard.name+' · '+sentryEffect[f.expedition.id%3]:focus?(pk?'追擊 ':'留意 ')+focus.name+' · '+Math.ceil(focus.life/focus.max*100)+'%'+(focus.pack?.length?' · 攜寶':''):pk?'PK 中 · 畀對手打低會跌裝':G.social.data.team.length?'小隊合計傷害 · 同隊免傷':'')
 $('openPK').classList.toggle('red',pk)
 $('openPK').querySelector('span').textContent=pk?'停 PK':f.rallied?'開PK清場':'開 PK'
 $('openPK').lastElementChild.textContent=pk&&f.pkUntil>G.clock?'交戰 '+Math.ceil(f.pkUntil-G.clock)+'s':'輸會跌裝'
 $('switchRival').lastElementChild.textContent=pk?carrier?'截寶':'轉對手':'揀對手'
 $('trackKing').lastElementChild.textContent=enc?'追王':'返原位'
 $('grab').classList.toggle('hot',n>0)
 $('grab').lastElementChild.textContent=n?'搶裝 '+n:'搶神裝'
 $('auto').lastElementChild.textContent=G.auto?'停止掛機':f.canAuto?'掛機爭王':'手動爭王'
 $('auto').classList.toggle('manual',!f.canAuto)
}
