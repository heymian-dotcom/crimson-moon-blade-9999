'use strict'
const huntRoute=()=>['#daily','#codex'].includes(location.hash)?location.hash.slice(1):''
let viewedHunt=-1,viewedDepth=1,huntRequest=huntRoute(),atlasJob=0,atlasFilter=0,atlasRegion=-1,atlasScroll=0,huntTab=0,lastHuntDay=-1,lastHuntTick=-1,sealMarkup=''
const relicSlots=[0,1,2,3,4,5]
const huntBack=['bg3','bg1','bg','bg3','bg2','bg4']
const emblem=(id)=>'b'+(id+9)+'.webp'
const itemCount=job=>Object.keys(S.codex[job]).length
const foundCount=(job,set)=>relicSlots.filter(i=>S.codex[job][6*set+i]).length
function seasonClock(now){
 const remain=Math.ceil(((huntDay(now)+1)*86400000-now-28800000)/1000)
 return [Math.floor(remain/3600),Math.floor(remain/60)%60,remain%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function updateDaily(){
 const now=Date.now(),sec=Math.floor(now/1000)
 if(sec===lastHuntTick)return
 lastHuntTick=sec
 if(lastHuntDay!==huntDay(now)){
  if(menu==='daily')dailyBoard(huntTab)
  else if(menu==='huntInfo')showHunt(viewedHunt,viewedDepth)
 }
 if($('dailyClock'))el('dailyClock',seasonClock(now))
}
function dailyBoard(tab=0){
 const now=Date.now(),day=lastHuntDay=huntDay(now),ids=featuredIds(day),first=firstHunts(S,day)
 const record=huntLedger(S),won=Object.keys(record.depth).length
 huntTab=tab
 const tickets=record.orders?' · 自選令 ×'+record.orders:''
 const tabs='<div class="huntTabs">'+['今日三王','全境 18 王','裝備圖鑑'].map((label,i)=>button(i===2?'codex':'daily:'+i,label,i===tab?'selected':'')).join('')+'</div>'
 const list=tab?Outlands.map(r=>r.id):ids
 let body=tab?'<div class="huntIndex">':'<div class="huntList">'
 for(const id of list){
  const def=Outlands[id],featured=ids.includes(id),done=first.includes(id),best=record.depth[id]||0
  const color=def.tone.hue,style=' style="--glow:'+color+';--vista:url('+huntBack[def.region]+'.webp)"'
  const note=featured?(done?'首勝已領':'首勝雙獎'):best?'最高 '+best+' 重':'未攻克'
  const count=foundCount(S.job,id+6)
  body+='<button class="huntCard" data-op="huntInfo:'+id+'"'+style+'><img src="'+emblem(id)+'" alt=""><span><small>'+def.map+'</small><strong>'+def.boss+'</strong><small>'+def.set+' '+count+'/6'+(tab?'':'　·　'+fieldArtNames[huntOmen(id,day)])+'</small></span><em class="'+(done?'got':'')+'">'+note+'</em></button>'
 }
 body+='</div>'
 const meta='<div class="huntStrip"><div><b>'+(tab?'已擊破 '+won+' / 18':'今日首勝 '+first.length+' / 3')+'</b><small>香港時間 00:00 輪換</small></div><strong id="dailyClock">'+seasonClock(now)+'</strong></div>'
 const hint=tab?'初勝解鎖下一重。每重都加強王同裝備，第三重起再加一道封印。':'輪值王首勝保送兩件專屬裝，優先補缺。'+(first.length===3?'今日已攞自選令。':'打齊三隻再送一枚自選令。')
 open('異境獵場',tabs+meta+body+'<p class="huntText">'+hint+'</p>'+row(button('codex','圖鑑 '+itemCount(S.job)+'/144'+tickets,'main'),button('huntRules','爭王規則','')),'daily')
}
function huntRules(){
 open('獵場規則','<h2>點樣先有專屬裝？</h2><p>撳「追王」出手。平時要撳普攻或技能續破盾，掛機同離線唔會打到異境王。你要親自打出至少 16% 傷害、解開全部封印，同隊總傷害贏過其他行會先有保送獎。</p><h2>兩次失手就要撤退</h2><p>見到封印，跟指示點符或等金光。破印後怒氣即滿，趁王破防出絕技。兩次破印超時、兩次倒地或戰鬥超過 165 秒就要再試。集齊本職原有 36 件裝備可以直接揀第六重。</p><h2>點樣追裝？</h2><p>每次合資格勝出，優先送一件寶庫缺少嘅裝。地上六件仲有一件專屬裝，要鬥快執。每日三王按入場嗰日計，三隻都首勝就可以喺圖鑑自選一件已攻克嘅裝。各職業獨立計算。</p>'+main('daily:'+huntTab,'返獵場'),'huntRules')
}
function showHunt(id,level){
 const def=Outlands[id],day=huntDay(Date.now()),record=huntLedger(S)
 const max=permittedDepth(S,id),d=clamp(level||(record.depth[id]||0)+1,1,max)
 viewedHunt=id;viewedDepth=d;lastHuntDay=day
 const featured=featuredIds(day).includes(id),due=featured&&!firstHunts(S,day).includes(id)
 const extra=featured?'<small class="omen">今日加招 · '+fieldArtNames[huntOmen(id,day)]+'　'+fieldArtTip[huntOmen(id,day)]+'</small>':''
 const header='<div class="huntArt" style="--glow:'+def.tone.hue+';--vista:url('+huntBack[def.region]+'.webp)"><img src="'+emblem(id)+'" alt=""><div><small>'+def.map+'</small><strong>'+def.boss+'</strong><small>'+def.deck.map(k=>fieldArtNames[k]).join(' · ')+'</small></div></div>'
 const steps=def.seals.map(i=>sealNames[i]).concat(d>=3?['變陣']:[])
 const opts=max===1?'<div class="huntLevel"><b>第一重</b><span>首勝解鎖第二重</span></div>':'<div class="huntLevel">'+button('huntInfo:'+id+':'+Math.max(1,d-1),'−','')+'<b>第 '+d+' 重　'+(d===1?'初戰':d<5?'強敵':'絕境')+'</b>'+button('huntInfo:'+id+':'+Math.min(max,d+1),'+','')+'</div>'
 open('討伐令',header+extra+opts+
  (d>=6?'<small class="omen">追魂雷 · 兩秒內離開雷印，避開回 18 怒</small>':'')+
  '<small class="huntHint">'+steps.join('　◆　')+'<br>護衛 · '+sentryNames[id]+'（'+sentryEffect[id%3]+'）</small>'+
  '<p class="huntText">撳「追王」開打。手動破印，親手打出 16% 並贏過敵會。兩次倒地或兩次破印超時就要撤退。</p>'+
  main('huntStart:'+id+':'+d,'入場爭王　·　'+(due?'首勝送兩件':'勝出送一件'))+
  (max>=6&&d<6?button('huntInfo:'+id+':6','已解鎖絕境 · 直挑第六重'):'')+
  '<h2>'+G.job.names[id+6]+'　'+foundCount(S.job,id+6)+'/6</h2>'+relicGrid(S.job,id+6)+
  '<small class="huntHint">'+def.traits.map(t=>t[0]).join('　·　')+'</small>'+
  row(button('daily:'+huntTab,'換王',''),button('codex','裝備圖鑑','')),'huntInfo')
}
async function launchHunt(id,d){
 if(!Outlands[id]||G.contest)return
 if(G.stun||G.wait){close();toast('等復活或任務結算後再入場');return}
 const r=Outlands[id],ticket=++fieldLoading
 const files=['b'+(9+id),'strike'+id,'guard'+id,'bursts','volley',...relicSlots.map(slot=>gearImg({set:id+6,job:S.job,slot}))]
 open('前往'+r.map,'<div class="huntLoading"><img src="'+emblem(id)+'"><small>正在集結人馬…</small></div>'+button('stopField','取消'),'huntLoading',false)
 await Promise.race([Promise.all(files.map(loadAsset)),new Promise(resolve=>setTimeout(resolve,6500))])
 if(ticket!==fieldLoading||menu!=='huntLoading')return
 if(!enterOutland(G,id,d)){dailyBoard(huntTab);return}
 preload();P.fx=[];P.pet=null;P.resize(P.w,P.h)
 close()
}
function huntResult(f){
 const r=f.expedition,reward=r.credit,items=r.prizes.concat(f.taken)
 const title=reward?'異境制霸':r.broken?'封印反噬':f.reason==='timeout'?'時間已到':f.reason==='withdraw'?'已撤離':f.won?'助攻奪王':f.top?f.top+' 奪王':'重傷回營'
 const result=reward?(r.order?'三王首勝 · 自選令 +1':r.first?'今日首勝 · 雙份專屬裝':'專屬神裝已收下'):'需要我方奪王，同時親手打出 16% 傷害。'
 const prize=items.map(o=>'<div><img src="'+gearImg(o)+'.webp" alt="'+gearTitle(o)+'"><small style="color:'+Colors[o.grade]+'">'+Jobs[S.job].parts[o.slot]+'</small></div>').join('')
 const id=r.id
 open(title,'<div class="fieldPrize"><small>'+r.def.map+' · '+r.def.boss+'　'+r.depth+' 重</small>'+
 '<div class="fieldNotch"><span>手動 <b>'+Math.floor(100*f.personal/f.boss.max)+'%</b></span><span>破印 <b>'+r.passed+'/'+r.steps.length+'</b></span><span>倒地 <b>'+f.deaths+'/2</b></span></div>'+
 '<h2>'+result+'</h2>'+(reward?'<small>'+r.prizes.map(gearTitle).join('、')+'</small>':'')+
 (prize?'<div class="fieldTray">'+prize+'</div>':'')+
 row(button('huntInfo:'+id+':'+(r.depth+Number(!!reward)),reward?'挑戰下一重':'再戰','main'),button('daily','獵場',''),button('codex','圖鑑',''))+
 (f.escaped.length?button('claims','奪寶追擊'):'')+(G.social.data.loot.length?button('reclaim','失裝追討'):'')+
 fieldScore(f)+button('close','返回'+G.title)+'</div>','huntResult')
}

function codexLink(){
 const count=itemCount(S.job)
 return row(button('codex','裝備圖鑑　'+count+'/144','main'),button('daily','異境獵場',''))
}
function relicGrid(job,set,filter=0){
 const worn=job===S.job?S.equipped:S.loadouts[job]?.equipped
 const cells=relicSlots.map(i=>{
  const item={job,set,slot:i},id=itemId(item),have=S.codex[job][id],on=worn?.[i]?.set===set
  const state=on?'穿戴中':have?'已收集':'未收集'
  const hide=filter===1&&have||filter===2&&!have
  return '<button class="relic '+(have?'lit':'unlit')+(on?' worn':'')+(hide?' omit':'')+'" data-op="relicInfo:'+id+':'+job+'" aria-label="'+gearTitle(item)+' '+state+'"><img loading="lazy" src="'+gearImg(item)+'.webp" alt=""><span>'+Jobs[job].parts[i]+'</span>'+(on?'<i>穿</i>':'')+'</button>'
 }).join('')
 return '<div class="relicGrid">'+cells+'</div>'
}
function setText(job,set){
 const r=Outlands[set-6]
 return '兩件氣血 +10%'+(r?'、'+r.traits[0][0]:'')+'。四件攻擊 +10%'+(r?'、'+r.traits[1][0]+'、技能換色':'')+'。六件'+Jobs[job].set
}
function showCodex(job=S.job,filter=0,place=-1,scroll=0){
 atlasJob=job;atlasFilter=filter;atlasRegion=place
 const count=itemCount(job),total=S.codex.reduce((sum,c)=>sum+Object.keys(c).length,0)
 const orders=huntLedger(S,job).orders
 const header='<div class="bookHead"><div><b>'+Jobs[job].name+'　'+count+' / 144</b><small>三職 '+total+' / 432</small></div><div class="bookTrack"><i style="width:'+(count/144*100)+'%"></i></div></div>'
 const buttons=(key,labels,current)=>'<div class="huntTabs">'+labels.map((name,i)=>button(key+':'+i,name,current===i?'selected':'')).join('')+'</div>'
 const tabs=buttons('bookJob',Jobs.map(o=>o.name),job)+buttons('bookType',['全部','未收集','已收集'],filter)
 const regions='<div class="huntTabs regions">'+['全境','赤月','雪魄','幽冥','熔岩','青丘','九霄'].map((name,i)=>button('bookRegion:'+(i-1),name,place===i-1?'selected':'')).join('')+'</div>'
 const sets=[]
 for(let r=0;r<6;r++){
  if(place>=0&&r!==place)continue
  for(const set of [r,6+3*r,7+3*r,8+3*r]){
   const num=foundCount(job,set),def=Outlands[set-6]
   if(filter===1&&num===6||filter===2&&!num)continue
   const action=def?'huntInfo:'+def.id:'baseSource:'+r
   const link=job!==S.job?'轉職查看':def?def.boss+' ›':Realms[r].name+' ›'
   const src=job===S.job?action:'bookRole:'+job
   const color=def?.tone.hue||'#ffce75'
   sets.push('<section class="atlasSet" style="--glow:'+color+'"><div><b>'+Jobs[job].names[set]+' <small>'+num+'/6</small></b>'+button(src,link,'source')+'</div>'+relicGrid(job,set,filter)+'</section>')
  }
 }
 const reminder=job!==S.job?'預覽其他職業 · 轉職後先可以收集':orders?'自選令 ×'+orders+' · 點選已擊破嘅套裝換領':'點裝備睇效果，撳地名或王名去追裝'
 open('裝備圖鑑',header+tabs+regions+'<small class="huntHint">'+reminder+'</small>'+
  (sets.join('')||'<p class="huntText">'+(filter===1?'呢區已經集齊晒！':'暫時未收集到裝備。')+'</p>')+
  row(button('daily','異境獵場','main'),button('gear','神裝寶庫','')),'codex')
 $('panel').scrollTop=scroll
}
function showRelic(id,job){
 const slot=id%6,set=Math.floor(id/6),def=Outlands[set-6],item={slot,set,job}
 const kit=job===S.job?S:S.loadouts[job],kept=kit?.library[id],wear=kit?.equipped[slot]
 const known=S.codex[job][id],n=foundCount(job,set),record=huntLedger(S,job)
 const difference=kept?kept.power-(wear?.power||0):0
 const title=kept?(wear?.set===set?'已穿戴':'已收藏'):known?'曾經擁有':'未收集'
 const status=kept?Qual[kept.grade]+' · '+Masks[kept.mod]+' · '+kept.rank+' 階<br>戰力 '+kept.power+'　'+(difference>0?'↑ '+difference:difference?'↓ '+(-difference):''):known?'圖鑑最高戰力 '+known.power+'<br>寶庫暫時冇呢款裝備':'收集後會記低最高戰力'
 const header='<div class="pieceHero" style="--glow:'+(def?.tone.hue||'#ffe783')+'"><img alt="" src="'+gearImg(item)+'.webp"><div><small>'+Jobs[job].name+' · '+title+'</small><b>'+gearTitle(item)+'</b><small>'+status+'</small></div></div>'
 const source=def?def.map+' · '+def.boss:Realms[set].name+'各區怪物及首領'
 const full=relicSlots.every(i=>kit?.library[set*6+i])
 let actions=job!==S.job?main('bookRole:'+job,'轉職至'+Jobs[job].name+'後收集'):
  main(def?'huntInfo:'+def.id:'baseSource:'+set,def?'追獵 '+def.boss:'前往 '+Realms[set].places[0])
 if(job===S.job&&kept)actions+=row(button('wearRelic:'+id,'穿戴呢件',''),full?button('wearSuit:'+set,'換上全套',''):'')
 if(job===S.job&&def&&record.orders&&record.depth[def.id])actions+=button('claimRelic:'+id,'用 1 枚自選令換領 · 餘 '+record.orders)
 if(job===S.job&&!kept&&S.company.loot.some(o=>o.job===job&&itemId(o.gear)===id))actions+=button('reclaim','追討失裝')
 open('神裝詳情',header+'<h2>'+Jobs[job].names[set]+'　'+n+' / 6</h2><p class="huntText">'+setText(job,set)+'</p><small class="huntHint">'+source+'</small>'+actions+button('bookBack','返回圖鑑'),'relicInfo')
}
function bookAction(k,i,z){
 if(G.contest||crownFight||G.social.war||G.social.duel)return false
 switch(k){
  case 'daily':dailyBoard(i||0);break
  case 'huntRules':huntRules();break
  case 'huntInfo':showHunt(i,Number(z));break
  case 'huntStart':launchHunt(i,Number(z));break
  case 'codex':showCodex();break
  case 'bookRole':classScreen(i);break
  case 'bookJob':showCodex(i,atlasFilter,atlasRegion);break
  case 'bookType':showCodex(atlasJob,i,atlasRegion);break
  case 'bookRegion':showCodex(atlasJob,atlasFilter,i);break
  case 'bookBack':showCodex(atlasJob,atlasFilter,atlasRegion,atlasScroll);break
  case 'baseSource':G.cancel();G.enter(i*6);close();break
  case 'relicInfo':
   atlasScroll=$('panel').scrollTop
   if(menu!=='codex'){atlasJob=S.job;atlasFilter=0;atlasRegion=-1;atlasScroll=0}
   showRelic(i,Number(z));break
  case 'wearRelic':if(S.library[i]){equip(S.library[i]);showRelic(i,S.job)}break
  case 'wearSuit':
   if(relicSlots.every(n=>S.library[i*6+n])){
    S.equipped=relicSlots.map(n=>S.library[i*6+n])
    G.rerate();preload();sound('block');gear()
   }
   break
  case 'claimRelic':
   open('確認換領','<p>用一枚自選令，換領 '+gearTitle({job:S.job,set:Math.floor(i/6),slot:i%6})+'？會按你已通過嘅最高重數鑄造。</p>'+main('redeemRelic:'+i,'確認換領')+button('relicInfo:'+i+':'+S.job,'取消'),'claimRelic')
   break
  case 'redeemRelic':redeemRelic(G,Math.floor(i/6)-6,i%6);showRelic(i,S.job);break
  default:return false
 }
 return true
}
function sealHud(f){
 const p=f?.expedition?.seal,e=$('sealHud')
 e.hidden=!p||!!G.stun
 if(e.hidden){sealMarkup='';return}
 const t=p.type,peek=t===5&&p.limit-p.time<1.28,hot=t===2&&windowOpen(p)
 const key=[t,p.order,p.target,p.done,peek,hot].join('/')
 if(key!==sealMarkup){
  sealMarkup=key
  const captions=['按 1 → 2 → 3','點「真」字，避開「幻」','金光亮起時撳「破」','按 3 → 2 → 1','追住靈核連點 5 次',peek?'記住　'+p.keys.map(n=>p.letters[n]).join('　→　'):'按頭先嘅次序點符']
  const opts=t===2?[0]:t===5?[0,1,2,3]:p.order.filter(n=>t===0||t===3?n<3:true)
  const keys=opts.map(n=>{
   const text=t===1?n===p.target?'真':'幻':t===4?n===p.target?'核':'·':t===5?p.letters[n]:t===2?'破':n+1
   const dim=(t===0||t===3||t===5)&&p.keys.slice(0,p.done).includes(n)
   return button('seal:'+n,text,dim?'etched':hot||t===4&&n===p.target?'shine':'')
  }).join('')
  e.innerHTML='<div><strong>'+captions[t]+'</strong><small>'+p.done+' / '+p.needed+'</small></div><div class="sealKeys">'+keys+'</div><div class="sealBar"><i></i></div>'
 }
 e.classList.toggle('mistake',p.wrong>0)
 e.querySelector('.sealBar i').style.width=clamp(p.time/p.limit*100,0,100)+'%'
}
