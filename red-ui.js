'use strict'
let redRequest=location.hash==='#red'
function redLobby(id){
 const F=G.social,r=F.street,v=F.list[id]||r.near(),rec=F.data.street||{}
 const prize=v?r.spoils(v):null
 const possible=r.allowed&&(!v||r.hostile(v))
 open('野外自由 PK','<div class="streetIntro">'+panorama('街頭開紅','同一張地圖 · 電腦行會混戰')+
 (possible&&v?'<div class="flex rival"><img src="hero'+v.icon+'.webp"><div><h2>'+v.name+' · '+Jobs[v.job].name+'</h2><small>'+guildTag(S,v.guild)+'　距離 '+Math.ceil(dist(G.hero,v))+' 格</small><br><small class="good">今次掉落機率 '+Math.round(100*r.preview(v))+'% · '+gearTitle(prize)+' · '+DivineArts[prize.sigil].short+'</small></div></div>':'')+
 '<p>點敵會玩家追斬，對方會叫人報仇。撳「召援」叫'+(F.clan<0?'兩名散人':'最多四位同門')+'幫拖。同門同隊友受保護。</p>'+
 '<div class="risk">被敵會玩家擊敗會跌一件身上裝備。斬返對方可以取回，亦可以按戰力付贖金取回。交戰中收刀要撐住 4 秒。</div>'+
 (possible?(v?main('redStart:'+v.id,'接受風險 · 開紅追斬 '+v.name):'')+button('redStart','開紅 · 自己點人'):'<p>'+(r.lock||'返到野外，復活同結算之後先可以開紅。')+'</p>')+
 (S.raid?button('redOutside','返回野外'):'')+
 '<div class="redLedger"><div><b>'+(rec.kills||0)+'</b>擊敗</div><div><b>'+(rec.best||0)+'</b>最高連斬</div><div><b>'+(rec.clears||0)+'</b>清場</div></div>'+
 '<small class="block">連斬可以重置身法。同一人兩小時內掉落機率依次為 100%、50%、20%、0%。對手戰力低於你六成半無掉落。復仇首領有掉落必定神裝或以上，兩成機會至尊。清場後仍會開紅，撳「收刀」恢復和平。</small></div>'+
 row(button('guild',F.clan<0?'加入行會':'行會',''),button('reclaim','贖回失裝',''))+button('close','取消'),'red')
}
function redReport(){
 const r=G.social.street,b=r.battle
 if(!b)return
 open('混戰軍令',panorama(guildTag(S,G.social.clan)+'　對　'+guildTag(S,b.rival),
 '我方 '+(1+r.allies.length)+' 人 · 敵方 '+r.enemies.length+' 人 · 交戰 '+Math.floor(b.elapsed)+' 秒')+
 '<p>親手擊敗 '+b.kills+' 人　助攻 '+b.helps+' 次　最高 '+b.best+' 連斬</p>'+trophyStrip(b.drops.slice(-6))+
 '<small>地上裝備會自動收入背包。集火會追擊你揀嘅人，護駕會叫同門跟住你。開紅會維持到收刀、戰敗或離開地圖。</small>'+
 (b.called?'':main('redCall','召援 · 叫兄弟清場'))+
 r.enemies.map(v=>entry('redPick:'+v.id,'hero'+v.icon,v.name+' · '+v.street.role+' '+Math.ceil(v.life/v.max*100)+'%','掉落 '+Math.round(100*r.preview(v))+'% · '+gearTitle(v.street.gear)+' · '+DivineArts[v.street.gear.sigil].name,'追斬')).join('')+
 (b.drank?'':button('redDrink','金瘡藥 · 回復 30%'))+main('close','繼續戰鬥')+button('redOff','收刀撤退'),'redReport')
}
function redAction(k,i){
 const F=G.social,r=F.street,b=r.battle
 if(G.contest||F.war||F.duel||crownFight)return false
 if(k==='redOutside'){G.cancel();G.enter(S.returnTo||0);redLobby();return true}
 if(k==='red'&&!r.red){redLobby(i);return true}
 if(k==='redStart'&&!r.red){
  if(!r.arm()){redLobby();if(r.lock)toast(r.lock);return true}
  if(F.list[i])r.engage(F.list[i])
  close();toast(r.battle?'已開紅 · 撳召援叫兄弟':'已開紅 · 點其他行會玩家追斬')
  return true
 }
 if(r.red&&['red','redOff'].includes(k)){
  r.withdraw();if(menu)close()
  if(!b)toast('和平模式 · 已收刀')
  hud(0);return true
 }
 if(r.red&&['auto','autoStart','redPick','redNext'].includes(k)){
  if(k==='redPick')r.engage(F.list[i])
  else if(k==='redNext'&&b)r.switchTarget()
  else if(!r.engage(r.focus()||r.near()))toast('附近暫時冇敵會玩家')
  if(menu)close()
  hud(0);return true
 }
 if(!b)return false
 if(['close','sound','mini'].includes(k))return false
 if(k==='redDrink'){r.drink()}else if(k==='redCall'){
  if(b.called)toast('已召援 · 每場一次')
  else r.rally()
 }else if(k==='redOrder'){
  b.orders=b.orders===i?0:i
  toast(['自由作戰','集火 · 跟你斬同一個目標','護駕 · 全員靠攏'][b.orders])
 }else{redReport();return true}
 if(menu)close()
 hud(0);return true
}
function redBar(icon,b){
 return icon('redCall','crest3',b.called?'已召援':'召援',!b.called)+icon('redNext','crest4','換敵')+
 icon('redOrder:1','crest0','集火',b.orders===1)+icon('redOrder:2','crest5','護駕',b.orders===2)+icon('redReport','crest7','戰況')+icon('redOff','crest8','撤退')
}
function redHud(){
 const r=G.social.street,b=r.battle,door=$('redDoor')
 door.hidden=!!(S.raid||G.social.duel||G.social.war||G.contest||crownFight||drill)
 $('play').classList.toggle('redBattle',!!b)
 if(door.hidden)return
 door.classList.toggle('armed',r.red)
 el('redLabel',r.red?b?.retreat?'退 '+Math.ceil(b.retreat):'收刀':'開紅')
 if(!r.red)return
 $('auto').lastElementChild.textContent='追斬'
 if(b){
  const enemies=r.enemies,allies=r.allies
  const arrivals=b.waves.filter(o=>o.side<0).length
  el('chapter',guildTag(S,G.social.clan)+'　對　'+guildTag(S,b.rival))
  el('task',b.retreat?'撤離倒數 '+b.retreat.toFixed(1)+' 秒':'我方 '+(1+allies.length)+'　敵方 '+enemies.length+(arrivals?' +'+arrivals:'')+'　'+b.kills+' 斬')
  el('subtitle',b.called?(G.social.clan<0?'義軍':'同門')+'參戰 · 撳集火圍攻':'撳下方「召援」叫兄弟')
 }
}
function streetEvent(k,z){
 switch(k){
 case 'streetNews':line(z,'#ffbb86');toast(z,2.0);break
 case 'streetCall':monsterSound('thunder',0,.4);break
 case 'streetArrival':line(z.name+(z.side<0?' 殺到！':' 加入戰鬥'),z.side<0?'#ff9372':'#72ffe9');break
 case 'streetEnd':
  line(z.note,'#ffc358')
  if(z.b.lost)toast(z.b.killer+' 奪走 '+gearTitle(z.b.lost)+' · 行會可贖回',5)
  else toast(z.note+(z.reason==='清場'?' · 仍在開紅':''),3)
  save();break
 }
}
