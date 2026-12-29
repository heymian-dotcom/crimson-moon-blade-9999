// node --test tests/street.cjs
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const source=['lands','clans','field','challenge','world-kings','guild-rally','field-kings','king-skills','outlands','archive','street']
 .map(name=>fs.readFileSync(__dirname+'/../'+name+'.js','utf8')).join('\n')
const {Adventure,saveBase,HeroArchive,FieldHunt,lordOffset,divinePiece}=new Function(source+
 '\nreturn {Adventure,saveBase,HeroArchive,FieldHunt,lordOffset,divinePiece}')()
const item=(slot=0,set=slot,grade=5)=>({slot,set,grade,power:600,job:0,rank:40,mod:0})
function start(guild=0,job=0){
 const s={...saveBase(),chosen:true,job,level:40},events=[]
 const g=new Adventure(s,(type,value)=>events.push({type,value}))
 const f=g.social,r=f.street
 if(guild>=0)f.join(guild)
 return {g,f,r,s,events,v:f.list[1]}
}
function train(g){
 g.mobs=[]
 const m=g.spawn({x:g.hero.x+1,y:g.hero.y},1)
 m.max=m.life=1e9;g.target=m
 return m
}
const collect=(g,o)=>g.collect({g:o,gold:0,jade:0,xp:0,pk:true})
test('open PK is opt-in, stays on the same terrain and protects guild and team',()=>{
 const {g,r,f,v,s}=start()
 f.invite(2)
 const map=g.land,h=g.hero,mobs=g.mobs.slice(),roster=f.list.slice()
 assert(!r.engage(v))
 g.auto=2;assert(r.arm());assert.equal(g.auto,0)
 assert(!r.engage(f.list[0]));assert(!r.engage(f.list[2]))
 assert(r.engage(v))
 assert(!f.ringStart()&&!f.siege()&&!g.enter(6))
 g.changeJob(1);assert.equal(s.job,0)
 assert.equal(r.allies.length,1)
 assert.equal(r.enemies.length,1)
 assert.deepEqual(g.mobs,[...mobs,v])
 assert(r.rally());assert(!r.rally())
 r.tick(1);assert.equal(r.enemies.length,1)
 r.tick(2);assert.equal(r.enemies.length,4)
 assert.equal(r.allies.length,5)
 assert(r.enemies.every(m=>m.guild===1&&m.side===-1))
 assert(r.allies.every(m=>(m.guild===0||m.id===2)&&m.side===1&&!g.mobs.includes(m)))
 assert.equal(new Set(g.mobs).size,g.mobs.length)
 r.end('退戰')
 assert.equal(g.hero,h);assert.equal(g.land,map)
 assert.deepEqual(g.mobs,mobs)
 assert(f.list.every((m,i)=>m===roster[i]&&!m.street&&m.side===Number(i===2)))
 assert(!r.red)
})
test('retreat needs four seconds, re-engaging keeps scheduled revenge and solo support',()=>{
 const {r,v,g}=start(-1)
 assert(r.arm()&&r.engage(v)&&r.rally())
 r.withdraw();r.tick(1.3)
 assert(r.engage(v));assert.equal(r.battle.retreat,0)
 r.tick(2);assert.equal(r.allies.length,2);assert.equal(r.enemies.length,4)
 g.auto=1;r.tick(.1);assert.equal(g.auto,0)
 r.withdraw();r.tick(3.9);assert(r.battle);r.tick(.11)
 assert(!r.battle&&!r.red&&!g.mobs.some(m=>m.player))
})
test('normal kills, assists and captain rewards use advertised gear and persist once',()=>{
 const {g,r,f,v,s}=start()
 const gear=r.spoils(v)
 assert(r.arm()&&r.engage(v));r.tick(3)
 const foes=r.enemies,b=r.battle
 const kill=m=>g.hit(m,m.max*2,true)
 kill(v);kill(v)
 assert.equal(b.kills,1);assert.equal(g.pickups.length,1)
 for(const [k,n] of Object.entries(gear))assert.equal(g.pickups[0].g[k],n)
 g.cds[4]=5;g.rage=0
 kill(foes[1]);assert.equal(g.cds[4],0);assert.equal(g.rage,20)
 kill(foes[2]);assert(b.drops[2].grade>=3)
 g.hit(foes[3],foes[3].max*2,false,false,true)
 assert.equal(b.kills,3);assert.equal(b.helps,1)
 r.tick(2);assert.equal(r.enemies.length,1)
 const boss=r.enemies[0]
 assert.equal(boss.street.role,'首領');assert.equal(boss.guild,v.guild)
 kill(boss);r.tick(.01)
 assert(!r.battle&&r.red);r.withdraw();assert(!r.red)
 assert.equal(b.drops.length,5);assert(b.drops[4].grade>=4)
 assert.deepEqual(f.data.street,{kills:4,best:4,clears:1})
 s.pendingDrops=g.pickups
 const snapshot=HeroArchive.validate(JSON.stringify(s))
 const restored=new Adventure(snapshot)
 assert.equal(restored.s.drops,5);assert(!restored.social.street.red)
 assert.equal(new Adventure(HeroArchive.validate(JSON.stringify(restored.s))).s.drops,5)
})
test('street loot fades for the same foe, skips weak foes and never exceeds the table',()=>{
 const {g,r,v,s}=start(),clock=Date.now,day=1798430400000;let now=day
 Date.now=()=>now
 try{
  assert.deepEqual([r.share(v),r.share(v),r.share(v),r.share(v),r.share(v)],[1,.5,.2,0,0])
  now+=7199999;assert.equal(r.share(v),0)
  now+=2;assert.equal(r.share(v),1)
  g.atk*=100;assert.equal(r.share(r.F.list[4]),0)
  const n=20000,count=(captain,streak)=>{const c=[0,0,0,0,0,0];for(let i=0;i<n;i++)c[r.quality(captain,streak)]++;return c.map(x=>x/n)}
  const plain=count(false,1),hot=count(false,3),boss=count(true,1)
  assert(plain[5]<.04&&plain[4]>.27&&plain[4]<.33&&plain[3]>.6)
  assert(hot[5]<.08&&hot[4]>.56&&hot[4]<.64)
  assert(boss[5]>.17&&boss[5]<.23&&boss[4]>.77)
  s.level=39;assert(!r.arm()&&r.lock);s.level=40;assert(r.arm()&&!r.lock)
 }finally{Date.now=clock}
})
test('a lethal player hit loses exactly one item, reclaim by gold or defeating the thief',()=>{
 for(const pay of [true,false]){
  const {g,s,f,r,v,events}=start()
  const loot={...item(2),sigil:3}
  collect(g,loot);assert(r.arm()&&r.engage(v))
  g.invul=g.guard=0;g.harm(g.max*100,v)
  assert(g.stun&&!r.red&&!r.battle)
  assert.equal(f.data.loot.length,1);assert.equal(f.data.loot[0].gear,loot)
  assert.equal(events.at(-1).type,'streetEnd')
  assert(!s.equipped[2]&&!g.divine.active)
  s.gold=500
  if(pay)f.reclaim(0)
  else{
   g.update(3.1);assert(r.arm()&&r.engage(v));g.hit(v,v.max*3,true)
  }
  assert.equal(s.gold,pay?0:500)
  assert.equal(s.equipped[2],loot);assert.equal(g.divine.active.a,3)
  assert(!f.data.loot.length)
 }
})
test('personal kills recover stolen boss drops once, without claiming ally kills',()=>{
 const {r,g,s,v,f}=start()
 f.data.claims[v.id]={boss:'測試',tier:8,slot:1,set:2}
 f.data.spoils['0:'+v.id]={boss:'測試',items:[item()]}
 r.arm();r.engage(v);g.hit(v,v.max*2,true)
 assert(!f.data.claims[v.id]);assert(!f.parcel(v.id))
 assert.equal(s.drops,3)
 assert.equal(g.pickups.filter(v=>v.claimed).length,2)
 assert.equal(g.pickups.filter(v=>!v.claimed).length,1)
 r.tick(3)
 const extra=r.enemies[0]
 f.data.claims[extra.id]={boss:'測試',tier:8,slot:1,set:2}
 g.hit(extra,extra.max*2,false,false,true)
 assert(f.data.claims[extra.id])
})
test('quest completion defers to combat and a boss transition retains it',()=>{
 const {g,s,r,v}=start()
 s.worldKings={epoch:0,salt:10,maps:{}}
 g.lordTime=()=>120-lordOffset(0)+g.clock
 r.arm();r.engage(v)
 g.advance(g.quota);assert(r.battle.pending&&!g.wait)
 assert(FieldHunt.start(g,false))
 assert(!r.battle&&!r.red&&g.contest.pk&&g.contest.pendingQuest)
 assert(!r.arm());assert(!g.mobs.some(v=>v.street))
})

