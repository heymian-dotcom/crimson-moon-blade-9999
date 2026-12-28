// 多人版逐項功能測試：真實 WebSocket 客戶端連本機伺服器（只聽 127.0.0.1、暫存資料庫），用虛擬時鐘跳過七日限制。
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {put} from './out.mjs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const ROOT=process.env.MOON_ROOT,need=createRequire(ROOT+'/package.json'),{WebSocket}=need('ws')
const {host}=await import(pathToFileURL(ROOT+'/server/start.mjs')),{Operations,snapshot}=await import(pathToFileURL(ROOT+'/server/ops.mjs'))
const dir=mkdtempSync(join(tmpdir(),'moon-audit-')),file=dir+'/world.db',out=[],pause=ms=>new Promise(r=>setTimeout(r,ms))
const ok=(name,pass,note='')=>{out.push({功能:name,結果:pass===null?'—':pass?'通過':'不符',說明:String(note)});console.log((pass===null?'·':pass?'✓':'✗')+' '+name+(note!==''?'　'+note:''))}
let app,origin,offset=0,pump
// 由伺服器自己的檢查規則產生一個符合格式的樣本，本檔不寫出格式
const sample=r=>r.replace(/\\d/g,'[0-9]').replace(/\[([^\]])[^\]]*\](?:\{(\d+)(?:,\d*)?\}|[+*?])?/g,(_,c,n)=>c.repeat(n?+n:1)).replace(/[()]/g,'')
async function start(){app=host({code:'audit',file,live:false});origin=await app.ready;app.world.time=Date.now()+offset;pump=setInterval(()=>app.world.tick(Date.now()+offset),50)}
async function stop(){clearInterval(pump);await app.stop()}
async function enter(login,head={origin}){
 const ws=new WebSocket(origin.replace('http','ws')+'/world',head),msgs=[],c={ws,msgs,send:(kind,b={})=>ws.send(JSON.stringify({kind,...b})),last:k=>msgs.filter(m=>m.kind===k).at(-1),notes:()=>msgs.filter(m=>m.kind==='note').map(m=>m.text),seq:0}
 ws.on('message',r=>{const m=JSON.parse(r);msgs.push(m);if(msgs.length>4000)msgs.splice(0,2000)})
 const first=await new Promise(r=>{ws.on('open',()=>c.send('login',{code:'audit',job:0,...login}));ws.on('error',e=>r({kind:'error',text:e.message}));ws.on('close',code=>r(msgs.find(m=>m.kind==='denied')||{kind:'closed',code}));const t=setInterval(()=>{const m=msgs.find(m=>['welcome','denied'].includes(m.kind));if(m){clearInterval(t);r(m)}},5)})
 Object.assign(c,{first,id:first.id,token:first.token});return c
}
const hero=c=>app.world.users.get(c.id),me=c=>c.last('frame')?.players.find(p=>p.id===c.id)
async function kills(c,n){const p=hero(c);p.kills=n;app.db.run('UPDATE heroes SET kills=? WHERE id=?',n,c.id)}
await start()
// 登入
const a=await enter({name:'甲俠客'}),b=await enter({name:'乙俠客',job:1}),c=await enter({name:'丙俠客',job:2})
ok('訪客登入',a.first.kind==='welcome'&&b.id!==a.id)
ok('錯誤測試碼被拒',(await enter({name:'丁俠客',code:'x'})).first.kind==='denied')
ok('同名被拒',(await enter({name:'甲俠客'})).first.kind==='denied','介面只顯示「測試碼、名號或訪客記錄有誤」，玩家分不出是同名')
ok('外來網頁連線被拒',(await enter({name:'戊俠客'},{origin:'http://evil.example'})).first.kind==='error')
// 移動
const x0=hero(a).x;for(let i=0;i<20;i++){a.send('move',{x:1,y:0,seq:++a.seq});await pause(50)}await pause(250)
ok('移動同步',hero(a).x>x0+3&&Math.abs(b.last('frame').players.find(p=>p.id===a.id).x-hero(a).x)<.6,`一秒走 ${(hero(a).x-x0).toFixed(2)} 格`)
const normal=hero(a).x-x0,x1=hero(b).x;for(let i=0;i<20;i++){b.send('move',{x:1e9,y:0,seq:++b.seq});await pause(50)}await pause(250)
ok('改大移動向量不會加速',hero(b).x-x1<normal*1.1,`一秒走 ${(hero(b).x-x1).toFixed(2)} 格`)
b.send('move',{x:1,y:0,seq:1});ok('舊序號移動被忽略',hero(b).seq===b.seq)
// 打怪、拾金、裝備
async function hunt(cl,want,limit=400){const p=hero(cl);for(let i=0;i<limit&&p.kills<want;i++){const m=app.world.areas[p.map].monsters.filter(m=>!m.dead&&!m.boss).sort((q,r)=>Math.hypot(q.x-p.x,q.y-p.y)-Math.hypot(r.x-p.x,r.y-p.y))[0];if(m){const d=Math.hypot(m.x-p.x,m.y-p.y);if(d>1.8)cl.send('move',{x:(m.x-p.x)/d,y:(m.y-p.y)/d,seq:++cl.seq});cl.send('attack',{skill:true});cl.send('attack',{})}await pause(30)}return p.kills}
const k=await hunt(a,6);await pause(200)
ok('技能、傷害、擊殺由伺服器計算',k>=6,`擊殺 ${k}`);const fx=b.msgs.filter(m=>m.kind==='fx'&&m.id===a.id).length;ok('其他玩家見到技能效果',fx>0,fx+' 個效果訊息')
for(let i=0;i<20&&!hero(a).coins;i++)await hunt(a,k+1+i,40);ok('拾取金幣',hero(a).coins>0,hero(a).coins+' 金')
ok('裝備帳本',app.db.equipment(a.id).length>0&&app.db.one('SELECT count(*) n FROM ledger').n===app.db.one('SELECT count(*) n FROM items').n,app.db.equipment(a.id).length+' 件，逐件有來源紀錄')
// 重複請求
{const p=hero(c),mob=app.world.areas[p.map].monsters.find(m=>!m.dead&&!m.boss);Object.assign(p,{x:mob.x+.5,y:mob.y,cd:0,hp:500});mob.hp=mob.max=1e6;let hits=0;const m0=c.msgs.length;for(let i=0;i<80;i++)c.send('attack',{});await pause(250);mob.hp=mob.max=120;hits=c.msgs.slice(m0).filter(m=>m.kind==='fx'&&m.id===c.id&&m.fx==='hit').length;ok('一次過送 80 個攻擊只計冷卻內次數',hits===1,hits+' 次命中（冷卻 0.3 秒）')}
// 斷線重連
{const before={x:hero(a).x,coins:hero(a).coins,kills:hero(a).kills};a.ws.terminate();await pause(100);const gone=!app.world.users.has(a.id);const r=await enter({token:a.token});Object.assign(a,r);a.seq=0;ok('斷線重連取回同一角色',gone&&a.id===r.id&&hero(a).coins===before.coins&&hero(a).kills===before.kills&&Math.abs(hero(a).x-before.x)<.1)
 const dup=await enter({token:a.token});await pause(80);ok('同一角色第二處登入會踢走第一處',a.ws.readyState>1&&app.world.users.get(a.id)!==undefined);Object.assign(a,dup)}
