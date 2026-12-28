// 多人版補充測試：怪物同步、世界首領同步及分獎、雙方攻城打到結算、每日對帳、市場及面交過期。
// 每個客戶端都是獨立的真實 WebSocket 連線，只聽 127.0.0.1，資料庫在記憶體。時間用虛擬時鐘推進，令二十五分鐘的攻城可以打完。
// 用法：MOON_ROOT=<遊戲目錄> node 54-mp-extra.mjs
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {put} from './out.mjs'
const ROOT=process.env.MOON_ROOT,{WebSocket}=createRequire(ROOT+'/package.json')('ws')
let clock=Date.UTC(2026,11,28,4,0);Date.now=()=>clock
const {host}=await import(pathToFileURL(ROOT+'/server/start.mjs')),out={},day=86400000
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
async function open(){
 const app=host({code:'x',live:false}),origin=await app.ready,w=app.world,all=[];w.time=clock
 const S={app,w,db:app.db,all,
  async enter(name,job=0,token){
   const ws=new WebSocket(origin.replace('http','ws')+'/world',{origin}),c={ws,name,job,seq:0,notes:[],frames:new Map(),got:0,send:(kind,b={})=>ws.readyState===1&&ws.send(JSON.stringify({kind,...b}))}
   await new Promise((r,x)=>{ws.on('error',x);ws.on('open',()=>c.send('login',{code:'x',name,job,...token&&{token}}))
    ws.on('message',raw=>{const m=JSON.parse(raw);if(m.kind==='welcome'){c.id=m.id;c.token=m.token;r()}if(m.kind==='denied')x(Error('denied '+name))
     if(m.kind==='frame'){c.frame=m;c.got=m.tick;if(c.keep)c.frames.set(m.tick,{mobs:JSON.stringify(m.mobs),loot:JSON.stringify(m.loot),boss:m.mobs.find(v=>v.boss),players:m.players})}
     if(m.kind==='bag')c.bag=m;if(m.kind==='note')c.notes.push(m.text)})})
   all.push(c);return c},
  // 等每個客戶端的指令都到了伺服器，才推進一格；再等每個客戶端都收到該格畫面
  async step(){
   await Promise.all(all.filter(c=>c.ws.readyState===1).map(c=>new Promise(r=>{c.ws.once('pong',r);c.ws.ping()})))
   w.tick(clock+=50)
   if(w.tickNo%2===0)for(let i=0;i<400&&all.some(c=>c.ws.readyState===1&&w.users.has(c.id)&&c.got<w.tickNo);i++)await new Promise(r=>setImmediate(r))
  },
  veteran(c,n=30){w.users.get(c.id).kills=n;app.db.run('UPDATE heroes SET kills=? WHERE id=?',n,c.id)},
  walk(c,to,stop=1.2){const me=c.frame?.players.find(p=>p.id===c.id);if(!me)return null;const d=near(me,to);c.send('move',{x:d>stop?(to.x-me.x)/d:0,y:d>stop?(to.y-me.y)/d:0,seq:++c.seq});return me},
  async close(){for(const c of all)c.ws.terminate();await app.stop()}}
 return S
}
const same=(cs,key)=>{let n=0,bad=0;for(const t of cs[0].frames.keys()){if(!cs.every(c=>c.frames.has(t)))continue;n++;if(!cs.every(c=>(key==='boss'?JSON.stringify(c.frames.get(t).boss):c.frames.get(t)[key])===(key==='boss'?JSON.stringify(cs[0].frames.get(t).boss):cs[0].frames.get(t)[key])))bad++}return {比較格數:n,不同格數:bad}}
// 一　怪物同步：六個客戶端，三人打、三人看
{const S=await open(),cs=[];for(let i=0;i<6;i++)cs.push(await S.enter('怪甲'+i,i%3));for(const c of cs)c.keep=true
 let deaths=0,back=0,prev=null
 for(let t=0;t<20*90;t++){
  if(t%4===0)for(const c of cs.slice(0,3)){const me=c.frame?.players.find(p=>p.id===c.id),m=me&&c.frame.mobs.filter(m=>!m.boss).sort((a,b)=>near(a,me)-near(b,me))[0];if(m){S.walk(c,m,1.6);c.send('attack',{skill:true});c.send('attack')}}
  if(t===900){const late=await S.enter('遲到者',1);late.keep=true;cs.push(late)}
  await S.step();const f=cs[5].frame;if(f&&f.tick===S.w.tickNo){const ids=new Set(f.mobs.filter(m=>!m.boss).map(m=>m.id));if(prev){for(const i of prev)if(!ids.has(i))deaths++;for(const i of ids)if(!prev.has(i))back++}prev=ids}}
 const early=cs.slice(0,6),late=[cs[0],cs[6]];out.怪物同步={客戶端:6,秒數:90,怪物:same(early,'mobs'),掉落:same(early,'loot'),中途加入者與首位玩家:same(late,'mobs'),旁觀者見到死亡次數:deaths,旁觀者見到重生次數:back,打怪三人擊殺:cs.slice(0,3).map(c=>S.w.users.get(c.id).kills)}
 await S.close();console.log(JSON.stringify(out.怪物同步))}