test('old kit immediately gains all slot gifts, low gear gains quality and forge tiers',()=>{
 const {g,s}=start()
 const o=item(0,2,0)
 assert.equal(divinePiece(o,s,g.stars).level,1)
 o.grade=5;o.power=120;o.rank=4
 assert.equal(divinePiece(o,s,g.stars).level,6)
 s.forge[0]=24
 assert.equal(divinePiece(o,s,g.stars).level,7)
 s.equipped=Array.from({length:6},(_,i)=>item(i));g.rerate()
 const d=g.divine
 assert.equal(d.pieces.filter(Boolean).length,6)
 assert.deepEqual([d.bonus(),d.bonus(),d.bonus()],[1,1,1])
 assert(d.bonus()>1.67)
 g.rage=0;g.skill(1);assert.equal(g.rage,27)
 g.hp=.41*g.max
 const before=g.hp
 assert.equal(d.absorb(10000),3100);assert.equal(d.absorb(10000),10000)
 d.kill();assert(g.hp>before)
 const newHp=g.hp;d.kill();assert.equal(g.hp,newHp)
 g.skill(4);assert.equal(d.surge,g.clock+2)
 assert(d.cooldown<8)
})
test('all six abilities affect real targets, trigger their high-grade buffs and cool down',()=>{
 for(let a=0;a<6;a++){
  const {g,events}=start()
  collect(g,item(0,a));const d=g.divine
  g.hp=.48*g.max;g.rage=0;g.cds[4]=1
  const m=train(g),other=g.spawn({x:g.hero.x+2,y:g.hero.y},1)
  other.max=other.life=1e9
  assert(d.cast());assert(!d.cast())
  assert(m.life<m.max)
  assert.equal(events.find(e=>e.type==='divine').value.a,a)
  assert.equal(d.empowered,a)
  if(a===0)assert(other.life<other.max)
  if(a===1){assert(m.stopped>1);assert.equal(d.absorb(1000),680)}
  if(a===2){assert(g.hp>.48*g.max);const hp=g.hp;d.bonus();assert(g.hp>hp)}
  if(a===3)assert.equal(d.skillBonus,1.35)
  if(a===4){assert.equal(g.cds[4],0);assert.equal(other.life,other.max)}
  if(a===5){
   assert(g.rage>=16&&other.life<other.max)
   g.skill(0);assert(g.cds[0]<g.job.cd[0]*.7)
  }
  if(a===3||a===4){
   const life=m.life
   g.clock+=.71;d.tick();assert(m.life<life)
  }
  g.clock+=7;d.tick();assert.equal(d.empowered,-1)
  assert(!d.echo&&!d.pool&&d.left>0)
  g.clock+=10;assert(d.cast())
 }
})
test('binding another roll keeps cooldown, preserves its old skill and survives a reload',()=>{
 const {g,s}=start()
 const first={...item(0),sigil:3},second={...item(0),power:640,sigil:2}
 collect(g,first);train(g);const d=g.divine
 assert(d.cast()&&d.pool);const deadline=d.ready
 collect(g,second);assert(s.bag.includes(first))
 assert(!d.pool&&d.active.a===2&&d.ready===deadline&&!d.cast())
 collect(g,item(4));s.artFocus={0:4};d.sync()
 assert.equal(d.active.a,4);assert(!d.cast())
 const loaded=new Adventure(HeroArchive.validate(JSON.stringify(s)))
 assert.equal(loaded.divine.active.a,4)
 assert.equal(loaded.s.bag[0].sigil,3)
 loaded.changeJob(2);assert(!loaded.divine.active)
 loaded.changeJob(0);assert.equal(loaded.divine.active.a,4)
 s.equipped[0].sigil=6
 assert.throws(()=>HeroArchive.validate(JSON.stringify(s)),/invalid/)
})
test('automatic casts respect boss gates and the auto-skill switch',()=>{
 const {g,s}=start()
 collect(g,{...item(0,3,2),rank:1,power:3})
 const m=train(g);m.boss=true;m.throne=true
 g.auto=1
 assert(!g.sweepBoss&&!g.divine.cast(true))
 assert.equal(m.life,m.max)
 m.boss=m.throne=false;s.autoArt=false
 assert(!g.divine.cast(true))
 s.autoArt=true
 assert(g.divine.cast(true));assert.equal(g.divine.empowered,-1)
})