// 離線收益
{const coins=app.db.one('SELECT coins FROM heroes WHERE id=?',c.id).coins;c.ws.terminate();await pause(80);offset+=24*3600e3;await pause(120);const r=await enter({token:c.token});Object.assign(c,r);ok('離線收益由伺服器計算',r.first.away===480,`離線 24 小時得 ${r.first.away} 金（每分鐘 1 金，上限 480），沒有經驗、裝備、擊殺`)}
// 換手機：只有令牌才可取回
ok('換手機或清除瀏覽器後取回角色',false,'角色只靠瀏覽器內一個隨機令牌；沒有帳號綁定、恢復碼、匯出')
// 聊天、封鎖、舉報
{await pause(50);b.send('chat',{text:'一齊打王'});await pause(120);ok('同圖聊天',c.msgs.some(m=>m.kind==='chat'&&m.text==='一齊打王'))
 offset+=2000;await pause(60);b.send('chat',{text:'加微信 12345678'});await pause(100);ok('廣告字句被過濾',!c.msgs.some(m=>m.kind==='chat'&&/微信/.test(m.text)))
 offset+=2000;await pause(60);b.send('chat',{text:'傻 仔 收 皮'});await pause(100);ok('粗俗字句過濾',null,c.msgs.some(m=>m.kind==='chat'&&/傻/.test(m.text))?'未被攔截；只有一條短規則':'')
 c.send('report',{id:b.id});await pause(100);const n=c.msgs.length;offset+=2000;await pause(60);b.send('chat',{text:'你好'});await pause(100);ok('舉報後同時封鎖',!c.msgs.slice(n).some(m=>m.kind==='chat')&&app.db.one('SELECT count(*) n FROM reports').n===1)
 ok('處理舉報：禁言或封號',false,'後台只可查看舉報，沒有禁言、封號、踢走指令')}
// 地圖
{const seen=[];for(let i=0;i<12;i++){offset+=1200;b.send('travel',{map:i});await pause(130);seen.push(hero(b).map)}ok('12 張地圖可傳送',new Set(seen).size===12,'全部是 32×22 的長方形空地，沒有地形阻擋；怪物同一套行為，只加血量')
 b.send('travel',{map:0});await pause(150)}
