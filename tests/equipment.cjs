/* Run with node --test tests/equipment.cjs */
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=['lands','clans','field','challenge'].map(n=>fs.readFileSync(__dirname+'/../'+n+'.js','utf8')).join('\n')
const {Adventure,saveBase,newQuest,qKey,kingMap,bossNeed,bossKit,canSweep,waitingKings}=new Function(src+'\nreturn {Adventure,saveBase,newQuest,qKey,kingMap,bossNeed,bossKit,canSweep,waitingKings}')()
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