// 二　世界首領同步、擊殺時間、分獎
out.世界首領=[]
for(const n of [1,3,6,20]){const S=await open(),cs=[];for(let i=0;i<n;i++)cs.push(await S.enter('王'+n+'號'+i,i%3));const watch=await S.enter('旁觀'+n,1);for(const c of [...cs,watch])c.keep=true
 let born=null,start=null,end=null,again=null,down=0;const hits=new Map()
 for(let t=0;t<20*400&&!again;t++){
  if(t%4===0){const boss=watch.frame?.mobs.find(m=>m.boss);if(boss){for(const c of cs){const me=S.walk(c,boss,1.4);if(!me)continue;if(c.job===0&&boss.wind&&boss.wind<6)c.send('guard');c.send('attack',{skill:true});c.send('attack')}S.walk(watch,{x:12,y:4})}}
  const h=S.w.areas[0].monsters.find(m=>m.boss),b0=h.hp;await S.step();if(!start&&h.hp<h.max&&!h.dead)start=S.w.tickNo;if(!end&&h.dead)end=S.w.tickNo;if(end&&!h.dead)again=S.w.tickNo;if(end)for(const c of cs)c.send('move',{x:0,y:0,seq:++c.seq})}
 const group=[...cs,watch],gone=c=>[...c.frames].find(([t,f])=>t>=end&&!f.boss)?.[0],item=S.db.all("SELECT dst FROM ledger WHERE reason='boss'").map(r=>r.dst),silver=S.db.all("SELECT dst,amount FROM money WHERE reason='reward' AND amount=50").map(r=>r.dst),who=id=>['戰士','法師','道士'][cs.find(c=>c.id===id)?.job]??'—'
 out.世界首領.push({打的人數:n,...same(group,'boss'),擊殺秒數:end?+((end-start)/20).toFixed(1):null,消失在同一格見到:new Set(group.map(gone)).size===1,重生秒數:again?(again-end)/20:null,重生在同一格見到:again?new Set(group.map(c=>[...c.frames].find(([t,f])=>t>=again-1&&f.boss)?.[0])).size===1:null,得神兵人數:new Set(item).size,得神兵職業:item.map(who).join('、'),得銀票人數:new Set(silver).size,甚麼都沒有的人數:cs.filter(c=>!item.includes(c.id)&&!silver.includes(c.id)).length,他人見到新裝備階級:n>1&&item.length?watch.frame.players.find(p=>p.id===item[0])?.rank:null,對帳差異:S.db.difference()})
 await S.close()}
