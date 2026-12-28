// 主迴圈保護測試：在子程序啟動本機伺服器，令其中一步拋出例外，觀察整個伺服器會否結束，以及壞圖會否自動重開。
// 只在記憶體資料庫執行。用法：MOON_ROOT=<乾淨複本> node 38-tick-guard.mjs
import {spawn} from 'node:child_process'
import {put} from './out.mjs'
import {pathToFileURL} from 'node:url'
const root=process.env.MOON_ROOT
// 情況一：主迴圈本身拋出例外。情況二：第三張地圖資料損壞，看其他地圖的玩家會否受影響。
const boot=`import {host} from ${JSON.stringify(pathToFileURL(root+'/server/start.mjs').href)}
const app=host({code:'t'});await app.ready;const w=app.world
`
const cases={
 主迴圈其中一步拋出例外:`let steps=0;const old=w.tick.bind(w);w.tick=now=>{old(now);if(++steps===20)throw Error('模擬：某張地圖一個壞資料')}
console.log('已啟動');setTimeout(()=>{console.log('三秒後仍然運行，步數 '+steps);process.exit(0)},3000)`,
 一張地圖資料持續損壞:`const got=[0,0],p=w.login({name:'主城玩家',job:0},m=>{got[0]+=typeof m==='string'},()=>{}),q=w.login({name:'壞圖玩家',job:0},m=>{got[1]+=typeof m==='string'},()=>{});q.map=3
setTimeout(()=>{w.areas[3].monsters=[null];got[0]=0},1000);console.log('已啟動')
setTimeout(()=>{console.log('三秒後仍然運行；主城玩家收到 '+got[0]+' 個畫面，壞圖玩家現在地圖 '+q.map);process.exit(0)},3000)`,
 壞圖一分鐘後重開:`const p=w.login({name:'壞圖玩家',job:0},()=>{},()=>{}),steps=n=>{for(let i=0;i<n;i++)w.tick(now+=50)};let now=Date.now()+1000;p.map=3;w.areas[3].monsters=[null];console.log('已啟動')
steps(20);const shut=w.areas[3].monsters.filter(Boolean).length;steps(1300);const n=w.areas[3].monsters.filter(Boolean).length;console.log(n>10?'仍然運行；關閉時 '+shut+' 隻怪，六十多秒後 '+n+' 隻':'該圖一直沒有怪物，要重開伺服器');process.exit(0)`}
const list=[]
for(const [name,body] of Object.entries(cases)){
 const p=spawn(process.execPath,['--input-type=module','-e',boot+body],{env:{...process.env,WORLD_HOME:'/tmp/never'}})
 let out='',err='';p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err+=b)
 const code=await new Promise(r=>p.on('close',r))
 list.push({測試:name,伺服器輸出:out.trim(),結束碼:code,結果:out.includes('仍然運行')?'其他玩家不受影響':out.includes('一直沒有怪物')?'其他玩家不受影響，但該圖要重開伺服器才有怪物':'整個伺服器程序結束，所有玩家斷線',說明:'例外由測試注入。正常操作的測試沒有遇到自然發生的例外。'})
 console.log(list.at(-1),err.split('\n').slice(0,3).join('\n'))
}
put('38-tick-guard.json',JSON.stringify(list,null,1))
