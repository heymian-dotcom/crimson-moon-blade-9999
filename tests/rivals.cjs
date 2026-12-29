// Run node --test tests/rivals.cjs
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs')
const source=['lands','clans','field','challenge','world-kings','guild-rally','field-kings','king-skills','outlands','archive']
 .map(name=>fs.readFileSync(__dirname+'/../'+name+'.js','utf8')).join('\n')
const {Adventure,saveBase,HeroArchive,dist}=new Function(source+'\nreturn {Adventure,saveBase,HeroArchive,dist}')()
function start(job=0){
 const s={...saveBase(),chosen:true,job}
 const events=[],g=new Adventure(s,(type,value)=>events.push({type,value}))
 return {g,s,f:g.social,events}
}
test('only manual attacks chain and a well-timed guard grants just one counter',()=>{
 const {g,f,events}=start()
 assert(f.ringStart())
 const v=f.duel.v
 v.x=g.hero.x+1.3;v.y=g.hero.y
 v.life=v.max=1e9
 const hit=(auto=false)=>{g.clock+=.5;g.cds[0]=0;g.auto=+auto;g.manualSkill(0)}
 hit(true);hit(true);hit(true)
 assert.equal(g.chain,0)
 hit();hit();hit()
 assert.equal(g.chain,0)
 hit();hit();g.clock+=2;hit()
 assert.equal(g.chain,1)
 g.manualSkill(1)
 const hp=g.hp
 g.harm(120,v)
 assert.equal(g.hp,hp)
 assert(g.counterUntil>g.clock)
 hit();hit()
 assert.deepEqual(events.filter(e=>e.type==='edge').map(e=>e.value.kind),['三連斬','完美格擋','破招反擊'])
 g.invul=0;g.guard=0;g.harm(120,v);assert(g.hp<hp)
 v.life=v.max*.15;hit();hit()
 assert(!f.duel)
 assert(events.some(o=>o.value?.kind==='斬決'))
})
test('all six bouts transfer only the pending prize, honour health carry and restore the field',()=>{
 const {g,f,s}=start(2),old=g.land,roster=f.list,foes=g.mobs,hero=g.hero
 assert(!f.ringStart(true))
 for(let i=1;i<=6;i++){
  assert(f.ringStart(i>1))
  assert(!f.ringStart())
  assert(!f.siege())
  assert.equal(f.duel.round,i)
  assert.equal(f.duel.returnPos.seed,old.seed)
  if(i>1)assert(Math.abs(g.hp/g.max-.68)<.001)
  const v=f.duel.v
  assert(g.land.pass(v.x,v.y)&&dist(v,g.hero)>3)
  g.hp=g.max*.4
  g.hit(v,v.life+1,true)
  assert(!f.duel)
  assert.equal(g.land,old);assert.equal(f.list,roster);assert.equal(g.hero,hero);assert.equal(g.mobs,foes)
  if(i<6)assert.equal(s.drops,0)
 }
 assert.equal(s.drops,3)
 assert.equal(s.company.ring.best,6)
 assert.equal(f.bankRing(),null)
 assert.equal(HeroArchive.validate(JSON.stringify(s)).company.ring.best,6)
})
test('cash-out is idempotent, knockout, timeout and surrender protect equipped items',()=>{
 const {g,f,s}=start()
 f.ringStart();f.finishPK(true)
 const prize=f.bankRing()
 assert.equal(prize.gold,300)
 assert.equal(f.bankRing(),null)
 const worn=JSON.stringify(s.equipped)
 for(let lose of ['damage','timer','giveUp']){
  f.ringStart();f.finishPK(true);f.ringStart(true)
  if(lose==='damage'){g.invul=0;g.harm(g.max*5,f.duel.v)}
  else if(lose==='timer'){f.duel.seconds=.05;g.update(.1)}
  else f.finishPK(false)
  assert(!f.duel);assert.equal(f.bankRing(),null)
  assert.equal(JSON.stringify(s.equipped),worn)
  assert.equal(s.company.loot.length,0)
  assert.equal(g.stun,0)
 }
})
for(let job=0;job<3;job++)test('frozen rival attack geometry, sidestep and punish for job '+job,()=>{
 const {g,f}=start()
 assert(f.ringStart())
 const u=f.duel,v=u.v
 v.job=job;v.cast=0;g.invul=0
 f.duelAI(v,.05)
 assert.equal(u.tell.lanes.length,job===1?2:1)
 const h={...g.hero},hp=g.hp
 g.hero={x:h.x+4.7,y:h.y+3.9}
 f.duelAI(v,1.8)
 assert(u.open>0&&!u.tell);assert.equal(g.hp,hp)
 v.cast=0;u.open=0;g.hero=h;Object.assign(v,{x:h.x-1,y:h.y})
 f.duelAI(v,.05);f.duelAI(v,1.8)
 assert(g.hp<hp)
})
test('a field rival still pays out gear for an eligible duel',()=>{
 const {f,s,g}=start(),v=f.list.find(v=>f.eligible(v))
 assert(f.startPK(v));assert(!g.auto)
 g.hit(v,v.life+1,true)
 assert.equal(s.company.pk,1)
 assert(s.drops>0&&!f.duel)
})
test('siege drum needs manual uncontested control, resets volley once per phase and buffs allies',()=>{
 const {f,g,events}=start()
 g.s.level=40
 f.join(0)
 assert(f.siege())
 const w=f.war,v=f.list.find(v=>v.side===-1)
 assert(f.seekDrum());assert.equal(g.auto,0)
 g.hero={x:w.drum.x,y:w.drum.y}
 g.auto=1;f.drumStep(2)
 assert(!w.drums)
 g.auto=0;Object.assign(v,g.hero);f.drumStep(2)
 assert(w.drum.blocked&&!w.drums)
 for(const enemy of f.list)if(enemy.side<0)enemy.x=w.c
 g.hp=g.max*.5;w.volley=8
 f.drumStep(1.61);f.drumStep(.1)
 assert.equal(w.drums,1);assert.equal(w.volley,0);assert(g.hp>.8*g.max)
 assert(!f.volley({x:0,y:0}))
 const hp=v.life
 assert(f.volley(v));assert.equal(hp-v.life,Math.round(Math.round(g.atk*119000)*1.42))
 assert(!f.volley(v))
 assert(w.personal===0)
 for(const m of g.mobs.filter(m=>m.player&&!m.dead).slice(0,2))g.hit(m,m.life+1,true)
 assert.equal(w.best,2)
 g.hit(w.gate,w.gate.life+1,true)
 f.drumStep(.01);assert.equal(w.drum.stage,1);assert(!w.drum.claimed)
 f.end(true)
 const summary=events.find(e=>e.type==='siegeResult').value
 assert.equal(summary.drums,1);assert.equal(summary.personal,2)
 assert(!f.war)
})
