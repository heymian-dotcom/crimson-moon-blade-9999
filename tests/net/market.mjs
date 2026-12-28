import test from 'node:test'
import assert from 'node:assert/strict'
import {MarketStore,Season} from '../../server/market.mjs'
import {maps} from '../../server/world.mjs'
test('market default closed, new player restriction, in-flight rollback and no repeat purchase',t=>{
 const db=new MarketStore();t.after(()=>db.db.close())
 const now=Date.now()
 for(const i of [1,2,3]){db.run('INSERT INTO purses VALUES(?,?,0)',i,now);db.issue(i,1000,now)}
 const item=db.grant(1,2,10,'boss',now)
 assert(!db.marketReady(now));assert(!db.options().market)
 assert(!db.offer(1,item,100,now))
 const later=now+7*86400000
 const offer=db.offer(1,item,100,later,2)
 assert(offer);assert(!db.settle(offer,3,later))
 for(let hit=1;hit<=3;hit++){
  assert.throws(()=>db.settle(offer,2,later,n=>{if(n===hit)throw Error('abort')}))
  assert.equal(db.difference(),0);assert.equal(db.equipment(1)[0].id,item)
 }
 assert.equal(db.settle(offer,2,later),1);assert(!db.settle(offer,2,later));assert.equal(db.difference(),0)
 assert.equal(db.one('SELECT balance FROM purses WHERE id=1').balance,1092)
})
test('three siege drills with forty combatants: contested point, capture and one payout',t=>{
 const db=new MarketStore();t.after(()=>db.db.close())
 const w=new Season(db)
 const ps=Array.from({length:40},(_,i)=>w.login({name:'城將'+i,job:0},()=>{},()=>{}))
 for(const [i,p] of ps.entries()){
  w.command(p,i<2?{kind:'guild',name:'行會'+i}:{kind:'guild',guild:i%2+1})
  db.run("UPDATE heroes SET kills=5 WHERE id=?",p.id);w.sync(p)
 }
 for(let trial=1;trial<=3;trial++){
  for(const p of ps){w.command(p,{kind:'siege'});p.x=16;p.y=11}
  const room=()=>w.areaTick(maps.length-1,ps)
  room();assert.equal(w.siege.hold,0)
  for(const p of ps)if(p.clan===2)p.y=5
  for(let k=0;k<610;k++)room()
  assert.equal(db.one('SELECT COUNT(*) n FROM crowns').n,trial)
  assert.equal(db.one('SELECT balance FROM purses WHERE id=1').balance,trial*100)
 }
 assert.equal(db.difference(),0)
})
