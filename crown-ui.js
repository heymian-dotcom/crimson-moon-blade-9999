'use strict'
const kingRoutes=['#dragon','#wolf','#serpent','#phoenix','#fox','#emperor']
const requestsKing=()=>window.location?.hash==='#boss'||kingRoutes.includes(window.location?.hash)
let crownFight=null,crownPainter=null,bossRequest=requestsKing()
let kingPick=null,kingRank=0,kingSeal=1,kingMode='single',kingLoading=0
const kingTitle=i=>Kings[KingIds[i]]
const kingTime=t=>Math.floor(Math.ceil(t)/60).toString().padStart(2,'0')+':'+String(Math.ceil(t)%60).padStart(2,'0')
const kingStars=n=>'<span class="crownStars">'+'★'.repeat(n)+'<i>'+'☆'.repeat(3-n)+'</i></span>'
const kingArt=(i,inside,cl='')=>'<div class="kingArt '+cl+'" style="--glow:'+CrownLords[i].color+';background-image:linear-gradient(90deg,#090b13fa 0%,#090b13b8 40%,transparent 90%),url('+CrownLords[i].bg+'.webp)"><img alt="" src="b'+KingIds[i]+'.webp"><div>'+inside+'</div></div>'
function loadoutCheck(need,sealed=false){
 const kit=G.kit,ok=canSweep(kit,need),weak=G.job.parts[kit.weakest]
 const metric=(label,a,b)=>'<span class="'+(a>=b?'good':'short')+'">'+label+' '+fmt(a)+' / '+fmt(b)+'</span>'
 let tip=sealed?'野外尾王要親手突破一次，之後先可以掛機':ok?'掛機已達標 · 可自動出戰':kit.slots<need.slots?'先穿齊 '+need.slots+' 件裝 · 缺'+weak:
  kit.base<need.base?'原裝戰力差 '+fmt(need.base-kit.base)+' · 換更強神裝或手動迎戰':
  (kit.power<need.power?'裝力差 '+fmt(need.power-kit.power):'神裝值差 '+fmt(need.resolve-kit.resolve))+' · 優先升'+weak
 return '<div class="gearCheck"><strong>'+tip+'</strong><div>'+metric('裝力',kit.power,need.power)+metric('神裝值',kit.resolve,need.resolve)+(need.base?metric('原裝戰力（未計鍛造）',kit.base,need.base):'')+'</div></div>'
}
function kingGate(i,rank){
 const gate=waitingKings(S).find(g=>g.region===i&&(rank===undefined||g.rank===Number(rank)))
 if(!gate){kingLobby(i);return}
 kingPick=i;kingRank=gate.rank;kingMode='gate'
 kingBoard()
}
function kingLobby(pick){
 const pending=waitingKings(S)
 if(pick===undefined&&pending.length){
  if(G.kingReady)kingGate(G.region,G.gateRank)
  else kingGate(pending[0].region,pending[0].rank)
  return
 }
 if(pick!==undefined||kingPick===null){
  kingPick=pick??Math.max(0,KingIds.findIndex((_,i)=>!crownRecord(S,i,0)))
  kingRank=0
 }
 kingMode='single'
 if(!crownUnlocked(S,kingPick,kingRank))kingRank=0
 kingBoard()
}
function kingBoard(){
 const region=kingPick,rank=kingRank,lord=CrownLords[region],rec=crownRecord(S,region,rank)
 const run=S.crown?.run,pending=waitingKings(S),gate=kingMode==='gate'
 const rail=KingIds.map((id,i)=>{
  const queued=pending.some(gate=>gate.region===i)
  return '<button aria-label="'+kingTitle(i)+(queued?' · 待決戰':'')+'" aria-pressed="'+(region===i)+'" data-op="'+(queued?'kingGate':'lord')+':'+i+'" style="--glow:'+CrownLords[i].color+'"><img alt="" src="b'+id+'.webp"><span>'+(queued?'決戰':kingTitle(i).slice(-2))+'</span></button>'
 }).join('')
 const ranks=CrownRanks.map((v,i)=>{
  const available=crownUnlocked(S,region,i)
  return '<button data-op="kingRank:'+i+'" aria-pressed="'+(rank===i)+'" '+(available?'':'disabled')+'>'+v+
   (available?kingStars(crownStars(crownRecord(S,region,i))):'<small>先過'+CrownRanks[i-1]+'</small>')+'</button>'
 }).join('')
 const seals=CrownSeals.map((s,i)=>'<button data-op="kingSeal:'+i+'" aria-pressed="'+(kingSeal===i)+'">'+s.name+' <b>'+s.lives+'♥</b><small>'+s.text+'</small></button>').join('')
 const need=bossNeed(kingMap(region),rank>0,rank===2)
 const sealed=gate&&sealedGate(S,{n:kingMap(region),d:rank>0})
 const desc=gate?throneNames[rank]+' · '+areaName(kingMap(region),rank>0):lord.art+' · '+(lord.chains.length+rank)+' 段血'
 const stat=rec?'最快 '+rec.best.toFixed(1)+' 秒':'首勝多一件至尊'
 const entrance=gate?'手動迎戰 · '+CrownRanks[rank]:'挑戰'+kingTitle(region)
 const options=pending.filter(g=>g.region===region)
 const routes=options.map(g=>button('kingGate:'+region+':'+g.rank,throneNames[g.rank]+'尾王',gate&&rank===g.rank?'selected':'')).join('')
 const loot=3+rank+(kingSeal===2?2:0)
 const panel='<div class="kingBoard"><div class="kingPicker"><div class="kingRail">'+rail+'</div>'+
  kingArt(region,'<small>'+desc+'</small><h2>'+kingTitle(region)+'</h2><p>'+lord.line+'</p>')+
  (gate?loadoutCheck(need,sealed)+(options.length>1?'<div class="row">'+routes+'</div>':''):'<div class="kingRanks">'+ranks+'</div>')+
  '</div><div class="kingOptions"><div class="kingAside"><span>揀戰印</span><small>'+stat+'</small></div><div class="kingSeals">'+seals+'</div>'+
  '<p class="kingRule">走位避招，或者防技閃金光時反震。破防後放「'+G.job.skills[3]+'」。</p>'+
  '<small class="block">必出 '+loot+' 件神裝或至尊 · 無傷再加一件至尊</small>'+
  (gate?main('fieldGate:'+region+':'+rank,'原圖爭王 · '+kingTitle(region)):'')+
  (gate?button('kingStart','單人試煉 · '+CrownRanks[rank]):main('kingStart',entrance))+
  (gate?row(button('kingAuto',sealed?'繼續推圖':canSweep(G.kit,need)?'掛機打王':'先刷裝',''),button('lord:'+region,'只玩試煉','')):options.length?'<div class="row">'+routes+'</div>':'')+
  '<div class="kingNav">'+button('rush',(run?'連戰 '+(run.index+1)+'/6 · '+run.pool+' 匣':crownTotal(S)?'六王連戰':'首勝開連戰'),'')+
  button('kingBook','戰績 · '+crownTotal(S)+'/54 ★','')+'</div>'+
  (gate?'<small>原圖有電腦玩家搶王 · 單人試煉唔跌裝</small>':button('fieldGo:'+region,'去'+fieldMapName(region)+'搶王 · 可開 PK'))+'</div></div>'
 open(gate?throneNames[rank]+'決戰':'六王試煉',panel,'kingBoard')
 loadAsset('b'+KingIds[region]);loadAsset(huntAtlas(region));loadAsset('bursts');loadAsset('volley');loadAsset(lord.bg);loadAsset('t'+lord.tile)
}
function kingBook(){
 const rows=KingIds.map((id,i)=>{
  const ranks=CrownRanks.map((n,r)=>{
   const record=crownRecord(S,i,r)
   return '<div>'+n+(record?kingStars(crownStars(record))+'<small>'+record.best.toFixed(1)+' 秒</small>':'<small>未通關</small>')+'</div>'
  }).join('')
  return '<button class="scoreLine wide" data-op="lord:'+i+'"><span>'+kingTitle(i)+'</span>'+ranks+'</button>'
 }).join('')
 const pending=waitingKings(S)
 open('六王戰績','<h2>'+crownTotal(S)+' / 54 ★　連戰最高 '+(S.crown?.best||0)+' 王</h2>'+
 '<small class="block">過關、無傷、速勝各一星，可以分開幾次攞。<br>速勝目標 · '+kingTitle(kingPick)+'「'+CrownRanks[kingRank]+'」'+swiftGoal(kingPick,kingRank)+' 秒內</small>'+
 (pending.length?'<hr><h2>等緊你嘅尾王</h2>'+pending.map(g=>button('kingGate:'+g.region+':'+g.rank,throneNames[g.rank]+' · '+kingTitle(g.region)+' · '+(sealedGate(S,g)?'要親手突破':canSweepGate(G.kit,g)?'可掛機':'裝備未夠'))).join(''):'')+rows+
 '<hr><p>出招時可以先打走最多 35% 呢段血，拆晒一組連招先可以全力反擊。半血後首領會狂暴，出招加快。中招扣一條命，呢組要由第一招再拆。反擊期未斬完一段，打咗嘅傷害會保留。</p>'+
 '<p>拆招連擊每次加 12% 傷害，最多加 60%。破軍印額外加 25%。最後 0.24 秒用位移閃出危險區，或者金光亮起時用防技反震，下一次反擊再加 45%。完場額外一件至尊。天劍要最後 0.30 秒擋先有加成。</p>'+
 '<small>電腦用方向鍵移動，空白鍵追擊，Q 防技，E 主技，R 怒技，Shift 位移。數字鍵 1 至 3 點鳳卵或真身。</small>'+
 main('kingBack','返回試煉'),'kingBook')
}
function rushPanel(){
 const run=S.crown?.run
 if(!run){
  const unlocked=!!crownTotal(S)
  open('六王連戰',kingArt(5,'<small>連戰最高紀錄 · '+(S.crown?.best||0)+' / 6</small><h2>六王車輪戰</h2><p>三條命連戰六王。前三場試煉，跟住兩場修羅，最後挑戰煉獄天帝。</p>')+
   '<p>每贏一王即袋裝備，再加一個至尊寶匣。場與場之間可以收匣離開、補一命再戰，或者唔補命搏多兩匣。</p><p>打贏第六王再送四匣。落敗或棄戰會失去未收取嘅寶匣，已經到手嘅裝備會保留。</p>'+
   (unlocked?main('rushCreate','開始連戰 · 三條命'):'<h2>先贏任意一場試煉</h2>')+button('kingBack','返回試煉'),'kingRush')
  return
 }
 const {region,rank}=rushOptions(S),next=kingTitle(region),choose=run.index>0&&!run.prepared
 const duel=choose?main('rushPlay:0',run.hearts<4?'補一命 · 迎戰'+next:'滿命迎戰'+next)+button('rushPlay:1','唔補命 · 贏再加兩匣'):
  main('rushPlay:0','迎戰'+next+(run.bonus?' · 加碼中':''))
 open('連戰 · 第 '+(run.index+1)+' 王',kingArt(region,'<small>'+CrownRanks[rank]+' · 破軍印 · '+run.hearts+' ♥</small><h2>'+next+'</h2><p>'+CrownLords[region].line+'</p>')+
  '<h2>未收取 · '+run.pool+' 個至尊寶匣</h2><small>贏再加一匣，輸咗或棄戰就清空未收嘅寶匣。<br>每匣有一件至尊裝，六王全勝再送四匣。</small>'+duel+
  (run.pool?button('rushCash','開晒 '+run.pool+' 匣 · 結束連戰'):'')+button('kingBack','保留進度 · 稍後再戰'),'kingRush')
 loadAsset('b'+KingIds[region]);loadAsset(CrownLords[region].bg);loadAsset('t'+CrownLords[region].tile)
}
function kingLoot(list){
 return '<div class="kingLoot">'+list.map(item=>'<div style="--loot:'+Colors[item.grade]+'"><img src="'+gearImg(item)+'.webp" alt=""><small>'+Qual[item.grade]+'</small></div>').join('')+'</div>'
}
function takeRush(){
 const items=cashRush(G)
 if(!items.length){rushPanel();return}
 sound('loot');prepareOutfit()
 open('收匣凱旋','<h2>取得 '+items.length+' 件至尊裝</h2>'+kingLoot(items)+'<small>沿用你嘅自動穿戴同回收設定。神裝魂已入賬。</small>'+main('gear','查看神裝')+button('kings','返回試煉'),'kingBank')
}
async function startKing(options){
 if(crownFight||G.social.war||G.social.duel)return
 const {region,rank,mode}=options,lord=CrownLords[region]
 if(mode==='single'&&!crownUnlocked(S,region,rank))return
 if(mode==='gate'&&!waitingKings(S).some(g=>g.region===region&&g.rank===rank)){kingLobby();return}
 const id=++kingLoading
 open('決戰在即','<h2>'+kingTitle(region)+'</h2><p>'+lord.line+'</p><small>準備戰場…</small>'+button('kingCancel','返回'),'kingLoad',false)
 const names=['b'+KingIds[region],lord.bg,'t'+lord.tile,'a23',huntAtlas(region),'bursts','volley',...lookAssets()]
 if(S.job===2)names.push('beast0','beast1','beast2','beast3','beast4','beast5')
 const ok=await Promise.all(names.map(loadAsset))
 if(id!==kingLoading||menu!=='kingLoad')return
 if(!ok[0]||!ok[4]||!ok[5]||!ok[6]){
  open('未能載入首領','<p>檢查網絡再試。進度已保留。</p>'+main('kingCancel','返回'),'kingLoad',false)
  return
 }
 G.cancel()
 if(mode==='gate'&&(!G.kingReady||G.region!==region||G.gateRank!==rank)&&!G.enter(kingMap(region),rank>0,rank===2)){kingLobby();return}
 const f=crownFight=new CrownBattle(G,options)
 const p=crownPainter=new CrownPainter(f,C,art)
 f.notice=(kind,data)=>p.signal(kind,data)
 f.g.emit=(k,z)=>{
  p.event(k,z)
  if(['cut','charm','fireball'].includes(k))sound('cut')
  if(['block','dash','ultimate','blizzard','poison','cleave','firewall','summon'].includes(k))sound(k)
 }
 feed=[];toastTime=0;el('toast','')
 $('play').classList.toggle('showdown',true)
 $('kingHud').hidden=false
 html('kingBars',f.chains.map(()=>'<span><i></i></span>').join(''))
 el('kingName',f.boss.name+' · '+(mode==='gate'?throneNames[rank]:CrownRanks[rank]))
 close();kingHud();p.layout(P.w,P.h);p.draw(0)
 if(drill)TouchTrial.start()
}
function kingHud(){
 const f=crownFight,g=f.g,c=f.cue
 const phase=f.phase,job=g.job.skills
 const piece=phase==='open'?'反擊':f.warning?f.step+1+' / '+f.chain.length:'第 '+Math.min(f.segment+1,f.chains.length)+' 段'
 let prompt='',hint='',tone='#ffd479'
 if(f.warning){
  prompt=CrownMoves[c.kind].order
  tone=f.safe?'#88ffd4':'#ff9781'
  if(c.kind==='guard'){
   prompt=c.blocked?'擋住咗':f.canParry?'即撳「'+job[1]+'」':'等金光先擋'
   hint=c.blocked?'擋住天劍，準備反擊':'用「'+job[1]+'」接天劍 · 太早會中招'
   tone=f.canParry?'#ffeb77':c.blocked?'#88ffd4':'#debcff'
  }else if(c.kind==='mirror'||c.kind==='eggs'){
   hint=c.kind==='eggs'?'仲有 '+c.targets.filter(o=>!o.hit).length+' 粒 · 直接點鳳卵':'睇腳下記號 · 只可以揀一次'
  }else if(c.kind==='haven'){
   hint=f.safe?'守住呢度，等浪退':'點「生」字走入去，避開巨浪'
  }else if(c.blocked){
   prompt='反震架勢';hint='守住呢下，準備反擊';tone='#ffed79'
  }else if(f.canParry){
   prompt='撳「'+job[1]+'」反震'
   hint='最後一刻 · 擋中反擊加 45% 傷害'
   tone='#ffeb77'
  }else{
   if(c.kind==='salvo')prompt=f.lord.salvo
   hint=f.safe?'已避開 · 可以趁機出招削甲':f.intent+' · '+(c.kind==='salvo'?'走開，避開射線':c.kind==='sweep'?'走出扇形範圍':c.kind==='cross'?'斜走出爪痕':c.kind==='fire'?'點爪印外空地':'向兩邊閃')
   if(c.kind==='salvo'&&f.safe)hint='已避開 · 等飛彈過咗先行返去'
   if(c.kind==='fire'&&f.boss.air>.61)hint=f.safe?'避開咗 · 等佢落地再斬':'快閃 · 點爪印外空地'
  }
 }else if(phase==='ready'){
  prompt='迎戰！';hint='見佢起手就走位，金光一閃可以擋'
 }else if(phase==='open'){
  prompt=f.riposte?'破防！傷害 +45%':'破防！點王追擊';tone='#8affd7'
  hint=g.rage===100?'滿怒 · 即放「'+job[3]+'」':'趁而家用「'+job[2]+'」同普攻'
 }else if(phase==='shatter'){
  prompt=f.enraged?'狂暴 · '+f.intent:'斬破一段！';hint='連續拆招 '+f.combo+' 次 · 傷害 +'+Math.min(60,f.combo*12)+'%'
 }else if(phase==='link'){
  prompt=f.intent;hint='仲有 '+(f.chain.length-f.step)+' 招 · 小心佢轉向'
 }else if(phase==='wound'){
  prompt=f.lastMiss.early?'太早擋！扣一命':'中招！扣一命';hint='再試呢組 · '+CrownMoves[f.lastMiss.kind].order;tone='#ff8773'
 }else if(phase==='missed'){
  prompt='護盾重現';hint='傷害保留 · 下次破防即刻放怒技'
 }else{prompt=f.result?.won?'首領伏誅':'挑戰結束'}
 el('kingOrder',prompt);el('kingStep',piece);el('kingHint',hint)
 const compact=crownPainter.compact
 const remaining=f.warning&&!f.safe?f.nextHit:f.left
 const timer=Math.max(0,remaining).toFixed(1)+'s'
 const compactLabel=c?.kind==='salvo'&&!f.canParry?'避開飛彈':prompt
 $('kingHud').classList.toggle('compactHud',compact)
 el('kingName',compact?compactLabel+' '+timer:f.boss.name+' · '+(f.enraged?'狂暴':f.mode==='gate'?throneNames[f.rank]:CrownRanks[f.rank]))
 $('kingRow').classList.toggle('fury',f.enraged)
 el('kingHearts',drill?'試刀':'♥'.repeat(f.hearts)||'0 ♥');el('kingClock',kingTime(f.remaining))
 el('kingSecs',timer)
 $('kingRow').style.setProperty('--counter',tone)
 $('kingRow').style.setProperty('--left',100*clamp(f.left/f.duration,0,1)+'%')
 $('kingCue').style.setProperty('--call',tone)
 $('kingLine').firstElementChild.style.width=(100*clamp(f.left/f.duration,0,1))+'%'
 const bars=$('kingBars').children
 for(let i=0;i<bars.length;i++)bars[i].firstElementChild.style.width=clamp(f.boss.life/f.segmentHP-i,0,1)*100+'%'
 $('shield').classList.toggle('canBlock',!!f.canParry)
 $('controls').classList.toggle('breakable',phase==='open')
 skillHUD(g)
}
function pauseKing(){
 const f=crownFight
 if(!f?.active||menu)return
 if(drill){TouchTrial.report(f);return}
 const help=f.warning?CrownMoves[f.mark].tip:'閃避或趁防技閃金光反震，破防後點首領追擊，放「'+G.job.skills[3]+'」打出傷害。'
 open('決戰暫停','<h2>'+f.boss.name+' · '+f.hearts+' ♥</h2><p>'+help+'</p>'+main('kingResume','繼續決戰')+button('kingSound',S.muted?'開啟聲音':'靜音')+
 (f.mode==='rush'?'<p>棄戰會失去未收取嘅 '+S.crown.run.pool+' 個寶匣。</p>':'')+button('kingLeave',f.mode==='rush'?'棄戰 · 放棄未收寶匣':'離開決戰'),'kingPause',false)
}
function leaveKing(){
 resetInputs();crownFight=null;crownPainter=null
 $('play').classList.toggle('showdown',false)
 $('kingHud').hidden=true
 $('kingHud').classList.toggle('compactHud',false)
 $('shield').classList.toggle('canBlock',false)
 $('controls').classList.toggle('breakable',false)
 P.draw(0);hud(0)
}
function kingFrame(dt){
 const f=crownFight
 // Brief local hit stop. World, animation and HUD all use the same clock.
 if(crownPainter.hold>0){
  const brief=Math.min(dt,crownPainter.hold)
  crownPainter.hold-=brief;dt-=brief*.79
 }
 let left=dt
 while(left>0&&f.active){const part=Math.min(.0334,left);f.tick(part);left-=part}
 if(drill){
  TouchTrial.tick()
  if(f.result){TouchTrial.report(f,true);return}
 }
 if(f.result&&!f.paid){
  f.award=settleCrown(G,f)
  f.linger=.88;save()
 }
 crownPainter.draw(dt);kingHud()
 if(f.result&&(f.linger-=dt)<=0){
  leaveKing();kingResult(f)
 }
}
function kingResult(f){
 const {result:r,award:a,region:i,rank,mode}=f
 const rush=mode==='rush',gate=mode==='gate'
 if(!rush){kingPick=i;kingRank=rank;kingMode=gate&&!r.won?'gate':'single'}
 if(!a){kingLobby();return}
 if(!r.won){
  const m=f.lastMiss,timeout=r.reason==='timeout'
  const reason=timeout?'時間到':m.early?'太早擋劍':'失守 · '+CrownMoves[m.kind].name
  const tip=timeout?'避完一組連招，點首領追擊，再放「'+G.job.skills[3]+'」。裝備強啲，反擊期就斬得快啲。':CrownMoves[m.kind].tip
  open('再戰一場',kingArt(i,'<small>'+f.boss.name+' · 已斬破 '+f.segment+' / '+f.chains.length+' 段</small><h2>'+reason+'</h2><p>'+tip+'</p>')+
   '<small>裝備同主線進度已保留。'+(a.lost?'失去未開嘅 '+a.lost+' 個寶匣。':'')+'</small>'+
   (rush?main('rushCreate','重新連戰 · 三條命'):main('kingStart','再打一次'))+
   button('kingBack','返回試煉')+button('close','回到地圖'),'kingResult')
  return
 }
 const medals=['過關',r.clean?'無傷':'',r.swift?'速勝':'',f.perfect?'極限拆招':''].filter(Boolean).join(' · ')
 const report=gate?throneNames[rank]+'通關 · '+G.title:rush&&a.banked?'六王全勝 · 已開 '+a.banked+' 匣':a.first?'首次擊敗':a.beat?'刷新紀錄':'首領伏誅'
 const extra=a.power>0?'戰力 +'+fmt(a.power):'裝備魂 +'+fmt(a.items.reduce((t,v)=>t+v.grade+1,0))
 const next=i<5?i+1:0
 open(report,kingArt(i,'<small>'+medals+'</small><h2>'+kingTitle(i)+'　'+r.time.toFixed(1)+' 秒</h2><p>'+CrownLords[i].final+'</p>','compact')+
  '<div class="kingRecord">'+kingStars(a.stars)+'<small>最快 '+a.rec.best.toFixed(1)+' 秒 · 累計 '+a.rec.wins+' 勝</small></div>'+
  kingLoot(a.items)+'<h2>'+extra+'　靈玉 +'+fmt(a.jade)+'</h2><small>共 '+a.items.length+' 件 · 沿用自動穿戴同回收設定</small>'+
  (rush&&S.crown.run?main('rush','下一戰或收匣 · '+S.crown.run.pool+' 個至尊寶匣'):
   gate&&waitingKings(S).length?main('kings','其餘尾王 · '+waitingKings(S).length+' 個'):
   !rush&&rank<2?main('levelUpKing','挑戰'+CrownRanks[rank+1]+' · '+kingTitle(i)):main('rush','六王連戰'))+
  row(button('lord:'+next,'下一王',''),button('gear','神裝',''),button('kingBack','試煉',''))+
  button('close','回到地圖'),'kingResult')
}
function kingAction(k,i,z){
 if(crownFight){
  if(k==='kingPause')pauseKing()
  if(k==='kingResume'&&menu==='kingPause')close()
  if(k==='kingSound'&&menu==='kingPause'){toggleSound();close();pauseKing()}
  if(k==='kingLeave'&&menu==='kingPause'){
   if(crownFight.mode==='rush')S.crown.run=null
   leaveKing();kingBoard()
  }
  return true
 }
 if(G.social.war||G.social.duel)return false
 switch(k){
  case 'kings':kingLobby();break
  case 'kingGate':kingGate(i,z);break
  case 'kingAuto':{
   G.cancel()
   if(sealedGate(S,{n:kingMap(kingPick),d:kingRank>0})){
    G.auto=1;close();toast('繼續推圖 · 野外尾王要親手突破');break
   }
   if(G.enter(kingMap(kingPick),kingRank>0,kingRank===2)){
    G.auto=1;close();toast(G.sweepBoss?'神裝達標 · 出戰尾王':'繼續推圖刷裝 · 達標後自動返嚟打王')
   }
   break
  }
  case 'lord':kingLobby(i);break
  case 'kingRank':if(crownUnlocked(S,kingPick,i)){kingRank=i;kingBoard()}break
  // The four outland puzzle keys may still be releasing as the hunt ends.
  // Never route those inputs to the independent three-seal challenge.
  case 'kingSeal':
   if(menu==='kingBoard'&&CrownLords[kingPick]&&CrownSeals[i]){kingSeal=i;kingBoard()}
   break
  case 'kingBook':kingBook();break
  case 'kingBack':kingLobby(kingPick===null?0:undefined);break
  case 'kingStart':startKing({region:kingPick,rank:kingRank,seal:kingSeal,mode:kingMode});break
  case 'levelUpKing':kingMode='single';kingRank=Math.min(2,kingRank+1);kingBoard();break
  case 'kingCancel':kingLoading++;if(S.crown?.run)rushPanel();else kingBoard();break
  case 'rush':rushPanel();break
  case 'rushCreate':startRush(S);rushPanel();break
  case 'rushPlay':prepareRush(S,i);startKing(rushOptions(S));break
  case 'rushCash':takeRush();break
  default:return false
 }
 return true
}
function bossKitPage(){
 const inBattle=G.type===8&&!G.kingReady&&!G.q.done&&G.leader
 const next=kingMap(G.region)
 open('打王裝備要求','<h2>'+G.title+' · '+(inBattle?G.leader.name:'地區首領')+'</h2>'+loadoutCheck(G.bossRule,G.needsSeal)+
  (inBattle?main('guide',G.sweepBoss?'追擊首領':'手動追擊 · 近身撳技能'):'')+
  (S.n===next?'':'<hr><h2>'+throneNames[G.gateRank]+'尾王 · '+kingTitle(G.region)+'</h2>'+loadoutCheck(bossNeed(next,S.raid,S.hard),sealedGate(S,{n:next,d:S.raid})))+
  (!S.raid?'<hr><h2>越境首領 · '+WildNames[G.wildId]+'</h2>'+loadoutCheck(G.wildRule):'')+
  '<p>每件裝計本身力量，鍛造每級再加 18 點裝力，最多加嗰件裝嘅 35%。神裝值仲計埋裝備魂。掛機打噩夢尾王，亦要睇身上六件裝未計鍛造嘅原裝戰力。</p>'+
  '<small>想提早過關，點首領追擊，邊打邊放技能。低裝打地區或越境首領，隔幾秒要親手撳一次攻擊先破到盾。章節尾王要入場拆招。</small>'+
  row(button('gear','神裝',''),button('forge','鍛造',''),button('modes','掛機',''))+button('close','返回地圖'),'bossKit')
}
