// 災難測試：伺服器正在大量交易、掉寶時被強制終止（kill -9），重開後核對資料庫；另做隨機斷線重連。
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {fork} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {put} from './out.mjs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const ROOT=process.env.MOON_ROOT,{Operations}=await import(pathToFileURL(ROOT+'/server/ops.mjs')),{host}=await import(pathToFileURL(ROOT+'/server/start.mjs'))
if(process.argv[2]==='child'){
 const app=host({file:process.argv[3],code:'x'});await app.ready;const db=app.db,w=app.world,n0=db.one('SELECT count(*) n FROM heroes').n
 const ps=Array.from({length:12},(_,i)=>w.login({name:'災民'+n0+'號'+i,job:i%3},()=>{},()=>{}));db.run('UPDATE purses SET created=0');for(const p of ps)db.issue(p.id,5000,w.time)
 process.send('up');let n=0
 for(;;){for(let k=0;k<40;k++){const a=ps[n%12],b=ps[(n*7+1)%12];n++;if(a===b)continue;const item=db.grant(a.id,1,10,'hunt',w.time);const o=db.offer(a.id,item,10+n%50,w.time);if(o)db.settle(o,b.id,w.time)}await new Promise(r=>setImmediate(r))}
}
const dir=mkdtempSync(join(tmpdir(),'moon-crash-')),out={},self=new URL(import.meta.url).pathname
{ // 十二次強制終止
 let bad=0,items=0;for(let i=0;i<12;i++){const c=fork(self,['child',dir+'/w.db'],{env:process.env,silent:true});await new Promise(r=>c.once('message',r));await new Promise(r=>setTimeout(r,250+137*i%400));c.kill('SIGKILL');await new Promise(r=>c.once('exit',r))
  const db=new Operations(dir+'/w.db'),integrity=db.one('PRAGMA integrity_check').integrity_check,diff=db.difference(),orphans=db.one('SELECT count(*) n FROM items WHERE owner NOT IN (SELECT id FROM heroes)').n,nolog=db.one('SELECT count(*) n FROM items WHERE id NOT IN (SELECT item FROM ledger)').n,mis=db.one('SELECT count(*) n FROM items i WHERE owner<>(SELECT dst FROM ledger WHERE item=i.id ORDER BY seq DESC LIMIT 1)').n
  items=db.one('SELECT count(*) n FROM items').n;if(integrity!=='ok'||diff||orphans||nolog||mis)bad++;db.db.close()}
 out.強制終止={次數:12,資料錯誤次數:bad,最後裝備數:items}
}
{ // 隨機斷線重連 600 次，核對金幣、擊殺、裝備沒有倒退
 const app=host({code:'x'}),origin=await app.ready,{WebSocket}=createRequire(ROOT+'/package.json')('ws'),bots=Array.from({length:30},(_,i)=>({name:'斷線俠'+i,job:i%3,seq:0,high:{coins:0,kills:0,items:0},joins:0}));let lost=0,back=0
 const connect=b=>new Promise(r=>{const s=b.ws=new WebSocket(origin.replace('http','ws')+'/world',{origin});s.on('error',()=>{});s.on('open',()=>s.send(JSON.stringify({kind:'login',code:'x',name:b.name,job:b.job,token:b.token})));s.on('message',raw=>{const m=JSON.parse(raw);if(m.kind==='welcome'){if(b.token&&m.id!==b.id)lost++;b.id=m.id;b.token=m.token;b.joins++;b.seq=0;r()}if(m.kind==='bag'){const now={coins:m.coins,kills:m.kills,items:m.items.length};for(const k in now)if(now[k]<b.high[k])lost++;b.high=now}})})
 await Promise.all(bots.map(connect));const end=Date.now()+24000;const act=setInterval(()=>{for(const b of bots)if(b.ws.readyState===1){const t=Date.now()/900+b.id;b.ws.send(JSON.stringify({kind:'move',x:Math.cos(t),y:Math.sin(t),seq:++b.seq}));b.ws.send(JSON.stringify({kind:'attack',skill:true}))}},120)
 while(Date.now()<end){const b=bots[Math.floor(Math.random()*30)];b.ws.terminate();back++;await connect(b);await new Promise(r=>setTimeout(r,25))}
 clearInterval(act);out.隨機斷線={斷線重連次數:back,資料倒退或換錯角色:lost,仍在線:app.world.users.size,帳目差異:app.db.difference()};for(const b of bots)b.ws.terminate();await app.stop()
}
{ // 單一例外會否令整個伺服器停止：在計算步內放一個例外（模擬日後的程式錯誤或資料庫忙碌）
 const src=(await import('node:fs')).readFileSync(ROOT+'/server/start.mjs','utf8');out.伺服器主迴圈有沒有例外保護=/setInterval\(\(\)=>\{?\s*try/.test(src)?'有':'沒有：setInterval(()=>world.tick(Date.now()),50) 直接執行，任何例外會令整個程序結束，所有人同時斷線'
}
rmSync(dir,{recursive:true,force:true});console.log(JSON.stringify(out,null,1));put('23-mp-crash.json',JSON.stringify(out,null,1)+'\n');process.exit(0)
