// 頻寬分析：擷取真實伺服器畫面訊息，計出每人每秒流量由甚麼組成，再用同一批畫面離線計算幾種改法的大小。
// 改法只是編碼試算，未接入遊戲。
import {pathToFileURL} from 'node:url'
import {deflateRawSync} from 'node:zlib'
import {put} from './out.mjs'
const ROOT=process.env.MOON_ROOT,{host}=await import(pathToFileURL(ROOT+'/server/start.mjs')),rows=[]
const B=o=>Buffer.byteLength(JSON.stringify(o))
for(const count of [10,40,100]){
 const app=host({live:false});await app.ready;const w=app.world,frames=[];let first=true,bytes=0,other=0
 const ps=Array.from({length:count},(_,i)=>{const mine=i===0;return w.login({name:'流量俠'+i,job:i%3},m=>{const n=typeof m==='string'?Buffer.byteLength(m):B(m);if(mine){if(typeof m==='string'){bytes+=n;frames.push(JSON.parse(m))}else other+=n}},()=>{})})
 let now=w.time;const secs=20
 for(let t=0;t<secs*20;t++){if(t%4===0)for(const [i,p] of ps.entries()){const a=t*.0175+i*.4;w.command(p,{kind:'move',x:Math.cos(a),y:Math.sin(a),seq:t+1});w.command(p,{kind:'attack',skill:i%2===1})}w.tick(now+=50)}
 const per=bytes/secs,avg=frames.reduce((s,f)=>s+B(f),0)/frames.length
 // 拆解
 const part=k=>frames.reduce((s,f)=>s+B(f[k]),0)/secs
 const names=frames.reduce((s,f)=>s+f.players.reduce((a,p)=>a+Buffer.byteLength(JSON.stringify(p.name))+8,0),0)/secs
 // 改法一：每連線壓縮（連續流以每十格一段近似）
 let zip=0;for(let i=0;i<frames.length;i+=10)zip+=deflateRawSync(frames.slice(i,i+10).map(f=>JSON.stringify(f)).join('\n')).length
 // 改法二：名字、職業、階級等只在入圖或改變時傳；位置氣血有變才傳；仍用 JSON
 let seen=new Map(),delta=0;for(const f of frames){const d={t:f.tick,p:[],m:[]};for(const p of f.players){const s=[p.id,p.x,p.y,p.hp,p.guard?1:0,p.red?1:0].join(),id='p'+p.id;if(!seen.has(id)){delta+=B({id:p.id,name:p.name,job:p.job,rank:p.rank,clan:p.clan,party:p.party})}if(seen.get(id)!==s){d.p.push([p.id,p.x,p.y,p.hp,p.guard?1:0]);seen.set(id,s)}}for(const m of f.mobs){const s=[m.x,m.y,m.hp,m.wind].join(),id='m'+m.id;if(seen.get(id)!==s){d.m.push([m.id,m.x,m.y,m.hp,m.wind||0]);seen.set(id,s)}}delta+=B(d)}
 // 改法三：二進位，每個有變動的單位 8 bytes（編號 2、位置 2+2、氣血 1、狀態 1），畫面頭 6 bytes
 seen=new Map();let bin=0;for(const f of frames){bin+=6;for(const [k,list] of [['p',f.players],['m',f.mobs]])for(const o of list){const s=[Math.round(o.x*32),Math.round(o.y*32),Math.round(o.hp/2),o.wind?1:0,o.guard?1:0].join(),id=k+o.id;if(!seen.has(id))bin+=k==='p'?24:6;if(seen.get(id)!==s){bin+=8;seen.set(id,s)}}}
 // 改法四：再加視野，只收自己十格內，十格外每秒一次
 seen=new Map();let aoi=0;for(const [n,f] of frames.entries()){aoi+=6;const me=f.players.find(p=>p.id===ps[0].id);for(const [k,list] of [['p',f.players],['m',f.mobs]])for(const o of list){const near=Math.hypot(o.x-me.x,o.y-me.y)<10;if(!near&&n%10)continue;const s=[Math.round(o.x*32),Math.round(o.y*32),Math.round(o.hp/2),o.wind?1:0].join(),id=k+o.id;if(!seen.has(id))aoi+=k==='p'?24:6;if(seen.get(id)!==s){aoi+=8;seen.set(id,s)}}}
 const K=n=>+(n/1024).toFixed(1);rows.push({同圖人數:count,每格位元組:Math.round(avg),'現況 KB/秒/人（畫面）':K(per),'其他訊息 KB/秒/人':K(other/secs),玩家部分:K(part('players')),其中名字:K(names),怪物部分:K(part('mobs')),掉落部分:K(part('loot')),'壓縮':K(zip/secs),'只傳變動 JSON':K(delta/secs),'二進位變動':K(bin/secs),'二進位＋視野':K(aoi/secs)})
 await app.stop()
}
console.table(rows);put('22-mp-bandwidth.json',JSON.stringify(rows,null,1)+'\n');process.exit(0)
