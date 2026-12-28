import test from 'node:test'
import assert from 'node:assert/strict'
import {FrontierStore,Frontier} from '../../server/frontier.mjs'
function setup(t){
 const db=new FrontierStore();t.after(()=>db.db.close())
 const w=new Frontier(db),[p,q]=['劍士甲','劍士乙'].map(name=>w.login({name,job:0},()=>{},()=>{}))
 return {w,db,p,q}
}
test('12 maps, novice sanctuary, consent, party protection, kill and shield',t=>{
 const {w,db,p,q}=setup(t)
 assert.equal(w.areas.length,12)
 const run=(p,kind,v={})=>w.command(p,{kind,...v})
 run(p,'red');assert(!p.red)
 for(const v of [p,q]){
  run(v,'travel',{map:1});run(v,'red');assert(!v.red)
  db.run('UPDATE heroes SET kills=5 WHERE id=?',v.id);w.sync(v)
 }
 w.tick(w.time+6000)
 run(p,'red');run(p,'attack',{id:q.id});assert.equal(q.hp,500)
 run(q,'red');run(q,'accept',{id:p.id});assert(!q.party)
 run(p,'invite',{id:q.id});run(q,'accept',{id:p.id});assert.equal(q.party,p.id)
 run(p,'attack',{id:q.id});assert.equal(q.hp,500)
 run(q,'leave');q.hp=10;run(p,'attack',{id:q.id});w.tick(w.time+50)
 assert.equal(p.slain,1);assert(!q.red);assert(q.shield>w.time);assert.equal(q.hp,500)
})
test('PvE rewards are entered once in the equipment ledger',t=>{
 const {w,p,db}=setup(t),m=w.areas[0].monsters.at(-1)
 Object.assign(p,{x:m.x,y:m.y});m.hp=1
 w.attack(p,{skill:true});assert(p.power>0)
 assert.equal(db.equipment(p.id).length,1);assert.equal(db.one('SELECT count(*) n FROM ledger').n,1)
 assert(m.dead>0)
})
test('fast map selection waits for recovery, never bypasses red or a pending hit',t=>{
 const {w,p}=setup(t)
 p.cd=5;w.command(p,{kind:'travel',map:1});assert.equal(p.map,0)
 for(let i=0;i<5;i++)w.tick(w.time+50)
 assert.equal(p.map,1)
 p.red=true;w.command(p,{kind:'travel',map:2});assert.equal(p.map,1)
 p.red=false;p.pending.push({due:w.time+150,d:35});w.command(p,{kind:'travel',map:3})
 assert.equal(p.map,1)
 for(let i=0;i<3;i++)w.tick(w.time+50)
 assert.equal(p.map,1);assert.equal(p.hp,465)
 w.tick(w.time+50);assert.equal(p.map,3)
})
