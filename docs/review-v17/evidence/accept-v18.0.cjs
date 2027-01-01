// V18.0 驗收：重現 BUG_REPORT 的 P0 及 BUG-04、05、06、10，再檢查舊存檔、現有測試及版本號。
// V17 會有多項不通過；V18.0 完成後必須全部通過。只讀取源碼，不連任何線上服務。
// 用法：node docs/review-v17/evidence/accept-v18.0.cjs [倉庫路徑] [只跑一組，例如 壞檔]
const {spawn,execFileSync}=require('child_process'),http=require('http'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../..'))
const only=process.argv[3],KEY='crimson-six-v2',results=[]
const check=(id,name,ok,detail='')=>results.push({id,name,ok,detail})
const run=(cmd,args)=>new Promise(done=>{
 const p=spawn(cmd,args,{cwd:root});let out='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);p.on('close',code=>done({code,out}))
})
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json'}
const server=http.createServer((q,r)=>{
 let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html'
 const f=path.join(root,path.normalize(p));if(!f.startsWith(root+path.sep)||f.includes('/.git')){r.writeHead(403);r.end();return}
 fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(e?'':b)})
})
const plain={v:2,chosen:true,n:0,raid:false,hard:false,level:50,xp:0,gold:5,jade:5,k:10,boss:0,seconds:10,job:0,equipped:Array(6).fill(null),forge:[0,0,0,0,0,0],library:{},bag:[],quests:{},drops:0,wild:{},pet:6,muted:true,hasSeenForms:true}
const rich={...plain,level:200,gold:5000,k:9000,seconds:9000,equipped:Array.from({length:6},(_,slot)=>({job:0,slot,set:5,grade:5,rank:80,power:900,mod:slot%6})),forge:Array(6).fill(60),pet:8,skin:-1,wear:true,practice:Array(5).fill(1300),autoSkills:Array(5).fill(true),growth:{0:{soul:Array(6).fill(12000),highest:8,look:-1}}}

