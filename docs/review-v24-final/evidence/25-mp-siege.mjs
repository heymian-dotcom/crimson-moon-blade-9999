// 多人攻城：40 個真實連線、兩個行會各 20 人，互相搶王座；另測 10,000 次登入登出（直接呼叫伺服器、檔案資料庫）。
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {mkdtempSync,rmSync} from 'node:fs'
import {put} from './out.mjs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const ROOT=process.env.MOON_ROOT,{WebSocket}=createRequire(ROOT+'/package.json')('ws'),{host}=await import(pathToFileURL(ROOT+'/server/start.mjs')),out={}
async function battle(sizes){
 const app=host({code:'s'}),origin=await app.ready,w=app.world,n=sizes[0]+sizes[1],bots=[]
 for(let i=0;i<n;i++){const s=new WebSocket(origin.replace('http','ws')+'/world',{origin}),b={s,i,seq:0,side:i<sizes[0]?0:1,downs:0,send:(kind,o={})=>s.readyState===1&&s.send(JSON.stringify({kind,...o}))};bots.push(b)
  await new Promise(r=>{s.on('open',()=>b.send('login',{code:'s',name:'兵'+n+'號'+i,job:i%3}));s.on('message',raw=>{const m=JSON.parse(raw);if(m.kind==='welcome'){b.id=m.id;r()}if(m.kind==='frame')b.frame=m;if(m.kind==='note'&&/力竭|庇護/.test(m.text))b.downs++;if(m.kind==='note'&&/城主/.test(m.text))b.won=m.text})})}
 for(const b of bots){w.users.get(b.id).kills=20;app.db.run('UPDATE heroes SET kills=20 WHERE id=?',b.id)}
 bots[0].send('guild',{name:'赤盟'});bots[sizes[0]].send('guild',{name:'黑盟'});await new Promise(r=>setTimeout(r,150));const g=[w.users.get(bots[0].id).clan,w.users.get(bots[sizes[0]].id).clan]
 for(const b of bots)if(b!==bots[0]&&b!==bots[sizes[0]])b.send('guild',{guild:g[b.side]});await new Promise(r=>setTimeout(r,150));for(const b of bots)b.send('siege')
 const t0=Date.now();let first=null,lastHold=0,contested=0,ticks=0
 while(Date.now()-t0<52000&&!app.db.one('SELECT count(*) n FROM crowns').n){
  for(const b of bots){const me=b.frame?.players.find(p=>p.id===b.id);if(!me)continue;if(!me.red&&ticks%10===0){b.send('siege')}
   const foe=b.frame.players.filter(p=>p.clan&&p.clan!==me.clan&&p.red&&p.hp>0).sort((a,c)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(c.x-me.x,c.y-me.y))[0]
   const king=b.frame.mobs.find(m=>m.boss)
   const go=foe&&Math.hypot(foe.x-me.x,foe.y-me.y)<6?foe:king?king:{x:16+(b.i%5-2)*.8,y:11+(b.i%3-1)*.8},d=Math.hypot(go.x-me.x,go.y-me.y)
   b.send('move',{x:d>1.2?(go.x-me.x)/d:0,y:d>1.2?(go.y-me.y)/d:0,seq:++b.seq});if(foe){b.send('attack',{id:foe.id,skill:true});b.send('attack',{id:foe.id})}else{b.send('attack',{skill:true});b.send('attack')}}
  ticks++;if(w.siege){if(w.siege.hold<lastHold)contested++;lastHold=w.siege.hold}await new Promise(r=>setTimeout(r,100))
 }
 const crown=app.db.one('SELECT * FROM crowns'),r={人數:sizes.join(' 對 '),秒數:Math.round((Date.now()-t0)/1000),結果:crown?(crown.guild===g[0]?'甲方':'乙方')+'奪城':'52 秒內未分勝負',爭奪中斷次數:contested,擊倒總數:[...w.users.values()].reduce((a,p)=>a+p.slain,0),世界首領擊殺:app.db.one("SELECT count(*) n FROM ledger WHERE reason='boss'").n,對帳差異:app.db.difference(),仍在線:w.users.size}
 for(const b of bots)b.s.terminate();await app.stop();return r
}
// 敗方落敗後有六十秒庇護（打不到），但重新按「參戰」就即時回到戰場，而且仍計入王座人數
async function stall(enemies){
 const app=host({live:false});await app.ready;const w=app.world,ps=Array.from({length:20+enemies},(_,i)=>w.login({name:'座'+enemies+'號'+i,job:i%3},()=>{},()=>{}));let now=w.time
 for(const p of ps){p.kills=20;app.db.run('UPDATE heroes SET kills=20 WHERE id=?',p.id)}
 w.command(ps[0],{kind:'guild',name:'守方'+enemies});if(enemies)w.command(ps[20],{kind:'guild',name:'攻方'+enemies});ps.forEach((p,i)=>{if(i&&i!==20)w.command(p,{kind:'guild',guild:(i<20?ps[0]:ps[20]).clan})});w.tick(now+=6000);for(const p of ps)w.command(p,{kind:'siege'}) // 先等登入後五秒庇護完結
 let t=0,invulnerable=0,blocked=0;for(;t<20*60*25&&!app.db.one('SELECT count(*) n FROM crowns').n;t++){
  ps.forEach((p,i)=>{const mine=i<20;if(!p.red&&w.siege?.ends>w.time)w.command(p,{kind:'siege'});const spot={x:16+(i%5-2)*.5,y:11+(i%4-1.5)*.5},d=Math.hypot(spot.x-p.x,spot.y-p.y);if(d>.3&&t%4===0)w.command(p,{kind:'move',x:(spot.x-p.x)/d,y:(spot.y-p.y)/d,seq:p.seq+1})
   if(mine){const foe=ps.slice(20).find(q=>q.red&&q.shield<=w.time&&Math.hypot(q.x-p.x,q.y-p.y)<5);w.command(p,{kind:'attack',id:foe?.id,skill:true});w.command(p,{kind:'attack',id:foe?.id})}else if(p.shield>w.time&&Math.hypot(p.x-16,p.y-11)<3)invulnerable++})
  w.tick(now+=50);if(t%400===0)await new Promise(r=>setImmediate(r))}
 const r={守方:20,攻方:enemies,結果:app.db.one('SELECT count(*) n FROM crowns').n?'守方奪城':'二十五分鐘到仍無人奪城',分鐘:+(t/1200).toFixed(1),攻方在王座且無敵的秒數:Math.round(invulnerable/20),攻方被擊倒:ps.slice(0,20).reduce((a,p)=>a+p.slain,0)};await app.stop();return r
}
const live=battle([20,20]);out.拖延=[await stall(0),await stall(1),await stall(5)];console.table(out.拖延);out.攻城=[await live];console.table(out.攻城)
{const dir=mkdtempSync(join(tmpdir(),'moon-10k-')),app=host({file:dir+'/w.db',live:false});await app.ready;const w=app.world,tokens=[];let now=w.time,bad=0;const book=new Map()
 for(let i=0;i<60;i++){const p=w.login({name:'萬次俠'+i,job:i%3},m=>{if(m.token)tokens[i]=m.token},()=>{});book.set(i,{coins:p.coins,kills:p.kills})}
 const t0=Date.now();let i=0;for(;i<10000&&Date.now()-t0<30000;i++){const k=(i*37)%60;let p=[...w.users.values()].find(p=>p.name==='萬次俠'+k);w.command(p,{kind:'attack',skill:true});if(i%7===0)w.tick(now+=50);const before={coins:p.coins,kills:p.kills,x:p.x};w.leave(p);p=w.login({token:tokens[k]},()=>{},()=>{});if(!p||p.kills<before.kills||p.coins<before.coins||Math.abs(p.x-before.x)>.01)bad++}
 out.萬次斷線={次數:i,資料倒退:bad,對帳差異:app.db.difference(),用時秒:Math.round((Date.now()-t0)/1000)};await app.stop();rmSync(dir,{recursive:true,force:true})}
console.log(out.萬次斷線);put('25-mp-siege.json',JSON.stringify(out,null,1)+'\n');process.exit(0)
