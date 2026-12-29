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
test('three siege drills with forty combatants: contested point, capture and one payout a day',t=>{
 const db=new MarketStore();t.after(()=>db.db.close())
 const w=new Season(db)
 const ps=Array.from({length:40},(_,i)=>w.login({name:'城將'+i,job:0},()=>{},()=>{}))
 for(const [i,p] of ps.entries()){
  w.command(p,i<2?{kind:'guild',name:'行會'+i}:{kind:'guild',guild:i%2+1})
  db.run("UPDATE heroes SET kills=5 WHERE id=?",p.id);w.sync(p)
 }
 w.time+=6000 // 登入後五秒庇護
 for(let trial=1;trial<=3;trial++){
  for(const p of ps){w.command(p,{kind:'siege'});p.x=16;p.y=11}
  const room=()=>w.areaTick(maps.length-1,ps)
  room();assert.equal(w.siege.hold,0)
  for(const p of ps)if(p.clan===2)p.y=5
  for(let k=0;k<610;k++)room()
  assert.equal(db.one('SELECT COUNT(*) n FROM crowns').n,trial)
  assert.equal(db.one('SELECT balance FROM purses WHERE id=1').balance,100)
 }
 assert.equal(db.difference(),0)
})
test('a siege that runs out of time tells everyone and clears red names; a new one can start',t=>{
 const db=new MarketStore();t.after(()=>db.db.close())
 const w=new Season(db),notes=[]
 const ps=Array.from({length:10},(_,i)=>w.login({name:'守將'+i,job:0},m=>{if(m.kind==='note')notes.push(m.text)},()=>{}))
 for(const [i,p] of ps.entries()){
  w.command(p,i<2?{kind:'guild',name:'行會'+i}:{kind:'guild',guild:i%2+1})
  db.run('UPDATE heroes SET kills=5 WHERE id=?',p.id);w.sync(p)
 }
 let now=w.time+=6000
 for(const p of ps){w.command(p,{kind:'siege'});assert(p.red&&p.enlisted)}
 now+=1500000;for(let i=0;i<20;i++)w.tick(now+=50)
 assert(ps.every(p=>!p.red&&!p.enlisted));assert.equal(notes.filter(s=>s.includes('時間到')).length,10)
 assert.equal(db.one('SELECT COUNT(*) n FROM crowns').n,0);assert.equal(db.difference(),0)
 for(const p of ps)p.shield=0
 w.command(ps[0],{kind:'siege'});assert(w.siege.ends>w.time&&!w.siege.over)
})
test('a broken map closes for a minute, others keep playing, then it restocks with its lord',t=>{
 const db=new MarketStore();t.after(()=>db.db.close())
 const w=new Season(db),log=console.error;console.error=()=>{};t.after(()=>{console.error=log})
 const home=w.login({name:'城中人',job:0},()=>{},()=>{}),away=w.login({name:'野外人',job:0},()=>{},()=>{})
 away.map=3;w.areas[3].monsters=[null]
 let now=w.time;for(let i=0;i<4;i++)w.tick(now+=50)
 assert.equal(away.map,0);assert.equal(w.areas[3].monsters.length,0)
 w.command(home,{kind:'travel',map:3});assert.equal(home.map,0)
 for(let i=0;i<1300;i++)w.tick(now+=50)
 assert.equal(w.areas[3].monsters.length,15);assert(w.areas[3].monsters.some(m=>m.boss&&m.shares))
 w.command(home,{kind:'travel',map:3}) // 剛受傷會先結算傷害，稍後才傳送
 for(let i=0;i<40&&home.map!==3;i++)w.tick(now+=50)
 assert.equal(home.map,3)
})
test('one team cannot capture, protected players cannot join or contest',t=>{
 const db=new MarketStore();t.after(()=>db.db.close())
 const w=new Season(db)
 const ps=Array.from({length:10},(_,i)=>w.login({name:'戰將'+i,job:0},()=>{},()=>{}))
 for(const [i,p] of ps.entries()){
  w.command(p,i<2?{kind:'guild',name:'行會'+i}:{kind:'guild',guild:i%2+1})
  db.run('UPDATE heroes SET kills=5 WHERE id=?',p.id);w.sync(p)
 }
 w.command(ps[0],{kind:'siege'});assert.ok(!ps[0].enlisted)
 w.time+=6000
 const join=p=>{w.command(p,{kind:'siege'});p.x=16;p.y=11}
 ps.filter(p=>p.clan===1).forEach(join)
 const step=()=>w.areaTick(maps.length-1,ps)
 for(let k=0;k<610;k++)step()
 assert.equal(w.siege.hold,0);assert.equal(db.one('SELECT COUNT(*) n FROM crowns').n,0)
 for(const p of ps.filter(p=>p.clan===2)){join(p);p.shield=w.time+25000}
 step();assert.equal(w.siege.hold,1)
})