// 好友、組隊
{b.send('friend',{id:a.id});await pause(100);ok('關注好友',b.last('bag').friends.includes(a.id),'單向關注；沒有好友列表、上線提示、私訊')
 a.send('invite',{id:b.id});await pause(80);b.send('accept',{id:a.id});await pause(80);ok('組隊',hero(a).party&&hero(a).party===hero(b).party,'最多 5 人；靠近隊友攻擊怪物 +25%；沒有隊伍面板、隊伍頻道、掉落分配')}
// PK
for(const q of [a,b]){hero(q).shield=0;await kills(q,30)}
{a.send('leave');b.send('leave');await pause(60);for(const q of [a,b]){q.send('travel',{map:1})}await pause(200);const x=hero(a),y=hero(b);Object.assign(x,{x:16,y:4,shield:0});Object.assign(y,{x:17,y:4,shield:0});app.world.areas[1].monsters.forEach(m=>{m.dead=1e9})
 a.send('red');await pause(80);const hp=y.hp;a.send('attack',{id:b.id});await pause(100);ok('未開紅的玩家不會被攻擊',y.hp===hp)
 b.send('red');await pause(80);for(let i=0;i<120&&y.red;i++){Object.assign(x,{x:16,y:4});Object.assign(y,{x:17,y:4});a.send('attack',{id:b.id});await pause(40)}
 ok('雙方開紅可 PK',!y.red&&x.slain===1,'落敗後六十秒庇護；不失裝備；勝方只得通緝賞金');ok('新手保護',y.shield>app.world.time&&app.db.one('SELECT last FROM rivalry WHERE id=?',b.id).last>0,'庇護圖、擊殺五隻前不可開紅、戰績差三倍不可打')
 ok('懸賞及復仇',null,`賞金＝對方通緝熱度×2（本場 ${x.coins} 金）；沒有仇人名單、復仇令、追蹤`)}
// 行會、攻城
{a.send('guild',{name:'赤月盟'});await pause(80);const g=hero(a).clan;c.send('guild',{guild:g});await pause(80);ok('建立及加入行會',g>0&&hero(c).clan===g,'任何人可自行加入，不用審批');b.send('guild',{name:'血刀門'});await pause(80)
 const kept=hero(c).clan;c.send('guild',{leave:true});await pause(60);ok('退會、踢人、職級',hero(c).clan!==kept&&hero(c).clan===0,'沒有退會、踢人、審批、職級、行會倉庫、宣戰')
 for(const q of [a,c])await kills(q,30);let silver=app.db.one('SELECT balance FROM purses WHERE id=?',a.id).balance,wins=0
 const from=app.world.time;for(let round=0;round<3;round++){a.send('siege');await pause(120);const n0=app.db.one('SELECT count(*) n FROM crowns').n;const p=hero(a);for(let i=0;i<700&&app.db.one('SELECT count(*) n FROM crowns').n===n0;i++){p.x=16;p.y=11;p.hp=500;app.world.tick(app.world.time+50);if(i%100===0)await new Promise(r=>setImmediate(r))}if(app.db.one('SELECT count(*) n FROM crowns').n>n0)wins++;offset=app.world.time-Date.now()+50;await pause(80)}
 const got=app.db.one('SELECT balance FROM purses WHERE id=?',a.id).balance-silver;ok('攻城不可由單一行會獨自刷獎',wins<2,`一人連開 ${wins} 場、無對手，每場 30 秒，共得 ${got} 銀票`)}
