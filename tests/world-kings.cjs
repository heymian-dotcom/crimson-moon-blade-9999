// node --test tests/world-kings.cjs
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const src=['lands','clans','field','challenge','world-kings','guild-rally','field-kings','king-skills']
 .map(n=>fs.readFileSync(__dirname+'/../'+n+'.js','utf8')).join('\n')
let seed=541,now=200000
const math=Object.create(Math)
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
const {Adventure,FieldHunt,saveBase,stockRoamer,locateRoamer,lordSample,lordAt,lordNow,lordOffset,lordRound,
 hotLords,saveLord,fieldStats,availableBanners,signalGuild,guildOrder,rallyPool,dist}=new Function('Math','Date',src+
 '\nreturn {Adventure,FieldHunt,saveBase,stockRoamer,locateRoamer,lordSample,lordAt,lordNow,lordOffset,lordRound,'+
 'hotLords,saveLord,fieldStats,availableBanners,signalGuild,guildOrder,rallyPool,dist}')(math,{now:()=>now})
function hero(age=32,salt=15,save=null){
 const s=save||Object.assign(saveBase(),{chosen:true,worldKings:{epoch:now,salt,maps:{}}})
 const g=new Adventure(s)
 const born=120-lordOffset(s.n)
 g.lordTime=()=>born+age+g.clock
 return g
}
function tick(g,d){for(let i=0;i<Math.round(d*30);i++)g.update(1/30)}
function start(g){assert(FieldHunt.start(g));return g.contest}
const clone=x=>JSON.parse(JSON.stringify(x))
const ids=z=>z.slots.map(s=>[s.id,s.guild,s.role])
const close=(x,y)=>assert(Math.abs(x-y)<.000002,x+' vs '+y)
test('old saves inherit a local clock that advances in the background without paying free loot',()=>{
 const s=saveBase()
 s.level=64;s.chosen=true
 const g=new Adventure(s)
 assert(!s.worldKings)
 stockRoamer(g)
 const prev=lordAt(g,0),drops=s.drops,gold=s.gold
 assert(prev.active&&prev.pct<100&&prev.age===26)
 const snapshot=clone(s)
 now+=23000
 const back=new Adventure(snapshot)
 assert.equal(back.s.level,64)
 assert.equal(lordNow(back),23)
 assert.deepEqual(ids(lordAt(back,0)),ids(prev))
 assert(lordAt(back,0).pct<prev.pct)
 now+=46000
 stockRoamer(back)
 assert(!back.roamer&&back.lordWatch.state.gone)
 assert.equal(snapshot.drops,drops);assert.equal(snapshot.gold,gold)
 assert.equal(fieldStats(snapshot).kills,0)
 now+=25000
 stockRoamer(back)
 assert.equal(back.roamer.world.wave,prev.wave+1)
 assert.equal(back.roamer.world.age,0)
 assert.equal(back.roamer.life,back.roamer.max)
})
test('all 36 maps follow a 120s schedule with staggered arrivals, 2–6 distinct rivals and one or two guilds',()=>{
 const g=hero(),sizes=new Set(),groups=new Set(),times=new Set()
 g.social.join(1)
 for(let i=0;i<6;i++)assert.equal(lordOffset(i*6),(146-i*20)%120)
 for(let n=0;n<36;n++)for(let wave=1;wave<=10;wave++){
  const birth=wave*120-lordOffset(n),fresh=lordSample(g,n,birth),z=lordSample(g,n,birth+38)
  assert(!fresh.active&&fresh.hp===1&&fresh.until===120&&fresh.upcoming.length>=2)
  assert.deepEqual(ids(fresh),ids(z))
  assert(z.hp>0&&z.hp<1&&z.active&&z.count>1)
  assert(z.slots.every(v=>v.guild!==1&&g.social.list[v.id].guild===v.guild))
  assert.equal(new Set(z.slots.map(v=>v.id)).size,z.slots.length)
  assert(z.slots.every(v=>v.start>=7&&v.hit>v.start))
  assert.equal(lordSample(g,n,birth+z.plan.first-.01).count,0)
  assert.equal(lordSample(g,n,birth+z.plan.first+.01).count,1)
  assert(lordSample(g,n,birth+86).gone)
  assert.equal(lordSample(g,n,birth+119.9).until,1)
  assert.equal(lordSample(g,n,birth+120).wave,z.wave+1)
  sizes.add(z.slots.length);groups.add(z.rank.length);times.add(z.plan.first)
 }
 assert.deepEqual([...sizes].sort(),[2,3,4,5,6])
 assert.deepEqual([...groups].sort(),[1,2])
 assert(times.size>=8)
})
test('the intercept shortcut finds real, open battles at all times of the cycle',()=>{
 const g=hero()
 for(let t=0;t<360;t++){
  const hot=hotLords(g,t)
  assert(hot.length&&hot[0].active&&!hot[0].gone&&hot[0].pct<100)
  assert(hot[0].pct>=24,'give a newcomer time to react')
  assert(hot.every(z=>z.n%6===0&&!z.gate&&!z.gone))
 }
})
test('walking, watching or camping takes no action on behalf of the player',()=>{
 const g=hero(117),events=[]
 g.emit=(k,z)=>events.push(k)
 stockRoamer(g)
 assert(!g.roamer&&!FieldHunt.start(g))
 locateRoamer(g,false)
 const spot=g.roamer.origin
 g.campKing={...spot,n:0};g.roamer=null
 g.mobs.reverse();g.nodes.length=0
 Object.assign(g.hero,spot)
 g.invul=90
 tick(g,3.44)
 assert(g.roamer&&g.roamer.scouted&&!g.campKing)
 assert.deepEqual(g.roamer.origin,spot)
 assert.equal(g.roamer.life,g.roamer.max)
 assert.equal(events.filter(e=>e==='kingSpawned').length,1)
 assert(!g.social.list.some(v=>v.outpost))
 tick(g,23)
 const m=g.roamer,before=m.life,actors=g.social.list.filter(v=>v.outpost)
 assert(before<m.max&&actors.length>=2&&events.includes('kingBesieged'))
 assert(events.includes('fieldSmash')&&events.includes('fieldCast'))
 assert(!g.contest&&!g.social.duel&&!g.auto&&!g.mobs.includes(m))
 tick(g,4)
 assert(m.life<before)
 assert(!g.contest&&g.s.company.pk===0)
 const old=actors.map(v=>[v,v.x,v.y]),f=start(g)
 assert(!f.pk&&f.personal===0&&f.boss.life<=m.life)
 assert(f.rivals.length>=actors.length&&f.factions[0].damage>0)
 for(const [v,x,y] of old)assert(f.rivals.includes(v)&&v.x===x&&v.y===y&&!v.outpost&&f.score(v)>0)
 assert(f.fighters.includes(f.skills.target()))
})
test('a whole cycle resolves on the current map without starting a hunt or guaranteeing loot',()=>{
 const g=hero(28),record=[]
 g.emit=k=>{if(k.startsWith('king'))record.push(k)}
 stockRoamer(g)
 const wave=g.roamer.world.wave
 g.lordTime=()=>120-lordOffset(0)+94
 tick(g,.4)
 assert(!g.roamer&&!g.contest&&g.lordWatch.state.gone)
 assert(!g.social.list.some(v=>v.outpost))
 assert(record.includes('kingLost'))
 g.lordTime=()=>120-lordOffset(0)+120
 tick(g,.4)
 assert.equal(g.roamer.world.wave,wave+1)
 assert(g.roamer.world.hp===1&&record.includes('kingSpawned'))
 assert.equal(fieldStats(g.s).looted,0)
})
test('an early manual attack does not bring forward any guild arrivals',()=>{
 const g=hero(1),f=start(g)
 const entry=f.parade[0],delay=entry.start-f.world.age
 f.attackBoss()
 f.hit(f.boss,41000,false,false)
 assert.equal(f.fighters.length,0)
 g.invul=30
 tick(g,delay-.1)
 assert.equal(f.rivals.length,0)
 tick(g,.2)
 assert.equal(f.rivals[0].id,entry.id)
 assert.equal(f.rivals.length,1)
 assert.equal(f.rivals[0].guild,lordAt(g,0).leader)
})