console.table(out.世界首領)
// 三　雙方攻城，打到有結果或二十五分鐘到
out.雙方攻城=[]
for(const [a,b,plan] of [[10,10,'雙方都死守王座'],[14,6,'人多欺人少'],[10,10,'敗方不再回場'],[10,10,'雙方都不上王座']]){const S=await open(),cs=[];for(let i=0;i<a+b;i++)cs.push(Object.assign(await S.enter('兵'+S.all.length+'號'+a,i%3),{side:i<a?0:1}));for(const c of cs)S.veteran(c,30)
 cs[0].send('guild',{name:'赤盟'});cs[a].send('guild',{name:'黑盟'});await S.step();const g=[S.w.users.get(cs[0].id).clan,S.w.users.get(cs[a].id).clan]
 for(const c of cs)if(c!==cs[0]&&c!==cs[a])c.send('guild',{guild:g[c.side]});await S.step();clock+=6000;await S.step();for(const c of cs)c.send('siege');await S.step() // 先推進一步，登入庇護才會完結
 const t0=clock,out60=new Set;let shares=[0,0,0],breaks=0,last=0
 while(clock-t0<1505000&&!S.db.one('SELECT count(*) n FROM crowns').n){
  if(S.w.tickNo%4===0)for(const [i,c] of cs.entries()){const me=c.frame?.players.find(p=>p.id===c.id);if(!me)continue
   if(!me.red){if(plan==='敗方不再回場'){out60.add(c.id);continue}if(clock-t0<1499000)c.send('siege');continue} // 時間到之後不再報名，否則會即時開新一場
   if(plan==='雙方都不上王座')continue // 留在入場位置，必定打滿二十五分鐘，用來驗證時間到的收場
   const foe=c.frame.players.filter(p=>p.clan&&p.clan!==me.clan&&p.red&&p.hp>0).sort((x,y)=>near(x,me)-near(y,me))[0],spot={x:16+(i%5-2)*.6,y:11+(i%4-1.5)*.6};S.walk(c,spot,.5);const king=c.frame.mobs.find(m=>m.boss)
   // 首領轟王座時舉起格擋；有敵人在旁先打敵人，否則打首領
   if(king?.wind&&king.wind<6&&near(king.target,me)<3.3)c.send('guard')
   const reach=c.job===0?2.7:4.5,id=foe&&near(foe,me)<reach?foe.id:undefined;c.send('attack',{id,skill:true});c.send('attack',{id})}
  await S.step();const s=S.w.siege;if(s){const near1=[...S.w.users.values()].filter(p=>p.enlisted&&p.red&&near(p,{x:16,y:11})<3).map(p=>p.clan);const k=new Set(near1).size;shares[k]++;if(s.hold<last)breaks++;last=s.hold}}
 const crown=S.db.one('SELECT * FROM crowns'),spent=(clock-t0)/1000,notes=cs.flatMap(c=>c.notes),silver=S.db.all("SELECT dst FROM money WHERE amount=100").map(r=>r.dst),total=shares[0]+shares[1]+shares[2]
 for(let i=0;i<40;i++)await S.step()
 out.雙方攻城.push({人數:a+' 對 '+b,打法:plan,結果:crown?(crown.guild===g[0]?'甲方':'乙方')+'奪城':'二十五分鐘到，沒有人奪城',分鐘:+(spent/60).toFixed(1),擊倒:[0,1].map(k=>cs.filter(c=>c.side===k).reduce((n,c)=>n+S.w.users.get(c.id).slain,0)).join(' 對 '),'王座上雙方並存時間%':Math.round(100*shares[2]/total),'只有一方%':Math.round(100*shares[1]/total),佔領進度倒退格數:breaks,勝方領獎人數:silver.length,敗方領獎人數:cs.filter(c=>crown&&g[c.side]!==crown.guild&&silver.includes(c.id)).length,'收到結果訊息人數':cs.filter(c=>c.notes.some(t=>/城主/.test(t))).length,結束後仍開紅人數:[...S.w.users.values()].filter(p=>p.red).length,對帳差異:S.db.difference(),仍在線:S.w.users.size})
 await S.close();console.log(JSON.stringify(out.雙方攻城.at(-1)))}
