// 多人版：PK 或首領戰中途斷線會怎樣？規格（MMO_ARCHITECTURE.md:346-347）：保留座位 45 秒；PK 或首領戰中斷線，角色留在場上 15 秒，不可藉斷線逃跑。
// 每個客戶端都是獨立的真實 WebSocket 連線，只聽 127.0.0.1，資料庫在記憶體，用虛擬時鐘推進。
// 用法：MOON_ROOT=<遊戲目錄> node 59-mp-escape.mjs
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {put} from './out.mjs'
const ROOT=process.env.MOON_ROOT,{WebSocket}=createRequire(ROOT+'/package.json')('ws')
let clock=Date.UTC(2026,11,28,4,0);Date.now=()=>clock
const {host}=await import(pathToFileURL(ROOT+'/server/start.mjs')),near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),out={}
async function open(){
 const app=host({code:'x',live:false}),origin=await app.ready,w=app.world,all=[];w.time=clock
 return {w,db:app.db,all,
  async enter(name,job=0,token){
   const ws=new WebSocket(origin.replace('http','ws')+'/world',{origin}),c={ws,name,job,seq:0,notes:[],got:0,send:(kind,b={})=>ws.readyState===1&&ws.send(JSON.stringify({kind,...b}))}
   await new Promise((r,x)=>{ws.on('error',x);ws.on('open',()=>c.send('login',{code:'x',name,job,...token&&{token}}))
    ws.on('message',raw=>{const m=JSON.parse(raw);if(m.kind==='welcome'){c.id=m.id;c.token=m.token||token;r()}if(m.kind==='denied')x(Error('denied '+name));if(m.kind==='frame'){c.frame=m;c.got=m.tick}if(m.kind==='note')c.notes.push(m.text)})})
   all.push(c);return c},
  async step(n=1){for(let k=0;k<n;k++){
   await Promise.all(all.filter(c=>c.ws.readyState===1).map(c=>new Promise(r=>{c.ws.once('pong',r);c.ws.ping()})));w.tick(clock+=50)
   if(w.tickNo%2===0)for(let i=0;i<400&&all.some(c=>c.ws.readyState===1&&w.users.has(c.id)&&c.got<w.tickNo);i++)await new Promise(r=>setImmediate(r))}},
  async drop(c){c.ws.terminate();for(let i=0;i<400&&w.users.has(c.id);i++)await new Promise(r=>setImmediate(r))},
  async close(){for(const c of all)c.ws.terminate();await app.stop()}}
}
const seen=(c,id)=>c.frame?.players.find(p=>p.id===id)
// 一　PK：甲追打乙，乙一到四成血就拔線再連；對照組不拔線
for(const escape of [true,false]){const S=await open(),a=await S.enter('甲俠'),eye=await S.enter('旁觀',1);let b=await S.enter('乙俠');const {w,db}=S
 for(const c of [a,b,eye]){w.users.get(c.id).kills=30;db.run('UPDATE heroes SET kills=30 WHERE id=?',c.id);Object.assign(w.users.get(c.id),{map:1,x:12,y:12,shield:0})}
 w.areas[1].monsters.forEach(m=>{m.dead=1e9});a.send('red');b.send('red');await S.step(2)
 const r={打法:escape?'乙剩四成血就斷線再連':'對照：乙不斷線',回合:0,乙倒下:0,斷線一格後旁觀者仍見到乙:0,重連後:null,每回合秒數:[]};let t0=clock
 for(let n=0;n<10;n++){r.回合++;t0=clock
  for(let t=0;t<20*60;t++){const h=w.users.get(b.id);if(!h.red&&!(h.shield>w.time))b.send('red');if(!w.users.get(a.id).red)a.send('red');const slain=w.users.get(a.id).slain
   a.send('attack',{id:b.id,skill:true});a.send('attack',{id:b.id});await S.step()
   if(w.users.get(a.id).slain>slain){r.乙倒下++;h.shield=0;Object.assign(h,{x:12,y:12});break}
   if(escape&&h.hp<=200){const was={氣血:h.hp,紅名:h.red,位置:[+h.x.toFixed(1),+h.y.toFixed(1)]};await S.drop(b);await S.step(2);if(seen(eye,b.id))r.斷線一格後旁觀者仍見到乙++;const again=await S.enter('乙俠',0,b.token);b=again;const p=w.users.get(b.id);r.重連後??={斷線前:was,離線毫秒:100,氣血:p.hp,紅名:p.red,庇護毫秒:Math.round(p.shield-w.time),位置:[+p.x.toFixed(1),+p.y.toFixed(1)]};break}}
  r.每回合秒數.push(+((clock-t0)/1000).toFixed(1));await S.step(110)}
 (out.PK??=[]).push(r);console.log(JSON.stringify(r));await S.close()}
// 二　世界首領：打了很多下的人斷線一刻，貢獻歸零
{const S=await open(),big=await S.enter('主力'),small=await S.enter('路人',1);let me=big;const {w,db}=S,boss=w.areas[0].monsters.find(m=>m.boss)
 for(const c of [big,small])Object.assign(w.users.get(c.id),{x:boss.x-1.5,y:boss.y});let hits=0
 // 路人只補一下，主力打到首領剩一成
 small.send('attack');await S.step(2)
 for(let t=0;t<20*200&&boss.hp>boss.max*.12;t++){me.send('attack');const p=w.users.get(me.id);p.hp=p.max;Object.assign(p,{x:boss.x-1.5,y:boss.y});const q=w.users.get(small.id);q.hp=q.max;Object.assign(q,{x:5,y:18});await S.step()}
 const before=Object.fromEntries([...boss.shares].map(([id,n])=>[id===big.id?'主力':'路人',n]));await S.drop(big);await S.step(4);me=await S.enter('主力',0,big.token);const after=Object.fromEntries([...boss.shares].map(([id,n])=>[id===big.id?'主力':'路人',n]))
 // 首領由主力補完，但斷線前的貢獻已經不見；路人再打幾下
 for(let t=0;t<20*60&&!boss.dead;t++){for(const c of [small]){const p=w.users.get(c.id);p.hp=p.max;Object.assign(p,{x:boss.x-1.5,y:boss.y})}small.send('attack');await S.step()}
 const item=db.one("SELECT dst FROM ledger WHERE reason='boss'")?.dst;out.世界首領={斷線前命中次數:before,重連後命中次數:after,神兵得主:item===small.id?'路人':item===me.id?'主力':item??null};console.log(JSON.stringify(out.世界首領));await S.close()}
// 三　隊伍
{const S=await open(),a=await S.enter('隊長'),b=await S.enter('隊員',1);a.send('invite',{id:b.id});await S.step(2);b.send('accept',{id:a.id});await S.step(2);const had=[a,b].map(c=>S.w.users.get(c.id).party>0);await S.drop(b);await S.step(2);const c=await S.enter('隊員',1,b.token);await S.step(2);out.隊伍={斷線前兩人同隊:had.every(Boolean),重連後隊員仍在隊:S.w.users.get(c.id).party>0};console.log(JSON.stringify(out.隊伍));await S.close()}
put('59-mp-escape.json',JSON.stringify(out,null,1)+'\n')
process.exit(0)
