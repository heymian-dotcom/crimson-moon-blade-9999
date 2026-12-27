// node --test tests/outlands.cjs
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const code=['lands','clans','field','challenge','world-kings','guild-rally','field-kings','king-skills','outlands']
 .map(file=>fs.readFileSync(__dirname+'/../'+file+'.js','utf8')).join('\n')
const math=Object.create(Math)
let seed=23792
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
const {Adventure,Outlands,Jobs,gearTitle,gearImg,itemId,saveBase,huntLedger,huntDay,featuredIds,enterOutland,bankRelic,
 makeRelic,redeemRelic,strikeSeal,fieldArtNames,fieldArtTip,stockRoamer}=new Function('Math',code+
 '\nreturn {Adventure,Outlands,Jobs,gearTitle,gearImg,itemId,saveBase,huntLedger,huntDay,featuredIds,enterOutland,bankRelic,makeRelic,redeemRelic,strikeSeal,fieldArtNames,fieldArtTip,stockRoamer}')(math)
const midnight=Date.UTC(2026,5,9,16),day=huntDay(midnight),featured=featuredIds(day)
function create(j=0){
 const s=saveBase()
 s.job=j;s.chosen=true
 return new Adventure(s)
}
function solve(f){
 const p=f.expedition.seal
 assert.ok(p)
 for(let k=0;k<p.needed;k++){
  if(p.type===2)p.time=p.limit-.88
  if(p.type===5)p.time=p.limit-1.5
  strikeSeal(f,p.type===4?p.target:p.keys[p.done])
 }
 assert.equal(f.expedition.seal,null)
}
function finish(f){
 for(let n=0;n<30&&f.alive;n++){
  const p=f.expedition.seal
  if(p)solve(f)
  else{f.g.manualAttack();f.hit(f.boss,1e12,true,false)}
 }
 assert.equal(f.mode,'loot')
 assert.equal(f.expedition.credit,true)
}
test('Hong Kong date at 16:00 UTC, all 18 signatures rotate over six days',()=>{
 assert.equal(huntDay(midnight-1),day-1)
 assert.equal(huntDay(midnight+86399999),day)
 const dates=Array.from({length:6},(_,i)=>featuredIds(day+i))
 assert.equal(new Set(dates.flat()).size,18)
 assert.deepEqual(new Set(featuredIds(day+6)),new Set(featured))
 const g=create(),id=featured[1]
 enterOutland(g,id,1,midnight)
 const seed=g.land.seed
 g.contest.end('withdraw')
 enterOutland(g,id,1,midnight+86400000)
 assert.notEqual(g.land.seed,seed)
 assert.equal(g.expedition.featured,false)
})
test('migrate all old job libraries, including stolen pieces, without restoring ownership',()=>{
 const g=create(),s=g.s
 for(let i=0;i<3;i++){
  g.changeJob(i)
  for(let set=0;set<6;set++)for(let slot=0;slot<6;slot++)
   bankRelic(g,{job:i,set,slot,power:400+set,mod:0,grade:4,rank:42})
 }
 const lost=s.library[0]
 s.company.loot.push({id:1,job:2,gear:lost})
 delete s.library[0];s.bag=[];delete s.codex
 const migrated=new Adventure(JSON.parse(JSON.stringify(s)))
 assert.deepEqual(migrated.s.codex.map(page=>Object.keys(page).length),[36,36,36])
 assert.equal(migrated.s.library[0],undefined)
 migrated.changeJob(1)
 assert.equal(Object.keys(migrated.s.library).length,36)
})
test('432 distinct equipment names and class weapons, matching art, set powers and monotonic collection',()=>{
 const titles=new Set()
 for(let job=0;job<3;job++){
  const g=create(job)
  for(let set=0;set<24;set++)for(let slot=0;slot<6;slot++){
   const it={job,set,slot}
   titles.add(gearTitle(it))
   assert.ok(fs.existsSync(__dirname+'/../'+gearImg(it)+'.webp'))
  }
  for(const def of Outlands){
   const original=g.atk
   const list=Array.from({length:6},(_,slot)=>makeRelic(g.s,def.id,slot,1))
   g.s.equipped=list;g.compute()
   assert.ok(g.empowered())
   assert.ok(Number.isFinite(original+g.rating))
   assert.equal(g.palette.hue,def.tone.hue)
   for(const [,key,n] of def.traits)assert.equal(g.traits[key],n)
   for(const it of list){
    bankRelic(g,it);bankRelic(g,{...it,power:5})
    assert.equal(g.s.codex[job][itemId(it)].power,it.power)
   }
  }
  assert.equal(Object.keys(g.s.codex[job]).length,108)
 }
 assert.equal(titles.size,432)
})
test('all routes, classes and seals accept real damage, restore home and do not clear story quests',()=>{
 const decks=new Set()
 for(const job of [0,1,2]){
  const g=create(job),s=g.s
  g.enter(12);stockRoamer(g)
  const home={...g.hero},quests=JSON.stringify(s.quests),kings=JSON.stringify(s.worldKings)
  for(const def of Outlands){
   decks.add(def.deck.join('/'))
   assert.ok(enterOutland(g,def.id,1,midnight))
   const f=g.contest
   assert.equal(f.boss.name,def.boss)
   assert.ok(g.land.pass(f.boss.x,f.boss.y))
   assert.equal(f.canAuto,false)
   assert.ok(f.world.slots.length>=2)
   assert.ok(fs.existsSync(__dirname+'/../b'+f.boss.id+'.webp'))
   assert.ok(fs.existsSync(__dirname+'/../strike'+def.id+'.webp'))
   assert.ok(fs.existsSync(__dirname+'/../guard'+def.id+'.webp'))
   for(const k of def.deck){assert.ok(fieldArtNames[k]);assert.ok(fieldArtTip[k])}
   finish(f)
   assert.equal(f.expedition.passed,2)
   assert.equal(f.expedition.prizes.length,featured.includes(def.id)?2:1)
   assert.equal(f.drops.filter(d=>d.g.set===def.id+6).length,1)
   f.end('clear')
   assert.equal(s.n,12);assert.deepEqual(g.hero,home)
   assert.equal(JSON.stringify(s.quests),quests)
   assert.equal(JSON.stringify(s.worldKings),kings)
   assert.equal(huntLedger(s).depth[def.id],1)
  }
 }
 assert.equal(decks.size,18)
})
test('huge equipment and NPC damage cannot skip a seal, timeout twice loses the hunt',()=>{
 const g=create()
 g.s.level=999;g.s.equipped=Array.from({length:6},(_,slot)=>makeRelic(g.s,0,slot,120))
 g.compute();assert.ok(g.sweepBoss)
 enterOutland(g,0,1,midnight)
 const f=g.contest,b=f.boss
 g.auto=1;g.manualUntil=100
 const initial=b.life
 f.hit(b,1e12,true,false)
 assert.equal(b.life,initial)
 const npc={id:2}
 for(let j=0;j<20;j++)f.rivalStrike(npc,1e12)
 assert.equal(b.life,Math.ceil(.68*b.max))
 assert.equal(f.personal,0);assert.ok(f.expedition.seal)
 g.auto=0;g.manualAttack();f.hit(b,1e12,true,true)
 assert.equal(b.life,Math.ceil(.68*b.max))
 for(let i=0;i<300&&g.contest;i++)g.update(.05)
 assert.equal(g.contest,null);assert.equal(f.reason,'retired')
 assert.equal(f.expedition.prizes.length,0);assert.equal(huntLedger(g.s).wins[0],undefined)
})
test('no first win without 16% personal contribution, even if allies win the race',()=>{
 const g=create()
 enterOutland(g,featured[0],1,midnight)
 const f=g.contest
 g.manualAttack();f.hit(f.boss,1,false,false)
 for(let i=0;i<30&&f.alive;i++){
  if(g.expedition.seal)solve(f)
  else f.hit(f.boss,1e12,true,true)
 }
 assert.equal(f.won,true);assert.equal(f.expedition.credit,undefined)
 assert.equal(f.drops.filter(o=>o.g.set>=6).length,0)
 assert.equal(huntLedger(g.s).days[day],undefined)
})
test('one daily order per job, one redemption, ascending unlocks, priority for missing slots and reload protection',()=>{
 let g=create()
 for(const id of featured){
  assert.equal(enterOutland(g,id,2,midnight),false)
  enterOutland(g,id,1,midnight);finish(g.contest)
  g.contest.end('clear')
 }
 const id=featured[0],record=huntLedger(g.s)
 assert.equal(record.orders,1)
 assert.equal(redeemRelic(g,(id+1)%18,3),false)
 assert.equal(redeemRelic(g,id,4),true)
 assert.equal(redeemRelic(g,id,3),false)
 const copy=new Adventure(JSON.parse(JSON.stringify(g.s)))
 for(const depth of [2,3]){
  enterOutland(copy,id,depth,midnight+1234)
  finish(copy.contest)
  assert.equal(copy.expedition.first,false)
  assert.equal(copy.expedition.passed,depth===3?3:2)
  copy.contest.end('clear')
 }
 assert.equal(huntLedger(copy.s).orders,0)
 for(let n=0;n<3;n++){
  enterOutland(copy,id,1,midnight)
  finish(copy.contest);copy.contest.end('clear')
 }
 assert.equal(Object.values(copy.s.library).filter(o=>o.set===id+6).length,6)
 enterOutland(copy,id,1,midnight+6*86400000)
 finish(copy.contest);assert.equal(copy.expedition.first,true)
 copy.contest.end('clear')
 copy.changeJob(1)
 assert.deepEqual(huntLedger(copy.s).depth,{})
})

