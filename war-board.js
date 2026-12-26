'use strict'
// The board reads the same clock and per-map ledger as the roaming actors.
// Keep button elements stable while ticking so a finger never loses its target.
function lordName(n){return kingTitle(Math.floor(n/6))}
function lordLabel(z){
 if(z.gate)return '尾關待戰'
 if(z.gone)return '重生 '+battleTime(z.until)
 if(z.active)return lordBanners(z)+' · '+z.count+' 人'
 return z.upcoming.length?'巡邏中 · 未開打':'對手已清場'
}
function lordSummary(z){
 if(z.gate)return '尾王 · 隨時迎戰'
 if(z.gone)return (z.winner===-1?'我方':guildTag(S,z.leader))+' 奪王 · '+battleTime(z.until)+' 刷新'
 if(z.active)return lordBanners(z)+' 搶緊 · '+z.count+' 人 · 餘 '+z.pct+'%'
 return '正在巡邏 · 餘 '+z.pct+'%'
}
function lordStateMarkup(n){
 return '<span class="liveReading" data-lord="'+n+'"><b></b><em></em><i><u></u></i></span>'
}
function refreshReading(e,z){
 const name=lordLabel(z),state=z.gone?'waiting':z.active?'occupied':'roaming'
 const next=[name,z.pct,state].join('|')
 if(e.dataset.value===next)return
 e.dataset.value=next;e.dataset.state=state
 e.firstElementChild.textContent=z.gone?'已擊倒':z.pct+'%'
 e.querySelector('em').textContent=name
 e.lastElementChild.firstElementChild.style.width=z.pct+'%'
}
function lordCard(i){
 const l=CrownLords[i],n=fieldMapFor(i)
 return '<button data-op="fieldGo:'+i+'" class="fieldCard" style="--tone:'+l.color+';--land:url('+l.bg+'.webp)">'+
  '<img alt="" src="b'+KingIds[i]+'.webp"><span class="postMap">'+(fieldHere(i)?'本圖 · ':'')+fieldMapName(i)+'</span>'+
  '<strong>'+kingTitle(i)+'</strong>'+lordStateMarkup(n)+'</button>'
}
function callout(){
 return '<button id="raidNow" data-op="ambush" class="wide"><img src="crest4.webp" alt=""><span><strong id="hotTitle">截擊敵會</strong><small id="hotPost">尋找交戰中嘅大王…</small></span><b>即去 ›</b></button>'
}
function fieldHall(){
 const stats=fieldStats(S),pending=waitingKings(S)
 const gates=pending.map(o=>button('fieldGate:'+o.region+':'+o.rank,throneNames[o.rank]+' · '+areaName(o.n,o.d)+'　爭王通關')).join('')
 const clan=G.social.clan
 open('野外爭王','<div class="fieldHall">'+
  '<div class="boardHeading"><span><i></i>各圖每 2 分鐘刷新</span><button data-op="guild">'+(clan<0?'加入行會':guildTag(S,clan))+' ›</button></div>'+
  callout()+'<div class="fieldGrid">'+Realms.map((r,i)=>lordCard(i)).join('')+'</div>'+
  '<small class="block">入場撳「行會令」叫人支援。開 PK 先會互傷，輸會跌裝。</small>'+
  row(button('worldPosts','各圖戰報','main'),button('crew','組隊 '+(G.social.data.team.length+1)+'/5',''),button('fieldGuide','玩法・戰績',''))+
  '<div class="fieldNotch"><span>奪王 <b>'+stats.kills+'</b></span><span>執裝 <b>'+stats.looted+'</b></span><span>擊敗對手 <b>'+stats.pk+'</b></span></div>'+
  (gates?'<hr><h2>尾王待戰</h2>'+gates:'')+button('kings','單人試煉')+'</div>','fieldHall')
 pollLords(true)
}
function worldPosts(){
 let rows='',unlocked=0
 for(let i=0;i<6;i++){
  rows+='<h2>'+Realms[i].name+' · '+kingTitle(i)+'</h2>'
  for(let j=0;j<6;j++){
   const n=i*6+j
   if(!G.open(n,false,false))continue
   unlocked++
   rows+='<button data-op="fieldMap:'+n+'" class="mapPost wide"><span>'+areaName(n,false)+'</span>'+lordStateMarkup(n)+'</button>'
  }
 }
 open('各圖戰報','<small class="block">已開 '+unlocked+' / 36 張野外地圖 · 主線過關會開新圖</small>'+callout()+rows+button('fieldHall','返回六境'),'worldPosts')
 pollLords(true)
}
function ambush(){
 const at=lordNow(G),hot=hotLords(G,at)[0]
 if(!hot){
  let next
  for(let n=0;n<36;n++)if(G.open(n,false,false)){
   const z=lordAt(G,n,at)
   if(z.gone&&(!next||z.until<next.until))next=z
  }
  if(next)waitingPost(next.n)
  else fieldHall()
  return
 }
 enterField(Math.floor(hot.n/6),null,hot.n)
}
let postWait=-1,postClock=-1
function waitingPost(n){
 postWait=n
 open(lordName(n)+' · '+areaName(n,false),'<div class="respawnPane"><img src="b'+KingIds[Math.floor(n/6)]+'.webp" alt="">'+
  '<strong id="postTime"></strong><small id="postTaken"></small></div>'+
  main('campAt:'+n,'前往刷新點守候')+callout()+button('fieldHall','返回野外爭王'),'waitingPost')
 pollLords(true)
}
async function campAt(n){
 if(G.contest||G.stun||G.wait||!G.open(n,false,false))return
 const ticket=++fieldLoading
 G.cancel()
 if(S.n!==n||S.raid)G.enter(n)
 stockRoamer(G)
 if(G.roamer){enterField(G.region);return}
 if(!G.lordWatch?.state?.gone){close();return}
 // Mark the exact spawn point. The dormant sprite stays out of the attack
 // list until the map's next scheduled wave actually starts.
 locateRoamer(G,false)
 const spot=posePoint(G.roamer.origin),m=G.roamer
 G.roamer=null
 const needed=['t'+G.land.theme,...G.r.dec.map(i=>'a'+i),...G.r.mobs.map(i=>'m'+i),'b'+m.id,...huntAssets(m)]
 if(needed.some(k=>!art[k])){
  open('前往刷新點','<h2>'+G.title+' · '+m.name+'</h2>'+button('stopField','取消'),'fieldLoad',false)
  await Promise.race([Promise.all(needed.map(loadAsset)),new Promise(resolve=>setTimeout(resolve,4200))])
  if(ticket!==fieldLoading||menu!=='fieldLoad')return
 }
 stockRoamer(G)
 if(G.roamer)G.roamer.scouted=true
 else G.campKing={...spot,n,until:lordRound(G,n).next}
 Object.assign(G.hero,fieldExit(G.land,spot,-.46,2.45))
 if(G.beast)Object.assign(G.beast,G.hero,{path:[]})
 G.invul=Math.max(G.invul,1.6);P.draw(0)
 close();toast(G.roamer?'大王現身 · 點佢開戰':'到咗刷新點 · 大王現身先點佢開戰',3)
}
function pollLords(force=false){
 if(!['fieldHall','worldPosts','waitingPost','fieldResult','preview','guild'].includes(menu)||G.contest)return
 const at=lordNow(G),slot=Math.floor(at*3)
 if(!force&&slot===postClock)return
 postClock=slot
 const panel=$('panel')
 for(let e of panel.querySelectorAll?.('[data-lord]')||[]){
  refreshReading(e,lordAt(G,Number(e.dataset.lord),at))
 }
 if($('hotPost')){
  const hot=hotLords(G,at)[0]
  el('hotTitle',hot?.active?'截擊敵會':hot?'搶先爭王':'前往守候')
  el('hotPost',hot?areaName(hot.n,false)+' · '+(hot.active?lordBanners(hot):'巡邏')+' · '+hot.pct+'%':'各圖準備刷新')
 }
 if(menu==='waitingPost'&&postWait>=0){
  const z=lordAt(G,postWait,at)
  el('postTime',z.gone?battleTime(z.until)+' 後刷新':'大王現身')
  el('postTaken',z.gone?(z.winner===-1?'我方':guildTag(S,z.leader))+' 已經奪王':lordSummary(z))
  const button=panel.querySelector('[data-op^="campAt:"]')
  if(button)button.textContent=z.gone?'前往刷新點守候':'立即爭王'
 }
 if(menu==='fieldResult'&&lastField&&!lastField.gate&&$('anotherPost')){
  const z=lordAt(G,lastField.world.n,at)
  el('anotherPost',z.gone?battleTime(z.until)+' 後刷新 · 可以轉去另一張圖':lordSummary(z))
 }
}
function postHud(){
 const state=G.lordWatch?.state
 const text=state?(state.gate?'迎戰章節尾王':state.gone?'刷新 '+battleTime(state.until):state.active?guildTag(S,state.leader)+' '+state.pct+'%':'巡邏中'):''
 el('fieldNotice',text)
 $('fieldDoor').classList.toggle('besieged',!!state?.active)
}
function showCall(f){
 if(G.stun){if(menu)close();return}
 if(f.rallied){commandBoard(f);return}
 if(f.F.clan>=0){
  if(menu)close()
  if(signalGuild(f))fieldHud(0)
  return
 }
 const rows=availableBanners(f).map(i=>{
  const team=rallyPool(f,i)
  return entry('joinRally:'+i,lordBadge(i),'加入'+GuildNames[i],team.map(v=>v.name).join('、'),'召集 '+team.length+' 人',!team.length)
 }).join('')
 open('行會令','<p>你仲係散人。揀一個未有搶呢隻王嘅行會加入，即刻叫同門過嚟。</p>'+rows+
  '<small class="block">加入後會保留會籍，每輪限召集一次。召集唔會自動開 PK。</small>'+
  button('close','今次自己打'),'guildCall')
}
function commandBoard(f){
 const list=f.reinforcements.map(v=>'<div><img alt="" src="hero'+v.icon+'.webp"><b>'+v.name+'</b><small>'+Jobs[v.job].name+' · '+(v.dead?'倒地':Math.ceil(v.life/v.max*100)+'%')+'</small></div>')
 for(const a of f.onWay)list.push('<div><img alt="" src="hero'+a.v.icon+'.webp"><b>'+a.v.name+'</b><small>趕路中</small></div>')
 const name=guildTag(S,f.F.clan)
 open(name+' · 行會令','<div class="callRoster">'+list.join('')+'</div>'+
  (!list.length?'<small>呢一輪已經發過行會令，下一輪可再召集。</small>':'')+
  entry('orderField:1','crest4',f.pk?'清場截寶':'開 PK 清場','優先打你揀嘅對手，再追帶寶嘅人。',f.pk&&f.order==='clear'?'執行中':'下令')+
  '<div class="risk">開 PK 畀紅名擊敗會跌一件身上裝備。</div>'+
  entry('orderField:0','b'+f.boss.id,f.alive?'集火大王':'護送執裝',f.alive?'同門集中打王，記住親手攻擊續破盾。':'趕去執地上嘅戰利品。',f.order==='boss'?'執行中':'下令')+
  entry('orderField:2','crest7','護主回血','守喺你附近，道士加快施放回春符。',f.order==='guard'?'執行中':'下令')+
  (f.pk?'<small class="block">轉指令唔會關閉 PK。脫戰四秒後撳「停 PK」。</small>':'')+button('close','返回戰場'),'commandBoard')
}
function guildControl(f,k,i){
 if(k==='guildCall'){showCall(f);return true}
 if(k==='joinRally'){
  if(signalGuild(f,i)){close();fieldHud(0)}
  return true
 }
 if(k==='orderField'){
  close();guildOrder(f,['boss','clear','guard'][i]);fieldHud(0);return true
 }
 return false
}
function canRallyHere(){
 const m=G.roamer
 return !!(m?.world?.active&&!m.world.rallied&&!G.wait&&!G.stun&&!G.auto&&!G.hunting&&
  !G.social.duel&&!G.social.war&&dist(m,G.hero)<6.4)
}
function rallyHud(f){
 const b=$('guildCall')
 const nearby=!f&&canRallyHere()
 b.hidden=!f&&!nearby
 b.classList.toggle('nearKing',nearby)
 if(!f){postHud();if(!nearby)return}
 const clan=G.social.clan,needs=!f?.rallied
 const crew=f?.reinforcements.filter(v=>!v.dead).length||0
 const state=needs?'召集同門':f.onWay.length?crew+' 人到場':crew?crew+' 人 · '+(f.order==='guard'?'護主':f.order==='clear'?'清場':'搶王'):'查看指令'
 const skin=clan<0?'crest6':lordBadge(clan)
 b.classList.toggle('signal',needs)
 b.classList.toggle('purge',!!f?.pk&&f.order==='clear')
 if(b.dataset.icon!==skin){b.dataset.icon=skin;b.firstElementChild.style.backgroundImage='url('+skin+'.webp)'}
 el('rallyTitle',needs?'行會令':f.onWay.length?'集結中':'行會指揮')
 el('rallySubtitle',state)
}
