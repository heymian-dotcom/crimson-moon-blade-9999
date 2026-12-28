import {MarketStore} from '../../server/market.mjs'
import assert from 'node:assert/strict'
const db=new MarketStore()
let state=81,commits=0,aborts=0
const roll=n=>((state=(Math.imul(state,1664525)+1013904223)>>>0)>>>6)%n
for(const i of [1,2]){db.run('INSERT INTO purses VALUES(?,0,0)',i);db.issue(i,200000000,0)}
const item=db.grant(1,2,42,'boss',0)
let owner=1
const stop=Error('simulated disconnect')
for(let i=0;i<100000;i++){
 const now=1e9+i,offer=db.offer(owner,item,10+roll(1000),now),buyer=3-owner
 assert(offer)
 const point=roll(10)
 try{
  assert.equal(db.settle(offer,buyer,now,k=>{if(k===point)throw stop}),owner)
  assert(!db.settle(offer,buyer,now));commits++;owner=buyer
 }catch(e){
  if(e!==stop)throw e
  db.atomic(()=>db.withdraw(owner,offer));aborts++
 }
 assert.equal(db.one('SELECT owner FROM items WHERE id=?',item).owner,owner)
 if(i%1000===0)assert.equal(db.difference(),0)
}
assert.equal(db.difference(),0)
assert.equal(db.one('SELECT count(*) n FROM ledger').n,commits+1)
console.log(JSON.stringify({attempts:commits+aborts,commits,aborts,difference:db.difference()}))
db.db.close()
