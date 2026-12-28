// node --test tests/guide.cjs
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const source=['lands','clans','field','challenge','world-kings','guild-rally','field-kings','king-skills','outlands','guide']
 .map(f=>fs.readFileSync(__dirname+'/../'+f+'.js','utf8')).join('\n')
const {Adventure,Outlands,Realms,Beasts,KingIds,saveBase,gearImg,newQuest,species,habitats,speciesKey,huntDay,
 rareIndex,autoSpend,lessonBonus,spentPoints,learnPoint,catalogPages,emptyPage,enterOutland,leaveOutland}=new Function(source+
 '\nreturn {Adventure,Outlands,Realms,Beasts,KingIds,saveBase,gearImg,newQuest,species,habitats,speciesKey,huntDay,rareIndex,autoSpend,lessonBonus,spentPoints,learnPoint,catalogPages,emptyPage,enterOutland,leaveOutland}')()
function create(job=0){
 const s=saveBase()
 s.chosen=true;s.job=job
 return new Adventure(s)
}
function loadGear(g){
 g.s.equipped=Array.from({length:6},(_,slot)=>({job:g.s.job,set:0,slot,power:99,mod:2,grade:3,rank:5}))
 g.rerate()
}
const imageExists=key=>assert.ok(fs.existsSync(__dirname+'/../'+key+'.webp'),key)
test('120 permanent species have portraits, nonempty habitats and distinct identifiers',()=>{
 assert.equal(species.length,120)
 assert.equal(new Set(species.map(v=>v.key)).size,120)
 assert.equal(new Set(species.map(v=>v.name)).size,120)
 for(const v of species){
  imageExists((/^[mw]/.test(v.key)?'a/':'')+v.key)
  for(let day=1;day<=3;day++)assert.ok(habitats(v,day).length,v.name)
 }
 for(let j=0;j<3;j++)for(const pose of ['wind','hit'])imageExists('rare'+j+pose)
 imageExists('book')
})
test('36 fields, 36 dungeons and 36 nightmares retain native species and gain local wildlife',()=>{
 const g=create(),s=g.s
 for(let n=0;n<36;n++){
  s.quests['f'+n]={...newQuest(),done:true,wins:1}
  s.quests['d'+n]={...newQuest(),done:true,wins:1}
 }
 for(const [d,h] of [[false,false],[true,false],[true,true]])for(let n=0;n<36;n++){
  assert.ok(g.enter(n,d,h))
  const r=Math.floor(n/6),keys=new Set(g.mobs.map(speciesKey))
  for(const id of Realms[r].mobs)assert.ok(keys.has('m'+id),'native '+id+' on '+n)
  for(let i=0;i<6;i++)assert.ok(keys.has('m'+(27+r*6+i)))
  for(let i=0;i<3;i++)assert.ok(keys.has('guard'+(r*3+i)))
  assert.equal(g.mobs.filter(m=>m.rare).length,1)
  assert.ok(keys.has('m'+(63+rareIndex(n,g.fieldDay))))
  assert.ok(g.mobs.slice(0,3).every(m=>m.id>=27&&m.name===Beasts[m.id]))
 }
 assert.deepEqual(s.bestiary,{}) // loading a map is not an encounter
})
test('daily rares move at Hong Kong midnight, with a reachable starter map for each one',()=>{
 const midnight=Date.UTC(2026,5,9,16)
 const day=huntDay(midnight)
 assert.notEqual(rareIndex(0,day),rareIndex(0,huntDay(midnight-1)))
 for(let off=0;off<3;off++)for(const v of species.filter(v=>v.group==='rare')){
  assert.ok(habitats(v,day+off).some(n=>n%6===0))
 }
 const g=create(),m=g.mobs.find(m=>m.rare)
 const prev=g.fieldDay-1
 g.setRare(m,prev);m.alert=2
 const id=m.id
 g.update(.1);assert.equal(m.id,id)
 m.alert=0;g.growWait=0;g.update(.1)
 assert.notEqual(m.id,id)
})
test('sightings, actual kills and rival kills are different events',()=>{
 const g=create(),m=g.mobs[0],key=speciesKey(m)
 Object.assign(m,g.hero)
 g.monster(m,.05)
 assert.equal(g.s.bestiary[key].kills,0)
 const rival=g.social.list.find(v=>v.side!==1)
 g.social.rivalWin(rival,m)
 assert.equal(g.s.bestiary[key].kills,0)
 g.monster(m,30)
 g.hit(m,999999,true)
 g.hit(m,999999,true)
 assert.equal(g.s.bestiary[key].kills,1)
 const guard=g.mobs.find(m=>m.sprite)
 g.hit(guard,999999,true)
 assert.equal(g.s.bestiary[guard.sprite].kills,1)
 g.hit({player:true,dead:1,id:1},10,false)
 assert.equal(Object.keys(g.s.bestiary).length,2)
 const next=new Adventure(JSON.parse(JSON.stringify(g.s)))
 assert.deepEqual(next.s.bestiary,g.s.bestiary)
})
test('three different telegraphed attacks, two guaranteed high grade drops, no outland loot',()=>{
 for(let j=0;j<3;j++){
  const g=create(),m=g.mobs.find(m=>m.rare)
  g.setRare(m,j)
  Object.assign(m,g.hero,{cd:0,swing:1,alert:5})
  g.monster(m,.05)
  assert.ok(m.wind>0)
  assert.equal(g.zones.length,[1,4,3][j])
  assert.ok(g.zones.every(z=>z.m===m&&z.left>0))
  g.monster(m,1)
  assert.ok(m.attacking>0)
  g.hit(m,99999999,true)
  assert.equal(g.s.bestiary['m'+(63+j)].kills,1)
  assert.equal(g.pickups.length,2)
  assert.ok(g.pickups.every(o=>o.g.grade>=4&&o.g.set===0))
  g.monster(m,50)
  assert.equal(m.dead,0)
 }
})
test('old saves import only documented wins once, including each job and overlapping gates',()=>{
 const s=saveBase()
 s.k=23000;s.wild={0:3};s.level=394;s.chosen=true
 s.hunts={0:{wins:{0:1}},2:{wins:{0:3}}}
 s.crown={records:{0:{wins:2}}}
 s.fieldKings={wins:{5:2}}
 s.quests={f0:{...newQuest(),wins:5},f5:{...newQuest(),wins:4}}
 const g=new Adventure(s)
 assert.deepEqual(s.bestiary,{w0:{kills:3},b9:{kills:4},b0:{kills:4},b2:{kills:5}})
 assert.equal(g.s.gold,1500)
 g.s.bestiary.m2={kills:1}
 const snap=JSON.parse(JSON.stringify(s))
 new Adventure(snap)
 assert.deepEqual(snap.bestiary,s.bestiary)
})
test('catalog pagination and discovery filters cover all 432 pieces and 120 species',()=>{
 const g=create(),s=g.s
 const list=(p,gear=false)=>catalogPages(gear,{...emptyPage(),...p},s,17).flat()
 assert.equal(list({}).length,120);assert.equal(list({filter:3}).length,39)
 assert.equal(list({filter:6}).length,18)
 s.bestiary.m63={kills:0}
 assert.equal(list({filter:2}).length,1)
 assert.equal(list({filter:1}).length,119)
 assert.equal(list({filter:7}).length,0)
 for(let job=0;job<3;job++){
  const gear=list({job},true)
  assert.equal(new Set(gear.map(a=>a.name)).size,144)
  for(const v of gear)imageExists(gearImg(v))
  s.codex[job][0]={power:99}
  assert.equal(list({job,filter:2},true).length,1)
  assert.equal(list({job,region:0,filter:1},true).length,23)
 }
})
test('spawned expedition guards and king use expedition keys and do not admit an idle win',()=>{
 const g=create()
 assert.ok(enterOutland(g,12,1,Date.UTC(2026,5,9,16)))
 assert.ok(!g.mobs.some(m=>m.rare))
 assert.equal(g.s.bestiary.b21.kills,0)
 assert.equal(g.contest.canAuto,false)
 const m=g.mobs.find(m=>m.sprite==='guard12')
 g.hit(m,999999,true)
 assert.equal(g.s.bestiary.guard12.kills,1)
})
test('a funded old save automatically levels worn slots and distributes level points once',()=>{
 const g=create(),s=g.s
 s.level=394;s.gold=7800000;s.jade=28000;s.practice[0]=6444
 loadGear(g)
 const was=g.factor(0),power=g.rating
 g.update(.01)
 assert.equal(spentPoints(s.studies[0]),394)
 assert.equal(s.practice[0],6444)
 assert.ok(s.forge.every(n=>n>0))
 assert.ok(Math.max(...s.forge)-Math.min(...s.forge)<=1)
 assert.ok(Math.max(...s.studies[0])-Math.min(...s.studies[0])<=1)
 assert.equal(s.autoGrow.spent+s.gold,7800000);assert.equal(s.autoGrow.jade+s.jade,28000)
 assert.ok(g.factor(0)>was&&g.rating>power)
 assert.equal(g.improve(),null)
 const restored=new Adventure(JSON.parse(JSON.stringify(s)))
 assert.equal(restored.improve(),null)
 const prev=s.studies[0].slice()
 g.changeJob(2)
 assert.deepEqual(s.studies[2],[0,0,0,0,0])
 s.gold+=20000
 g.improve()
 assert.ok(s.studies[2][0]>0)
 g.changeJob(0)
 assert.deepEqual(s.studies[0],prev)
})
test('gold floors, independent switches, empty slots and manual spending are respected',()=>{
 const g=create(),s=g.s
 s.autoGrow.reserve=1000;s.gold=1239;s.jade=4
 assert.equal(g.improve(),null)
 s.gold++;g.improve()
 assert.equal(s.gold,1000);assert.equal(s.studies[0][0],1)
 assert.equal(learnPoint(s,2),false)
 loadGear(g)
 s.autoGrow.study=false
 s.gold+=450;s.level++
 g.improve()
 assert.deepEqual(s.forge,[1,0,0,0,0,0])
 assert.equal(s.gold,1000);assert.equal(s.jade,0)
 s.gold=4000;s.jade=10;s.autoGrow.forge=false
 assert.equal(g.improve(),null)
 assert.equal(learnPoint(s,4),true);assert.equal(s.gold,3760)
 assert.equal(g.improve(true).forged,2)
 assert.equal(s.jade,2)
 assert.equal(s.autoGrow.forge,false)
 s.chosen=false;s.jade=1000
 assert.equal(g.improve(true),null)
})

test('nightmare automation checks the actual drops even when the smith has unlimited material',()=>{
 const g=create(),s=g.s
 loadGear(g)
 for(const piece of s.equipped)piece.power=960
 s.forge.fill(250)
 s.quests.d35={...newQuest(),wins:1,done:true}
 s.quests.h35={...newQuest(),step:8}
 assert.ok(g.enter(35,true,true))
 assert.ok(g.kingReady&&g.kit.power>=g.bossRule.power&&g.kit.resolve>=g.bossRule.resolve)
 assert.ok(!g.sweepBoss)
 for(const piece of s.equipped)piece.power=990
 g.rerate()
 assert.ok(g.sweepBoss)
})
test('automatic upgrades leave enough gold to undo recycling across jobs for five minutes',()=>{
 const g=create(),s=g.s
 s.level=30
 const time=Date.now()
 for(const job of [0,1]){
  g.changeJob(job)
  s.recycled={time,job,items:[{job,power:500}],gold:500}
 }
 s.gold=1240
 g.improve()
 assert.equal(s.gold,1000)
 s.loadouts[0].recycled.time-=300001
 g.improve()
 assert(s.gold>=500&&s.gold<1000)
 s.recycled.time-=300001
 g.improve()
 assert(s.gold<500)
})
