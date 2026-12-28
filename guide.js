'use strict'
// The worker runs the same purchase policy as this menu. These settings
// apply across jobs. Points and the six forged slots stay with each job.
const boostText=n=>(100*lessonBonus(n)).toFixed(1)+'%'
function growthLink(){
 const a=S.autoGrow
 return button('growth','自動升級　·　鍛造'+(a.forge?'開':'關')+'　技能'+(a.study?'開':'關'),'wide upgradeLink')
}
function growthReceipt(before){
 const a=S.autoGrow
 return a.spent===before.spent?'':'<br>自動鍛造 '+fmt(a.forged-before.forged)+' 次 · 技能 +'+fmt(a.trained-before.trained)+' 點<br>用咗 '+fmt(a.spent-before.spent)+' 金幣、'+fmt(a.jade-before.jade)+' 靈玉'
}
function showGrowth(note=''){
 const a=S.autoGrow,job=G.job,t=nextTraining(S),f=nextSmith(S),p=S.studies[S.job]
 const switcher=(op,label,on)=>'<button class="wide growthSwitch" aria-pressed="'+on+'" data-op="'+op+'">'+label+'<b>'+(on?'已開':'已關')+'</b></button>'
 const options=[0,1000,10000,100000].map(v=>button('reserve:'+v,v?fmt(v):'全部用',a.reserve===v?'selected':'')).join('')
 const details=job.skills.map((n,i)=>{
  const gold=lessonPrice(p[i]),available=t.free>0&&S.gold>=gold
  return entry('study:'+i,'sk'+job.icons[i],n+'　'+p[i]+' 點','效果 +'+boostText(p[i])+(t.free?'　下次 '+fmt(gold)+' 金':''),
    t.free?available?'加一點':'欠金幣':'已分配',!available)
 }).join('')
 open('自動升級','<div class="growthFunds">'+job.name+'　Lv.'+S.level+'　·　'+fmt(S.gold)+' 金幣　'+fmt(S.jade)+' 靈玉</div>'+
 (note?'<small class="block good" role="status">'+note+'</small>':'')+
 (S.company?.loot?.some(o=>o.job===S.job)?'<small class="block good">有失裝未贖回，自動升級會預留最少 500 金幣。手動消費照常。</small>':'')+
 switcher('growForge','自動鍛造',a.forge)+
 '<small class="block">'+(f?'優先升最低部位 · '+job.parts[f.i]+' +'+S.forge[f.i]+' → +'+(S.forge[f.i]+1)+'<br>需要 '+fmt(f.gold)+' 金幣、'+fmt(f.jade)+' 靈玉':'穿上裝備後可以鍛造，換裝保留等級')+'</small>'+
 '<div class="forgeList">'+job.parts.map((n,i)=>button('forgeSlot:'+i,n+' +'+S.forge[i],'')).join('')+'</div>'+
 switcher('growStudy','自動加技能點　·　餘 '+t.free+' 點',a.study)+
 '<small class="block">每級每個職業有 1 點，平均分畀五招。'+(t.free?'下一點 '+job.skills[t.i]+' 要 '+fmt(t.gold)+' 金幣。':'升級後再加點。')+'</small>'+
 '<hr><b>保留金幣</b><div class="goldOptions">'+options+'</div>'+
 '<small class="block">返回戰場後生效，掛機同離線結算都會升級。保留金額適用於自動同一鍵升級，手動升一級可用餘款。</small>'+
 main('growAll','一鍵升盡裝備同技能')+row(button('forge','鍛造詳情',''),button('skills','技能設定',''))+
 '<hr><h2>技能研習　'+spentPoints(p)+' / '+S.level+'</h2><small>研習加強技能效果，每點亦加 20 熟練度，熟練度滿級後效果仍會提升。</small>'+
 details+button('close','返回戰場'),'growth')
}
function changeGrowth(k,i){
 const y=$('panel').scrollTop,a=S.autoGrow
 let note=''
 switch(k){
 case 'growStudy':a.study=!a.study;break
 case 'growForge':a.forge=!a.forge;break
 case 'reserve':if([0,1000,10000,100000].includes(i))a.reserve=i;break
 case 'growAll':{
  const r=G.improve(true)
  note=r?'鍛造 +'+r.forged+'　技能 +'+r.trained+'　消耗 '+fmt(r.spent)+' 金幣、'+fmt(r.jade)+' 靈玉':'目前冇可升級項目，檢查材料同保留金額'
  break
 }
 case 'study':if(learnPoint(S,i)){G.rerate();note=G.job.skills[i]+' +1'}break
 }
 showGrowth(note);$('panel').scrollTop=y
}

