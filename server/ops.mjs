import {DatabaseSync,backup} from 'node:sqlite'
import {mkdirSync,mkdtempSync,linkSync,existsSync,closeSync,openSync,readdirSync,rmSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {MarketStore,Season} from './market.mjs'
import {flags} from './store.mjs'
const day=86400000
Object.assign(flags,{mail:true,legacy:true,events:true})
export class Operations extends MarketStore{
 constructor(file){
  super(file)
  this.db.exec(`
   CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,starts INTEGER,ends INTEGER,title TEXT,kind TEXT);
   CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT,to_id INTEGER,text TEXT,sent INTEGER);
   CREATE TABLE IF NOT EXISTS heritage(id INTEGER PRIMARY KEY,job INTEGER,form INTEGER,claimed INTEGER);
   CREATE TABLE IF NOT EXISTS stats(singleton INTEGER PRIMARY KEY,at INTEGER,players INTEGER,ticks INTEGER,lag INTEGER);
  `)
  this.run("INSERT OR IGNORE INTO options VALUES('opening',?)",String(Date.now()))
 }
 forget(id){
  super.forget(id)
  this.run('DELETE FROM messages WHERE to_id=?',id)
  this.run('DELETE FROM heritage WHERE id=?',id)
 }
 inherit(id,text,now){
  if(now>Number(this.one("SELECT value FROM options WHERE key='opening'").value)+60*day)return false
  const match=typeof text==='string'&&/^MOON24-([012])-([0-8])$/.exec(text)
  if(!match)return false
  return !!this.run('INSERT OR IGNORE INTO heritage VALUES(?,?,?,?)',id,+match[1],+match[2],now).changes
 }
 flag(name,on){
  if(!Object.hasOwn(flags,name)||typeof on!=='boolean')throw Error('無此開關')
  if(name==='market'&&on&&!this.marketReady(Date.now()))throw Error('未滿交易驗收條件')
  this.run('INSERT OR REPLACE INTO options VALUES(?,?)',name,on?'1':'0')
 }
 schedule(kind,title,starts,ends){
  if(!['notice','festival'].includes(kind)||typeof title!=='string'||!title.trim()||title.length>120||!Number.isSafeInteger(starts)||!Number.isSafeInteger(ends)||ends<=starts)throw Error('活動格式無效')
  this.run('INSERT INTO events(kind,title,starts,ends) VALUES(?,?,?,?)',kind,title,starts,ends)
 }
 letter(id,text,now=Date.now()){
  if(!text?.trim()||text.length>300||!this.one('SELECT 1 FROM heroes WHERE id=?',id))throw Error('收件人或內容無效')
  this.run('INSERT INTO messages(to_id,text,sent) VALUES(?,?,?)',id,text,now)
 }
 reconcile(now=Date.now()){
  const diff=this.difference()
  this.run('INSERT INTO audit(day,difference) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET difference=max(abs(difference),abs(excluded.difference))',Math.floor(now/day),diff)
  if(diff)this.flag('market',false)
  return diff
 }
 status(){
  const n=q=>this.one(q).n
  return {heartbeat:this.one('SELECT * FROM stats'),heroes:n('SELECT count(*) n FROM heroes'),reports:n('SELECT count(*) n FROM reports'),
   difference:this.difference(),audit:this.all('SELECT * FROM audit ORDER BY day DESC LIMIT 14'),flags:this.options(),events:this.all('SELECT * FROM events ORDER BY starts DESC LIMIT 10')}
 }
}
export class LiveWorld extends Season{
 constructor(db,now){
  super(db,now)
  this.events=[];this.maxLag=0;this.lastDay=Math.floor(this.time/day)
  this.scheduled()
 }
 publicHero(p){return {...super.publicHero(p),heritage:p.badge}}
 extras(p){
  const letters=this.flags.mail?this.db.all('SELECT id,text,sent FROM messages WHERE to_id=? ORDER BY id DESC LIMIT 20',p.id):[]
  const cosmetic=this.db.one('SELECT job,form FROM heritage WHERE id=?',p.id)
  p.badge=cosmetic?.form
  return {...super.extras(p),letters,events:this.events,cosmetic}
 }
 extraCommand(p,a,t){
  if(a.kind==='inherit'){
   const ok=this.flags.legacy&&this.db.inherit(p.id,a.receipt,this.time)
   this.message(p,ok?'已領取元老名銜 · 戰力不變':'傳承碼無效、已領取或超過六十日')
   this.sync(p);return
  }
  super.extraCommand(p,a,t)
 }
 reward(p,m){
  super.reward(p,m)
  if(this.flags.events&&this.events.some(e=>e.kind==='festival'))this.db.issue(p.id,1,this.time)
 }
 tick(now){
  this.maxLag=Math.max(this.maxLag,now-this.time-50);super.tick(now)
 }
 scheduled(){
  super.scheduled()
  const live=this.flags.events?this.db.all('SELECT id,title,kind FROM events WHERE starts<=? AND ends>? ORDER BY id DESC LIMIT 5',this.time,this.time):[]
  for(const e of live)if(!this.events.some(v=>v.id===e.id))for(const p of this.users.values())this.message(p,e.title)
  this.events=live
  const today=Math.floor(this.time/day)
  if(today>this.lastDay){this.db.reconcile(this.time);this.lastDay=today}
  this.db.run('INSERT OR REPLACE INTO stats VALUES(1,?,?,?,?)',this.time,this.users.size,this.tickNo,this.maxLag)
  this.maxLag=0
 }
}
// 定時備份：每次都是新檔，即時開啟檢查；只刪自己命名規則內最舊的檔。
export function backups(source,dir,{every=3600000,keep=48}={}){
 let busy=false
 const run=async()=>{
  if(busy)return
  busy=true
  try{
   await snapshot(source,join(dir,Date.now()+'.db'))
   for(const f of readdirSync(dir).filter(f=>/^\d{13}\.db$/.test(f)).sort().slice(0,-keep))for(const end of ['','-wal','-shm'])rmSync(join(dir,f+end),{force:true})
  }catch(e){console.error('備份失敗',e)}finally{busy=false}
 }
 const timer=setInterval(run,every)
 return ()=>clearInterval(timer)
}
// Copy to a new file only. Rehearsal never writes over the source or the active world.
export async function snapshot(source,dest){
 if(!existsSync(source))throw Error('找不到原始資料庫')
 mkdirSync(dirname(dest),{recursive:true,mode:0o700})
 // Publish only verified files. A scheduled reader must never see the next
 // timestamp while SQLite is still writing, or rotate a failed copy.
 const staging=mkdtempSync(join(dirname(dest),'.moon-copy-'))
 const tmp=join(staging,'backup.db')
 try{
  closeSync(openSync(tmp,'wx',0o600))
  const db=new DatabaseSync(source,{readOnly:true})
  try{await backup(db,tmp)}finally{db.close()}
  const copy=new DatabaseSync(tmp,{readOnly:true})
  let heroes
  try{
   if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('複本不完整')
   heroes=copy.prepare('SELECT count(*) heroes FROM heroes').get().heroes
  }finally{copy.close()}
  // Both paths share a filesystem. linkSync fails if another writer won.
  linkSync(tmp,dest)
  return heroes
 }finally{rmSync(staging,{recursive:true,force:true})}
}
