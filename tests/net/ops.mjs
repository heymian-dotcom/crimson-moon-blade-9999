import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,existsSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Operations,LiveWorld,snapshot} from '../../server/ops.mjs'
import {MarketStore} from '../../server/market.mjs'
test('50 legacy claims are cosmetic, time bounded and do not modify equipment',t=>{
 const db=new Operations();t.after(()=>db.db.close())
 const w=new LiveWorld(db)
 for(let n=0;n<50;n++){
  const p=w.login({name:'行者'+n,job:n%3},()=>{},()=>{})
  assert(!db.inherit(p.id,'MOON24-0-9',w.time))
  assert(!db.inherit(p.id,'MOON24-0-0',w.time+61*86400000))
  w.command(p,{kind:'inherit',receipt:'MOON24-'+n%3+'-'+n%9})
  assert(!db.inherit(p.id,'MOON24-0-0',w.time))
  assert.equal(p.power,0);assert.equal(p.badge,n%9)
 }
})
test('backup, isolated restore, verify ledger and reopen with previous store',async t=>{
 const root=mkdtempSync(join(tmpdir(),'moon-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const file=root+'/world.db',a=root+'/snapshot.db',b=root+'/restored.db'
 const db=new Operations(file),w=new LiveWorld(db)
 const p=w.login({name:'復原者',job:1},()=>{},()=>{})
 db.issue(p.id,999,w.time);db.grant(p.id,1,8,'hunt',w.time)
 db.letter(p.id,'復原檢查');db.schedule('festival','春雷',w.time,w.time+5000)
 w.scheduled();assert.equal(w.events.length,1)
 assert.throws(()=>db.flag('market',true))
 db.flag('chat',false);assert(!db.options().chat)
 const copying=snapshot(file,a)
 assert.equal(existsSync(a),false,'do not publish an incomplete copy')
 assert.equal(await copying,1);db.remove(p.id);db.db.close()
 assert.equal(await snapshot(a,b),1);await assert.rejects(snapshot(a,b))
 const copy=new MarketStore(b)
 assert.equal(copy.equipment(1).length,1);assert.equal(copy.difference(),0)
 assert.equal(copy.one('SELECT balance FROM purses').balance,999);copy.db.close()
 const up=new Operations(b);assert.equal(up.one('SELECT text FROM messages').text,'復原檢查');up.db.close()
})

test('a failed backup check never publishes or rotates an invalid copy',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'moon-rejected-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const {DatabaseSync}=await import('node:sqlite')
 const file=join(dir,'empty.db'),dest=join(dir,'1780000001000.db')
 new DatabaseSync(file).close()
 await assert.rejects(snapshot(file,dest),/no such table: heroes/)
 assert.deepEqual(readdirSync(dir),['empty.db'])
})
