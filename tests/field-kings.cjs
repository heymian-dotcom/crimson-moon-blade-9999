// node --test tests/field-kings.cjs
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs')
const src=['lands','clans','field','challenge','world-kings','guild-rally','field-kings','king-skills']
 .map(file=>fs.readFileSync(__dirname+'/../'+file+'.js','utf8')).join('\n')
const math=Object.create(Math)
let seed=337
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
// 珍獸種類每日輪換（香港時間）。固定日期，測試結果才不會隨執行當日改變。
const day=Date.UTC(2026,11,28,4)
class FixedDate extends Date{constructor(...a){a.length?super(...a):super(day)}static now(){return day}}
const {Adventure,FieldHunt,saveBase,newQuest,stockRoamer,walkToRoamer,tryFieldStrike,KingIds,fieldSignature,dist,kingMap,qKey,point,itemId,lordOffset,lordSample,guildTag}=new Function('Math','Date',src+
 '\nreturn {Adventure,FieldHunt,saveBase,newQuest,stockRoamer,walkToRoamer,tryFieldStrike,KingIds,fieldSignature,dist,kingMap,qKey,point,itemId,lordOffset,lordSample,guildTag}')(math,FixedDate)
function character(n=0,job=0,gate=-1,strong=false){
 const s=saveBase()
 Object.assign(s,{chosen:true,n,job,raid:gate>0,hard:gate===2})
 const old={...newQuest(),step:6,wins:1,count:1,done:true}
 if(n%6)s.quests[qKey(n-1,s.raid,false)]=old
 if(s.hard)s.quests['d'+n]=old
 if(gate>=0)s.quests[qKey(n,s.raid,s.hard)]={...newQuest(),step:s.raid?8:6}
 if(strong){
  s.equipped=Array.from({length:6},(_,slot)=>({job,slot,rank:92,power:990,grade:5,mod:4,set:5}))
  s.forge.fill(14)
  s.growth={[job]:{soul:Array(6).fill(23000),highest:8,look:-1}}
 }
 const g=new Adventure(s)
 s.worldKings={epoch:0,salt:10,maps:{}}
 // Start these mechanical tests at a fresh spawn on the selected map.
 g.lordTime=()=>120-lordOffset(g.s.n)+g.clock
 return g
}
const step=(g,seconds)=>{for(let n=0;n<Math.round(seconds*30);n++)g.update(1/30)}
function start(g=character(),warp=true){
 assert(FieldHunt.start(g,warp));return g.contest
}
test('all 36 outdoor locations keep the terrain, wild bounty, quest and real roster in play',()=>{
 for(let n=0;n<36;n++){
  const g=character(n,n%3),L=g.land,roster=g.social.list,other=g.mobs.slice(),q=g.q
  stockRoamer(g)
  const t=g.roamer
  assert.equal(t.id,KingIds[g.region])
  assert(Number.isFinite(t.uid),'walking animations have a stable numeric phase')
  assert(L.pass(t.x,t.y)&&L.path(g.hero,t).length>0)
  const f=start(g)
  assert.equal(f.gate,false)
  assert.equal(g.land,L);assert.equal(g.social.list,roster);assert.equal(g.q,q)
  assert(other.every(m=>g.mobs.includes(m)))
  assert(g.mobs.includes(f.boss)&&g.mobs.includes(g.wild))
  assert(!g.social.duel&&!g.social.war&&!f.pk)
  assert(dist(g.hero,f.boss)<4&&L.clear(g.hero,f.boss))
  step(g,1.06)
  assert.equal(f.skills.cue?.k,fieldSignature[g.region])
  assert.equal(f.rivals.length,0)
  const first=f.parade[0].start
  step(g,first-f.time-.1)
  assert.equal(f.rivals.length,0)
  step(g,.21)
  assert(f.rivals.length===1&&roster.includes(f.rivals[0]))
  f.end('withdraw')
  assert.equal(g.land,L);assert(!g.contest&&g.roamer&&!g.mobs.some(m=>m.overlord))
  assert.equal(q.wins,0)
 }
})
test('on-foot entry neither teleports the hero nor fences off the rest of the map',()=>{
 const g=character(12),src={...g.hero}
 stockRoamer(g)
 const f=start(g,false)
 assert.equal(dist(src,g.hero),0)
 assert.equal(g.chasing,f.boss)
 g.tap(g.land.gate)
 step(g,.55)
 assert(dist(src,g.hero)>0)
 assert.deepEqual(g.goTo,g.land.gate)
 assert(!g.enter(6));assert(!g.social.siege())
 assert(!g.social.startPK(g.social.list[3]))
 const old=g.s.job;g.changeJob(1);assert.equal(g.s.job,old)
 f.end('withdraw');assert(g.enter(6))
})
test('walking to a king uses normal movement on all 36 maps and waits for the first attack',()=>{
 for(let n=0;n<36;n++){
  const g=character(n,1),L=g.land,src={...g.hero}
  stockRoamer(g)
  const v=g.roamer
  assert(walkToRoamer(g))
  assert(!g.auto&&g.goTo&&g.way.length>0)
  assert.equal(dist(src,g.hero),0)
  for(let i=0;i<32*30&&g.goTo;i++)g.update(1/30)
  assert(!g.contest&&g.roamer===v&&g.land===L)
  assert(!g.goTo&&dist(g.hero,v)<4.9&&L.clear(g.hero,v),'reachable viewpoint on map '+n)
  const p={...g.hero}
  assert(FieldHunt.start(g,false))
  assert.equal(dist(p,g.hero),0)
  assert(g.chasing===g.contest.boss)
 }
})
test('a fractional final step clears map navigation and fires a destination action exactly once',()=>{
 const g=character(0,1),events=[]
 stockRoamer(g)
 g.emit=(k,a)=>{if(k==='interact')events.push(a)}
 for(const fps of [24,30,60,90,120]){
  for(const gap of [.0899,.0901,.09219,.095,.09999,.1,.10001,.14]){
   assert(walkToRoamer(g))
   const target={...g.goTo}
   Object.assign(g.hero,point(target.x-gap/Math.SQRT2,target.y+gap/Math.SQRT2))
   const action=fps+'/'+gap
   g.intent=action
   const count=events.length
   for(let t=0;t<9;t++)g.navigate(1/fps)
   assert(!g.goTo&&!g.follow&&!g.way.length,'finished at '+action)
   assert(dist(g.hero,target)<=.10001)
   assert.deepEqual(events.slice(count),[action])
  }
 }
})
test('a wandering king can be engaged with a targeted spell, but walking past and farming are safe',()=>{
 const g=character(12,1)
 stockRoamer(g)
 const m=g.roamer,L=g.land
 Object.assign(g.hero,point(m.x-1,m.y))
 step(g,.1)
 assert(!g.contest&&m.watching)
 g.auto=1
 assert(!tryFieldStrike(g,2,m))
 g.cancel()
 assert(!tryFieldStrike(g,2,point(m.x+3,m.y)))
 assert(tryFieldStrike(g,2,m))
 assert.equal(g.land,L)
 g.skill(2,m);step(g,.56)
 assert(g.contest.personal>0)
})
test('finishing a nearby quest during the hunt cannot swallow an immediate map change',()=>{
 const g=character(),f=start(g)
 const n=g.q.step
 g.advance(g.quota)
 assert.equal(g.wait,0)
 assert(f.pendingQuest)
 f.end('clear')
 assert.equal(g.q.step,n+1)
 assert.equal(g.wait,0)
 assert(g.enter(6))
 assert(FieldHunt.start(g))
 assert.equal(g.contest.region,1)
})
test('PK is opt-in, leaves the king attacking, respects teammates and guild and never creates a duel',()=>{
 const g=character()
 g.social.join(1);g.social.fill()
 const f=start(g),m=f.boss,list=g.social.list,L=g.land
 f.arrive();step(g,2.1)
 const v=f.rivals[0],startHP=v.life,cue=f.skills.cue,life=m.life
 assert.notEqual(v.guild,1);assert(!f.allies.includes(v))
 assert(!g.mobs.includes(v))
 g.hit(v,5000,true)
 assert.equal(v.life,startHP)
 f.togglePK()
 assert(f.pk&&g.mobs.includes(v)&&g.mobs.includes(m))
 assert(f.allies.every(p=>!g.mobs.includes(p)))
 assert(!g.social.duel&&g.social.list===list&&g.land===L)
 assert.equal(f.skills.cue,cue);assert.equal(m.life,life)
 g.hit(v,5000,true);assert(v.life<startHP)
 f.togglePK();assert(f.pk,'a hit starts the disengage cooldown')
 step(g,.75)
 assert(f.skills.cue!==cue)
 f.peace()
 const hp=v.life
 assert(!g.mobs.includes(v)&&g.mobs.includes(m))
 g.hit(v,10000,true);assert.equal(v.life,hp)
 f.end('withdraw')
 assert(!g.mobs.some(a=>a.player));assert(!list.some(a=>a.invader||a.side<0))
})
test('the king damages rivals and can switch targets in the middle of a free-for-all',()=>{
 const g=character(),f=start(g),b=f.boss
 f.arrive();const v=f.rivals[0]
 Object.assign(v,point(b.x+1.2,b.y))
 f.rivalStrike(v,19000)
 f.skills.turn=2
 assert.equal(f.skills.target(),v)
 const hp=v.life
 f.skills.warn(v)
 f.skills.cue.mark=point(v.x,v.y)
 f.skills.impact(v,f.skills.cue)
 assert(v.life<hp)
 assert(g.land.pass(v.x,v.y))
 assert.equal(f.skills.cue.hits.has(v),true)
})
test('a real rival can beat the final hitter, reserve priority gear and carry it away',()=>{
 const g=character(),f=start(g),m=f.boss
 f.arrive()
 const v=f.rivals[0]
 f.rivalStrike(v,m.life-100)
 g.manualAttack();g.hit(m,100,true)
 assert.equal(f.won,false);assert.equal(f.top,guildTag(g.s,v.guild));assert.equal(f.lastBlow,'我方')
 assert.equal(g.s.boss,0)
 assert.equal(f.drops.length,6)
 assert.equal(f.drops.filter(o=>o.g.grade===5&&o.lock>0).length,2)
 const o=f.drops[0]
 assert.equal(o.owner,v.id)
 o.age=1.5;f.take(o)
 assert(!o.claimed)
 Object.assign(v,point(o.x,o.y));v.taking=o;v.hold=.99
 f.scavenge(v,.2)
 assert(o.claimed);assert.deepEqual(v.pack[0].g,o.g)
 f.flee(v);assert.equal(f.escaped.length,1)
 assert.equal(g.social.parcel(v.id).items[0],o.g)
 f.end('time')
 assert(g.social.eligible(v))
 const resumed=new Adventure(JSON.parse(JSON.stringify(g.s))),F=resumed.social,foe=F.list[v.id]
 assert(F.parcel(v.id));assert(F.startPK(foe))
 const before=resumed.s.drops
 F.finishPK(true)
 assert.equal(resumed.s.drops,before+2)
 assert(!F.parcel(v.id))
 assert.equal(F.recoverParcel(foe).length,0)
 assert.deepEqual(resumed.s.library[itemId(o.g)],o.g)
})
test('a carrier drops the original item on the ground once, with a timed recovery window',()=>{
 const g=character(),f=start(g),m=f.boss
 f.arrive();const v=f.rivals[0]
 g.manualAttack();g.hit(m,m.max,true)
 const packet=f.drops[2]
 assert(f.won&&f.drops[0].owner===-1)
 packet.age=2;Object.assign(v,point(packet.x,packet.y))
 v.taking=packet;v.hold=.98
 f.scavenge(v,.16)
 assert.equal(v.pack.length,1)
 f.togglePK()
 assert.equal(g.target,v)
 g.hit(v,v.life,true)
 const recovered=f.drops.filter(o=>o.returned)
 assert.equal(recovered.length,1)
 const o=recovered[0]
 assert.equal(o.g,packet.g);assert.equal(o.owner,-1)
 assert(o.lock>0&&!o.claimed&&g.land.pass(o.x,o.y))
 assert(!f.carrier());assert.equal(g.social.data.pk,1)
 g.hit(v,v.max,true)
 assert.equal(g.social.data.pk,1)
 const before=g.s.drops
 o.age=1;f.take(o);f.take(o)
 assert.equal(g.s.drops,before+1)
 assert.equal(g.s.library[itemId(o.g)],o.g)
 assert.equal(f.taken.length,1)
 f.end('clear')
 assert(!g.social.parcel(v.id))
})
test('interception locks on to the loot carriers and a direct tap can still override it',()=>{
 const g=character()
 while(lordSample(g,0).slots.length<4){g.s.worldKings.salt++;g.lordPlans=null}
 const f=start(g)
 for(let i=0;i<4;i++)f.arrive()
 const [a,b,c,d]=f.rivals
 g.manualAttack();g.hit(f.boss,f.boss.life,true)
 for(const [v,n] of [[c,2],[d,1]]){
  for(let i=0;i<n;i++)v.pack.push(f.drops.pop())
 }
 f.togglePK()
 assert.equal(g.chasing,c)
 f.pickRival();assert.equal(g.chasing,d)
 f.pickRival();assert.equal(g.chasing,c)
 f.pickRival(a);assert.equal(g.chasing,a)
 f.pickRival();assert.equal(g.chasing,c)
 g.hit(c,c.max*2,true)
 f.pickRival();assert.equal(g.chasing,d)
 f.pickRival();assert.equal(g.chasing,d)
 f.pickRival(b);assert.equal(g.chasing,b)
 f.end('withdraw')
 assert(f.F.parcel(d.id)&&!f.F.parcel(c.id))
 assert(!f.F.list.some(v=>v.fled||v.invader||v.pack))
})
test('no vacuum, chapter change, save or party contribution can duplicate a contested drop',()=>{
 const g=character(),f=start(g)
 g.manualAttack();g.hit(f.boss,f.boss.max,true)
 for(const o of f.drops)assert(!g.pickups.includes(o))
 const s=JSON.parse(JSON.stringify(g.s))
 const fresh=new Adventure(s)
 assert.equal(fresh.s.drops,0)
 assert(!fresh.contest)
 f.end('withdraw')
 assert.equal(g.s.drops,0)
 assert(g.enter(6));assert.equal(g.s.drops,0)
})
test('PK loss goes into the recoverable guild ledger once; a monster death is safe',()=>{
 const g=character(6,0,-1,true),f=start(g)
 f.arrive();const v=f.rivals[0],D=g.social.data
 g.invul=0;g.harm(g.max*3,f.boss)
 assert.equal(D.loot.length,0)
 step(g,3.1);assert(!g.stun)
 f.togglePK();g.invul=0;g.harm(g.max*3,v)
 assert.equal(D.loot.length,1)
 const {gear,id}=D.loot[0]
 assert.equal(id,v.id);assert(!g.s.equipped[gear.slot]);assert(!f.pk)
 g.harm(g.max*4,v)
 assert.equal(D.loot.length,1)
 f.end('withdraw')
 const gold=g.s.gold
 g.social.reclaim(0)
 assert.equal(g.s.equipped[gear.slot],gear);assert.equal(g.s.gold,gold-500)
 assert.equal(D.loot.length,0)
})
test('all 18 chapter gates support on-map victory, preserve the solo book and pay once',()=>{
 for(let r=0;r<6;r++)for(let rank=0;rank<3;rank++){
  const g=character(kingMap(r),r%3,rank),f=start(g),m=f.boss
  assert(g.kingReady&&f.gate&&!f.canAuto)
  g.auto=1;g.hit(m,m.life,true)
  assert.equal(m.life,m.max)
  step(g,.2);assert(!g.auto)
  g.manualAttack();g.hit(m,3000,true)
  g.clock+=5.1
  g.hit(m,m.life,true,false,true)
  assert(m.life>0)
  f.arrive();f.rivalStrike(f.rivals[0],m.life)
  assert(!g.q.done&&g.kingReady)
  f.end('clear')
  const b=start(g),q=g.q
  g.manualAttack();g.hit(b.boss,b.boss.max,true)
  assert(b.cleared&&q.done&&!g.kingReady)
  assert.equal(q.wins,1)
  assert.equal(g.s.crown,undefined)
  const gold=g.s.gold
  b.fell(null);assert.equal(q.wins,1);assert.equal(g.s.gold,gold)
  b.end('clear')
  const resumed=new Adventure(JSON.parse(JSON.stringify(g.s)))
  assert.equal(resumed.q.wins,1);assert(!resumed.kingReady)
  if(rank)assert.equal(resumed.s.relic,r)
 }
})
test('low gear cannot use a party to clear a gate; high gear disables auto immediately when removed',()=>{
 const g=character(5,0,0),f=start(g)
 g.manualAttack()
 g.hit(f.boss,1,true);g.hit(f.boss,f.boss.life,true,false,true)
 assert(g.kingReady&&!g.q.done)
 const a=character(5,2,2,true),b=start(a)
 assert(b.canAuto)
 a.auto=1;step(a,.6);assert(a.auto)
 a.s.equipped[3]=null;a.rerate();assert(!a.auto&&!b.canAuto)
 a.auto=1;step(a,.1);assert(!a.auto)
})
test('a gated map never shows both a roaming and a sweep version of its king',()=>{
 const g=character(5,1,2,true)
 stockRoamer(g)
 const roamer=g.roamer
 assert(roamer&&roamer.gate&&g.sweepBoss)
 g.callKing()
 assert(g.leader?.throne&&!g.roamer)
 stockRoamer(g)
 assert(!g.roamer)
 g.s.equipped[0]=null;g.rerate()
 assert(!g.leader&&g.roamer===roamer)
 const f=start(g)
 assert.equal(g.mobs.filter(v=>v.boss).length,1)
 assert(f.gate&&!f.canAuto)
})
test('a previous manual strike cannot break the next king’s shield',()=>{
 const g=character(6,2)
 g.manualAttack()
 const f=start(g),m=f.boss
 g.hit(m,40000,false)
 assert.equal(m.life,m.max)
 f.attackBoss();g.hit(m,40000,false)
 assert.equal(m.life,m.max-40000)
 f.end('withdraw')
 const same=start(g)
 g.hit(same.boss,40000,false)
 assert.equal(same.personal,40000)
 assert.equal(same.boss.life,same.boss.max-40000)
 same.end('withdraw')
 g.clock+=120
 const next=start(g)
 g.hit(next.boss,40000,false)
 assert.equal(next.personal,0)
})
test('a fallen solo hero loses standing until revived, and PK after the kill cannot rewrite priority',()=>{
 const g=character(5,0,0),f=start(g),m=f.boss
 f.arrive();const v=f.rivals[0]
 g.manualAttack();g.hit(m,Math.ceil(m.max*.75),true)
 g.invul=0;g.harm(g.max*2,m)
 assert(g.stun&&!f.standing)
 f.rivalStrike(v,m.life)
 assert.equal(f.top,guildTag(g.s,v.guild))
 assert(!f.cleared&&g.kingReady)
 assert(f.outAtKill.has(-1)&&!f.outAtKill.has(v.id))
 assert(f.drops.slice(0,2).every(o=>o.owner===v.id))
 step(g,3.2)
 assert(f.standing)
 f.togglePK();g.hit(v,v.max*4,true)
 assert(v.dead&&!f.outAtKill.has(v.id)&&f.top===guildTag(g.s,v.guild))
 assert(!f.cleared&&g.kingReady)
})
test('chasing a loose prize requires contact; walking through a locked one does not collect it',()=>{
 const g=character(),f=start(g)
 f.arrive()
 const v=f.rivals[0]
 f.rivalStrike(v,f.boss.life)
 const packet=f.drops[0]
 assert(f.pickupTarget(packet))
 step(g,1)
 assert(!packet.claimed&&!f.taken.includes(packet.g))
 const unlocked=f.drops.find(o=>o.lock<=0&&!o.claimed)
 assert(unlocked)
 Object.assign(g.hero,point(unlocked.x,unlocked.y));f.pickupTarget(unlocked)
 step(g,.05)
 assert(f.taken.includes(unlocked.g))
})