test('a returning collector can skip to depth six and sidestep the delayed lightning',()=>{
 const g=create()
 for(let id=0;id<36;id++)bankRelic(g,{job:0,slot:id%6,set:Math.floor(id/6),rank:60,grade:5,power:700,mod:1})
 assert.equal(enterOutland(g,5,7,midnight),false)
 assert.equal(enterOutland(g,5,6,midnight),true)
 const f=g.contest,r=g.expedition
 assert.equal(r.steps.length,3)
 assert.equal(f.canAuto,false)
 f.time=8;f.skills.tick(.01,{...g.hero})
 assert.ok(r.storm)
 g.invul=0
 const hp=g.hp
 f.skills.tick(2.01,{...g.hero});assert.ok(g.hp<hp)
 f.time=r.nextStorm;f.skills.tick(.01,{...g.hero})
 const far=g.land.start
 g.hero={...far}
 const before=g.hp,anger=g.rage
 f.skills.tick(2.01,{...far})
 assert.equal(g.hp,before)
 assert.equal(g.rage,anger+18)
})
test('wrong input cannot clear a seal, and each new attack has world-space collision',()=>{
 const g=create()
 enterOutland(g,0,1,midnight)
 const f=g.contest
 for(const name of ['rain','wheel','train','pincer']){
  f.skills.choice=()=>name
  f.skills.warn(g.hero)
  const c=f.skills.cue
  assert.equal(c.k,name)
  assert.ok(f.skills.clear(c,c.zones?.[0]||c.rays[0].start)<=0)
  assert.ok(f.skills.clear(c,{x:-100,y:-100})>0)
  f.skills.cancel()
 }
 g.manualAttack()
 for(let i=0;i<8;i++)f.hit(f.boss,1e10,false,false)
 const p=f.expedition.seal
 assert.equal(p.type,0)
 const start=p.time
 strikeSeal(f,2)
 assert.equal(p.done,0);assert.ok(p.time<start)
 solve(f);assert.equal(f.expedition.passed,1)
})
