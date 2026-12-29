'use strict'
function realmNews(){
 const r=Realm.state(S),j=S.journey
 const schedule=legendNames.slice(0,Realm.limit).map((name,i)=>{
  const next=(i-r.boss+Realm.limit)%Realm.limit
  return '<p>'+name+'　'+(next?new Date((r.period+next)*1800000).toLocaleTimeString('zh-HK',{hour:'2-digit',minute:'2-digit'}):'當值')+'　斬 '+(j.kings?.[i]||0)+'</p>'
 }).join('')
 open('江湖日報','<small>'+G.title+'　'+Realm.weather[r.weather]+'　'+Realm.events[r.event]+'</small>'+
 '<h2>'+legendNames[r.boss]+'</h2><p>妖氣 '+r.mist+'　繁榮 '+r.wealth+'　通緝 '+r.heat+'<br>佔領 '+r.flags.slice(0,3).join(' ／ ')+'</p>'+
 main('trackLegend',r.last===r.period?'已斬 · 半小時刷新':'追蹤當值首領 · 手動接戰')+
 button('journey','返回江湖誌')+'<h2>本圖刷新表</h2>'+schedule,'news')
}
journeyTabs.push({key:'news',name:'江湖日報 · 追蹤首領',action(k){
 if(k==='news')realmNews()
 else if(k==='trackLegend'){
  if(S.raid||G.contest||G.social.war||G.social.duel||G.social.street?.battle||G.stun){toast('先返回野外');return true}
  G.cancel();Realm.init(G)
  if(G.realm.last===G.realm.period){toast('下個半點再見');return true}
  const m=G.legend||Realm.summon(G,G.land.free.find(p=>dist(G.hero,p)>5&&dist(G.hero,p)<8)||G.land.gate)
  G.tap(m,m);close();toast('手動出招 · '+m.name)
 }else return false
 return true
}})
function survivalHall(){
 const j=S.journey,d=j.depth,r=Realm.state(S)
 const foes=Object.entries(j.foes||{}).map(([id,t])=>button('vendetta:'+id,WarriorNames[id]+' · '+t.kills+' 勝 '+t.loss+' 負 · 賞金 '+t.bounty)).join('')
 open('赤月深入','<p>每層手動斬殺一名附身大王。每日頭三次有獎。打贏後到金圈企滿五秒，受傷或離圈重新計。換圖或戰敗會失去暫存戰利品，原有裝備保留。</p>'+
 (d?'<h2>第 '+d.floor+' 層 · 暫存 '+d.loot.length+' 件神器、'+(d.stones||0)+' 神鑄石、'+(d.dust||0)+' 赤魂</h2>'+(d.ready?button('extract','前往撤離點'):'<p>打贏本層先可以撤離</p>'):'')+
 main('delve',!d?'開始深入':d.ready?'再下一層':'追擊附身大王')+
 '<h2>仇人簿 · 熱度 '+r.heat+'</h2><small>選擇仇人會開紅追擊，野外 PK 會跌裝。</small>'+foes+button('journey','返回江湖誌'),'survival')
}
journeyTabs.push({key:'survival',name:'赤月深入 · 懸賞與仇人簿',action(k,i){
 if(k==='survival')survivalHall()
 else if(k==='delve'){
  if(S.journey.depth&&!S.journey.depth.ready&&G.legend){G.tap(G.legend,G.legend);close()}
  else if(Realm.delve(G))close()
  else toast('先撤離或返回野外')
 }else if(k==='extract'){if(Realm.leave(G)){G.tap(S.journey.depth.exit);close()}else toast('打贏本層先可以撤離')}
 else if(k==='vendetta'){
  const f=G.social,v=f.list[i]
  if(v&&f.street.hostile(v)&&f.street.arm()){G.tap(v,v);close();toast('已開紅 · 接近仇人後點擊')}
  else toast(f.street.lock||'對方不在場或受保護')
 }else return false
 return true
}})
function borderHall(){
 const f=G.social,r=Realm.state(S),t=r.contract
 open('一夜築城','<small>繁榮 '+r.wealth+'　金幣 '+fmt(S.gold)+'</small><h2>行會疆界</h2>'+
 GuildNames.slice(0,3).map((v,id)=>'<p>'+v+'　'+r.flags[id]+' / 100 '+(r.flags[id]>=60?' · 領地':'')+(r.rival===id?' · 敵對':'')+'</p>').join('')+
 (f.clan<0?main('guild','先加入行會'):t?'<p>限時任務 · 手動擊殺餘 '+t.need+'　'+Math.max(0,Math.ceil(t.ends-S.seconds))+' 秒</p>'+main('close','繼續戰鬥'):
 '<small>手動守住兩分鐘內嘅攻勢。宣戰擊殺 12 名敵人，護鏢擊殺 6 名。</small>'+button('warContract','宣戰 · '+(Realm.taskLock(S,'war')||'向下一行會宣戰'))+button('truce','與敵會停戰')+main('escortContract','鏢局 · '+(Realm.taskLock(S,'escort')||'接鏢')))+
 '<h2>赤沙城防</h2><p>每次改建需 3000 金幣。'+['未築城','石牆 · 守城門氣血 +25%','箭樓 · 開局強攻 15 秒'][f.data.fort||0]+'</p>'+
 row(button('fort:1','築石牆',''),button('fort:2','立箭樓',''))+button('guild','前往行會')+button('journey','返回江湖誌'),'border')
}
journeyTabs.push({key:'border',name:'行會戰 · 鏢局與築城',action(k,i){
 const f=G.social
 if(k==='border')borderHall()
 else if(k==='fort'){
  if(f.clan>=0&&S.gold>=3000&&f.data.fort!==i){S.gold-=3000;f.data.fort=i;borderHall()}
  else toast('要有行會、足夠金幣同未建嘅設施')
 }else if(k==='truce'){delete Realm.state(S).rival;borderHall()}
 else if(k==='escortContract'||k==='warContract'){
  if(Realm.contract(G,k==='warContract'?'war':'escort')){
   if(k==='warContract')G.realm.rival=(f.clan+1)%3
   close();toast('敵人來襲 · 兩分鐘內手動擊殺 '+G.realm.contract.need+' 名')
  }else toast(Realm.taskLock(S,k==='warContract'?'war':'escort')||'請先返回野外')
 }else return false
 return true
}})
