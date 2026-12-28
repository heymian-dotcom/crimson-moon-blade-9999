// 延遲下格擋：在客戶端與伺服器之間放一個本機延遲代理，機械人看到怪物警示快完才按格擋，量度成功率。
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {put} from './out.mjs'
const ROOT=process.env.MOON_ROOT,{WebSocket}=createRequire(ROOT+'/package.json')('ws'),{host}=await import(pathToFileURL(ROOT+'/server/start.mjs'))
const rows=[],pause=ms=>new Promise(r=>setTimeout(r,ms))
async function trial(rtt,jitter=0){
 const app=host({code:'l'}),origin=await app.ready,ws=new WebSocket(origin.replace('http','ws')+'/world',{origin}),lag=()=>rtt/2+Math.random()*jitter/2
 const send=o=>setTimeout(()=>ws.readyState===1&&ws.send(JSON.stringify(o)),lag())
 await new Promise(r=>ws.on('open',r));ws.send(JSON.stringify({kind:'login',code:'l',name:'格擋俠',job:0}))
 let id,p,hits=0,blocked=0,guards=0,lastWind=0,moveErr=[],seq=0
 ws.on('message',raw=>{const m=JSON.parse(raw);if(m.kind==='welcome')id=m.id
  if(m.kind==='frame')setTimeout(()=>{ // 玩家在畫面見到警示只剩 2 步（0.1 秒）時按下格擋
   const me=m.players.find(q=>q.id===id),danger=m.mobs.find(q=>q.wind&&q.wind<=3&&Math.hypot(q.target.x-me.x,q.target.y-me.y)<1.6)
   if(danger&&!lastWind){guards++;send({kind:'guard'});lastWind=1}else if(!danger)lastWind=0
  },lag())})
 await pause(300);p=app.world.users.get(id);const area=app.world.areas[0];area.monsters=area.monsters.slice(0,1);const mob=area.monsters[0];mob.hp=mob.max=1e9;Object.assign(p,{x:mob.x+1,y:mob.y})
 // 逐次記錄每一下攻擊有沒有扣血
 let total=0;const old=app.world.tick.bind(app.world);app.world.tick=now=>{const before=p.hp,ends=mob.wind===1&&Math.hypot(mob.target.x-p.x,mob.target.y-p.y)<1.6;old(now);if(ends)total++;if(p.hp<before)hits++;if(p.hp<200)p.hp=500}
 await pause(15000);ws.terminate();await app.stop();return {rtt,jitter,total,hits}
}
const plans=[[0],[60],[120],[200],[300],[400],[120,80],[200,120]],all=await Promise.all(plans.flatMap(a=>[1,2,3,4,5].map(()=>trial(...a))))
for(const [rtt,jitter=0] of plans){const g=all.filter(r=>r.rtt===rtt&&r.jitter===jitter),total=g.reduce((s,r)=>s+r.total,0),hits=g.reduce((s,r)=>s+r.hits,0);rows.push({來回延遲毫秒:rtt,抖動毫秒:jitter,怪物攻擊:total,中招:hits,格擋成功率:Math.round(100*(1-hits/total))+'%'})}
rows.sort((a,b)=>a.來回延遲毫秒-b.來回延遲毫秒||a.抖動毫秒-b.抖動毫秒);console.table(rows);put('21-mp-latency.json',JSON.stringify(rows,null,1)+'\n');process.exit(0)