// 四　每日對帳：跨日自動記一筆；出現差異時市場會自動關閉
{const S=await open(),a=await S.enter('帳房甲'),b=await S.enter('帳房乙',1),r={};S.db.issue(a.id,500,clock);await S.step()
 const audits=()=>S.db.all('SELECT day,difference FROM audit ORDER BY day'),skip=async ms=>{clock+=ms;for(let i=0;i<20;i++)await S.step()}
 for(let d=0;d<3;d++)await skip(day);r.三日後紀錄數=audits().length;r.三日差異=audits().map(v=>v.difference)
 // 補足條件開市場及面交，再在暫存資料庫人手製造一兩銀票差異
 S.db.run("INSERT OR REPLACE INTO options VALUES('conservation','100000')");for(let d=1;d<=14;d++)for(const base of [Math.floor(clock/day)])S.db.run('INSERT OR IGNORE INTO audit VALUES(?,0)',base-d)
 S.db.flag('market',true);S.db.flag('trade',true);await skip(1000);r.開市後={market:S.w.flags.market,trade:S.w.flags.trade}
 S.db.run('UPDATE purses SET balance=balance+1 WHERE id=?',b.id);await skip(3600e3);r.出現差異一小時後市場仍開=S.w.flags.market
 await skip(day);for(let i=0;i<40;i++)await S.step() // 開關每秒重讀一次，要多等一秒
 r.跨日後差異=audits().at(-1).difference;r.跨日後={market:S.w.flags.market,trade:S.w.flags.trade}
 out.每日對帳=r;await S.close();console.log(JSON.stringify(r))}
// 五　掛單過期：市場一日、面交六十秒；賣家離線時亦要退回
{const S=await open(),a=await S.enter('賣家甲'),b=await S.enter('買家乙',1),r={};clock+=8*day;for(let i=0;i<20;i++)await S.step()
 const base=Math.floor(clock/day);S.db.run("INSERT OR REPLACE INTO options VALUES('conservation','100000')");for(let d=-3;d<=14;d++)if(d>0)S.db.run('INSERT OR REPLACE INTO audit VALUES(?,0)',base-d)
 S.db.flag('market',true);S.db.flag('trade',true);S.db.issue(b.id,1000,clock);for(let i=0;i<20;i++)await S.step()
 const x=S.db.grant(a.id,2,40,'test',clock),y=S.db.grant(a.id,2,41,'test',clock);const row=i=>S.db.one('SELECT owner,listed FROM items WHERE id=?',i),n=()=>S.db.one('SELECT count(*) n FROM offers').n
 a.send('offer',{item:x,price:100});a.send('offer',{item:y,price:100,id:b.id});await S.step();r.掛單數=n();r.掛單中=[row(x).listed,row(y).listed];const face=S.db.one('SELECT id FROM offers WHERE item=?',y).id,order=S.db.one('SELECT id FROM offers WHERE item=?',x).id
 clock+=61000;for(let i=0;i<20;i++)await S.step();r.六十一秒後面交單已退回=!S.db.one('SELECT 1 FROM offers WHERE id=?',face)&&row(y).listed===0&&row(y).owner===a.id
 b.send('buy',{order:face});await S.step();r.過期面交不能成交=row(y).owner===a.id
 a.ws.terminate();for(let i=0;i<4;i++)await S.step();while(S.w.tickNo%20!==1)await S.step()
 clock+=day;await S.step();r.過期後未清單前仍有掛單=n()===1;b.send('buy',{order});await S.step();r.過期一刻市場單不能成交=row(x).owner===a.id;for(let i=0;i<20;i++)await S.step();r.賣家離線時市場單已退回=n()===0&&row(x).listed===0&&row(x).owner===a.id;r.對帳差異=S.db.difference()
 out.掛單過期=r;await S.close();console.log(JSON.stringify(r))}
put('54-mp-extra.json',JSON.stringify(out,null,1)+'\n');process.exit(0)