// Each illustration has a permanent number. Field / raid availability is
// computed separately so a daily rare can move without losing its history.
const species=[
 ...[63,64,65].map(id=>({id,group:'rare',key:'m'+id,name:Beasts[id]})),
 ...Beasts.slice(27,63).map((name,i)=>({name,id:i+27,group:'new',key:'m'+(i+27)})),
 ...sentryNames.map((name,id)=>({id,name,group:'guard',key:'guard'+id})),
 ...Beasts.slice(0,27).map((name,id)=>({id,name,group:'local',key:'m'+id})),
 ...WildNames.map((name,id)=>({id,name,group:'wild',key:'w'+id})),
 ...Kings.map((name,id)=>({id,name,group:'king',key:'b'+id})),
 ...Outlands.map(d=>({id:d.id,name:d.boss,group:'lord',key:'b'+(9+d.id)}))
].map((v,i)=>({...v,num:i+1,boss:['wild','king','lord'].includes(v.group)}))
const speciesType={rare:'每日珍獸',new:'新種妖獸',local:'山野妖獸',guard:'異境護衛',wild:'越境首領',king:'鎮境首領',lord:'異境大王'}
const fieldNumbers=Array.from({length:36},(_,i)=>i)
function habitats(v,day){
 const {id,group}=v
 return fieldNumbers.filter(n=>{
  const r=Math.floor(n/6)
  switch(group){
   case 'rare':return rareIndex(n,day)===id-63
   case 'local':return Realms[r].mobs.includes(id)
   case 'new':return Math.floor((id-27)/6)===r
   case 'guard':case 'lord':return Math.floor(id/3)===r
   case 'wild':return wildIndex(n)===id
   case 'king':return KingIds[r]===id||(n%6!==5&&Realms[r].boss[n%6]===id)
  }
 })
}
function habitat(v){
 const {id,group,key}=v,places=habitats(v,huntDay(Date.now()))
 const n=places.includes(S.n)?S.n:places.find(n=>G.open(n))??places[0]
 const r=Math.floor(n/6),name=Realms[r].name
 const common=bowBeasts.has(id)?'遠攻 · 走出落點，再埋身':'近戰 · 拉開距離避開撲擊'
 const data={
  rare:['今日 · '+areaName(n,n===S.n&&S.raid),rareArts[id-63]+' · 必出兩件神裝或以上'],
  new:[name+' · 野外及副本',common],
  local:[name+' · 野外及副本',common],
  guard:[name+' · '+Outlands[id]?.map,'守王時會'+sentryEffect[id%3]+'，先殺護衛'],
  wild:[areaName(n,false)+' · 野外','搶到最高傷害，掉落六件神裝'],
  king:[areaName(n,false)+' · 主線尾關','完成地圖任務，引出守關首領'],
  lord:[Outlands[id]?.map+' · 異境',G.job.names[id+6]+'套裝 · 手動破印爭王']
 }
 let [where,tip]=data[group],label='前往追蹤',op='trackBeast:'+v.num
 if(group==='king'&&KingIds.includes(id)){
  const region=KingIds.indexOf(id)
  where=Realms[region].name+' · 世界首領';tip='定時出沒 · 小心敵會搶王';label='查看王蹤'
 }
 if(group==='lord'){op='huntInfo:'+id;label='查看討伐令'}
 const current=G.mobs.filter(m=>!m.remove&&!m.quest&&!m.ghost&&!m.summon&&speciesKey(m)===key)
 if(current.length&&!v.boss){
  if(current.some(m=>!m.dead))label='追蹤附近'
  else label='重生 '+Math.ceil(Math.min(...current.map(m=>m.dead)))+' 秒'
 }
 return {n,where,tip,label,op,current}
}
function trackBeast(num){
 const v=species[num-1]
 if(!v)return
 const {n,current}=habitat(v)
 if(v.group==='king'){
  const r=KingIds.indexOf(v.id)
  if(r!==-1){enterField(r);return}
  if(!current.length){region=Math.floor(n/6);menu='atlasF';preview(n);return}
 }
 if(v.group==='wild'&&!current.length){action('locate:'+v.id);return}
 if(!current.length){
  if(!G.open(n)){toast('先完成相鄰地圖嘅主線');return}
  G.cancel();G.enter(n)
 }
 const m=G.nearest(G.mobs,G.hero,m=>!m.dead&&!m.ghost&&!m.quest&&!m.remove&&!m.summon&&speciesKey(m)===v.key)
 if(!m){close();toast('等待 '+v.name+' 重生');return}
 if(m.wild){action('hunt');return}
 G.tap(m,m);close();toast('追蹤 '+v.name+' · 推搖桿可接管')
}