test('the same battle survives a neutral guild choice, travel, a new loadout and multiple reloads',()=>{
 const g=hero(34,211),f=start(g),roster=ids(f.world)
 const first=f.fighters[0],second=f.fighters[1],seat=first.seat
 const enemy=f.world.plan.lead
 assert(!signalGuild(f,enemy)&&g.social.clan===-1)
 assert(signalGuild(f,availableBanners(f)[0]))
 assert(f.rallied&&!signalGuild(f))
 f.togglePK()
 f.hit(first,first.max,false,false)
 f.hit(second,Math.round(second.life*.8),false,false)
 f.attackBoss();f.hit(f.boss,80009,true,false)
 const hp=f.boss.life/f.boss.max,personal=f.personal/f.boss.max,low=second.life/second.max
 saveLord(f);f.end('withdraw')
 assert.equal(g.s.company.pk,1)
 assert(g.enter(6)&&g.enter(0))
 const z=lordAt(g,0)
 assert.deepEqual(ids(z),roster);assert(z.slots[seat].dead&&z.rallied)
 close(z.hp,hp);close(z.personal,personal)
 close(z.slots.find(v=>v.id===second.id).life,low)
 const back=hero(34,0,clone(g.s))
 back.s.equipped[0]={job:0,slot:0,rank:99,power:980,grade:5,mod:0,set:5}
 back.rerate()
 const again=start(back)
 assert(again.boss.max!==f.boss.max)
 close(again.boss.life/again.boss.max,hp);close(again.personal/again.boss.max,personal)
 assert(again.rallied&&!signalGuild(again))
 assert(again.fighters.every(v=>v.id!==first.id))
 assert.deepEqual(ids(again.world),roster)
 again.end('withdraw')
 const later=hero(40,0,clone(back.s)),third=start(later)
 assert(third.world.slots[seat].dead&&!third.rivals.some(v=>v.id===first.id))
 assert(third.world.hp<hp&&third.world.rallied&&later.s.company.pk===1)
 assert.deepEqual(ids(third.world),roster)
})
test('a one-use rally brings actual guildmates in stages with no automatic PK, party changes or duplicates',()=>{
 for(const clan of [0,1,2,3]){
  const g=hero(31,clan+61),F=g.social
  F.data.custom='擎天盟'
  F.join(clan)
  F.data.marks[clan]=clan===1?225:0
  F.invite(F.list.find(v=>v.guild===clan).id)
  const team=F.data.team.slice(),f=start(g)
  const pool=rallyPool(f),expected=clan===1?4:3
  assert.equal(pool.length,expected)
  assert(availableBanners(f).includes(clan)||clan===3)
  assert(f.world.slots.every(o=>o.guild!==clan&&!team.includes(o.id)))
  assert(!signalGuild(f,(clan+1)%3))
  assert(signalGuild(f)&&!signalGuild(f))
  assert.equal(f.onWay.length,expected);assert.equal(f.reinforcements.length,0)
  tick(g,.65);assert.equal(f.reinforcements.length,0)
  tick(g,.38);assert.equal(f.reinforcements.length,1)
  tick(g,2.12)
  assert.equal(f.reinforcements.length,expected)
  assert.equal(f.allies.length,1+expected)
  assert(pool.every(v=>v.side===1&&v.reinforcement&&F.list.includes(v)&&v.guild===clan&&!team.includes(v.id)))
  assert(f.fighters.every(v=>v.side===0&&!g.mobs.includes(v)))
  assert(!f.pk&&!F.duel&&f.personal===0&&f.boss.ours===0)
  F.join(-1);F.invite(2)
  assert.equal(F.clan,clan)
  assert.deepEqual(team,F.data.team)
  guildOrder(f,'clear')
  assert(f.pk&&g.target.invader&&f.order==='clear')
  assert(!pool.some(v=>g.mobs.includes(v)))
  assert(f.fighters.every(v=>g.mobs.includes(v)))
  guildOrder(f,'guard')
  assert(f.pk&&!g.chasing&&f.order==='guard')
  guildOrder(f,'boss')
  assert(f.pk&&g.target===f.boss&&f.order==='boss')
  f.end('withdraw')
  assert.deepEqual(F.data.team,team)
  assert(!F.list.some(v=>v.reinforcement||v.invader||v.side<0||v.priorDuty))
  assert(F.list.every(v=>!!v.side===team.includes(v.id)))
  assert.equal(fieldStats(g.s).calls,1)
 }
})
test('a full mixed party and custom guild never double-book a rival or overwrite a team slot',()=>{
 for(let i=0;i<4;i++){
  const g=hero(38),F=g.social
  F.join(i)
  F.fill()
  const before=F.data.team.slice()
  for(let j=0;j<36;j++){
   const z=lordSample(g,j,420-lordOffset(j))
   assert(z.slots.length>=2)
   assert(z.slots.every(v=>v.guild!==i&&!before.includes(v.id)))
   assert.equal(z.slots.length,new Set(z.slots.map(v=>v.id)).size)
  }
  const f=start(g)
  assert(signalGuild(f))
  tick(g,3.5)
  assert(f.reinforcements.length>=2&&f.reinforcements.length<=3)
  assert.equal(new Set([...f.allies,...f.rivals]).size,f.allies.length+f.rivals.length)
  f.end('withdraw')
  assert.deepEqual(F.data.team,before)
 }
})
test('real allies can heal, clear a marked rival, then damage the boss only while the manual window is open',()=>{
 const g=hero(25),F=g.social
 F.join(0)
 const f=start(g)
 g.invul=30
 assert(!f.canAuto&&signalGuild(f))
 tick(g,2.4)
 const healer=f.reinforcements.find(v=>v.job===2)
 assert(healer)
 guildOrder(f,'guard')
 g.hp=g.max*.46;g.rest=4;healer.cast=0
 tick(g,.85)
 assert(g.hp>g.max*.58&&healer.cast>0)
 guildOrder(f,'clear')
 const mark=g.target
 assert(mark.invader&&f.order==='clear')
 const life=mark.life
 g.cancelNav();g.target=mark;g.petCd=15
 for(const v of f.reinforcements){
  v.x=mark.x;v.y=mark.y;v.attack=0;v.evade=null;v.stopped=0
 }
 tick(g,.2)
 assert(mark.life<life&&f.pkUntil>g.clock)
 assert(!g.social.duel&&f.allies.every(v=>v.guild===0))
 guildOrder(f,'boss')
 const k=f.boss
 f.hit(k,9000,false,f.reinforcements[0])
 assert(k.ours>=9000&&f.personal===0)
 f.hit(k,21000,false,false)
 assert.equal(f.personal,21000)
 const total=k.ours
 g.manualUntil=-1
 f.hit(k,50000,false,f.reinforcements[1]);assert.equal(k.ours,total)
})
test('guild contribution is combined, standing matters, and two priority items belong to the whole winning guild',()=>{
 const g=hero(37,222),f=start(g),m=f.boss
 const members=f.factions[0].members
 assert(members.length>=2)
 m.ours=f.personal=Math.floor(.40*m.max)
 m.shares={}
 m.shares[members[0].id]=Math.floor(.28*m.max)
 m.shares[members[1].id]=Math.floor(.26*m.max)
 m.life=m.max-m.ours-m.shares[members[0].id]-m.shares[members[1].id]
 assert.equal(f.winner,members[0].id)
 f.attackBoss();f.hit(m,m.life,false,false)
 assert(!f.won&&f.winningGuild===members[0].guild)
 const item=f.drops[0]
 f.drops.slice(2).forEach(o=>o.claimed=true)
 assert(f.drops.slice(0,2).every(o=>o.lock>0&&o.guild===members[1].guild))
 assert(!f.nearestDrop(g.hero))
 assert(f.nearestDrop(members[1]))
 item.age=2;f.take(item);assert(!item.claimed)
 const title=f.top
 f.togglePK()
 for(const v of members)f.hit(v,v.max,false,false)
 assert(f.finalGroups.some(o=>o.count>=2)&&f.top===title)
 assert.equal(f.winner,-1)
 f.end('withdraw')
 assert(!g.roamer&&!FieldHunt.start(g))
 const loaded=hero(45,0,clone(g.s))
 assert(lordAt(loaded,0).gone&&!FieldHunt.start(loaded))
 assert(!fieldStats(loaded.s).kills)
})
test('capturing a king blocks repeated rewards for the same spawn and the next wave renews the call',()=>{
 const g=hero(18),F=g.social
 F.join(0)
 const f=start(g)
 assert(signalGuild(f))
 f.attackBoss();f.hit(f.boss,f.boss.life,false,false)
 assert(f.won&&f.winningGuild===-1&&f.drops.length===6)
 assert(f.drops.slice(0,2).every(o=>o.owner===-1&&o.g.grade===5))
 f.end('clear')
 assert(!FieldHunt.start(g)&&lordAt(g,0).gone)
 const snapshot=clone(g.s)
 for(let t of [19,51,105]){
  const back=hero(t,0,clone(snapshot))
  assert(!FieldHunt.start(back))
  assert.equal(fieldStats(back.s).kills,1)
 }
 const next=hero(120,0,clone(snapshot)),z=start(next)
 assert(z.world.wave===f.world.wave+1&&z.boss.life===z.boss.max&&!z.personal&&!z.rivals.length)
 assert(signalGuild(z)&&next.s.fieldKings.calls===2)
})

