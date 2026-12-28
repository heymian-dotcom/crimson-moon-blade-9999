'use strict'
function relicHall(){
 const j=Relics.book(S)
 const cards=Object.entries(j.artifacts).filter(([n])=>treasures[n]&&+n<=Relics.limit).sort((a,b)=>b[1]-a[1])
 const owned=cards.map(([n,level])=>{
  const equipped=j.bound.includes(+n)
  return '<h2>'+treasures[n].name+' · '+(level>=3?'真形 ':'')+level+' 覺</h2><p>'+Relics.effects[n]+'</p>'+
   row(button('bindRelic:'+n,equipped?'卸下':'共鳴',equipped?'main':''),level===5?'<small>已圓滿</small>':button('awaken:'+n,'覺醒 · '+(level+1)+' 石',''))
 }).join('')
 open('神器閣','<p>赤魂 '+fmt(j.dust)+'　神鑄石 '+j.stones+'　收藏 '+cards.length+' / '+Relics.limit+'</p>'+
 '<small>手動斬王獲石，每六王保底。最多共鳴兩件，同流派加 9% 攻擊。三覺顯真形。</small>'+
 (G.resonance?'<h2>流派共鳴生效</h2>':'')+
 (j.voucher?'<h2>元老券 · 三選一</h2>'+[1,5,13].map(n=>button('voucher:'+n,treasures[n].name+' · '+Relics.effects[n])).join(''):'')+
 main('temper','啟封與洗練')+button('relicBook','兵器傳記與神器榜')+owned+button('journey','返回江湖誌'),'relicHall')
}
function temperHall(){
 open('啟封與洗練','<p>赤魂 '+fmt(S.journey.dust)+'　金幣 '+fmt(S.gold)+'</p><small>每次花 20 赤魂及 800 金幣，重抽一個詞綴，保留基礎屬性。已上鎖的裝備要先解鎖。</small>'+
 S.equipped.map((v,i)=>v?button('temper:'+i,gearTitle(v)+' · '+(v.affix?affixes[v.affix.type][0]+' '+v.affix.rank+' 級 · 洗練':'啟封')):'').join('')+
 button('relicHall','返回神器閣'),'temper')
}
journeyTabs.push({name:'神器閣 · 啟封與共鳴',key:'relicHall',action(k,i){
 if(!['relicHall','relicBook','bindRelic','awaken','temper','voucher'].includes(k))return false
 const j=Relics.book(S)
 if(k==='temper'){
  if(Number.isInteger(i)){
   const v=S.equipped[i]
   if(v&&!v.lock&&j.dust>=20&&S.gold>=800){S.gold-=800;j.dust-=20;Relics.roll(S,v);G.rerate();sound('loot')}
   else toast(v?.lock?'請先解鎖裝備':'材料不足')
  }
  temperHall();return true
 }
 if(k==='relicBook'){
  const list=treasures.slice(1,Relics.limit+1).map((v,i)=>({...v,id:i+1,level:j.artifacts[i+1]??-1})).sort((a,b)=>b.level-a.level)
  open('神器榜 · 個人藏品',list.map((v,i)=>'<h2>'+(v.level<0?'未得':(i+1)+' · '+v.level+' 覺')+'　'+v.name+'</h2><p>'+v.slot+' · '+v.source+'<br>'+Relics.effects[v.id]+'</p>').join('')+button('relicHall','返回神器閣'));return true
 }
 if(k==='voucher'&&j.voucher&&[1,5,13].includes(i)){j.voucher=false;Relics.grant(G,i)}
 if(k==='bindRelic')Relics.bind(S,i)
 if(k==='awaken'&&i in j.artifacts){
  const cost=j.artifacts[i]+1
  if(cost<=5&&j.stones>=cost){j.stones-=cost;j.artifacts[i]++;G.breakthrough();sound('loot')}
  else toast('神鑄石不足 · 手動斬王獲取')
 }
 G.rerate();relicHall();return true
}})
