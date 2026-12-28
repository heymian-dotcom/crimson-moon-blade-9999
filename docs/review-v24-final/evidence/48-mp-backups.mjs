// 多人資料定時備份：真正啟動 server/start.mjs，一邊寫入一邊等備份，再逐份開啟檢查。
// 只用臨時資料夾。用法：MOON_ROOT=<乾淨複本> node 48-mp-backups.mjs
import {spawn} from 'node:child_process'
import {mkdtempSync,readdirSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
import {put} from './out.mjs'
const root=process.env.MOON_ROOT,{WebSocket}=createRequire(root+'/package.json')('ws'),home=mkdtempSync(join(tmpdir(),'moon-backup-'))
// WORLD_BACKUP_MS：備份間隔，正式預設一小時；測試縮短為 0.6 秒
const p=spawn(process.execPath,[join(root,'server/start.mjs')],{env:{...process.env,WORLD_HOME:home,WORLD_CODE:'t',PORT:'0',WORLD_BACKUP_MS:'600'}})
let text='';p.stdout.on('data',b=>text+=b);p.stderr.on('data',()=>{})
for(let i=0;i<100&&!/http:\S+/.test(text);i++)await new Promise(r=>setTimeout(r,50))
const origin=text.match(/http:\/\/[\d.:]+/)[0],list=[]
for(let i=0;i<20;i++){const s=new WebSocket(origin.replace('http','ws')+'/world',{origin});list.push(s);s.on('open',()=>s.send(JSON.stringify({kind:'login',code:'t',name:'備份俠'+i,job:i%3})));s.on('error',()=>{});await new Promise(r=>setTimeout(r,150))}
await new Promise(r=>setTimeout(r,900));for(const s of list)s.terminate();p.kill('SIGTERM');await new Promise(r=>p.on('close',r))
const dir=home+'/snapshots',files=existsSync(dir)?readdirSync(dir).filter(f=>f.endsWith('.db')).sort():[]
const open=files.map(f=>{try{const d=new DatabaseSync(join(dir,f),{readOnly:true}),n=d.prepare('SELECT count(*) n FROM heroes').get().n,ok=d.prepare('PRAGMA integrity_check').get().integrity_check;d.close();return ok==='ok'?n:'損壞'}catch{return '打不開'}})
const out={運作秒數:4,備份份數:files.length,每份角色數:open.join('、'),全部可以開啟:open.every(n=>typeof n==='number')}
console.log(out);put('48-mp-backups.json',JSON.stringify(out,null,1)+'\n');rmSync(home,{recursive:true,force:true})
