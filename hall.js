'use strict'
// One overlay for the existing world. Changing a tab never copies the hero,
// creates a second simulation, travels or resets the active encounter.
const Hall=(()=>{
 const tabs=['總覽','裝備','掛機','隊伍','世界','設定']
 let tab=-1,filter=-1,page=0,spares=false,selection=null
 const size=8
 const section=[
  ['info','pet','skills','growth','journey'],
  ['bag','gear','recycle','forge','codex','fitting','looks','arts','relicHall','relicBook','temper','relicInfo','claimRelic'],
  ['modes','bossKit'],
  ['guild','crew','peer','battlelog','ring','pk','siege','claims'],
  ['mini','atlas','atlasD','mission','daily','fieldHall','bounty','bestiary','relics','kingLobby'],
  ['settings','vault']
 ]
 const pill=(op,label,on=false,off=false)=>'<button data-op="'+op+'" class="chip'+(on?' active':'')+'"'+(off?' disabled':'')+'>'+label+'</button>'
 const visual=(key,img,title,note='')=>'<button data-op="'+key+'" class="entryIcon"><img alt="" src="'+img+'.webp"><span>'+title+(note?'<small>'+note+'</small>':'')+'</span></button>'
 const grid=items=>'<div class="hallGrid">'+items.map(a=>visual(...a)).join('')+'</div>'
 const strip=(...items)=>'<div class="choices">'+items.join('')+'</div>'
 const head=(text,note='')=>'<div class="hallHead"><b>'+text+'</b><span>'+note+'</span></div>'
 const stats=()=>'<div class="hStats"><span>'+G.job.name+'　Lv.'+S.level+'</span><b>戰力 '+fmt(G.rating)+'</b><span>金 '+fmt(S.gold)+'　玉 '+fmt(S.jade)+'</span></div>'
 function mount(id,canClose){
  // Critical choices, training and encounters keep their original input guards.
  if(!canClose||['classes','away','working','reward','tide'].includes(id))tab=-1
  const active=tab>=0
  if(active&&id!=='hall'){
   const matched=section.findIndex(group=>group.includes(id))
   if(matched>=0)tab=matched
  }
  $('shade').classList.toggle('inHall',active)
  $('panel').classList.toggle('hallPage',active&&id==='hall')
  $('hallRail').hidden=!active
  if(active)html('hallRail',tabs.map((name,i)=>'<button data-op="hall:'+i+'" aria-current="'+(i===tab?'page':'false')+'">'+name+'</button>').join(''))
 }
 function exit(){tab=-1;mount('',false)}
 function blade(detail){
  const a=temperOffer(S),v=a.weapon,[gold,jade]=price(0),n=a.n
  const attr=S.forge[0]+' 鍛 · '+G.stars[0]+' 星 · 淬刃 '+n+' 階'
  const current=v?v.power+a.gain+40*S.forge[0]+22*G.stars[0]:0
  let info='<section class="hallBlade"><div class="bladeTitle">'+
   '<img alt="" src="'+(v?gearImg(v):'ui2')+'.webp"><span><b>'+(v?gearTitle(v):'未裝備武器')+'</b><small>'+attr+'</small></span>'+
   '<strong>'+(v?'+'+fmt(current):'空位')+'<small>神裝值</small></strong></div>'
  if(!v)return info+'<small>裝上'+G.job.parts[0]+'就可以累積斬數。</small>'+strip(pill('focusLoot:0','掛機追武器'),pill('hall:1','查看裝備',true))+'</section>'
  if(detail)info+='<small>武器戰力 '+v.power+'　淬刃 +'+a.gain+'　'+G.job.stat+' +'+n*2.5+'%<br>鍛造每級加 40 神裝值。淬刃每階加 8% 武器戰力同 2.5% '+G.job.stat+'。換同職武器保留進度。</small>'
  info+=strip(pill('bladeForge','鍛造 +1<small>'+fmt(gold)+' 金 · '+jade+' 玉</small>',true,S.gold<gold||S.jade<jade),
   pill('hone',a.need?'淬刃 '+(n+1)+' 階<small>'+(a.hits<a.need?a.hits+' / '+a.need+' 斬':fmt(a.cost)+' 金 · '+a.jade+' 玉')+'</small>':'淬刃圓滿',a.ready,!a.ready))
  if(detail&&a.need)info+='<small>下階要 '+a.need+' 斬、'+fmt(a.cost)+' 金同 '+a.jade+' 玉，可再加 '+(a.next-a.gain)+' 武器戰力。</small>'
  return info+'</section>'
 }
 function autoCard(detail){
  const p=G.growth,count=p.idleDry||0,disabled=!!(G.roads?.active||G.social.street.red||G.vaultFull&&!G.auto)
  const target=p.huntSlot??-1
  const summary='神裝 '+(p.idleDivine||0)+'　至尊 '+(p.idleSupreme||0)
  let s='<section class="hallAuto">'+head('掛機收穫',summary)+
   '<div class="hMeter"><i style="width:'+Math.min(100,count*100/idleGuarantee)+'%"></i></div>'+
   '<div class="hallHint"><span>神裝保底 '+count+' / '+idleGuarantee+' 斬</span><span>至尊 '+(p.idleStreak||0)+' / 5 件</span></div>'
  if(detail){
   s+='<small>掛機最多 150 斬出一件神裝或以上，每五件至少一件至尊。離線結算一樣計。自動穿戴只換更強嘅裝備，神裝同至尊全部保留。</small>'+
    head('優先收集',target===-1?'所有部位':G.job.parts[target])+
    '<div class="hallSlots">'+['不限',...G.job.parts].map((v,i)=>pill('focusLoot:'+(i-1),v,target===i-1)).join('')+'</div>'+
    strip(pill('huntMode:1','推圖',S.mode!==2),pill('huntMode:2','留圖',S.mode===2),pill('huntWear','自動穿戴 '+(S.wear?'開':'關'),S.wear))
  }
  s+=strip(pill('hallRun',G.vaultFull?'保管空間已滿':disabled?'收刀脫戰先掛機':G.auto?'停止掛機':'開始'+(S.mode===2?'留圖':'推圖'),true,disabled),
    pill('stock','神裝寶庫 · '+divineStock(S).length))
  if(detail){
   const stock=divineStock(S),last=(p.found||[]).filter(v=>v.idle).map(r=>stock.find(it=>it.uid===r.uid)).filter(Boolean)
   if(last.length)s+='<div class="hFound">'+head('最近拾取','撳裝備查看')+last.slice(0,4).map(v=>
    '<button data-op="hRecent:'+v.uid+'"><img alt="" src="'+gearImg(v)+'.webp"><span style="color:'+Colors[v.grade]+'">'+Qual[v.grade]+' · '+gearTitle(v)+'</span><b>'+v.power+' 〉</b></button>'
   ).join('')+'</div>'
  }
  return s+'</section>'
 }
 const weaponLinks=[['gear','ui0','穿戴'],['forge','ui2','鍛造'],['bag','i0','行囊'],['arts','sk3','戰技'],['relicHall','e0','神器閣'],['temper','arm0','洗練'],['codex','small/book','裝備圖鑑'],['fitting','class0','試穿試招']]
 function storage(){
  const stock=divineStock(S)
  const spare=g=>!g.lock&&!inWardrobe(S,g)&&g.futureSet==null
  const all=stock.filter(g=>(filter<0||g.slot===filter)&&(!spares||spare(g)))
  const max=Math.max(0,Math.ceil(all.length/size)-1)
  page=clamp(page,0,max)
  const selected=all.find(v=>v.uid===selection)
  return '<section class="storage">'+head('神裝寶庫',stock.length+' 件 · 當前職業')+
   '<small>穿戴、套裝庫、行囊同滿袋保管嘅實物只計一次。全職業額外保管 '+storedSpares(S)+' / '+spareReserve+'，滿額會停掛機。</small>'+
   '<div class="hallSlots">'+['全部',...G.job.parts].map((v,i)=>pill('hFilter:'+(i-1),v,filter===i-1)).join('')+'</div>'+
   strip(pill('hSpare',spares?'顯示全部':'可回收散件',spares),pill('bag','行囊 '+S.bag.length+'/40'),pill('best','一鍵最強',true))+
   (selected?'<div class="selection"><strong>'+itemLabel(selected)+'</strong>'+pieceNote(selected)+strip(
     pill('hEquip:'+selected.uid,'穿上',true,sameEquipment(S.equipped[selected.slot],selected)||selected.futureSet!=null),
     pill('hLock:'+selected.uid,selected.lock?'解鎖':'上鎖'),pill('hSell:'+selected.uid,'回收',false,!spare(selected)))+'</div>':'')+
   '<div class="stockList">'+(all.slice(page*size,(page+1)*size).map(v=>{
     const worn=sameEquipment(S.equipped[v.slot],v)
     return '<button data-op="hPick:'+v.uid+'" class="'+(selection===v.uid?'picked':'')+'"><img src="'+gearImg(v)+'.webp" alt=""><span><b style="color:'+Colors[v.grade]+'">'+Qual[v.grade]+' · '+gearTitle(v)+'</b><small>'+Masks[v.mod]+'　'+(v.lock?'鎖定':worn?'穿戴中':inWardrobe(S,v)?'套裝庫':'保管中')+'</small></span><strong>'+v.power+'</strong></button>'
   }).join('')||'<small>呢個分類暫時未有裝備。</small>')+'</div>'+
   (max?strip(pill('hPage:-1','上一頁',false,!page),'<span>'+(page+1)+' / '+(max+1)+'</span>',pill('hPage:1','下一頁',false,page>=max)):'')+
   (spares&&all.length?pill('hSell:0','回收本頁散件 · '+Math.min(size,all.length-page*size)+' 件'):'')+'</section>'
 }
 function team(){
  const F=G.social,D=F.data,ids=D.team
  const render=(v,member)=>'<div class="mate"><img alt="" src="hero'+v.icon+'.webp"><span>'+v.name+'<small>'+jobsLine(v)+'</small></span>'+
   pill('member:'+v.id,member?'離隊':v.dead?'休養':'邀請',!member,!member&&(ids.length>=4||v.dead))+'</div>'
  const candidates=F.list.filter(v=>!v.side&&!ids.includes(v.id)).sort((a,b)=>Number(!!a.dead)-Number(!!b.dead)||dist(a,G.hero)-dist(b,G.hero))
  return head('同行小隊',guildTag(S,F.clan)+'　'+(ids.length+1)+' / 5')+
   strip(pill('hFill','一鍵組滿',true,ids.length>=4),pill('hOrder:0','主動出擊',D.order===0),pill('hOrder:1','貼身守護',D.order===1))+
   '<small>三角煞　兩名隊友夾住追兵，每第三刀橫掃可合擊一人，傷害 +28%。冷卻 2.4 秒。</small>'+
   ids.map(id=>F.list[id]).filter(Boolean).map(v=>render(v,true)).join('')+
   grid([['guild','crest3','行會'],['pk','crest4','對戰'],['siege','fort0','攻守城'],['crew','hero1','隊務']])+
   head('附近冒險者','點邀請直接入隊')+candidates.map(v=>render(v,false)).join('')
 }
 function world(){
  const steps=walkSteps(),d=G.roads?.d
  return head(G.roads?.city?G.roads.place():G.title,'六境 · 赤沙城')+
   (G.roads?.enabled&&!G.roads.city?marketGuide(steps):'')+
   grid([['mini','ui1','附近地圖'],['atlas','a/t0','六境'],['raids','ui5','副本'],['mission','a/n0','任務'],
    ['daily','hunt1','異境獵場'],['fieldHall','b1','野外爭王'],['kings','b3','六王試煉'],['bounty','b5','野外懸賞'],
    ['guild','crest3','行會'],['siege','fort0','攻守城'],['red','crest4','開紅'],['ring','crest5','擂台'],
    ['journey','small/book','江湖誌'],['bestiary','a/m5','怪獸圖鑑'],['relics','i5','六境神器'],['battlelog','crest1','戰報']])+
   (d?head(d.invincible?'天下無敵':'天下連斬','最佳 '+fmt(d.best)+' · 今仗 '+fmt(d.total)+' 斬')+
    '<small>'+(d.firstCrown?'登基後手動普攻或主動招式直接擊殺野外敵人，可以續連斬。野外限 18 秒、街頭 8 秒，掛機唔計。':'登基後可以喺野外繼續挑戰萬人斬。')+
    '50 加快普攻，100 擴闊刀氣，300 縮短冷卻，500 狂暴，1,000 覺醒，3,000 普攻有震波。萬斬永久獲得「天下無敵」。</small>':'')+
   head('步行導航','撳目的地起行')+'<div class="hallRoutes">'+steps.map((e,i)=>pill('walk:'+i,e.name,false,!!e.locked)).join('')+'</div>'
 }
 function partyStatus(){
  const f=G.social,t=f.data.team,filled=t.length>=4
  const seats=Array.from({length:4},(_,i)=>{
   const v=f.list[t[i]]
   return v?'<img src="hero'+v.icon+'.webp" alt="'+v.name+'"'+(v.dead?' class="resting"':'')+'>':'<i></i>'
  }).join('')
  return '<div class="hParty"><b>小隊 '+(t.length+1)+'/5</b><span>'+seats+'</span>'+
   (filled?pill('hOrder:'+(f.data.order===1?0:1),f.data.order===1?'守護 ⇄':'出擊 ⇄'):pill('hFill','一鍵組滿'))+'</div>'
 }
 function overview(){
  return stats()+blade(false)+autoCard(false)+partyStatus()+
   grid([['best','ui0','一鍵最強'],['skills','sk'+G.job.icons[2],'技能'],['growth','ui2','升級'],['pet','a/n'+S.pet,'靈獸'],
    ['info','class'+S.job,'角色'],['relicHall','e0','神器'],['journey','small/book','江湖誌'],['vault','crest1','存檔']])+
   '<small class="hallEdition">'+edition+'</small>'
 }
 function show(i=0,keep=false){
  if(!tabs[i]||!S.chosen||drill||crownFight)return
  if(G.contest||G.social.war||G.social.duel||G.social.street.battle){
   // A ranked battle keeps its own orders and restrictions, but a player
   // can still turn down rendering cost without withdrawing or changing gear.
   action(G.contest?'fieldStatus':G.social.street.battle?'redReport':'guild')
   const panel=$('panel')
   if(menu&&!panel.querySelector('[data-op="fastDisplay"]')){
    panel.querySelector('h1')?.insertAdjacentHTML('afterend',
     '<div class="battleScreen">'+pill('fastDisplay',BattleDisplay.label())+pill('showRate',FrameMeter.label())+'</div>')
   }
   return
  }
  if(menu==='vault')SaveDesk.dismiss()
  const top=keep?$('panel').scrollTop:0
  tab=i
  if(i===5){settings();return}
  const body=i===0?overview():i===1?stats()+blade(true)+strip(pill('stock','神裝寶庫 · '+divineStock(S).length),pill('best','一鍵最強',true))+grid(weaponLinks):
   i===2?autoCard(true)+grid([['growth','ui2','自動升級'],['skills','sk2','自動技能'],['bossKit','b0','打王門檻'],['modes','ui1','掛機詳情']]):i===3?team():world()
  open(['江湖總覽','武器與神裝','自動掛機','隊伍與行會','六境戰線'][i],body,'hall')
  $('panel').scrollTop=top
 }
 function stock(reset=false){
  if(reset){spares=false;page=0;filter=-1;selection=null}
  tab=1;open('我的收藏',storage(),'hall')
 }
 function sales(uid){
  const available=divineStock(S).filter(v=>!inWardrobe(S,v)&&!v.lock&&v.futureSet==null&&(filter<0||v.slot===filter))
  return uid?available.filter(v=>v.uid===uid):spares?available.slice(page*size,(page+1)*size):[]
 }
 function report(message){
  const target=$('panel').querySelector('.hallBlade,.storage,.hParty,h1')
  if(!target)return
  const note=document.createElement('div')
  note.setAttribute('role','status')
  note.className='hallNote'
  note.textContent=message
  target.after(note)
 }
 function equipped(before){
  if(tab<0)return false
  if($('panel').querySelector('.storage')){selection=null;stock()}
  else show(tab,true)
  const change=G.rating-before
  report('已配搭最強裝備 · 戰力 '+fmt(G.rating)+(change?'（'+(change>0?'+':'')+fmt(change)+'）':''))
  return true
 }
 function handle(k,i){
  if(k==='hall'){initSound();show(Number.isInteger(i)?i:0);return true}
  if(k==='fastDisplay'||k==='showRate'){
   // Do not reopen the menu, save over the offline timestamp or drop focus.
   const item=$('panel').querySelector('[data-op="'+k+'"]')
   if(!menu||!item)return true
   if(k==='fastDisplay'){
    BattleDisplay.fast=!BattleDisplay.fast
    item.textContent=BattleDisplay.label()
    crowdResolution(0);P.draw(0)
   }else{
    FrameMeter.toggle($('frameStats'));item.textContent=FrameMeter.label()
   }
   return true
  }
  if(k==='stock'){stock(true);return true}
  if(tab<0)return false
  const F=G.social,p=G.growth
  switch(k){
   case 'hone':case 'bladeForge':{
    const before=G.rating,hone=k==='hone'
    if(hone?G.temper():upgradeSlot(0)){
     if(hone)sound('loot')
     show(tab,true)
     report((hone?'淬刃 '+p.temper+' 階':'武器鍛造 +'+S.forge[0])+' · 戰力 +'+fmt(G.rating-before))
    }
    break
   }
   case 'focusLoot':if(i>=-1&&i<6){p.huntSlot=i;show(2,true)}break
   case 'huntMode':if(i===1||i===2){S.mode=i;G.waitForGear=false;if(G.auto)G.auto=i;show(2,true)}break
   case 'huntWear':S.wear=!S.wear;show(2,true);break
   case 'hallRun':toggleAuto(G.auto?0:1);break
   case 'member':if(F.list[i]&&(!F.list[i].dead||F.data.team.includes(i)))F.invite(i);show(3,true);break
   case 'hFill':F.fill();show(tab,true);break
   case 'hOrder':
    if(i===0||i===1){
     F.data.order=i
     for(const v of F.list)if(v.side){v.think=0;v.goal=null}
     show(tab,true)
    }
    break
   case 'hRecent':{
    const at=divineStock(S).findIndex(v=>v.uid===i)
    if(at<0){show(2);break}
    filter=-1;spares=false;page=Math.floor(at/size);selection=i
    stock();break
   }
   case 'hSpare':spares=!spares;selection=null;page=0;stock();break
   case 'hFilter':filter=i;selection=null;page=0;stock();break
   case 'hPage':page+=i;selection=null;stock();break
   case 'hPick':selection=selection===i?null:i;stock();break
   case 'hLock':case 'hEquip':{
    const v=divineStock(S).find(g=>g.uid===i)
    if(!v||v.futureSet!=null)break
    if(k==='hLock')toggleLock(v)
    else equip(v)
    stock();break
   }
   case 'hSell':case 'hConfirm':{
    const items=sales(i),gold=items.reduce((sum,g)=>sum+g.power,0)
    if(!items.length){stock();break}
    if(k==='hSell'){
     open('回收散件？','<p>'+items.map(v=>Qual[v.grade]+' · '+gearTitle(v)+'　'+v.power).join('<br>')+'</p><small>只回收上面列出嘅散件。五分鐘內可以去行囊撤銷，會取代上次回收紀錄。</small>'+main('hConfirm:'+i,'確認回收 · '+gold+' 金')+button('hCancel','取消'),'hall')
    }else{
     S.bag=S.bag.filter(v=>!items.includes(v))
     if(S.vaultGear)S.vaultGear=S.vaultGear.filter(v=>!items.includes(v))
     S.gold+=gold;S.recycled={time:Date.now(),job:S.job,items,gold}
     selection=null;stock()
    }
    break
   }
   case 'hCancel':stock();break
   default:return false
  }
  return true
 }
 return {show,mount,exit,handle,equipped,get active(){return tab>=0}}
})()