const emptyPage=()=>({region:-1,filter:0,page:0,index:0})
let beastPage=emptyPage(),gearPage={...emptyPage(),job:-1}
function setGearPage(job,id=0){
 gearPage={...emptyPage(),job,page:Math.floor(id/6),index:id%6}
}
function catalogPages(gear,page,s,day){
 const {region,filter,job}=page
 if(gear){
  const cards=[]
  for(let set=0;set<setCount;set++){
   const d=Outlands[set-6]
   if(region>=0&&region!==(d?d.region:set))continue
   const group=[]
   for(let slot=0;slot<6;slot++){
    const item={job,set,slot},id=itemId(item),owned=s.codex[job][id]
    if(filter===1&&owned||filter===2&&!owned)continue
    group.push({...item,id,num:id+1,name:gearTitle(item),label:Jobs[job].parts[slot],known:owned})
   }
   if(group.length)cards.push(group)
  }
  return cards
 }
 const filtered=species.filter(v=>{
  const known=s.bestiary[v.key]
  if(region>=0&&!habitats(v,day).some(n=>Math.floor(n/6)===region))return false
  return [true,!known,!!known,['new','rare'].includes(v.group),v.group==='rare',v.boss,v.group==='lord',!!known?.kills][filter]
 })
 const cards=[]
 for(let i=0;i<filtered.length;i+=8)cards.push(filtered.slice(i,i+8))
 return cards
}
const numbering=n=>'№ '+String(n).padStart(3,'0')
function bookSelect(name,label,list,active,offset=0){
 return '<select aria-label="'+label+'" data-filter="'+name+'">'+list.map((txt,i)=>'<option value="'+(i+offset)+'"'+(i+offset===active?' selected':'')+'>'+txt+'</option>').join('')+'</select>'
}
function bookCard(gear,v){
 const no=numbering(v.num)
 if(!gear){
  const e=S.bestiary[v.key],h=habitat(v)
  return {stamp:e?.kills?'已斬':e?'遇見':'未遇',tint:e?.kills?'red':e?'jade':'faint',src:assetURL(v.key),
   type:no+'　'+speciesType[v.group],stats:'擊殺 '+fmt(e?.kills||0)+' 次',sub:h.where,tip:h.tip,
   choices:button(h.op,h.label,'inkBtn')+(v.group==='guard'?button('huntInfo:'+v.id,'異境','inkBtn jade'):'')}
 }
 const {job,id,set,slot,known}=v,def=Outlands[set-6]
 const wearing=(job===S.job?S:S.loadouts[job])?.equipped[slot]?.set===set
 const op=job!==S.job?'bookRole:'+job:def?'huntInfo:'+def.id:'baseSource:'+set
 const label=job!==S.job?'轉職收集':def?'追獵首領':'前往收集'
 return {stamp:wearing?'穿戴':known?'收藏':'未得',tint:wearing?'jade':known?'red':'faint',src:gearImg(v)+'.webp',
  type:no+'　'+Jobs[job].name+' · '+Jobs[job].parts[slot],stats:known?Qual[known.grade]+'　戰力 '+fmt(known.power):'未收集',
  sub:def?def.map+' · '+def.boss:Realms[set].name+' · 野外及副本',
  tip:def?'兩件 '+def.traits[0][0]+' · 四件 '+def.traits[1][0]:'兩件 氣血 +10% · 四件 攻擊 +10%',
  choices:button('relicInfo:'+id+':'+job,'神裝詳情','inkBtn')+button(op,label,'inkBtn jade')}
}
function showBook(gear,direction=0){
 if(gear&&gearPage.job===-1)setGearPage(S.job)
 const p=gear?gearPage:beastPage,job=p.job
 const pages=catalogPages(gear,p,S,huntDay(Date.now()))
 p.page=clamp(p.page,0,Math.max(0,pages.length-1))
 const spread=pages[p.page]||[]
 p.index=clamp(p.index,0,Math.max(0,spread.length-1))
 const v=spread[p.index]
 const filters=gear?['全套裝','未收集','已收集']:['全部怪獸','未遇見','已遇見','新種 39','每日珍獸','首領','異境大王','已擊殺']
 const tabs='<nav class="bookTabs">'+button('bestiary','怪獸圖鑑',gear?'':'active')+button('codex','裝備圖鑑',gear?'active':'')+'</nav>'
 const total=Object.values(S.bestiary)
 const progress=gear?Jobs[job].name+' '+itemCount(job)+'/144　總冊 '+S.codex.reduce((n,c)=>n+Object.keys(c).length,0)+'/432':
 '遇見 '+total.length+'/'+species.length+'　斬殺 '+total.filter(e=>e.kills).length+' 種'
 const controls='<div class="filters">'+(gear?bookSelect('job','職業',Jobs.map(j=>j.name),job):'')+
  bookSelect('filter','收集狀態',filters,p.filter)+
  bookSelect('region','地區',['全境',...Realms.map(r=>r.name.slice(0,2))],p.region,-1)+'</div>'
 let body=''
 if(v){
  const d=bookCard(gear,v)
  body='<div class="entryLeaf"><div class="entryNo">'+d.type+'</div>'+
   '<div class="specimen"><span class="seal '+d.tint+'">'+d.stamp+'</span><img src="'+d.src+'" alt="'+v.name+'" draggable="false"></div>'+
   '<div class="entryName">'+v.name+'</div><div class="entryStats">'+d.stats+'</div>'+
   '<div class="where">'+d.sub+'</div><div class="fieldNote">'+d.tip+'</div>'+
   '<div class="leafActions">'+d.choices+'</div></div>'
  const tiles=spread.map((a,i)=>{
   const owned=gear?a.known:S.bestiary[a.key]
   const mark=gear?owned:owned?.kills
   const src=gear?gearImg(a)+'.webp':assetURL(a.key)
   return '<button class="miniature'+(!owned?' unknown':'')+'" aria-pressed="'+(i===p.index)+'" aria-label="'+a.name+'" data-op="inspect:'+i+'">'+
    '<img draggable="false" alt="" src="'+src+'"><span>'+(a.label||a.name)+'</span>'+(mark?'<i>✓</i>':'')+'</button>'
  }).join('')
  const list=pages.map((arr,i)=>(i+1)+' / '+pages.length+'　'+(gear?Jobs[job].names[arr[0].set]:arr[0].name))
  const title=gear?Jobs[job].names[v.set]+' · '+foundCount(job,v.set)+'/6':'百 獸 錄'
  body+='<div class="indexLeaf"><div class="bookRunningTitle">'+title+'</div><div class="collection">'+progress+'</div>'+controls+
   '<div class="thumbnails">'+tiles+'</div>'+
   '<div class="turnPages">'+button('turn:-1','‹ 上頁','')+'<label class="pagePicker">'+(p.page+1)+' / '+pages.length+' ▾'+bookSelect('page','跳頁',list,p.page)+'</label>'+button('turn:1','下頁 ›','')+'</div></div>'
 }else{
  body='<div class="emptyLeaf"><div class="entryName">呢頁冇記錄</div><div class="collection">'+progress+'</div>'+controls+button('clearBook','顯示全部','inkBtn')+'</div>'
 }
 const html=tabs+'<div class="folios '+(gear?'gearLeaves':'')+(direction>0?' forward':direction<0?' backward':'')+'">'+body+'</div>'
 open(gear?'裝備圖鑑':'怪獸圖鑑',html,gear?'codex':'bestiary')
 const book=$('panel').querySelector('.folios')
 book.onchange=e=>{
  const name=e.target.dataset.filter
  if(!name)return
  if(name!=='page')p.page=0
  p[name]=Number(e.target.value);p.index=0
  showBook(gear)
 }
 let start
 book.onpointerdown=e=>{
  if(!e.isPrimary||e.target.closest('select'))return
  start={x:e.clientX,y:e.clientY,id:e.pointerId}
 }
 book.onpointercancel=()=>{start=null}
 book.onpointerup=e=>{
  if(!start||start.id!==e.pointerId)return
  const x=e.clientX-start.x,y=e.clientY-start.y
  start=null
  if(Math.abs(x)<40||Math.abs(x)<1.45*Math.abs(y))return
  e.preventDefault()
  turnPage(x<0?1:-1)
 }
}
function turnPage(step){
 const gear=menu==='codex',p=gear?gearPage:beastPage
 const count=catalogPages(gear,p,S,huntDay(Date.now())).length
 if(count<2)return
 p.page=(p.page+step+count)%count;p.index=0
 showBook(gear,step)
}
function journalAction(k,i){
 if(G.contest||crownFight||G.social.war||G.social.duel)return false
 const gear=menu==='codex'
 switch(k){
  case 'codex':if(menu!=='bestiary'&&gearPage.job!==S.job)setGearPage(S.job);showBook(true);break
  case 'bestiary':showBook(false);break
  case 'inspect':(gear?gearPage:beastPage).index=i;showBook(gear);break
  case 'turn':turnPage(i);break
  case 'clearBook':if(gear)setGearPage(gearPage.job);else beastPage=emptyPage();showBook(gear);break
  case 'trackBeast':trackBeast(i);break
  case 'growth':showGrowth();break
  case 'growForge':case 'growStudy':case 'growAll':case 'study':case 'reserve':changeGrowth(k,i);break
  default:return false
 }
 return true
}