// 交易
{offset+=8*86400e3;await pause(100);for(const q of [a,b]){if(q.ws.readyState!==1||!app.world.users.has(q.id)){const r=await enter({token:q.token});Object.assign(q,r)}}
 const item=app.db.grant(a.id,2,40,'test',app.world.time);app.db.issue(b.id,1000,app.world.time);for(const q of [a,b]){hero(q).map=0;hero(q).x=5;hero(q).y=6;hero(q).red=false}
 b.send('refresh');a.send('offer',{item,price:200,id:b.id});await pause(100);ok('面交預設關閉',app.db.one('SELECT count(*) n FROM offers').n===0,a.notes().at(-1))
 app.db.flag('trade',true);offset+=1100;await pause(1100);a.send('offer',{item,price:200,id:b.id});await pause(100);const o=app.db.one('SELECT * FROM offers');for(let i=0;i<10;i++)b.send('buy',{order:o?.id});await pause(200)
 const s=app.db.one('SELECT owner FROM items WHERE id=?',item).owner,sales=app.db.one("SELECT count(*) n,sum(fee) f FROM money WHERE reason='sale'");ok('面對面交易、重複請求只成交一次',s===b.id&&sales.n===1&&app.db.difference()===0,`連送 10 次買入，成交 ${sales.n} 次，稅 ${sales.f}（8%），帳目差異 ${app.db.difference()}`)
 let gate='';try{app.db.flag('market',true)}catch(e){gate=e.message}ok('市場預設關閉，未滿條件不可開',gate!=='',gate)
 ok('面交開關有沒有同樣驗收門檻',false,'trade 開關不檢查對帳或守恆紀錄，後台一句指令就可開')
 // 記憶體副本內補滿條件，驗證市場流程本身
 const today=Math.floor(Date.now()/86400e3);app.db.run("INSERT OR REPLACE INTO options VALUES('conservation','100000')");for(let d=1;d<=14;d++)app.db.run('INSERT OR REPLACE INTO audit VALUES(?,0)',today-d);app.db.flag('market',true);const vt=Math.floor(app.world.time/86400e3);for(let d=1;d<=14;d++)app.db.run('INSERT OR REPLACE INTO audit VALUES(?,0)',vt-d);await pause(1100)
 const it2=app.db.grant(b.id,2,41,'test',app.world.time);app.db.issue(a.id,1000,app.world.time);b.send('offer',{item:it2,price:300});await pause(100);const m=app.db.one('SELECT * FROM offers WHERE item=?',it2);a.send('buy',{order:m?.id});await pause(150);ok('交易市場（只在暫存資料庫補足條件後測試）',app.db.one('SELECT owner FROM items WHERE id=?',it2).owner===a.id&&app.db.difference()===0,'沒有搜尋、分類、成交紀錄頁；列表最多 30 項')}
// 排行、後台、公告、郵件
{const top=app.db.all('SELECT * FROM season');ok('排行榜及賽季',top.length>0,'只有擊殺積分首十名，28 日一季；沒有結算獎勵、段位、歷屆');app.db.schedule('festival','雙倍節',app.world.time-1000,app.world.time+60000);app.db.letter(a.id,'歡迎回來',app.world.time);await pause(1200);a.send('refresh');await pause(120);const g=a.last('bag');ok('活動排程、公告、郵件',g.events.length===1&&g.letters.length===1&&a.notes().includes('雙倍節'),'活動只有「公告」「斬妖加 1 銀票」兩種；郵件只有文字，不可附物品');const st=app.db.status();ok('監控',st.heartbeat!=null,'只有人數、步數、最大延遲；沒有警報、紀錄檔、圖表')}
// 傳承
// 測試碼按伺服器現有檢查規則在執行時產生，不寫在這裏
{const rule=readFileSync(ROOT+'/server/ops.mjs','utf8').match(/\/\^(.+?)\$\//)[1];a.send('inherit',{receipt:sample(rule)});await pause(100);ok('舊玩家傳承碼不可偽造',!a.last('bag').cosmetic,'伺服器只檢查文字格式，沒有簽名；不是由遊戲發出的碼也會接受')}
// 刪除
{const id=c.id;c.send('delete',{confirm:'丙俠客'});await pause(150);const left=['heroes','items','purses','members','rivalry','messages','heritage'].map(t=>app.db.one(`SELECT count(*) n FROM ${t} WHERE ${t==='items'?'owner':t==='messages'?'to_id':'id'}=?`,id).n);ok('帳號刪除',left.every(n=>n===0),'各表餘下紀錄 '+left.join('/'));ok('刪除後帳目',app.db.difference()===0,'差異 '+app.db.difference())}
// 備份及還原
{const heroes=app.db.one('SELECT count(*) n FROM heroes').n,items=app.db.one('SELECT count(*) n FROM items').n,t0=Date.now();const n=await snapshot(file,dir+'/bak.db');const copy=new Operations(dir+'/bak.db');ok('備份可還原並讀回',n===heroes&&copy.one('SELECT count(*) n FROM items').n===items&&copy.difference()===0,`${n} 個角色、${items} 件裝備，用 ${Date.now()-t0} 毫秒；只在每次啟動時自動備份，沒有定時、異地或加密備份`);copy.db.close()}
{await stop();await start();const r=await enter({token:a.token});ok('伺服器重啟後角色仍在',r.first.kind==='welcome'&&r.id===a.id)}
for(const s of [a,b,c])try{s.ws.terminate()}catch{}
await stop();rmSync(dir,{recursive:true,force:true})
put('20-mp-functions.json',JSON.stringify(out,null,1)+'\n')
console.log('合共',out.length,'通過',out.filter(r=>r.結果==='通過').length,'不符',out.filter(r=>r.結果==='不符').length);process.exit(0)
