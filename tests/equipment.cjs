/* Run with node --test tests/equipment.cjs */
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=['lands','clans','field','challenge'].map(n=>fs.readFileSync(__dirname+'/../'+n+'.js','utf8')).join('\n')
const {Adventure,saveBase,newQuest,qKey,kingMap,bossNeed,bossKit,canSweep,waitingKings,stash,swapIn,letGo}=new Function(src+'\nreturn {Adventure,saveBase,newQuest,qKey,kingMap,bossNeed,bossKit,canSweep,waitingKings,stash,swapIn,letGo}')()
function stateAt(region,rank,equip=false,regular=false){
 const s=saveBase(),n=kingMap(region)-(regular?1:0),d=rank>0,h=rank===2
 const done={...newQuest(),step:d?8:6,done:true,wins:1,count:1}
 s.quests[h?'d'+n:qKey(n-1,d,h)]=done
 s.quests[qKey(n,d,h)]={...newQuest(),step:d?8:6}
 s.n=n;s.raid=d;s.hard=h;s.chosen=true;s.job=region%3
 if(equip)maxOut(s)
 return s
}
function maxOut(s){
 s.equipped=Array.from({length:6},(_,slot)=>({job:s.job,slot,rank:92,power:990,grade:5,mod:4,set:5}))
 s.forge.fill(14)
 s.growth={[s.job]:{soul:Array(6).fill(23000),highest:8,look:-1}}
}
function run(g,time){
 for(let i=0;i<time*10;i++)g.update(.1)
}
test('all 18 gates respect worn equipment and cannot be skipped by a group or passive growth',()=>{
 for(let r=0;r<6;r++)for(let rank=0;rank<3;rank++){
  const s=stateAt(r,rank,true)
  s.bag=s.equipped.map(v=>({...v}));s.skin=2
  s.level=9999;s.forge.fill(300)
  s.equipped.forEach(v=>v.power=25)
  const g=new Adventure(s)
  assert(g.kingReady)
  assert(!g.sweepBoss)
  assert(g.kit.resolve>bossNeed(s.n,s.raid,s.hard).resolve)
  g.social.join(1);g.social.fill();s.wear=false
  const q=g.q
  g.auto=2;run(g,12)
  assert.equal(g.leader,null)
  g.auto=1;run(g,2)
  assert(!q.done)
  assert.equal(waitingKings(s).length,1)
  assert.equal(waitingKings(s)[0].rank,rank)
 }
})
test('qualifying equipment summons a physical leader and clears each of the 18 gates by combat',()=>{
 for(let r=0;r<6;r++)for(let rank=0;rank<3;rank++){
  const s=stateAt(r,rank,true)
  const g=new Adventure(s),q=g.q
  assert(g.kingReady&&g.sweepBoss)
  g.auto=1;g.update(.1)
  assert(g.leader?.throne&&g.leader.life>0)
  assert.equal(q.wins,0)
  for(let i=0;i<1500&&!q.done;i++)g.update(.1)
  assert.equal(q.wins,1,'gate '+r+' difficulty '+rank)
  assert.equal(waitingKings(s).length,0)
  assert.equal(s.crown,undefined)
 }
})
test('removing one item or switching class cancels eligibility during combat',()=>{
 const s=stateAt(0,0,true)
 const g=new Adventure(s)
 g.auto=1;g.update(.1)
 const boss=g.leader,boot=s.equipped[4]
 assert(boss)
 s.equipped[4]=null;g.rerate()
 assert(!g.sweepBoss&&!g.leader&&!g.mobs.includes(boss))
 g.hit(boss,1e9,true);assert(!g.q.done)
 s.equipped[4]=boot;g.rerate()
 g.update(.1)
 assert(g.sweepBoss&&g.leader)
 g.changeJob(1)
 assert(!g.sweepBoss&&!g.leader)
})
test('underpowered map and wild bosses resist auto, pet, and ally damage until a manual attack',()=>{
 const s=stateAt(0,0,false,true)
 const g=new Adventure(s)
 for(const boss of [g.wild,g.leader]){
  const hp=boss.life
  g.auto=1;g.hit(boss,hp,true);g.hit(boss,hp,true,false,true)
  assert.equal(boss.life,hp)
  g.cancel();g.clock+=20;g.hit(boss,hp,true,false,true)
  assert.equal(boss.life,hp)
  g.manualAttack();g.hit(boss,100,true)
  assert(boss.life<hp)
  g.clock+=6;const current=boss.life
  g.hit(boss,100,true);assert.equal(boss.life,current)
 }
})
test('equipment threshold applies exactly, checks slots and ignores unused inventory',()=>{
 const s=stateAt(0,0,true)
 const kit=bossKit(s)
 assert(canSweep(kit,{...kit}))
 for(const key of ['power','resolve','slots'])assert(!canSweep(kit,{...kit,[key]:kit[key]+1}))
 const before=JSON.stringify(kit)
 s.bag=s.equipped.map(v=>({...v,power:9000}))
 assert.equal(JSON.stringify(bossKit(s)),before)
})

