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
