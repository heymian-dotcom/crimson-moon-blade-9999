'use strict'
// One active tab may write the existing V2 save. The other tabs retain
// their in-memory state until the player explicitly switches back.
const SaveDesk=(()=>{
 const archive=HeroArchive
 const owner=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
 let localKey,writerKey,linkKey,backupKey,disk=null,link=null,blocked=false,leaving=false
 let requestRoute=false,scan='',inbox=null,busy=false,automatic=null,prompt=null
 let fault='',lastTry=Date.now(),checking=false,requestId=0
 const messages={
  code:'讀檔碼要有 28 個英文字母或數字，請再檢查。',
  missing:'搵唔到呢份雲端存檔，請核對讀檔碼。',
  storage:'未能寫入本機，請檢查瀏覽器儲存空間。可以先匯出檔案。',
  invalid:'存檔有損壞或版本唔相容，本機進度已保留。',
  size:'存檔超過大小限制，請先匯出本機檔案。',
  conflict:'雲端進度同呢部機唔同。自動上傳已暫停，請先比較兩份存檔。',
  offline:'暫時連唔到雲端，進度仍留喺本機。連線後再試。',
  crypto:'請用支援加密嘅瀏覽器，經 HTTPS 開啟遊戲。',
  rate:'操作太密，請等一分鐘再試。',
  quota:'呢個網絡今日建立咗太多新存檔。進度仍留喺本機，可以先匯出檔案，聽日再試。',
  copy:'未能自動複製，請長按讀檔碼複製。',
 }
 const failure=e=>messages[e?.message]?e.message:'offline'
 const storageGet=k=>{try{return localStorage.getItem(k)}catch{return null}}
 function route(){
  if(location.hash==='#save')requestRoute=true
  if(location.hash.startsWith('#save=')){
   scan=location.hash.slice(6);requestRoute=true
   history.replaceState(null,'',location.pathname+location.search+'#save')
  }
 }
 function init(key){
  localKey=key;writerKey=key+'-tab';linkKey=key+'-cloud';backupKey=key+'-previous'
  route()
  try{
   disk=localStorage.getItem(key)
   localStorage.setItem(writerKey,owner)
  }catch{storeOK=false}
  // A damaged preference must not stop local saves or attach the wrong hero.
  if(disk&&storeOK)try{
   const saved=JSON.parse(storageGet(linkKey))
   if(saved?.code&&typeof saved.auto==='boolean'&&Number.isFinite(saved.when)&&
    typeof saved.revision==='string'&&/^[a-f0-9-]{36}$/.test(saved.revision))
    link={code:archive.parseCode(saved.code),revision:saved.revision,when:saved.when,auto:saved.auto}
  }catch{link=null}
  window.addEventListener('storage',event=>{
   if(event.key===localKey||event.key===writerKey||event.key===null)ownsTab()
  })
  window.addEventListener('pageshow',e=>{if(e.persisted)ownsTab()})
  window.addEventListener('online',()=>wake())
  $('saveSwitch').onclick=()=>{leaving=true;location.reload()}
  $('saveRescue').onclick=()=>exportFile(true)
  $('saveFile').onchange=e=>{
   const file=e.target.files[0];e.target.value=''
   if(!file||menu!=='vault')return
   task('檢查備份檔案',async()=>{
    if(file.size>2000000)throw Error('size')
    const raw=await archive.unpack(await file.text())
    return ()=>compare({raw,source:'檔案備份'})
   })
  }
 }
 function ownsTab(){
  if(blocked||leaving)return false
  if(!storeOK)return true
  if(storageGet(writerKey)===owner&&storageGet(localKey)===disk)return true
  blocked=true
  $('tabLock').hidden=false
  $('saveRescue').hidden=!S.chosen
  resetInputs()
  music.pause()
  return false
 }
 function status(){
  const badge=$('cloudDoor')
  badge.dataset.sync=fault?'warn':automatic?'busy':link?'on':'off'
  badge.title=fault?messages[fault]:link?'雲端存檔已連結':'跨裝置存檔'
 }
 function linkTo(next){
  if(!ownsTab()||!storeOK)throw Error('storage')
  try{
   if(next)localStorage.setItem(linkKey,JSON.stringify(next))
   else localStorage.removeItem(linkKey)
  }catch{throw Error('storage')}
  link=next;lastTry=Date.now();fault='';prompt=null;status()
 }
 function persist(raw,urgent=false){
  if(!ownsTab())return
  if(!storeOK)return
  try{localStorage.setItem(localKey,raw);disk=raw}catch{storeOK=false;status();return}
  // Menus pause the game. Never publish a comparison screen, temporary
  // expedition or unfinished offline simulation in the background.
  if(!link||!link.auto||busy||automatic||menu==='vault'||fault==='conflict'||!S.chosen)return
  if(!urgent&&(menu||Date.now()-lastTry<60000))return
  if(urgent&&Date.now()-lastTry<2000)return
  lastTry=Date.now()
  const expected=link
  automatic=(async()=>{
   archive.validate(raw)
   const next=await archive.upload(expected.code,expected.revision,raw,urgent)
   if(link===expected&&ownsTab())linkTo({...next,auto:true})
  })().catch(e=>{
   if(link===expected&&ownsTab()){
    fault=failure(e)
   }
  }).finally(()=>{automatic=null;status();if(fault==='conflict')wake()})
  status()
 }
 async function wake(){
  status()
  if(!link||checking||busy||automatic||!ownsTab()||!link.auto||inbox||requestRoute)return
  const expected=link
  checking=true
  try{
   const next=await archive.download(expected.code,expected.revision)
   if(link!==expected||!ownsTab()||busy||automatic||inbox)return
   if(next){
    archive.validate(next.raw)
    fault='conflict';prompt=next
   }else if(fault==='offline'||fault==='rate')fault=''
  }catch(e){
   if(link===expected&&fault!=='conflict')fault=failure(e)
  }finally{checking=false;status()}
 }
 function tick(){
  if(!ready||!active||blocked||leaving||settling||crownFight||G.contest||G.social.war||G.social.duel||busy)return
  if(requestRoute&&(!menu||menu==='classes'||menu==='settings'||menu==='vault')){
   requestRoute=false
   if(location.hash==='#save')history.replaceState(null,'',location.pathname+location.search)
   hub()
   if(scan){const code=scan;scan='';fetchSave(code)}
  }else if(prompt&&!menu){
   const data=prompt;prompt=null
   compare({...data,source:'雲端有新進度',conflict:true})
  }
 }
 const time=t=>new Date(t).toLocaleString('zh-HK',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
 const goBack=()=>button('vault','返回存檔中心','wide')
 function screen(title,body,closable=true){open(title,'<div class="vaultBody">'+body+'</div>','vault',closable)}
 function profile(s,label,when){
  if(!s?.chosen)return '<div class="emptySave">呢部裝置未有角色</div>'
  const n=Object.keys(s.library).length,e=s.equipped.filter(Boolean).length
  const art='class'+s.job+'.webp'
  return '<div class="savedHero"><img alt="" src="'+art+'"><div><div class="saveTitle"><span>'+label+'</span>'+
   (when?'<time>'+time(when)+'</time>':'')+'</div><strong>'+Jobs[s.job].name+'　Lv.'+s.level+'</strong>'+
   '<div class="savePlace">'+areaName(s.n,s.raid)+(s.hard?' · 噩夢':'')+'　擊殺 '+fmt(s.k)+'</div>'+
   '<div class="savePlace">穿戴 '+e+'/6　寶庫 '+n+' 件　<span>金幣 '+fmt(s.gold)+'</span></div></div></div>'
 }
 const hint=t=>'<small class="saveHint">'+t+'</small>'
 const notice=(t,bad=false)=>t?'<div role="status" class="saveNote '+(bad?'saveWarn':'')+'">'+t+'</div>':''
 function hub(text='',bad=false){
  inbox=null
  const has=S.chosen,connected=link&&has
  const access=connected?'<div class="syncLabel"><i></i>已連結　'+time(link.when)+' 更新</div>'+
   (fault==='conflict'?main('vaultPull','比較雲端同本機進度'):row(button('vaultPush','立即上傳','main'),button('vaultPull','讀取雲端','')))+
   button('vaultCode','查看讀檔碼及 QR Code')+
   button('vaultAuto','自動上傳　·　'+(link.auto?'已開':'已關'),'wide autoLink')+
   hint('換機前撳「立即上傳」，等畫面顯示成功。自動上傳每分鐘一次，離開遊戲時亦會嘗試儲存。'):
   (has?main('vaultCreate','建立雲端存檔')+hint('加密備份到 Netlify，取得私人讀檔碼，並開啟自動上傳。'):'')
  const source=main('vaultInput',connected?'用另一組讀檔碼':'輸入讀檔碼')+
   (!connected?hint('另一部機開「存檔」，掃描佢嘅 QR Code，或者喺呢度貼上讀檔碼。'):'')
  const file=button('vaultImport','匯入檔案','')
  screen('跨裝置存檔',
   (has?profile(S,'本機角色',disk?S.away?.time:null):'<div class="vaultWelcome"><b>繼續上次旅程</b><span>讀返角色、神裝、圖鑑同行會</span></div>')+
   notice(text||messages[fault],bad||(!text&&!!fault))+access+
   (has?'<div class="saveDivider">讀取其他存檔</div>':'')+source+
   '<div class="saveDivider">本機備份</div>'+
   row(has?button('vaultExport','匯出檔案',''):'',file)+
   (storageGet(backupKey)?button('vaultPrevious','查看讀檔前備份'):'')+
   (storageGet(localKey+'-broken')?button('vaultBroken','匯出出錯時嘅原始存檔'):'')+
   (connected?button('vaultUnlink','解除呢部機嘅連結','wide quietLink'):'')+
   hint('本機檔案可用 AirDrop 或「檔案」搬去新機。只匯入自己嘅備份。'))
 }
 function askCode(error=''){
  screen('輸入讀檔碼',hint('喺有角色嗰部機打開「存檔」，複製私人讀檔碼。')+
   '<label class="codeLabel">私人讀檔碼<input type="text" id="vaultText" maxlength="200" placeholder="XXXX-XXXX-XXXX-…" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false"></label>'+
   notice(error,true)+main('vaultFetch','讀取並比較')+hint('比較後先至決定用邊份進度。')+goBack())
  $('vaultText').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();fetchSave(e.target.value)}}
 }
 function showCode(fresh=false){
  const qr=qrcode(0,'M')
  qr.addData('https://crimson-moon-blade-9999.netlify.app/?v=24.2.2#save='+link.code)
  qr.make()
  screen('私人讀檔碼',notice(fresh?'上傳成功 · 請保存讀檔碼':'')+
   hint('用新機相機掃一掃，或者複製下面嘅讀檔碼。')+
   '<div class="saveQR" aria-label="只供自己掃描嘅讀檔碼">'+qr.createSvgTag(4,16)+'</div>'+
   '<div class="copyCode" id="privateCode">'+link.code+'</div>'+
   main('vaultCopy','複製讀檔碼')+'<div id="copyResult" role="status"></div>'+
   hint('有呢組碼或 QR Code 就可以讀寫存檔。只限自己用，唔好公開。所有裝置都遺失讀檔碼就無法重發。')+goBack())
 }
 function compare(data){
  const s=archive.validate(data.raw)
  inbox=data
  const canReplace=data.pair&&link&&data.pair.code===link.code&&data.pair.revision!==link.revision
  screen('確認讀檔',notice(data.conflict?'雲端進度同呢部機唔同。已暫停自動上傳，請揀一份繼續。':'',data.conflict)+
   '<div class="compareSaves">'+profile(s,data.source||'雲端角色',data.pair?.when||s.away?.time)+
   (S.chosen?profile(S,'本機角色',S.away?.time):'')+'</div>'+
   hint((S.chosen?'讀檔前會自動備份目前角色。':'')+(data.pair?'讀取後會連結呢份雲端存檔。':'匯入後只會喺本機玩，原有雲端檔會保留。'))+
   '<div class="saveChoices">'+main('vaultApply',data.pair?'讀取雲端進度':'讀取呢份備份')+
   (canReplace?button('vaultReplace','改用本機進度更新雲端'):'')+
   button('vaultCancel',S.chosen?'取消，保留本機':'取消讀檔')+'</div>')
 }
 function reload(){
  leaving=true
  history.replaceState(null,'',location.pathname+location.search)
  location.reload()
 }
 function apply(){
  const data=inbox
  if(!data||busy||automatic||!ownsTab())return
  try{
   archive.validate(data.raw)
   if(!storeOK)throw Error('storage')
   // Never allow a late visibilitychange, pagehide or worker callback to
   // write the previous game after a restore has been committed.
   const before=S.chosen?snapshot():null
   if(before){
    localStorage.setItem(backupKey,before)
    if(typeof localClaims!=='undefined')localClaims.record(G)
   }
   const oldLink=storageGet(linkKey)
   try{
    if(data.pair)localStorage.setItem(linkKey,JSON.stringify({...data.pair,auto:link?.code===data.pair.code?link.auto:true}))
    else localStorage.removeItem(linkKey)
    localStorage.setItem(localKey,data.raw)
   }catch{
    if(oldLink)localStorage.setItem(linkKey,oldLink)
    else localStorage.removeItem(linkKey)
    throw Error('storage')
   }
   disk=data.raw
   reload()
  }catch(e){hub(messages[e.message]||messages.storage,true)}
 }
 async function task(label,run,forInput=false){
  if(busy||!ownsTab())return
  const id=++requestId
  busy=true
  screen('跨裝置存檔','<div class="syncWaiting" role="status">'+label+'…</div>'+hint('請稍等，保留呢個頁面直至完成。'),false)
  try{
   if(automatic)await automatic
   if(!ownsTab()||id!==requestId)return
   const finish=await run()
   if(ownsTab()&&id===requestId)finish()
  }catch(e){
   const code=failure(e)
   if(ownsTab()&&id===requestId){
    if(code==='conflict'){fault=code;status()}
    if(forInput)askCode(messages[code])
    else hub(messages[code],true)
   }
  }finally{busy=false}
 }
 function fetchSave(value){
  const entered=value!==undefined
  task('讀取雲端存檔',async()=>{
   const code=entered?archive.parseCode(value):link.code
   const data=await archive.download(code)
   archive.validate(data.raw)
   return ()=>compare({...data,conflict:link?.code===code&&link.revision!==data.pair.revision})
  },entered)
 }
 function send(create=false,overwrite=null){
  task('加密上傳中',async()=>{
   if(!S.chosen||!storeOK)throw Error('storage')
   const raw=snapshot()
   archive.validate(raw)
   persist(raw)
   if(!storeOK)throw Error('storage')
   const code=create?archive.newCode():link.code
   const revision=create?null:overwrite?.revision||link.revision
   const next=await archive.upload(code,revision,raw)
   return ()=>{
    linkTo({...next,auto:create||link.auto})
    if(create)showCode(true)
    else hub('上傳成功 · '+time(next.when))
   }
  })
 }
 async function exportFile(rescue=false){
  try{
   const raw=snapshot(),file=await archive.pack(raw)
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([file],{type:'application/json'}))
   a.download='赤月斬魂-'+Jobs[S.job].name+'-Lv'+S.level+'-'+Date.now()+'.json'
   document.body.appendChild(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   if(!rescue&&menu==='vault')hub('已產生備份，請保存到「檔案」。')
  }catch(e){
   if(rescue)el('rescueNote','呢頁嘅備份未能匯出。')
   else hub(messages[e.message]||'未能匯出檔案。',true)
  }
 }
 function action(k){
  if(blocked||leaving)return true
  if(!k.startsWith('vault'))return false
  if(busy||G.contest||G.social.war||G.social.duel||crownFight)return true
  try{
   switch(k){
   case 'vault':
    if(menu!=='vault'&&S.chosen)save()
    if(automatic)task('等候自動上傳完成',async()=>()=>hub())
    else hub()
    break
   case 'vaultInput':askCode();break
   case 'vaultFetch':fetchSave($('vaultText').value);break
   case 'vaultCreate':send(true);break
   case 'vaultPull':fetchSave();break
   case 'vaultPush':send();break
   case 'vaultCode':showCode();break
   case 'vaultCopy':{
    const fallback=()=>{if($('copyResult'))el('copyResult',messages.copy)}
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(link.code).then(()=>{
     if($('copyResult'))el('copyResult','已複製，請貼到新機嘅讀檔畫面。')
    },fallback)
    else fallback()
    break
   }
   case 'vaultAuto':{
    const problem=fault
    linkTo({...link,auto:!link.auto});fault=problem;status()
    hub(link.auto?'已開啟自動上傳':'已關閉自動上傳，換機前請手動上傳。')
    break
   }
   case 'vaultApply':apply();break
   case 'vaultCancel':prompt=null;inbox=null;close();break
   case 'vaultReplace':
    screen('更新雲端存檔',profile(S,'準備上傳')+hint('會以呢部機嘅進度取代啱啱比較過嘅雲端版本。其他裝置下次開啟時需要再讀檔。')+
     main('vaultConfirmReplace','確認用本機進度取代雲端')+button('vaultPull','返回比較'))
    break
   case 'vaultConfirmReplace':if(inbox?.pair?.code===link?.code)send(false,inbox.pair);break
   case 'vaultExport':exportFile();break
   case 'vaultImport':$('saveFile').click();break
   case 'vaultPrevious':compare({raw:storageGet(backupKey),source:'讀檔前備份'});break
   case 'vaultBroken':Rescue.exportRaw();hub('已產生檔案，請保存到「檔案」。');break
   case 'vaultUnlink':
    screen('解除連結',hint('本機角色同雲端進度都會保留。請先記低私人讀檔碼，之後先可以重新連結。')+
     main('vaultCode','查看讀檔碼')+button('vaultDisconnect','確認解除呢部機嘅連結')+goBack())
    break
   case 'vaultDisconnect':linkTo(null);hub('已解除連結，本機角色已保留。');break
   }
  }catch(e){hub(messages[e.message]||messages.invalid,true)}
  return true
 }
 return {init,persist,ownsTab,tick,route,wake,action,
  dismiss(){inbox=null;prompt=null},
  get locked(){return blocked||leaving},
  get linked(){return !!link},
  get routed(){return requestRoute}}
})()
