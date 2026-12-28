import {DatabaseSync} from 'node:sqlite'
import {randomUUID,createHash} from 'node:crypto'
export const clean=(s,n=60)=>typeof s==='string'&&s.length<=n&&/^[一-龥㐀-䶿A-Za-z0-9，。！、？ ·]+$/u.test(s)&&!/官方|管理員|客服|賭|加微|admin|操你|屌|[0-9]{6}/i.test(s)?s.trim():''
const digest=s=>createHash('sha256').update(s).digest('hex')
export const flags={chat:true,combat:true,offline:true}
export class Store{
 constructor(file=':memory:'){
  this.db=new DatabaseSync(file)
  this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;
   CREATE TABLE IF NOT EXISTS heroes(id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT UNIQUE, name TEXT UNIQUE, job INTEGER, map INTEGER DEFAULT 0, x REAL DEFAULT 5,y REAL DEFAULT 6,kills INTEGER DEFAULT 0,coins INTEGER DEFAULT 0,seen INTEGER DEFAULT 0);
   CREATE TABLE IF NOT EXISTS options(key TEXT PRIMARY KEY,value TEXT);
   CREATE TABLE IF NOT EXISTS blocks(user INTEGER,target INTEGER, PRIMARY KEY(user,target));
   CREATE TABLE IF NOT EXISTS reports(user INTEGER,target INTEGER,at INTEGER,text TEXT);
  `)
  this.sql=new Map()
 }
 stmt(q){
  if(!this.sql.has(q))this.sql.set(q,this.db.prepare(q))
  return this.sql.get(q)
 }
 run(q,...p){return this.stmt(q).run(...p)}
 one(q,...p){return this.stmt(q).get(...p)}
 all(q,...p){return this.stmt(q).all(...p)}
 atomic(fn){
  this.db.exec('BEGIN IMMEDIATE')
  try{const value=fn();this.db.exec('COMMIT');return value}
  catch(e){this.db.exec('ROLLBACK');throw e}
 }
 options(){
  const opts={...flags}
  for(const {key,value} of this.all('SELECT * FROM options'))if(Object.hasOwn(flags,key))opts[key]=value==='1'
  return opts
 }
 account(input,now){
  const name=clean(input.name,10)
  let token=input.token
  if(!token){
   if(name.length<2||!Number.isInteger(input.job)||input.job<0||input.job>2)return
   token=randomUUID()
   if(!this.run('INSERT OR IGNORE INTO heroes(token,name,job,seen) VALUES(?,?,?,?)',digest(token),name,input.job,now).changes)return
  }
  if(typeof token!=='string'||token.length!==36)return
  const row=this.one('SELECT id,name,job,map,x,y,kills,coins,seen FROM heroes WHERE token=?',digest(token))
  if(row)return {row,token}
 }
 remove(id){
  this.atomic(()=>{
   this.run('DELETE FROM reports WHERE user=? OR target=?',id,id)
   this.run('DELETE FROM blocks WHERE user=? OR target=?',id,id)
   this.forget?.(id)
   this.run('DELETE FROM heroes WHERE id=?',id)
  })
 }
}