const piece=(power,props={})=>({job:0,set:0,slot:0,rank:20,grade:4,mod:0,power,...props})
const fullBag=()=>Array.from({length:40},(_,i)=>piece(500+i,{grade:5}))
test('stash sells by grade, then absence of an art, then power and refunds the exact price',()=>{
 for(const [sold,kept] of [
  [piece(450,{grade:3,sigil:1}),piece(100)],
  [piece(450),piece(100,{sigil:0})],
  [piece(100,{sigil:1}),piece(101,{sigil:0})]
 ]){
  const s=saveBase(),gold=s.gold,locked=piece(1,{grade:0,lock:true})
  s.bag=[locked,sold,kept,...fullBag().slice(3)]
  const incoming=piece(700,{grade:5})
  stash(s,incoming)
  assert.equal(s.bag.length,40)
  assert(!s.bag.includes(sold))
  for(const g of [locked,kept,incoming])assert(s.bag.includes(g))
  assert.equal(s.gold,gold+sold.power)
 }
})
test('stash with 40 locks sells only the incoming loose piece and keeps a locked one',()=>{
 const s=saveBase(),gold=s.gold
 const locked=fullBag().map(g=>({...g,lock:true}))
 s.bag=locked.slice()
 stash(s,piece(999,{grade:5,sigil:0}))
 assert.deepEqual(s.bag,locked)
 assert.equal(s.gold,gold+999)
 const next=piece(8,{lock:true})
 stash(s,next)
 assert.deepEqual(s.bag,[next,...locked])
 assert.equal(s.gold,gold+999)
})
test('swapIn moves a displaced piece back just once and removes the incoming copy after reload',()=>{
 const s=saveBase(),old=piece(100),next=piece(200)
 s.equipped[0]=old
 s.bag=[{...next}]
 swapIn(s,next)
 assert.deepEqual(s.bag,[old])
 assert.deepEqual(s.equipped[0],next)
 swapIn(s,{...next})
 assert.deepEqual(s.bag,[old])
 s.library[0]={...next}
 swapIn(s,old)
 assert.deepEqual(s.bag,[])
 assert.deepEqual(s.equipped[0],old)
})
test('swapIn from the library with a full bag never sells even the weakest piece',()=>{
 const s=saveBase(),old=piece(1),gold=s.gold,original=fullBag()
 s.bag=original.slice()
 s.equipped[0]=old
 s.library[0]=piece(800)
 swapIn(s,s.library[0])
 assert.deepEqual(s.bag,[old,...original])
 assert.equal(s.gold,gold)
})
test('letGo ignores copies in each inventory, saves locks and arts, and pays once for ordinary gear',()=>{
 const s=saveBase(),gold=s.gold,old=piece(140)
 for(const place of [s.equipped,s.bag,s.library]){
  place[0]={...old}
  const before=JSON.stringify(s)
  letGo(s,old)
  assert.equal(JSON.stringify(s),before)
  if(place===s.bag)place.pop()
  else if(place===s.equipped)place[0]=null
  else delete place[0]
 }
 const locked=piece(130,{lock:true}),art=piece(140,{sigil:0})
 letGo(s,locked)
 letGo(s,art)
 letGo(s,{...art})
 assert.deepEqual(s.bag,[art,locked])
 assert.equal(s.gold,gold)
 letGo(s,old)
 assert.equal(s.gold,gold+old.power)
 assert.deepEqual(s.bag,[art,locked])
})
test('reclaim keeps a displaced art in the bag when a stronger piece returns to the library',()=>{
 const s=saveBase(),g=new Adventure(s),gold=s.gold,old=piece(200,{sigil:0}),next=piece(300)
 s.library[0]=old
 g.social.data.loot=[{job:0,id:0,gear:next}]
 g.social.reclaim(0)
 assert.equal(s.gold,gold-500)
 assert.deepEqual(g.social.data.loot,[])
 assert.deepEqual(s.library[0],next)
 assert.deepEqual(s.equipped[0],next)
 assert.deepEqual(s.bag,[old])
})
test('each job retains its own recycling undo through class changes and reloads',()=>{
 const s=saveBase(),g=new Adventure(s)
 for(const job of [0,1]){
  g.changeJob(job)
  assert.equal(s.recycled,undefined)
  s.recycled={job,time:Date.now(),items:[piece(100+job,{job})],gold:100+job}
 }
 const copy=new Adventure(JSON.parse(JSON.stringify(s)))
 for(const job of [2,0,1]){
  copy.changeJob(job)
  const r=copy.s.recycled
  if(job===2)assert.equal(r,undefined)
  else{
   assert.equal(r.job,job)
   assert.deepEqual(r.items,[piece(100+job,{job})])
  }
 }
})
