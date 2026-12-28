/* From the repository root run node --test tests/challenge.cjs */
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=['lands','clans','field','challenge'].map(n=>fs.readFileSync(__dirname+'/../'+n+'.js','utf8')).join('\n')
const model=new Function(src+'\nreturn {Adventure,saveBase,CrownBattle,settleCrown,waitingKings,kingMap,newQuest,ringCenter,ringRadius,crownClearance,dist,rng,crownRecord,startRush,rushOptions,prepareRush,cashRush,crownStars}')()
const {Adventure,saveBase,CrownBattle,settleCrown,waitingKings,kingMap,newQuest,ringCenter,ringRadius,crownClearance,dist,rng,crownRecord,startRush,rushOptions,prepareRush,cashRush,crownStars}=model
function character(job=0,geared=false){
 const g=new Adventure(saveBase())
 g.changeJob(job)
 if(geared){
  g.s.equipped=[0,1,2,3,4,5].map(slot=>({job,slot,rank:90,power:950,grade:5,mod:1,set:5}))
  g.s.practice.fill(1500);g.s.forge.fill(50);g.s.level=800
  g.rerate()
 }
 return g
}
const step=1/30
// Only give the character normal combat inputs. Movement must finish within a real cast.
function respond(f,t=.58){
 const c=f.cue
 if(!c||f.duration-f.left<t)return
 const g=f.g
 if(c.kind==='guard'){if(f.canParry&&f.left<c.window-.29)f.cast(1);return}
 if(c.kind==='mirror'){f.select(c.real);return}
 if(c.kind==='eggs'){
  const index=c.targets.findIndex(p=>!p.hit)
  if(f.duration-f.left>=t+index*.36)f.select(index)
  return
 }
 if(f.safe)return
 if(f.decision===c){
  if(f.canParry&&f.nextHit<.16)f.cast(1)
  return
 }
 f.decision=c
 if(c.kind==='haven'){f.tap(c);return}
 // A late start near the wall is a real reason to use a class movement skill.
 if(c.kind==='sweep'&&f.rank===2&&dist(g.hero,ringCenter)>2.78){
  const a=Math.atan2(c.origin.y-g.hero.y,c.origin.x-g.hero.x)
  g.joy={x:Math.cos(a),y:Math.sin(a)}
  f.cast(4);g.joy={x:0,y:0}
  if(f.safe)return
 }
 let aim=null,score=-Infinity
 // Choose a reachable clear point from the visible attack paths. No direct
 // position edits, time skips, damage injection or invulnerability.
 for(let i=0;i<56;i++)for(let l=1;l<=4.3;l+=.46){
  const a=i*Math.PI/28,p={x:g.hero.x+l*Math.cos(a),y:g.hero.y+l*Math.sin(a)}
  if(dist(p,ringCenter)>ringRadius-.07)continue
  const margin=crownClearance(c,p)
  const value=Math.min(c.kind==='salvo'?.2:.6,margin)-l*.085-dist(p,f.boss)*.018
  if(value>score){score=value;aim=p}
 }
 assert(aim)
 f.tap(aim)
}
function play(f,skill=true){
 let attack=0
 for(let n=0;n<240/step&&f.active;n++){
  if(skill)respond(f)
  if(f.phase==='open'&&f.elapsed>=attack&&f.queued==null){
   if(!f.g.chasing)f.tap(f.boss)
   else if(!f.g.cds[2])f.cast(2)
   else if(f.g.rage===100)f.cast(3)
   attack=f.elapsed+.22
  }
  f.tick(step)
 }
 return f.result
}
function atGate(region=0){
 const s=saveBase(),n=kingMap(region)
 s.quests['d'+n]={...newQuest(),done:true,wins:1,step:8,count:1}
 s.quests['h'+n]={...newQuest(),step:8}
 s.n=n;s.raid=true;s.hard=true;s.chosen=true
 return new Adventure(s)
}
test('all six lords have a fair solution for all classes at every rank',()=>{
 for(let job=0;job<3;job++)for(let region=0;region<6;region++)for(let rank=0;rank<3;rank++){
  const world=character(job,rank>0),before=JSON.stringify(world.s)
  const f=new CrownBattle(world,{region,rank},rng(12+job*100+region*10+rank))
  const result=play(f)
  assert(result?.won&&result.clean,JSON.stringify({job,region,rank,result,miss:f.lastMiss}))
  assert.equal(f.segment,f.chains.length)
  assert.equal(JSON.stringify(world.s),before)
  const loot=settleCrown(world,f)
  assert(loot.first)
  assert(loot.items.length>=5+rank)
  assert(loot.items.every(item=>item.grade>=4&&item.set===region&&item.job===job))
  assert(loot.items.some(item=>item.grade===5))
  assert.equal(settleCrown(world,f),null)
  assert.equal(world.s.boss,1)
  const restored=new Adventure(JSON.parse(JSON.stringify(world.s)))
  const r=crownRecord(restored.s,region,rank)
  assert(r.clean&&r.wins===1&&r.jobs[job]===1&&crownStars(r)>=2)
 }
})
test('no action and face-tanking with maximum equipment cannot win or collect a reward',()=>{
 for(let job=0;job<3;job++)for(let region=0;region<6;region++){
  const world=character(job,true)
  for(const spam of [false,true]){
   const f=new CrownBattle(world,{region,rank:1})
   for(let i=0;i<8000&&f.active;i++){
    if(spam){f.g.press=true;for(let k=0;k<4;k++)f.cast(k)}
    f.tick(step)
   }
   assert.equal(f.result.won,false)
   assert.equal(f.result.reason,'fallen')
   settleCrown(world,f)
   assert.equal(world.s.boss,0);assert.equal(world.s.drops,0)
   assert.equal(world.s.equipped[0].power,950)
  }
 }
})
test('only an actual gate duel clears an unfinished chapter, once, even with a guild team',()=>{
 for(let r=0;r<6;r++){
  const world=atGate(r),s=world.s
  world.social.join(1);world.social.fill()
  assert.deepEqual(waitingKings(s).map(g=>g.region),[r])
  assert.equal(world.leader,null)
  world.auto=2
  for(let j=0;j<300;j++)world.update(.1)
  assert(s.k>0)
  world.advance(1);world.finish()
  assert.equal(world.q.wins,0)
  world.cancel()
  const trial=new CrownBattle(world,{region:r})
  assert(play(trial).won)
  settleCrown(world,trial)
  assert.deepEqual(waitingKings(s).map(g=>g.region),[r])
  world.s.equipped=[0,1,2,3,4,5].map(slot=>({job:0,slot,rank:20,power:290,grade:4,mod:1,set:0}))
  world.rerate()
  const duel=new CrownBattle(world,{region:r,rank:2,mode:'gate'},rng(55))
  assert(play(duel).won)
  const before=s.jade
  assert(settleCrown(world,duel))
  assert(s.jade>=before+60)
  assert.equal(settleCrown(world,duel),null)
  assert.deepEqual(waitingKings(s),[])
  assert.equal(world.q.wins,1)
  assert(new Adventure(JSON.parse(JSON.stringify(s))).q.done)
 }
})
test('old victories and saves between the last blow and the quest reward are preserved',()=>{
 const w=atGate(5)
 w.q.count=1
 const restored=new Adventure(JSON.parse(JSON.stringify(w.s)))
 assert.equal(restored.kingReady,false)
 for(let i=0;i<12;i++)restored.update(.1)
 assert.equal(restored.q.wins,1)
 const loaded=new Adventure(JSON.parse(JSON.stringify(restored.s)))
 assert(!loaded.kingReady&&loaded.q.done)
 assert.deepEqual(waitingKings(loaded.s),[])
})
function unlockRush(){
 const g=character(1,true)
 assert.equal(startRush(g.s),false)
 const f=new CrownBattle(g,{region:0})
 play(f);settleCrown(g,f)
 assert(startRush(g.s))
 assert(!startRush(g.s))
 return g
}
test('rush checkpoints persist and reward or lose only the unclaimed bonus',()=>{
 for(const stop of ['bank','lose','complete']){
  let g=unlockRush()
  for(let i=0;i<6;i++){
   if(i){
    assert(prepareRush(g.s,i!==1))
    assert(!prepareRush(g.s,false))
   }
   g=new Adventure(JSON.parse(JSON.stringify(g.s)))
   const f=new CrownBattle(g,rushOptions(g.s),rng(17+i))
   const before=g.s.drops
   const loss=stop==='lose'&&i===2
   play(f,!loss)
   const payout=settleCrown(g,f)
   if(loss){
    assert.equal(payout.lost,2)
    assert.equal(g.s.drops,before)
    assert.equal(g.s.crown.run,null)
    break
   }
   assert(f.result.won&&payout.items.length)
   if(stop==='bank'&&i===1){
    assert.equal(cashRush(g).length,2)
    assert.deepEqual(cashRush(g),[])
    assert.equal(g.s.crown.run,null)
    break
   }
   if(i===5){
    assert.equal(payout.banked,18)
    assert.equal(g.s.crown.best,6)
    assert.deepEqual(cashRush(g),[])
    assert.equal(g.s.crown.run,null)
   }
  }
 }
})
test('an early parry costs a heart and the identical attack can be learned and retried',()=>{
 const f=new CrownBattle(character(),{region:5})
 while(!f.warning)f.tick(step)
 assert.equal(f.mark,'guard')
 f.cast(1);assert.equal(f.hearts,2)
 assert.equal(f.lastMiss.early,true)
 while(!f.canParry)f.tick(step)
 f.cast(1);while(f.phase==='tell')f.tick(step)
 assert.equal(f.phase,'open')
 assert.equal(f.hearts,2)
 assert.equal(f.g.rage,100)
 const min=f.boss.max-f.segmentHP
 f.damage(f.boss,1e9,true);f.damage(f.boss,1e9,true)
 assert.equal(f.boss.life,min)
 assert.equal(f.segment,1)
})

test('touch drill lasts one minute through defeats and boss kills, without settlement',()=>{
 const world=character(1,true),before=JSON.stringify(world.s)
 const f=new CrownBattle(world,{region:0,seal:1,mode:'drill'})
 assert.equal(f.limit,60)
 f.phase='open';f.segment=f.chains.length-1;f.boss.life=1
 f.damage(f.boss,100000,true)
 assert(f.active);assert.equal(f.segment,0);assert.equal(f.boss.life,f.boss.max)
 for(let i=0;i<1850&&f.active;i++)f.tick(step)
 assert.equal(f.result.reason,'timeout');assert.equal(f.hearts,f.startHearts)
 assert.equal(settleCrown(world,f),null)
 assert.equal(JSON.stringify(world.s),before)
})
