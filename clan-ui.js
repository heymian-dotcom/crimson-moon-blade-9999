'use strict'
// Shared between the world HUD and the city command screen.
const Orders=['推進','集火','集合']
let originalBar,barMode='',siegeMode=0,defenseMode=false,massBattle
function bossShare(){
 const m=G.wild
 if(!m||m.dead)return '首領已倒下'
 const who=G.social.claim(m)
 let theirs=Math.max(0,...Object.values(m.shares||{})),mine=m.ours||0
 return !theirs?'小隊傷害最高先有神裝':(who===-1?'領先':'落後 '+G.social.list[who].name)+' · '+fmt(Math.abs(theirs-mine))
}
function battleBar(){
 let F=G.social,w=F.war,u=F.duel,b=F.street.battle,mode=b?'street'+b.orders+b.called:w?'war'+w.command:u?u.round?'ring':'pk':'field'
 if(originalBar===undefined)originalBar=$('shortcuts').innerHTML
 const icon=(op,id,text,selected=false)=>button(op,'<i style="background-image:url('+id+'.webp)"></i><span>'+text+'</span>',selected?'active':'')
 if(mode!==barMode){
 barMode=mode
 $('shortcuts').dataset.mode=w||b?'war':u?'pk':'field'
 if(b)html('shortcuts',redBar(icon,b))
 else if(w){
 html('shortcuts',Orders.map((cmd,i)=>icon('order:'+i,['crest3','crest4','crest5'][i],cmd,w.command===i)).join('')+
 icon('drum','crest0','<b id="drumText">戰鼓</b>')+icon('volley','fort3','<b id="reload">齊射</b>')+icon('guild','crest7','戰況'))
 }else if(u){
 html('shortcuts',icon('guild','crest4','對戰')+icon('mini','ui1','地圖')+(u.round?'':icon('auto','crest5','自動'))+icon('giveUp','crest7','認輸'))
 }else html('shortcuts',originalBar)
 }
 if(w){
  el('reload',w.aim?'取消':w.volley>0?Math.ceil(w.volley)+' 秒':'齊射')
  el('drumText',w.boost>0?'強攻 '+Math.ceil(w.boost):w.drum.claimed?'已擂':w.drum.blocked?'清場':'戰鼓')
  $('shortcuts').classList.toggle('targeting',!!w.aim)
 }
}
function panorama(title,caption){
 return '<div class="panorama"><strong>'+title+'</strong><small>'+caption+'</small></div>'
}
function crestButton(op,i,label,sub,highlight=false){
 return button(op,'<img src="crest'+i+'.webp" alt=""><b>'+label+'</b><small>'+sub+'</small>','badgeTile'+(highlight?' selected':''))
}
const jobsLine=v=>Jobs[v.job].name+' Lv.'+v.lv+' · '+guildTag(S,v.guild)
function peerNote(v){
 if(v.dead)return Math.ceil(v.dead)+' 秒後復活'
 if(v.side===1)return '隊友'
 if(v.raidHunter)return '爭奪首領'
 if(v.goal?.life&&!v.goal.dead)return '打緊怪'
 return Math.round(dist(v,G.hero))+' 步'
}
function guildHall(){
 const F=G.social,D=F.data,i=F.clan
 D.visited=true
 const title=i<0?'未加入行會':guildTag(S,i),owner=D.owner<0?'守城軍':guildTag(S,D.owner)
 const rank=i===3?'會長':GuildRanks[F.rank]
 const stats=i<0?'加入行會，就可以帶隊攻城。':rank+' · 貢獻 '+fmt(D.marks[i])+' · 隊友傷害 +'+Math.round((F.bonus-1)*100)+'%'
 let home=panorama('赤沙城','城主行會 · '+owner+'　｜　勝場 '+D.wins)
 let choose=''
 if(i<0){
 choose='<h2>揀一個行會加入</h2><div class="grid seals">'+GuildNames.map((n,id)=>crestButton('join:'+id,id,n,'加入')).join('')+'</div>'+button('createGuild','自己創立行會')
 }else{
 choose=entry('manage',badge(S,i),title,stats,'管理')
 }
 const layout='<div class="grid features">'+crestButton('crew',5,'組隊',(D.team.length+1)+' / 5 人')+crestButton('siege',3,'攻城戰','國戰 20 對 24',true)+crestButton('pk',4,'野外 PK',D.pk+' 勝 '+D.loss+' 負')+'</div>'
 const tax=D.tax?entry('tax','crest8','領取城稅','金幣 +'+fmt(D.tax),'領取'):''
 const disputes=disputedPlayers().length?entry('claims','crest4','奪寶追擊','挑戰搶走首領掉落嘅對手','追討'):''
 const loot=D.loot.length?entry('reclaim','crest7','失裝追討','仲有 '+D.loot.length+' 件裝備未取回','查看'):''
 open('行會大廳',home+layout+entry('red','crest4','野外自由 PK','八將圍攻 · 開紅追斬 · 召援清場','開紅')+ringDoor()+disputes+choose+entry('fieldHall','crest4','野外爭王','睇各圖戰況，入場發行會令叫同門清場。','戰報')+tax+loot+row(button('battlelog','戰報與排行',''),button('bounty','爭奪首領',''))+'<small class="block">單人世界 · 每張野外地圖有 24 位電腦冒險者同 8 名巡將</small>','guild')
}
function manageGuild(){
 let F=G.social,D=F.data,i=F.clan
 if(i<0){guildHall();return}
 const next=F.rank===4?'已達最高加成':'下次晉升仲差 '+(100-D.marks[i]%100)+' 貢獻'
 const who=F.list.filter(v=>v.guild===i)
 open(guildTag(S,i),'<div class="flex"><img src="'+badge(S,i)+'.webp"><div><h2>'+(i===3?'會長':GuildRanks[F.rank])+' · 貢獻 '+fmt(D.marks[i])+'</h2><small>'+next+'<br>隊友傷害 +'+Math.round((F.bonus-1)*100)+'%</small></div></div><p>打精英、殺首領、贏 PK 或者攻城都會增加貢獻。每 100 點提高隊友傷害，最高五級。</p>'+
 (S.gold>=1000?button('contribute','捐 1,000 金幣 · 貢獻 +20'):'<small>捐獻需要 1,000 金幣</small>')+
 row(button('guild','返回大廳','main'),button('leave','退出行會',''))+
 '<hr><h2>同門 · '+who.length+' 人</h2>'+who.map(v=>entry('peer:'+v.id,'hero'+v.icon,v.name,jobsLine(v),peerNote(v))).join(''),'manage')
}
function crewScreen(){
 let F=G.social,D=F.data
 const cards=D.team.map(id=>F.list[id]).map(v=>entry('invite:'+v.id,'hero'+v.icon,v.name,jobsLine(v),'離隊')).join('')
 const others=F.list.filter(v=>!v.side).sort((a,b)=>dist(a,G.hero)-dist(b,G.hero))
 const list=others.map(v=>entry('peer:'+v.id,'hero'+v.icon,v.name,jobsLine(v),peerNote(v))).join('')
 let hint=D.order===1?'守護 · 留喺你身邊，優先保護你。':'出擊 · 主動打附近怪物，跟你集火。'
 open('同行小隊 · '+(D.team.length+1)+'/5','<small>你係隊長。隊友會跟你過地圖、打副本、爭首領同攻城。道士會幫你補血。</small>'+
 row(button('fill','一鍵組滿','main'),button('disband','解散小隊',''))+
 '<small class="block good">'+hint+'</small>'+row(button('tactic:0','主動出擊',D.order===0?'selected':''),button('tactic:1','貼身守護',D.order===1?'selected':''))+
 (cards||'<small>你仲未邀請隊友。可以一鍵組滿，或者喺下面揀人。</small>')+
 row(button('guild','行會大廳',''),button('siege','帶隊攻城','main'))+
 '<hr><h2>邀請冒險者</h2><small>點人睇戰績、邀請入隊或者挑戰 PK。</small>'+list,'crew')
}
function viewPeer(i){
 let F=G.social,D=F.data,v=F.list[i],record=D.roster[i]
 if(!v)return
 let ally=v.guild===F.clan
 let header='<div class="flex rival"><img src="hero'+v.icon+'.webp"><div><h2>'+jobsLine(v)+'</h2><small>'+RivalLevels[i%6]+' · '+peerNote(v)+'<br>搶怪 '+record.kills+' · 擊敗你 '+record.pk+' 次</small></div></div>'
 let invite=v.side===1?button('invite:'+i,'請離隊伍'):D.team.length>=4?button('crew','小隊已滿 · 管理隊伍'):main('invite:'+i,'邀請入隊')
 let pk=F.eligible(v)?button('challenge:'+i,'挑戰 PK · 查看賭注'):'<hr><small>'+(S.raid?'副本內唔開放 PK':v.side===1?'隊友之間唔可以 PK':ally?'同一行會唔可以 PK':v.dead?'對手復活中':'等角色復活或任務結算先可以 PK')+'</small>'
 let debt=D.loot.filter(o=>o.id===i).length
 open(v.name,header+(F.eligible(v)?main('red:'+v.id,'野外開紅 · 就地追斬'):'')+invite+pk+(debt?button('reclaim','追回 '+debt+' 件失裝'):'')+row(button('crew','組隊',''),button('pk','PK 名冊',''))+button('guild','行會大廳'),'peer')
}
function disputedPlayers(){
 const F=G.social
 return F.list.filter(v=>F.data.claims[v.id]||F.parcel(v.id))
}
function claims(){
 const F=G.social,D=F.data
 const items=disputedPlayers().map(v=>{
  const i=v.id,bundle=F.parcel(i),old=D.claims[i],ok=F.eligible(v)
  const detail=(bundle?bundle.boss+' · '+bundle.items.map(itemLabel).join('、'):'')+(old?(bundle?' ／ ':'')+old.boss+' · 兩件至尊':'')
  return entry((ok?'challenge:':'peer:')+i,'hero'+v.icon,v.name,detail,ok?'追討':'查看')
 }).join('')
 open('奪寶追擊','<p>打贏帶寶離場嘅對手，奪回佢帶走嘅原裝備。每個對手每個職業只保留最近一袋。越境懸賞嘅舊戰利品另外計。</p>'+
 (items||'<small>目前職業冇待追討嘅戰利品。</small>')+
 (G.s.raid?main('outside','返野外追討'):'')+row(button('guild','行會大廳',''),button('pk','野外 PK','')),'claims')
}
function ringDoor(){
 const record=G.social.data.ring
 return entry('ring','crest8','連斬擂台 · 六連戰','手動 PK　不跌裝　最高 '+(record?.best||0)+' 連勝','挑戰')
}
function ringHall(){
 let F=G.social,record=F.data.ring
 const foes=RingFoes.map((id,i)=>{
  const v=F.member(id,G.hero)
  return '<div><img src="hero'+v.icon+'.webp"><b>'+['壹','貳','叁','肆','伍','陸'][i]+' · '+v.name+'</b><small>'+RivalArts[v.job]+'</small></div>'
 }).join('')
 open('連斬擂台',panorama('六戰封王','個人最佳 '+(record?.best||0)+' 連勝　·　累計 '+(record?.wins||0)+' 勝')+
 '<div class="ringLine">'+foes+'</div><p>手動挑戰六位電腦高手。每場 45 秒，贏咗可收裝，或者回復 28% 生命再戰。輸、超時、認輸或重新載入只會失去未收取嘅擂台獎勵。</p>'+
 (F.ringReady()?main('ringStart','拔刀上陣 · 唔跌身上裝備'):'<p>復活或結算後就可以開戰。</p>')+
 '<small class="block">連中三次出重擊，敵人剩低 18% 血就可斬決。受擊前用'+G.job.skills[1]+'或'+G.job.skills[4]+'擋招，兩秒內還擊打出 2.45 倍傷害。避開殺招會令對手露出破綻。</small>'+
 row(button('pk','野外 PK',''),button('guild','行會','')),'ring')
}
function ringRewards(prize){
 return trophyStrip(prize.prizes)+'<p class="good">已收下 '+prize.prizes.length+' 件裝備、'+fmt(prize.gold)+' 金幣同 '+prize.jade+' 靈玉。</p>'+
 row(button('ring','再挑戰',''),button('gear','查看裝備','main'))+button('close','返回原圖')
}
function ringSummary(z){
 const {won,prize,round}=z
 if(prize){open('六連勝 · 擂主',panorama('六戰全勝','你擊敗咗 '+z.name)+ringRewards(prize),'ringPrize');return}
 if(!won){open(z.timeout?'擂台時間到':'擂台止步',panorama('第 '+round+' 戰 · '+z.name,'身上裝備已保留')+
 '<p>未收嘅獎勵已經失去。等紅色預警收窄先閃避，趁對手露出破綻連擊。</p>'+main('ringStart','重開連戰')+button('close','返回原圖'),'ringLoss');return}
 const next=G.social.member(RingFoes[round],G.hero)
 open(round+' 連勝 · '+z.name+' 敗陣',panorama('下一戰 · '+next.name,RivalArts[next.job]+'　·　上陣生命 '+Math.min(100,Math.ceil((z.hp+.28)*100))+'%')+
 '<p>現有戰利品　'+Math.ceil(round/2)+' 件'+(round>=3?'至尊':'神裝')+' · '+fmt(round*round*300)+' 金幣 · '+round*7+' 靈玉</p>'+
 main('ringNext','乘勝追擊 · 第 '+(round+1)+' 戰')+button('ringBank','收下戰利品　離開擂台')+
 '<small>繼續打輸咗，或者重新載入，會失去上面未收嘅獎勵。</small>','ringWin',false)
}
function pkHall(){
 let F=G.social,D=F.data
 let rivals=F.list.filter(v=>v.side!==1&&v.guild!==F.clan).sort((a,b)=>a.id%6-b.id%6||dist(a,G.hero)-dist(b,G.hero))
 open('野外 PK','<h2>單挑 '+D.pk+' 勝 · '+D.loss+' 負</h2><small>敵方由弱至強排列。打贏會爆神裝，輸咗身上隨機跌一件。掛機唔會自動向人挑戰。</small>'+
 main('red','野外開紅 · 行會混戰')+ringDoor()+(disputedPlayers().length?button('claims','奪寶追擊 · '+disputedPlayers().length+' 人'):'')+
 row(button('guild','行會大廳',''),button('reclaim','失裝追討 '+D.loot.length,'main'))+
 (S.raid?'<p>要喺野外先可以 PK。離開副本會保留進度。</p>'+main('outside','返回野外'):G.stun||G.wait?'<p>角色復活或結算後先可以挑戰。</p>'+main('close','返回戰場'):
 rivals.map(v=>entry('challenge:'+v.id,'hero'+v.icon,v.name+' · '+RivalLevels[v.id%6],jobsLine(v),v.dead?peerNote(v):'挑戰',!!v.dead)).join('')),'pk')
}
function challenge(v){
 let F=G.social,D=F.data,stolen=D.loot.find(o=>o.id===v.id&&o.job===S.job)
 if(!F.eligible(v)){viewPeer(v.id);return}
 open('約戰 · '+v.name,'<div class="flex rival"><img src="hero'+v.icon+'.webp"><div><h2>'+jobsLine(v)+'</h2><small>'+RivalLevels[v.id%6]+' · 限時 90 秒</small></div></div>'+
 '<p>單對單決鬥，隊友唔會插手。手動開打，可切換自動。閃出紅色預警範圍再反擊，時間到當和局。</p><p class="good">每日首勝得一件神裝，之後每位新對手首勝得 800 金幣。重複擊敗同一人無額外獎勵。'+(F.parcel(v.id)?'可奪回 '+F.parcel(v.id).items.map(itemLabel).join('、')+'。':'')+(D.claims[v.id]?'奪寶成功額外攞返兩件至尊裝備。':'')+(stolen?'復仇成功會取回 '+itemLabel(stolen.gear)+'。':'')+'</p>'+
 '<div class="risk">'+(S.equipped.some(Boolean)?'落敗或認輸會隨機跌一件身上裝備。可以按戰力付贖金取回，或者贏返同一個對手取回。':'你而家無穿戴裝備，輸咗唔會跌裝。')+'</div>'+
 main('fight:'+v.id,stolen?'接受風險 · 開始復仇':'接受風險 · 開始 PK')+button('pk','取消'),'challenge')
}
function reclaimScreen(){
 let F=G.social,D=F.data
 open('失裝追討','<small>金幣 '+fmt(S.gold)+'　·　贖金按地圖及戰力計算<br>用跌裝嘅職業擊敗對手，勝出一次取回一件。</small>'+
 (D.loot.map((l,i)=>{
 let name=WarriorNames[l.id],same=l.job===S.job,ok=F.eligible(F.list[l.id])
 return '<hr><div class="flex"><img src="'+gearImg(l.gear)+'.webp"><div><h2>'+itemLabel(l.gear)+'</h2><small>'+Jobs[l.job].name+' · '+name+' 持有</small></div></div>'+
 (!same?button('classes','切換至'+Jobs[l.job].name+'再取回'):row(S.gold>=(l.fee||500)?button('ransom:'+i,fmt(l.fee||500)+' 金幣贖回','main'):button('modes','金幣不足',''),button(ok?'challenge:'+l.id:'peer:'+l.id,ok?'復仇':'查看對手','')))
 }).join('')||'<p>而家冇失裝。</p>')+row(button('pk','PK 名冊',''),button('guild','返回大廳','')),'reclaim')
}
function trophyStrip(items,won=true){
 if(!items?.length)return ''
 return '<div class="rewards">'+items.map(o=>'<div style="color:'+(won?Colors[o.grade]:'#ff8866')+'"><img src="'+gearImg(o)+'.webp" alt="'+gearTitle(o)+'">'+(won?'+'+o.power:'失裝')+'</div>').join('')+'</div>'
}
function pkSummary(v){
 let D=G.social.data
 open(v.timeout?'和局':v.won?'決鬥勝利':'決鬥落敗','<div class="flex"><img src="crest4.webp"><h2>'+D.pk+' 勝　'+D.loss+' 負</h2></div>'+trophyStrip(v.prizes,v.won)+'<p>'+v.note+'</p>'+
 (v.won?'<small>戰利品已收取，裝備已穿戴或放入背包。</small>'+main('gear','查看神裝'):D.loot.length?main('reclaim','查看失裝'):'')+button('pk','PK 名冊')+main('close','返回戰場'),'pkResult')
}
function warRoom(){
 const F=G.social,D=F.data,c=F.clan,i=siegeMode,own=c>=0&&D.owner===c
 const large=massBattle??F.massDefault
 if(!own)defenseMode=false
 let caption=own?'我方據守中':D.owner<0?'城主未定':guildTag(S,D.owner)+' 據守'
 let text=panorama('赤沙城',caption+'　·　'+(1+D.team.length)+' 人小隊')
 if(c<0){
 open('攻城戰',text+'<p>先加入或者建立行會，就可以率領同門攻城。可以揀小隊戰，或者帶 19 位電腦戰友打國戰。</p>'+main('guild','前往行會大廳'),'siege')
 return
 }
 let reward=i+1
 let secs=defenseMode?[95,130,160][i]:[240,210,185][i]
 let mode=defenseMode?'守城':'攻城'
 let allow=!G.wait&&!G.stun&&!F.siegeLock
 const loot=limited=>{const [a,b]=F.siegeLoot(i,limited);return '神裝 '+a+' 件、至尊 '+b+' 件'}
 open('赤沙城 · '+mode,text+(own?row(button('attack','再次攻城',defenseMode?'':'selected'),button('defend','守衞城池',defenseMode?'selected':'')):'')+
 row(button('mass:1','國戰 20 對 24',large?'selected':''),button('mass:0','小隊戰',large?'':'selected'))+
 '<div class="grid">'+SiegeNames.map((n,j)=>button('difficulty:'+j,n,i===j?'selected':'')).join('')+'</div>'+
 '<small class="block">限時 '+battleTime(secs)+' · '+(large?'你同 19 位電腦戰友對敵方 24 人':'我方 '+(6+D.team.length)+' 人對敵方 11 人')+'</small>'+
 (large?'<p>四名先鋒會包抄你。紅光倒數到綠線，撳「'+G.job.skills[1]+'」或「'+G.job.skills[4]+'」破陣。兩種規模共用首勝獎。</p>':'')+
 (allow?main('beginSiege','率領 '+guildTag(S,c)+' · 開始'+mode):button('close',F.siegeLock||'等復活或任務結算後再開戰'))+
 '<div class="steps"><span>城門</span><b>›</b><span>戰旗 8 秒</span><b>›</b><span>王座 15 秒</span></div>'+
 '<p>'+(defenseMode?'打退攻城軍。城門一破，立即退守旗圈，敵軍人數佔優就會開始佔領。倒數完結前保住王座就贏。':'破門之後，企喺金圈入面守住戰旗，再入王庭佔領王座。敵軍比圈內友軍多兩人或以上就要先清場。')+'</p>'+
 '<small class="block good">今場勝利 · 計足獎勵：'+loot(false)+'<br>手動不足三成：'+loot(true)+'<br>'+fmt(8000*reward)+' 金幣 · '+100*reward+' 靈玉 · '+fmt(3000*reward)+' 城稅</small>'+
 row(button('crew','組隊 '+(D.team.length+1)+'/5',''),button('guild','返回大廳',''))+
 '<small>推搖桿接管自動推進。點戰鼓清場佔領，全軍回血反攻。點齊射再點地面轟炸。城戰復活唔會跌裝。中途重新載入會離開戰場，返回原本地圖。</small>','siege')
 for(let i=0;i<9;i++)loadAsset('fort'+i)
}
function warReport(){
 let F=G.social,w=F.war,u=F.duel
 if(u?.round){
  open('擂台 '+u.round+' / 6 · '+u.v.name,'<h2>'+RivalArts[u.v.job]+' · 剩餘 '+Math.ceil(u.v.life/u.v.max*100)+'%</h2>'+
   '<p>避開預警後追擊，或者喺中招前撳'+G.job.skills[1]+'、'+G.job.skills[4]+'搶反擊。連中三次有重擊。認輸只會失去未收嘅擂台獎勵。</p>'+
   main('close','繼續對戰')+button('giveUp','認輸'),'command');return
 }
 if(u){
 open('單挑 · '+u.v.name,'<h2>'+battleTime(u.seconds)+'　·　對手剩餘 '+Math.ceil(u.v.life/u.v.max*100)+'%</h2><p>推搖桿避開紅色預警，點對手追擊。撳自動對戰會跟技能設定出招。落敗或認輸會隨機跌一件身上裝備。</p>'+
 main('close','繼續對戰')+button('autoStart','自動對戰')+button('giveUp','認輸'),'command');return
 }
 let names=(side)=>F.list.filter(a=>a.side===side&&!a.dead).length
 open(w.defend?'守城軍令':'攻城軍令',panorama(F.mission,battleTime(w.seconds)+' · 場上友軍 '+(names(1)+(G.stun?0:1))+' 人 · 敵軍 '+names(-1)+' 人')+
 (w.large?'<small class="block">國戰 20 對 24　·　敵軍先鋒 '+w.squad.members.filter(v=>!v.dead).length+' / 4 人在場</small>':'')+
 '<div class="grid">'+Orders.map((o,i)=>button('order:'+i,o,i===w.command?'selected':'')).join('')+'</div>'+
 '<p>點戰鼓前往鼓台。清走圈內敵兵，手動守住 1.6 秒，全軍回血 35%、強攻 12 秒，齊射即時裝填。每一區一次。七秒內連殺會重置身法。</p><p>推進會前往當前目標。集火會集中攻擊你鎖定嘅敵人。集合會叫隊友返到你身邊。</p><small>撳齊射再點戰場內嘅落點，或者喺呢度即時轟擊鎖定目標。齊射冷卻 18 秒。</small>'+
 (w.volley>0?'<small class="block">仲有 '+Math.ceil(w.volley)+' 秒可以齊射</small>':main('fireNow','直接齊射'))+
 row(button('close','繼續戰鬥','main'),button('autoStart','自動戰鬥',''))+
 '<small>敵軍戰敗 '+w.kills+' 人次　·　友軍戰敗 '+w.downs+' 人次</small>'+button('retreat','撤軍'),'command')
}
function siegeSummary(v){
 let F=G.social,D=F.data
 defenseMode=!!v.won
 open(v.won?v.defend?'成功守城':'奪城稱王':v.defend?'城池失守':'攻城失利',panorama(v.large?'赤沙城 · 國戰 20 對 24':'赤沙城','城主行會 · '+guildTag(S,D.owner))+
 '<h2>戰功 +'+v.merit+'　·　用時 '+battleTime(v.time)+'</h2>'+
 '<small class="block">擊敗 '+v.kills+' 人次　·　友軍戰敗 '+v.downs+' 人次</small>'+
 '<p>親手擊敗 '+v.personal+' 人 · 最高 '+v.best+' 連殺 · 奪鼓 '+v.drums+' 次</p>'+
 trophyStrip(v.prizes)+(v.won?'<p>已收取裝備 '+v.prizes.length+' 件。金幣 +'+fmt(v.reward*8000)+'，靈玉 +'+v.reward*100+'。去行會大廳可以領取 '+fmt(D.tax)+' 金幣城稅。</p>':
 '<p>身上裝備保留。下次試下組滿隊，喺敵軍聚集時用投石車齊射。</p>')+
 row(button('guild','行會大廳',''),button('siege',v.won?'準備守城':'再戰赤沙城','main'))+
 button('gear','查看神裝')+button('close','返回原來地圖'),'siegeResult')
}
function guildLog(){
 let F=G.social,D=F.data
 let sorted=F.list.slice().sort((a,b)=>D.roster[b.id].score-D.roster[a.id].score)
 let report=D.log.slice(0,15).map(str=>'<li>'+str+'</li>').join('')
 open('江湖戰報','<small>攻守勝利 '+D.wins+' 次　·　累計戰功 '+fmt(D.renown)+'<br>單挑 '+D.pk+' 勝 '+D.loss+' 負</small>'+
 row(button('guild','行會大廳',''),button('pk','挑戰 PK','main'))+
 '<ul class="reports">'+(report||'<li>未有新戰報</li>')+'</ul><hr><h2>野外競爭榜</h2><small>普通怪物計最後一擊，首領計最高傷害。首領 100 分，小怪 1 分。</small>'+
 sorted.map((v,i)=>entry('peer:'+v.id,'hero'+v.icon,(i+1)+' · '+v.name,jobsLine(v),fmt(D.roster[v.id].score)+' 分')).join(''),'log')
}
function socialAction(k,i){
 const F=G.social,D=F.data
 if(F.war||F.duel){
 if(['auto','autoStart','autoStop','mini','close','sound'].includes(k))return false
 if(F.war&&k==='order'&&Orders[i]){
 F.war.command=i;close();toast('軍令 · '+Orders[i])
 }else if(F.war&&k==='drum'){
 const ok=F.seekDrum();close();toast(ok?'前往戰鼓 · 清場守住 1.6 秒':G.stun?'復活後先可以用':'呢區已經擂鼓')
 }else if(F.war&&k==='volley'){
 const w=F.war
 if(!G.stun&&w.volley<=0)w.aim=!w.aim
 close();toast(G.stun?'復活後先可以用':w.volley>0?'裝填中 · '+Math.ceil(w.volley)+' 秒':w.aim?'點戰場揀落點 · 再撳齊射取消':'已取消瞄準')
 }else if(F.war&&k==='fireNow'){
 F.war.aim=false
 let ok=F.volley();close();toast(ok?'投石車齊射！':G.stun?'復活後先可以用':'投石車裝填中 · '+Math.ceil(F.war.volley)+' 秒')
 }else if(F.war&&k==='retreat'){
 open('確定撤軍？','<p>撤軍當戰敗，對手會佔領赤沙城。保留身上裝備。</p>'+button('quitWar','確定撤軍')+main('close','繼續戰鬥'),'retreat')
 }else if(F.war&&k==='quitWar')F.end(false)
 else if(F.duel&&k==='giveUp'){
 open('確認認輸？','<div class="risk">'+(F.duel.round?'認輸會失去未收嘅擂台獎勵，保留身上裝備。':'認輸同落敗一樣，會隨機跌一件身上裝備。')+'</div>'+button('forfeit','確認認輸')+main('close','繼續對戰'),'giveUp')
 }else if(F.duel&&k==='forfeit')F.finishPK(false)
 else warReport()
 return true
 }
 switch(k){
 case 'guild':guildHall();break
 case 'manage':manageGuild();break
 case 'createGuild':
 open('創立行會','<small>輸入 2 至 8 個中文字、英文字母或數字。你會成為會長，六位冒險者會跟你入會。</small><input id="guildName" maxlength="8" placeholder="輸入行會名" aria-label="行會名稱" autocomplete="off" value="'+D.custom+'"><span class="block" id="nameError"></span>'+main('foundGuild','創立行會')+button('guild','取消'),'createGuild')
 break
 case 'foundGuild':{
 let name=$('guildName').value.trim()
 if(!/^[\u3400-\u9fffA-Za-z0-9]{2,8}$/.test(name)||[...GuildNames,'散人','守城軍'].includes(name)){el('nameError','請改用其他名稱，限 2 至 8 個中英文字或數字。');break}
 D.custom=name;F.join(3);guildHall();break}
 case 'join':if(GuildNames[i])F.join(i);guildHall();break
 case 'leave':open('退出行會？','<p>貢獻會保留。離開之後仍然可以揀另一個行會或者重新加入。</p>'+button('confirmLeave','確定退出')+main('guild','取消'),'leave');break
 case 'confirmLeave':F.join(-1);guildHall();break
 case 'contribute':if(S.gold>=1000&&F.clan>=0){S.gold-=1000;D.marks[F.clan]+=20;F.log('捐獻 1,000 金幣 · 貢獻 +20')}manageGuild();break
 case 'tax':if(D.tax){S.gold+=D.tax;F.log('領取城稅 · 金幣 +'+fmt(D.tax));D.tax=0;sound('loot')}guildHall();break
 case 'crew':crewScreen();break
 case 'fill':F.fill();crewScreen();break
 case 'invite':F.invite(i);crewScreen();break
 case 'disband':D.team=[];F.sync();crewScreen();break
 case 'tactic':D.order=i;for(let v of F.list)if(v.side){v.think=0;v.goal=null}crewScreen();break
 case 'peer':viewPeer(i);break
 case 'claims':claims();break
 case 'ring':ringHall();break
 case 'ringStart':case 'ringNext':
 if(F.ringStart(k==='ringNext')){close();toast('手動迎戰 · 避開紅光再反擊')}
 else ringHall()
 break
 case 'ringBank':{
 const prize=F.bankRing()
 if(prize)open('擂台戰利品',ringRewards(prize),'ringPrize')
 break}
 case 'pk':pkHall();break
 case 'outside':G.cancel();G.enter(S.returnTo||0);pkHall();break
 case 'challenge':challenge(F.list[i]);break
 case 'fight':if(F.startPK(F.list[i])){close();toast('決鬥開始 · 避開紅光');save()}else pkHall();break
 case 'reclaim':reclaimScreen();break
 case 'ransom':F.reclaim(i);preload();reclaimScreen();break
 case 'siege':warRoom();break
 case 'mass':massBattle=i===1;warRoom();break
 case 'difficulty':siegeMode=i;warRoom();break
 case 'attack':case 'defend':defenseMode=k==='defend';warRoom();break
 case 'beginSiege':if(F.siege(siegeMode,defenseMode,massBattle)){close();toast(defenseMode?'守住城門！':'全軍出擊 · 先破城門！')}else{warRoom();toast(F.siegeLock||'等復活或任務結算後再開戰')}break
 case 'battlelog':guildLog();break
 default:return false
 }
 return true
}