test('calling on foot does not strike, warp, use a prior manual window or open PK, even with strong gear',()=>{
 const g=hero(28),F=g.social,s=g.s
 s.equipped=Array.from({length:6},(_,slot)=>({job:0,slot,rank:92,power:990,grade:5,mod:4,set:5}))
 s.forge.fill(14)
 s.growth={0:{soul:Array(6).fill(23000),highest:8,look:-1}}
 g.rerate()
 F.join(1)
 stockRoamer(g)
 const m=g.roamer
 Object.assign(g.hero,m.origin)
 const at={x:g.hero.x,y:g.hero.y}
 g.manualUntil=20
 assert(FieldHunt.start(g,false,false))
 const f=g.contest
 assert(f.canAuto&&f.world.active&&f.holdFire&&signalGuild(f))
 assert(!g.chasing&&!f.pk&&f.order==='guard')
 assert.equal(dist(at,g.hero),0)
 f.hit(f.boss,55000,false,false)
 tick(g,2.4)
 assert(!f.pk&&f.reinforcements.length===3)
 assert.equal(f.boss.ours,0)
 assert.equal(f.personal,0)
 guildOrder(f,'clear')
 assert(f.pk&&g.chasing?.invader&&!F.duel)
 const first=g.chasing
 assert(f.rivals.includes(first))
 f.hit(first,12000,false,false)
 assert(first.aggro>0)
 assert(f.fighters.every(v=>v.guild===first.guild||!v.aggro))
 guildOrder(f,'boss')
 f.hit(f.boss,45000,false,false)
 assert(f.personal>=45000&&!f.holdFire)
})