let browser,url
// 雲端程式用記憶體儲存執行，其他對外請求一律截停。
async function fakeCloud(ctx){
 const {handleSave}=await import(pathToFileURL(path.join(root,'netlify/functions/game-save.mjs'))),db=new Map(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Content-Type':'application/json'};let tag=0
 const store={async getWithMetadata(k){return db.get(k)||null},async setJSON(k,data,o){const old=db.get(k);if(old?o.onlyIfMatch!==old.etag:!o.onlyIfNew)return {modified:false};db.set(k,{data,etag:String(++tag)});return {modified:true}}}
 await ctx.route('**/api/game-save',async route=>{
  const q=route.request();if(q.method()==='OPTIONS')return route.fulfill({status:204,headers})
  const r=await handleSave(new Request('https://x/',{method:'POST',headers:{Origin:'https://heymian-dotcom.github.io','Content-Type':'application/json'},body:q.postData()}),()=>store)
  await route.fulfill({status:r.status,headers,body:await r.text()}).catch(()=>{})
 })
 return db
}
async function open({save=null,standalone=false,wait=true,job=0,init=null,cloud=false}={}){
 const ctx=await browser.newContext({viewport:{width:393,height:659},deviceScaleFactor:1,isMobile:true,hasTouch:true,acceptDownloads:true})
 await ctx.route(u=>/^https?:$/.test(u.protocol)&&!u.href.startsWith(url),route=>route.abort())
 const db=cloud?await fakeCloud(ctx):null
 await ctx.addInitScript(([key,raw,app])=>{
  const real=Date.now.bind(Date),shift=()=>Number(sessionStorage.getItem('accept-shift'))||0
  Date.now=()=>real()+shift()
  window.__pass=ms=>sessionStorage.setItem('accept-shift',shift()+ms)
  let hidden=false
  Object.defineProperty(document,'hidden',{get:()=>hidden,configurable:true})
  window.__hide=v=>{hidden=v;document.dispatchEvent(new Event('visibilitychange'))}
  if(raw&&!sessionStorage.getItem('accept-seed'))localStorage.setItem(key,raw)
  sessionStorage.setItem('accept-seed','1')
  if(app){
   Object.defineProperty(navigator,'standalone',{get:()=>true,configurable:true})
   const match=window.matchMedia.bind(window)
   window.matchMedia=q=>q.includes('display-mode')?{matches:q.includes('standalone'),media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:match(q)
  }
 },[KEY,save&&(typeof save==='string'?save:JSON.stringify(save)),standalone])
 if(init)await ctx.addInitScript(init)
 const page=await ctx.newPage();page.cloud=db
 await page.goto(url,{waitUntil:'load'})
 if(wait){
  await booted(page)
  if(!save&&job!==null){
   await page.evaluate(j=>{action('select:'+j);action('enterRole')},job)
   // ready marks the role picker. Newer builds still decode the first
   // sprites after selection and deliberately ignore actions until done.
   // Do not submit a vault command behind the picker or retry a write.
   await page.waitForFunction(()=>S.chosen&&menu!=='classes'&&(typeof entering==='undefined'||!entering),null,{timeout:10000})
  }
 }
 return page
}
const booted=page=>page.waitForFunction(()=>{try{return ready===true}catch{return false}},null,{timeout:45000})
const exportButton=page=>page.locator('button:visible',{hasText:'匯出'}).first()
const seen=(locator,timeout)=>locator.waitFor({state:'visible',timeout}).then(()=>true,()=>false)

const groups={
 async 掛機(){
  const page=await open()
  const leave=()=>page.evaluate(key=>{
   __hide(true);const mode=S.away.mode;__pass(6*3600*1000);__hide(false)
   const kept=(Date.now()-JSON.parse(localStorage.getItem(key)).away.time)/3600000
   return {mode,offer:menu==='away',kept}
  },KEY)
  const judge=(name,r)=>check('BUG-02',name,r.offer&&r.kept>5,r.offer?(r.kept>5?'':'未領取就重設了離線時間'):'返回後沒有結算')
  for(const [name,op] of [['戰場',''],['神裝','gear'],['圖鑑','bestiary'],['升級','growth']]){
   await page.evaluate(op=>{if(menu)close();toggleAuto(1);if(op)action(op)},op);await page.waitForTimeout(150)
   judge('掛機中，開着「'+name+'」畫面切走六小時',await leave())
   await page.evaluate(()=>{if(menu==='away')action('skip')})
  }
  await page.evaluate(()=>{if(menu)close();toggleAuto(1);__hide(true);__pass(65000);__hide(false);action('settle')})
  await page.waitForFunction(()=>menu==='reward',null,{timeout:40000})
  judge('領完獎，停在「掛機收穫」畫面切走六小時',await leave())
  // 這兩頁不可被結算畫面取代，但關閉時要補回結算，不能重設離線時間。
  for(const [name,op] of [['存檔','vault'],['切換職業','classes']]){
   await page.evaluate(op=>{if(menu==='away')action('skip');if(menu)close();toggleAuto(1);action(op)},op);await page.waitForTimeout(200)
   const r=await page.evaluate(()=>{__hide(true);__pass(6*3600*1000);__hide(false);const during=menu;if(menu!=='away')action('close');return {during,offer:menu==='away'}})
   check('BUG-02','掛機中，在「'+name+'」畫面切走六小時，返回或關閉該頁後有結算',r.offer,'關閉後沒有結算')
  }
  const red=await page.evaluate(()=>{
   if(menu==='away')action('skip');if(menu)close()
   S.level=Math.max(S.level,40)
   G.social.join(0);const on=G.social.street.arm();__hide(true);const mode=S.away.mode;__pass(6*3600*1000);__hide(false)
   return {on,mode,offer:menu==='away'}
  })
  check('BUG-02','開紅中切走，不可當作掛機結算',red.on===true&&!red.mode&&!red.offer,JSON.stringify(red))
  await page.context().close()
 },
 async 重複領取(){
  const page=await open({save:{...plain,away:{time:Date.now()-6*3600*1000,mode:1}}}),menuNow=()=>page.evaluate(()=>menu)
  const first=await menuNow();await page.reload();await booted(page)
  const again=await menuNow();await page.evaluate(()=>action('skip'));await page.waitForTimeout(300)
  await page.reload();await booted(page);const last=await menuNow()
  check('BUG-02','未領取就關分頁，重開仍可領；領取後重開不會重複',first==='away'&&again==='away'&&last!=='away',[first,again,last].join(' → '))
  await page.context().close()
  // 返回後仍停在「切換職業」頁就再次離開，系統又清走分頁：欠玩家的收益不可被重設。
  const again2=await open({save:plain});await again2.evaluate(()=>{toggleAuto(1);action('classes');__hide(true);__pass(6*3600*1000);__hide(false);__hide(true)})
  await again2.reload();await booted(again2)
  check('BUG-02','在「切換職業」畫面返回後再次離開，分頁被清走，重開仍可領',await again2.evaluate(()=>menu)==='away','收益消失');await again2.context().close()
 },
 async 裝備(){
  const page=await open()
  const out=await page.evaluate(()=>{
   const list=[],pk={job:0,set:0,slot:0,grade:5,rank:58,mod:5,sigil:4,power:590},plain={job:0,set:0,slot:0,grade:5,rank:58,mod:5,power:590}
   const every=()=>[...S.equipped,...S.bag,...Object.values(S.library),...G.social.data.loot.map(l=>l.gear)].filter(Boolean)
   const has=o=>every().some(v=>sameEquipment(v,o))
   const reset=()=>{G.auto=0;S.job=0;S.bag=[];S.library={};S.gold=1000;S.wear=true;G.social.data.loot=[]
    for(let set=0;set<2;set++)for(let slot=0;slot<6;slot++)S.library[set*6+slot]={job:0,set,slot,grade:5,rank:60,mod:0,power:600+set*50}
    S.equipped=[0,1,2,3,4,5].map(i=>S.library[i]);G.rerate()}
   const put=(id,name,ok,detail)=>list.push([id,name,ok,detail])
   const lost=(name,item,ops)=>{reset();S.bag=[item];action('bag');action('bagEquip:0');ops();put('BUG-03',name,has(item),'裝備消失，補償 '+(S.gold-1000)+' 金幣')}
   lost('穿上背包的 PK 至尊，再按「換上全套」',pk,()=>action('wearSuit:1'))
   lost('穿上背包的至尊，再在寶庫換另一件',plain,()=>{action('gear');action('equip:6')})
   lost('穿上背包的至尊，再按「一鍵最強」',plain,()=>action('best'))
   reset();{const strong={...plain,set:1,slot:1,power:900},rare={...pk,set:1,slot:1,power:650}
    S.library[7]=rare;G.social.data.loot=[{job:0,id:0,gear:strong}];G.social.reclaim(0,true)
    put('BUG-03','贖回較強的失裝時，寶庫內帶戰技的同款不可消失',has(strong)&&has(rare),'寶庫的一件被覆寫')}
   reset();S.bag=[{...pk},{...pk,sigil:2,slot:3},{...plain}];action('bag');action('recycle')
   put('BUG-04','按一下「回收」不可即時清空，要先確認',S.bag.length===3,'3 件 → '+S.bag.length+' 件')
   const junk={...plain,grade:0,power:10,set:1,slot:2}
   const full=(name,keep)=>{reset();S.bag=Array.from({length:40},(_,i)=>i===39?keep:{...plain,power:500+i,mod:i%6});G.collect({g:{...junk},gold:0,jade:0,xp:0,pk:true})
    put('BUG-04',name,has(keep),'最舊一件被擠走')}
   full('滿袋再拾一件垃圾，不可擠走帶戰技的 PK 至尊',{...pk})
   full('滿袋再拾一件垃圾，不可擠走已上鎖（lock:true）的裝備',{...plain,grade:1,power:77,lock:true})
   reset();S.bag=Array.from({length:40},(_,i)=>({...pk,power:400+i,lock:true}));{const before=[...S.bag],fresh={...pk,power:399}
    G.collect({g:fresh,gold:0,jade:0,xp:0,pk:true});put('BUG-04','40 件全部上鎖時再拾一件，上鎖的一件不少，新的亦不會無故消失',before.every(has)&&(has(fresh)||S.gold-1000>=fresh.power),'有裝備消失')}
   reset();{const worn={...plain,grade:3,power:320};S.equipped[0]=worn;S.bag=Array.from({length:40},(_,i)=>({...pk,power:700+i}));const before=[...S.bag]
    action('gear');action('equip:6');put('BUG-03','滿袋時在寶庫換裝，除下的一件及背包原有的全部仍在',has(worn)&&before.every(has),'有裝備消失')}
   // 開紅掉落全部帶戰技。若帶戰技就永不擠走，背包會無限增大，最後超出雲端存檔上限。
   reset();{const mine={...plain,grade:3,power:301,lock:true},got=[];S.bag=[mine]
    for(let i=0;i<400;i++){const g={job:0,set:i%6,slot:i*5%6,grade:i%3?4:5,rank:50,mod:i%6,sigil:i%6,power:500+i*37%401};got.push(g);G.collect({g:{...g},gold:0,jade:0,xp:0,pk:true})}
    const best=got.filter(g=>g.grade===5).reduce((a,b)=>b.power>a.power?b:a),paid=[mine,...got].filter(g=>!has(g)).reduce((a,b)=>a+b.power,0)
    put('BUG-04','連續拾取四百件 PK 裝備，背包不超過 40 件，上鎖及最強的仍在，其餘全部折成金幣',S.bag.length<=40&&has(mine)&&has(best)&&S.gold-1000>=paid,'背包 '+S.bag.length+' 件，上鎖的'+(has(mine)?'仍在':'被擠走')+'，應補償 '+paid+'，實際 '+(S.gold-1000))}
   // 回收 → 確認 → 撤銷。按鈕由畫面文字尋找，不限定內部指令名稱。每個職業各有行囊，所以要試轉職業。
   reset();{const items=[{...plain},{...plain,slot:2,grade:1,power:120},{...pk,slot:3}]
    const find=(yes,...no)=>[...document.querySelectorAll('#panel [data-op]')].find(b=>b.textContent.includes(yes)&&!no.some(t=>b.textContent.includes(t)))
    const press=b=>{if(b)action(b.dataset.op);return !!b}
    G.pickups=[];S.bag=items.map(v=>({...v}));action('bag');action('recycle');press(find('回收','撤銷','返回'))
    const sold=S.bag.length<3,offered=!!find('撤銷')
    G.changeJob(1);action('bag');press(find('撤銷'));const wrong=S.bag.some(v=>v.job===0)
    G.changeJob(0);action('bag');press(find('撤銷'))
    put('BUG-04','回收後可以撤銷，裝備及金幣完全還原',sold&&offered&&S.bag.length===3&&items.every(has)&&S.gold===1000,offered?'行囊 '+S.bag.length+' 件，金幣 '+S.gold:'沒有撤銷')
    put('BUG-04','回收後轉職業，裝備不會撤銷到另一個職業的行囊',offered&&!wrong,offered?'去錯職業':'沒有撤銷')}
   // 一千次隨機操作：上鎖的永不消失；玩家自己換裝不會賣掉任何一件；其餘情況消失的必須有足額金幣，帶戰技的只可在滿袋時消失。
   let seed=20261228;const rnd=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n
   const mark=o=>['set','slot','power','rank','grade','mod','sigil'].map(k=>o[k]).join()
   reset();let fault='',n=0
   for(;n<1000&&!fault;n++){
    const before=new Map(every().map(o=>[mark(o),{...o}])),gold=S.gold,kind=rnd(8),room=S.bag.length<40;let fresh=null,label=''
    if(!rnd(20)&&S.bag.length){const v=S.bag[rnd(S.bag.length)];for(const o of every())if(sameEquipment(o,v))o.lock=true;before.get(mark(v)).lock=true}
    if(kind===0&&S.bag.length){label='背包穿戴';action('bagEquip:'+rnd(S.bag.length))}
    else if(kind===1){label='寶庫穿戴';const ids=Object.keys(S.library);action('equip:'+ids[rnd(ids.length)])}
    else if(kind===2){label='一鍵最強';action('best')}
    else if(kind===3){label='換上全套';action('wearSuit:'+rnd(2))}
    else if(kind===4){label='失裝再取回';G.social.loseTo({id:rnd(4)});const at=rnd(Math.max(1,G.social.data.loot.length));G.social.reclaim(at,true)}
    else{label='拾取';fresh={job:0,set:rnd(3),slot:rnd(6),grade:rnd(6),rank:40+rnd(40),mod:rnd(6),power:300+rnd(700)};if(kind===5)fresh.sigil=rnd(6)
     G.collect({g:fresh,gold:0,jade:0,xp:0,pk:kind!==7})}
    const after=new Set(every().map(mark));let owed=0
    for(const [k,o] of before)if(!after.has(k)){if(o.lock)fault=label+'：上鎖的裝備消失';else if(kind<4)fault=label+'：換裝時有裝備消失';else if(o.sigil!=null&&room)fault=label+'：未滿袋，帶戰技的裝備消失';owed+=o.power}
    if(!fault&&fresh?.sigil!=null&&room&&!after.has(mark(fresh)))fault=label+'：未滿袋，新拾的戰技裝備沒有入袋'
    if(!fault&&S.gold-gold<owed)fault=label+'：消失的裝備值 '+owed+'，只補償 '+(S.gold-gold)
   }
   put('BUG-03','一千次隨機換裝、上鎖、拾取及取回，沒有任何裝備無故消失',!fault,fault&&'第 '+n+' 次，'+fault)
   return list
  })
  for(const r of out)check(...r)
  await page.context().close()
 },
 async 背包不氾濫(){
  // 自動換裝把舊裝全部塞進背包，會在十五分鐘內填滿並擠走玩家收藏。
  const page=await open()
  const r=await page.evaluate(()=>{
   const mine={job:0,set:0,slot:5,grade:3,rank:20,mod:1,power:1};if(menu)close();S.bag=[mine];S.wear=true;toggleAuto(1)
   const game=G;for(let i=0;i<18000;i++)game.update(.1)
   return {bag:S.bag.length,kept:S.bag.some(v=>sameEquipment(v,mine))}
  })
  check('BUG-04','自動掛機三十分鐘，玩家放在背包的裝備仍在',r.kept&&r.bag<40,'背包 '+r.bag+' 件，原有裝備'+(r.kept?'仍在':'被擠走'))
  await page.context().close()
 },
 async 錯誤恢復(){
  const page=await open()
  await page.evaluate(()=>toggleAuto(1));await page.waitForTimeout(600)
  const before=await page.evaluate(()=>{const o=P.draw.bind(P);let n=0;P.draw=dt=>{if(!n++)throw Error('accept: once');return o(dt)};return S.seconds})
  await page.waitForTimeout(3000)
  const after=await page.evaluate(()=>S.seconds)
  check('BUG-05','畫面出現一次例外，遊戲繼續運行',after-before>.5,'三秒後遊戲時間只前進 '+(after-before).toFixed(2)+' 秒')
  // 例外可能在畫到一半時出現，之後每一格都不可帶着殘留的位移。
  const shift=await page.evaluate(async()=>{
   const pause=ms=>new Promise(d=>setTimeout(d,ms)),old=C.getTransform(),label=P.label.bind(P);let n=0
   P.label=(...a)=>{if(!n++){C.translate(50,30);throw Error('accept: mid-draw')}return label(...a)}
   G.emit('message','驗收');await pause(1500);const now=C.getTransform()
   return {hit:n>0,x:Math.abs(now.e-old.e),y:Math.abs(now.f-old.f),scale:Math.abs(now.a-old.a)}
  })
  check('BUG-05','畫到一半出現例外，之後畫面沒有偏移',shift.hit&&shift.x<.5&&shift.y<.5&&shift.scale<.01,'偏移 '+shift.x+'，'+shift.y+(shift.hit?'':'（遊戲已定格）'))
  await page.context().close()
  const stuck=await open({save:plain,init:()=>setInterval(()=>{try{if(ready)P.draw=()=>{throw Error('accept: always')}}catch{}},40)})
  const help=await seen(exportButton(stuck),30000)
  const safe=await stuck.evaluate(key=>{try{return JSON.parse(localStorage.getItem(key)).chosen===true}catch{return false}},KEY)
  check('BUG-05','例外不停出現，三十秒內顯示可匯出存檔的頁面',help&&safe,help?'存檔已損壞':'畫面定格，沒有任何提示')
  await stuck.context().close()
 },
 async 壞檔(){
  const cases=[['身上裝備的套裝編號未知',{...plain,equipped:[{job:0,set:99,slot:0,grade:5,rank:1,power:5,mod:0},null,null,null,null,null]}],['關卡編號未知',{...plain,n:99}],['存檔被截斷',JSON.stringify(plain).slice(0,-40)]]
  await Promise.all(cases.map(async([name,save])=>{
   const raw=typeof save==='string'?save:JSON.stringify(save),page=await open({save:raw,wait:false}),button=exportButton(page)
   const help=await seen(button,25000),same=await page.evaluate(([k,r])=>localStorage.getItem(k)===r,[KEY,raw])
   check('BUG-06',name+'：顯示存檔救援頁，原檔一字不改',help&&same,help?'原檔被改寫':'沒有救援頁')
   if(help){
    const file=await Promise.all([page.waitForEvent('download',{timeout:8000}),button.click()]).then(([d])=>d.path(),()=>null)
    const text=file?fs.readFileSync(file,'utf8'):'';let inner='';try{inner=JSON.parse(text).state}catch{}
    check('BUG-06',name+'：匯出的檔案包含完整原檔',text.includes(raw)||inner===raw,'匯出失敗或內容不同')
   }else check('BUG-06',name+'：匯出的檔案包含完整原檔',false,'沒有匯出按鈕')
   await page.context().close()
  }))
  // 還原較舊的備份，或開新角色之後，都不可蓋掉雲端那一份。用遊戲自己的雲端程式，配記憶體儲存。
  await Promise.all(['備份','新角色','雲端'].map(async label=>{
   const page=await open({cloud:true}),button=page.locator('button:visible',{hasText:label}).first()
   await page.evaluate(()=>{S.level=200;action('vaultCreate')});await page.waitForFunction(k=>localStorage.getItem(k+'-cloud'),KEY,{timeout:20000})
   const before=JSON.stringify([...page.cloud]),bad=n=>JSON.stringify({...plain,n}),repair=async raw=>{
    await page.evaluate(([k,raw,old])=>{localStorage.setItem(k+'-previous',old);localStorage.setItem(k,raw)},[KEY,raw,JSON.stringify({...plain,level:33})]);await page.reload()
    if(!await seen(button,25000))return false
    for(let i=0;i<3&&await button.isVisible();i++){await button.click({timeout:1500}).catch(()=>{});await page.waitForTimeout(600)}
    return page.waitForFunction(()=>{try{return ready===true}catch{return false}},null,{timeout:20000}).then(()=>true,()=>false)
   }
   const holds=(...list)=>page.evaluate(list=>list.every(raw=>Object.keys(localStorage).some(k=>localStorage.getItem(k)===raw)),list)
   let done=await repair(bad(99)),level=0
   if(done){
    await page.evaluate(()=>{if(menu==='classes'){action('select:0');action('enterRole')}if(menu)close();G.auto=0});await page.waitForTimeout(2600)
    for(const away of [true,false]){await page.evaluate(v=>__hide(v),away);await page.waitForTimeout(1200)}
    level=await page.evaluate(()=>S.level)
   }
   const kept=done&&await holds(bad(99)),same=JSON.stringify([...page.cloud])===before,detail=done?'等級 '+level+(kept?'':'，壞檔沒有另存')+(same?'':'，雲端存檔被改寫'):'沒有這個選項'
   if(label==='雲端')check('BUG-06','由救援頁讀回雲端存檔，角色回來',kept&&level===200,detail)
   else check('BUG-06',label==='備份'?'由救援頁還原較舊的備份，不會蓋掉雲端存檔':'由救援頁開新角色，不會蓋掉雲端存檔',kept&&same&&(label==='備份'?level===33:level>0&&level<5),detail)
   if(label==='備份')check('BUG-06','第二次還原，之前另存的壞檔仍在',done&&await repair(bad(98))&&await holds(bad(99),bad(98)),done?'第一份被覆寫':'沒有這個選項')
   await page.context().close()
  }))
  const page=await open({save:plain}).catch(()=>null)
  const fine=!!page&&!await seen(exportButton(page),1500)
  check('BUG-06','欄位較少但可以遊玩的存檔，不可被救援頁攔住',fine,'健康存檔被拒絕');await page?.context().close()
 },
 async 存檔提示(){
  const app=await open({standalone:true,job:null})
  const at=await app.evaluate(()=>{const b=[...document.querySelectorAll('#panel [data-op^="vault"]')].find(e=>e.offsetParent),c=document.getElementById('roleCards')?.getBoundingClientRect(),r=b?.getBoundingClientRect();return r&&{top:r.top,bottom:r.bottom,cards:c.top}})
  check('BUG-01','由主畫面圖示開啟而沒有存檔，讀檔入口排在選職業之上',!!at&&at.top>=0&&at.bottom<=at.cards+1,at?'入口在職業卡之下':'沒有讀檔入口');await app.context().close()
  const page=await open(),clear=()=>page.evaluate(()=>{if(menu)close();G.auto=0;G.q.wins=1;G.emit('clear',G.title);const on=[...document.querySelectorAll('#panel [data-op^="vault"]')].some(e=>e.offsetParent);if(menu)close();return on})
  const first=await clear(),second=await clear();await page.waitForTimeout(200);await page.reload();await booted(page);const third=await clear()
  check('BUG-01','首次通關提示建立雲端存檔，而且只提示一次',first&&!second&&!third,[first,second,third].map(v=>v?'有':'沒有').join(' → '))
  const auto=await page.evaluate(()=>{if(menu)close();toggleAuto(1);G.emit('clear',G.title);return menu})
  check('BUG-01','自動推圖通關時不可彈出選單打斷掛機',auto==='','彈出 '+auto);await page.context().close()
  // 全程掛機的玩家不會見到勝利畫面，所以領獎時也要提示。
  const idle=await open();await idle.evaluate(()=>{toggleAuto(1);G.q.wins=1;__hide(true);__pass(65000);__hide(false);action('settle')})
  await idle.waitForFunction(()=>menu==='reward',null,{timeout:40000})
  check('BUG-01','全程掛機的玩家，首次領取離線收益時看到雲端存檔提示',await idle.evaluate(()=>[...document.querySelectorAll('#panel [data-op^="vault"]')].some(e=>e.offsetParent)),'沒有提示');await idle.context().close()
 },
 async 光暈(){
  const scenes={野外:()=>toggleAuto(1),爭王:()=>{G.social.join(0);G.social.fill();enterField(0)},攻城:()=>{G.social.join(0);G.social.fill();G.social.siege(2,false)},天帝試煉:()=>startKing({region:5,rank:0,seal:1,mode:'practice'})}
  for(const [name,go] of Object.entries(scenes)){
   const page=await open({save:rich})
   await page.evaluate(go);await page.waitForTimeout(1500)
   const r=await page.evaluate(async()=>{
    const C=CanvasRenderingContext2D.prototype;let blur=0,frames=0,on=true
    for(const k of ['fill','stroke','fillText','strokeText','drawImage','fillRect']){const o=C[k];C[k]=function(...a){if(this.shadowBlur>0&&this.canvas.id==='game')blur++;return o.apply(this,a)}}
    const tick=()=>{frames++;if(on)requestAnimationFrame(tick)};requestAnimationFrame(tick)
    let n=0;const cast=setInterval(()=>{G.rage=100;G.cds.fill(0);G.invul=9;G.hp=G.max;if(!crownFight&&(!G.auto||G.contest))G.manualSkill([3,2,0,0][n++%4])},260)
    await new Promise(done=>setTimeout(done,4500));on=false;clearInterval(cast)
    return {each:blur/frames,frames}
   })
   check('BUG-10',name+'：每格 shadowBlur 操作為 0',r.each===0&&r.frames>5,'每格 '+r.each.toFixed(1)+' 次（'+r.frames+' 格）');await page.context().close()
  }
 }
}
async function outside(){
 const shallow=execFileSync('git',['-C',root,'rev-parse','--is-shallow-repository'],{encoding:'utf8'}).trim()==='true'
 const files='attacks challenge equipment field-kings world-kings outlands guide saves battle-screen rivals street'.split(' ').map(n=>'tests/'+n+'.cjs')
 await Promise.all([
  run(process.execPath,[path.join('docs/review-v17/evidence/save-compat.cjs')]).then(({code,out})=>{
   const lines=out.trim().split('\n').filter(l=>l.includes('驗證')),bad=out.split('\n').filter(l=>/❌|ERR/.test(l))
   check('存檔','十個歷史版本的存檔可以載入，並可倒退',shallow?null:!code&&lines.length===10&&!bad.length,shallow?'這是淺層複本，先執行 git fetch --unshallow':bad[0]||'')
  }),
  run(process.execPath,['--test',...files]).then(({code,out})=>check('測試','現有 11 個測試檔全部通過',!code,(out.match(/^not ok.*$/m)||[''])[0]||'請先執行 npm ci'))
 ])
 const found=require('../../../tools/check-version.cjs')(root)
 check('版本','所有版本號一致（'+[...found].map(v=>'V'+v).join('、')+'）',found.size===1,'有檔案未更新')
}
(async()=>{
 if(only&&!groups[only]){console.log('沒有「'+only+'」這一組。可以選：'+Object.keys(groups).join('、'));process.exit(1)}
 await new Promise(done=>server.listen(0,'127.0.0.1',done));url='http://127.0.0.1:'+server.address().port+'/'
 let chromium;try{chromium=require('playwright')[process.env.WEBKIT?'webkit':'chromium']}catch{}
 const jobs=only?[]:[outside().catch(e=>check('腳本','舊存檔及現有測試未能完成',false,String(e.message).split('\n')[0]))]
 if(chromium){
  browser=await chromium.launch(!process.env.WEBKIT&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}).catch(()=>null)
 }
 if(browser)for(const [name,go] of Object.entries(groups).filter(([name])=>!only||name===only)){
  const job=go().catch(e=>check('腳本',name+' 未能完成',false,String(e.message).split('\n')[0]))
  // WebKit throttles background canvases. Keep each timed group in the foreground.
  if(process.env.WEBKIT)await job
  else jobs.push(job)
 }
 else check('瀏覽器',(chromium?'開不到 Chromium':'未安裝 Playwright')+'，瀏覽器檢查全部沒有執行',null,'npm install --no-save playwright && npx playwright install --with-deps chromium')
 await Promise.all(jobs);await browser?.close();server.close()
 results.sort((a,b)=>a.id.localeCompare(b.id,'en'))
 for(const r of results)console.log((r.ok===null?'—':r.ok?'✓':'✗')+' '+r.id.padEnd(7)+r.name+(r.ok?'':'　⟶ '+r.detail))
 const good=results.filter(r=>r.ok).length
 console.log('\n通過 '+good+'／'+results.length+(only?'（只跑了「'+only+'」，不算完成驗收）':results.some(r=>r.ok===null)?'（— 代表沒有執行，不算通過）':''))
 process.exit(!only&&good===results.length?0:1)
})()
