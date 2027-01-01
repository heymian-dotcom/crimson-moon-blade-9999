'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load,hero,source}=require('../../docs/review-v24-final/evidence/lib.cjs')
const now=1798430400000
const E=load({seed:790,now})
const {divineStock,swapIn,temperOffer}=new Function(source()+'\nreturn {divineStock,swapIn,temperOffer}')()
const start=(job=0)=>hero(E,{job,n:35,level:790,grade:5,power:900,rank:64})
const item=(power,props={})=>({power,job:0,set:1,slot:0,mod:0,rank:25,grade:4,...props})
const token=(g,more={})=>({g,gold:0,xp:0,jade:0,...more})
const reopen=g=>new E.Adventure(E.HeroArchive.validate(JSON.stringify(g.s)))
test('full locked bags retain every divine and supreme roll, including identical duplicates, across worn/library changes, PK and jobs',()=>{
 const g=start(),s=g.s
 s.bag=Array.from({length:40},(_,i)=>E.identify(s,item(i+1,{lock:true,grade:3})))
 const original=divineStock(s).length
 const gold=s.gold
 g.auto=2
 const packet=token(item(85))
 g.collect(packet);g.collect(packet)
 assert.equal(s.drops,1)
 g.collect(token(item(85)));g.collect(token(item(35,{grade:5})))
 assert.equal(s.gold,gold)
 assert.equal(s.bag.length,40)
 assert.equal(s.vaultGear.length,2)
 assert.equal(g.growth.idleDivine,2)
 assert.equal(g.growth.idleSupreme,1)
 assert.equal(divineStock(s).length,original+3)
 for(const power of [925,960,1040])g.collect(token(item(power)))
 const after=divineStock(s)
 assert.equal(after.length,original+6)
 assert.equal(new Set(after.map(g=>g.uid)).size,after.length)
 g.changeJob(1)
 assert.equal(divineStock(s).length,0)
 assert(!g.growth.idleDivine)
 const copy=reopen(g)
 copy.changeJob(0)
 assert.deepEqual(divineStock(copy.s),after)
 const piece=copy.s.vaultGear[0]
 swapIn(copy.s,piece)
 assert.equal(divineStock(copy.s).length,after.length)
 assert(!copy.s.vaultGear.includes(piece))
 const stolen=copy.social.loseTo({id:1})
 assert(!divineStock(copy.s).some(v=>v.uid===stolen.uid))
 copy.social.reclaim(0,true)
 assert.equal(divineStock(reopen(copy).s).length,after.length)
})
test('active and pending AFK loot share the same weapon focus, one guaranteed item per 150 dry kills, one supreme per five keeps',()=>{
 for(let job=0;job<3;job++){
  let g=start(job)
  g.growth.huntSlot=0;g.auto=1
  let count=0
  for(let i=0;i<5;i++){
   g.growth.idleDry=149
   const m={id:2,x:3,y:7,elite:0,life:0}
   g.kill(m)
   const drop=g.pickups.at(-1)
   assert(drop.g.grade>=4&&drop.autoLoot)
   assert.equal(drop.g.job,job)
   assert.equal(drop.g.slot,0)
   assert.equal(g.growth.idleDry,0)
   if(i===4)assert.equal(drop.g.grade,5)
   g.s.pendingDrops=g.pickups.map(v=>({...v}))
   g=reopen(g);g.auto=1
   count++
   assert.equal((g.growth.idleDivine||0)+(g.growth.idleSupreme||0),count)
   assert.equal(divineStock(g.s).length,6+count)
  }
 }
})
test('weapon temper debits exactly once, increases real attack and gate power and follows the profession, not an empty slot',()=>{
 for(let job=0;job<3;job++){
  const g=start(job),s=g.s,base=g.atk,boss=g.kit.power,rating=g.rating
  assert.equal(g.temper(),false)
  for(let i=0;i<30;i++)g.trainBlade()
  const offer=temperOffer(s)
  assert(offer.ready)
  const gold=s.gold,jade=s.jade
  assert(g.temper())
  assert.equal(s.gold,gold-offer.cost);assert.equal(s.jade,jade-offer.jade)
  assert(g.atk>base&&g.rating>rating)
  assert.equal(g.kit.power,boss+offer.next)
  assert.equal(g.temper(),false)
  const copy=reopen(g)
  assert.equal(copy.atk,g.atk)
  copy.changeJob((job+1)%3)
  assert.equal(temperOffer(copy.s).n,0)
  copy.changeJob(job)
  assert.equal(temperOffer(copy.s).n,1)
  copy.s.equipped[0]=null;copy.rerate()
  const empty=copy.atk
  copy.growth.temper=0;copy.rerate()
  assert.equal(copy.atk,empty)
 }
})
test('new archive fields reject duplicated, wrong-class or malformed vault records and invalid growth',()=>{
 for(const corrupt of [
  s=>s.vaultGear=[s.equipped[0]],s=>s.vaultGear=[item(200,{uid:444,job:2})],
  s=>s.growth[0].temper=6,s=>s.growth[0].idleStreak=5,s=>s.growth[0].huntSlot=10,
  s=>s.growth[0].found=[{uid:'not a receipt',idle:true}]
 ]){
  const {s}=start()
  corrupt(s)
  assert.throws(()=>E.HeroArchive.validate(JSON.stringify(s)),/invalid/)
 }
})

test('selecting a weapon wins over the new character cape on the first AFK drop, even after taking over on foot',()=>{
 const g=start()
 g.s.jobKills=0;g.s.equipped[4]=null;g.growth.huntSlot=0
 g.auto=2;g.kill({x:g.hero.x+9,y:g.hero.y,id:2,life:0,elite:0})
 const drop=g.pickups.at(-1)
 assert.equal(drop.g.slot,0);assert.equal(drop.g.grade,4)
 g.roads.d.walked=true;g.cancel()
 for(let n=0;n<18;n++)g.update(.05)
 assert(drop.claimed)
 assert.equal(g.growth.idleDivine,1)
 assert(divineStock(g.s).some(v=>v.uid===drop.g.uid))
})
test('a worker checkpoint in town saves the real world once, including reserved loot and the marked position',()=>{
 const g=start(),r=g.roads
 Object.assign(g.hero,{x:-15,y:41});r.grade();r.d.walked=true;g.auto=2
 g.growth.idleDry=149;g.kill({x:-13,y:40,id:2,life:0})
 const before=g.checkpoint()
 assert.equal(before.pendingDrops.length,0)
 const drops=before.roads.state.drops
 assert.equal(drops.length,g.pickups.length)
 assert.equal(drops.filter(o=>o.autoLoot&&o.huntPrize&&o.g.grade===4).length,1)
 assert.equal(drops.filter(o=>!o.huntPrize&&o.gold>0&&o.xp>0).length,1)
 const a=reopen(g)
 assert.equal(a.hero.x,-15)
 for(let i=0;i<60;i++)a.update(.05)
 assert.equal(a.growth.idleDivine,1)
 a.checkpoint()
 const b=reopen(a)
 assert.equal(b.growth.idleDivine,1)
 assert.equal(divineStock(b.s).length,7)
})
test('reaching the spare reserve pauses automation without auto-selling a piece and still permits a complete backup',()=>{
 const g=start(),s=g.s
 s.vaultGear=Array.from({length:5199},(_,i)=>E.identify(s,item(i+1,{lock:true,affix:{type:9,rank:2}})))
 s.bag=Array.from({length:40},(_,i)=>E.identify(s,item(i+1,{grade:2,lock:true})))
 const gold=s.gold
 g.auto=2;g.collect(token(item(900)))
 assert(!g.vaultFull)
 g.collect(token(item(15)))
 assert(g.vaultFull)
 assert.equal(g.auto,0);assert.equal(s.gold,gold)
 const b=reopen(g)
 assert.equal(b.s.vaultGear.length,5200)
 assert.equal(divineStock(b.s).length,5207)
 b.changeJob(1)
 assert(b.vaultFull)
})
test('the current strike matches live damage, the third swing launches real troops, and the drawing never owns a death',()=>{
 for(let job=0;job<3;job++){
  const g=start(job),r=g.roads
  Object.assign(g.hero,{x:-15,y:41})
  r.grade();r.d.red=true;r.star(4);r.fill()
  for(const a of r.army){a.x=-45;a.y=45}
  const victims=r.army.filter(m=>m.rank<0&&m.role==='guard').slice(0,8)
  r.swing(0,1,0);r.swing(0,1,0)
  for(let i=0;i<8;i++){
   const dx=Math.cos(Math.PI*i/4),dy=Math.sin(Math.PI*i/4)
   Object.assign(victims[i],{x:g.hero.x+1.4*dx,y:g.hero.y+1.4*dy})
  }
  const count=r.d.total
  r.swing(0,1,.9)
  assert(r.blade.heavy)
  assert.equal(r.blade.a,.9)
  assert.equal(r.blade.kills,r.d.total-count)
  assert.equal(r.blade.kills,8)
  assert.equal(r.volley.kills,8)
  assert.equal(r.blade.contacts.length,7)
  assert.equal(r.fx.filter(o=>o.kind==='body'&&victims.some(v=>v.uid===o.uid)&&o.force>8).length,8)
  assert.equal(g.timer.stops.length,1)
  r.fill();const a=reopen({s:g.checkpoint()})
  assert.equal(a.roads.d.total,8);assert.equal(a.roads.blade,undefined)
  assert(!a.roads.army.some(m=>victims.some(v=>v.uid===m.uid)))
 }
})
test('a four-person escort travels with the captain, protects both flanks and never hits a bystander',()=>{
 const g=start(),r=g.roads,f=g.social
 Object.assign(g.hero,{x:-15,y:41});r.grade();r.d.walked=true
 f.fill()
 const team=f.list.filter(v=>v.side===1)
 assert.equal(team.length,4)
 const bystander=r.civilians.find(m=>m.role==='merchant')
 const initial=bystander.life
 for(const v of team)Object.assign(v,{x:-5,y:41,attack:0,stopped:0})
 for(let i=0;i<66;i++)for(const v of team){
  const x=v.x,y=v.y
  f.followCaptain(v,.05,Math.hypot(x+15,y-41))
  assert(Math.hypot(v.x-x,v.y-y)<.46)
 }
 assert(team.some(v=>v.x<-15)&&team.some(v=>v.x>-15))
 r.d.red=true;r.star(3);r.fill()
 const fighter=r.army.find(m=>m.role==='guard')
 for(const v of r.army)Object.assign(v,{x:-40,y:41})
 Object.assign(fighter,{x:-14,y:41,life:2000000})
 r.ranks()
 for(let i=0;i<30;i++)for(const v of team)f.escort(v,.05,Math.hypot(v.x+15,v.y-41))
 assert(fighter.life<2000000)
 assert.equal(bystander.life,initial);assert(!bystander.hostile)
 r.sheath()
 assert.equal(r.d.red,false)
})
test('三角煞 requires two living, visible flanks against a hostile, increases only the resolved swing and respects saved cooldown',()=>{
 function perform(mode){
  const g=start(),r=g.roads,F=g.social
  Object.assign(g.hero,{x:-15,y:41});r.grade();r.d.red=true;r.star(4);r.fill()
  for(const a of r.army)Object.assign(a,{x:-42,y:41})
  const m=r.army.find(a=>a.role==='guard')
  Object.assign(m,{x:-15,y:39,life:5000000,max:5000000})
  F.invite(1);F.invite(5)
  const left=F.list[1],right=F.list[5]
  Object.assign(left,{x:-17,y:41});Object.assign(right,{x:mode==='same'?-16:-13,y:41,dead:mode==='dead'?1:0})
  if(mode==='blocked')Object.assign(left,{x:-20,y:40})
  assert(!F.flanks(r.civilians.find(v=>v.role==='merchant')))
  E.reseed(287)
  r.cadence=2;r.swing(0,1,0)
  assert.equal(r.d.total,0)
  const damage=m.max-m.life
  if(mode!=='strike')assert(!r.blade.flank)
  else{
   assert.equal(r.blade.flank.uid,m.uid)
   assert(left.attacking>0&&right.attacking>0)
   assert.equal(r.events.filter(v=>v.type==='pincer').length,1)
   assert(!F.flanks(m))
   const copy=reopen({s:g.checkpoint()})
   assert.equal(copy.roads.d.flankReady,r.d.flankReady)
   assert(copy.roads.d.flankReady>copy.roads.d.seconds)
  }
  return damage
 }
 const ordinary=perform('same')
 assert.equal(perform('dead'),ordinary)
 assert.equal(perform('blocked'),ordinary)
 assert(Math.abs(perform('strike')-ordinary*1.28)<2)
})
test('manual PK still pays for ordinary overflow, while a weaker AFK item stays in custody through trade, job change and reload',()=>{
 const g=start(),s=g.s
 s.bag=Array.from({length:39},(_,i)=>E.identify(s,item(i+520,{slot:3,lock:true})))
 const packet=token(item(10),{autoLoot:true})
 g.collect(packet)
 const id=packet.g.uid
 assert(packet.g.kept&&s.library[6].uid===id)
 const prior=s.gold
 for(let i=0;i<20;i++)g.collect(token(item(i+80,{grade:5,sigil:1}),{pk:true}))
 assert(s.gold>prior)
 assert.equal(s.bag.length,40)
 const b=reopen(g)
 b.changeJob(2);b.changeJob(0)
 const stock=divineStock(b.s)
 assert.equal(stock.filter(q=>q.uid===id&&q.kept).length,1)
 assert.equal(b.growth.idleDivine,1)
 assert.equal(b.growth.idleSupreme||0,0)
})

test('a seven-star march through the market queues at narrow streets instead of packing hundreds of bodies into one view',()=>{
 const ctx=load({seed:790,now})
 const g=hero(ctx,{job:0,n:35,level:790,power:810,grade:5,rank:64}),r=g.roads,h=g.hero
 Object.assign(h,{x:-15,y:41})
 r.draw(r.civilians[0]);r.star(7);r.fill()
 const ids=new Set(r.army.map(a=>a.uid)),route=[[-16,29],[-10,29],[-10,42],[-17,42]]
 let slot=0,turns=0,max=0,tight=0,samples=0
 for(let i=0;i<840;i++){
  const dx=route[slot][0]-h.x,dy=route[slot][1]-h.y
  if(Math.abs(dx)<.45&&Math.abs(dy)<.45){slot=(slot+1)%route.length;turns++}
  g.joy.x=Math.abs(dx)>.4?Math.sign(dx):0
  g.joy.y=Math.abs(dy)>.4?Math.sign(dy):0
  g.press=i===44
  g.update(.05)
  if(i%20!==19)continue
  assert.equal(r.army.length+r.roll.lost,1000)
  assert(r.army.every(v=>ids.has(v.uid)&&!v.dead&&v.life>0))
  const near=r.army.filter(v=>Math.abs(v.x-h.x)<4.23&&Math.abs(v.y-h.y)<9.8)
  max=Math.max(max,near.length)
  for(const m of near){
   samples++
   if(near.some(b=>b!==m&&Math.hypot(m.x-b.x,.78*(m.y-b.y))<.5))tight++
  }
 }
 assert.equal(ids.size,1000);assert(turns>=14)
 assert(max>=18&&max<=85,'peak '+max)
 assert(tight<samples*.14,tight+'/'+samples)
 assert(r.army.length>950)
})

test('a guard and an end-of-step heal both respect the same pursuit wound until the chase ends',()=>{
 const g=start(1),r=g.roads
 g.joy.x=-1
 for(let i=0;i<170&&g.hero.x>-15;i++)g.update(.05)
 g.joy.x=0
 r.draw(r.civilians[0])
 assert(r.d.wound>0)
 const cap=g.max-r.d.wound
 g.hp=cap-10
 g.manualSkill(1)
 assert.equal(g.hp,cap)
 const old=r.burst.bind(r)
 // A heal late in the road tick used to refill the bar for one frame.
 r.burst=dt=>{old(dt);g.hp=g.max}
 g.update(.05)
 assert.equal(g.hp,cap)
 const restore=reopen({s:g.checkpoint()})
 assert.equal(restore.hp,cap)
 r.star(0);g.hp=g.max;r.limitHealing()
 assert.equal(g.hp,g.max)
})

test('held combat near the western gate redirects a blind dash to a live foe, while steering still crosses the border',()=>{
 const g=start(),h=g.hero
 Object.assign(h,{x:1.6,y:41})
 g.mobs.length=0;g.face=-1;g.press=true;g.target=g.chasing=null
 const m=g.spawn({x:2.65,y:41},1)
 g.target=m
 g.manualSkill(4)
 assert.ok(h.x>1.6&&h.x<=m.x,{x:h.x})
 g.cds[4]=0;g.joy.x=-1
 g.manualSkill(4)
 assert.ok(h.x<0,String(h.x))
})

test('a chest on the live path counts toward the fifth AFK keep even if the player takes over before picking it up',()=>{
 const g=start(2)
 g.auto=1;g.s.pity=149
 Object.assign(g.growth,{idleDry:34,idleStreak:4,huntSlot:2})
 g.nodes=[{...g.hero,type:'chest',index:0}]
 g.touch()
 assert.equal(g.nodes.length,0)
 const drop=g.pickups.at(-1)
 assert.equal(drop.g.grade,5)
 assert.equal(drop.g.slot,2)
 assert.equal(g.growth.idleDry,0)
 assert.equal(g.growth.idleStreak,0)
 g.auto=0;g.collect(drop);g.collect(drop)
 assert.equal(g.growth.idleSupreme,1)
 assert.equal(divineStock(g.s).length,7)
})

test('mobile travel earns finer detail once and gives it back under load without yo-yoing or changing fast mode',()=>{
 const src=require('node:fs').readFileSync(require.resolve('../../display.js'),'utf8')
 const {TravelBudget,BattleDisplay}=require('node:vm').runInNewContext(src+'\n;({TravelBudget,BattleDisplay})',{navigator:{maxTouchPoints:5,userAgent:'AppleWebKit'},devicePixelRatio:3})
 for(const speed of [30,45,60,120]){
  const b=new TravelBudget(),width=()=>b.scale(393,659,3100000)
  const series=(n,fps)=>{let changes=0;for(let k=0;k<n;k++)changes+=b.sample(1/fps)?1:0;return changes}
  assert.equal(width(),1)
  assert.equal(series(speed*6,speed),speed>=56?1:0)
  assert.equal(width(),speed>=56?1.5:1)
  if(speed>=56){
   assert.equal(series(35,34),1)
   assert.equal(width(),1)
   assert.equal(series(400,60),0)
   assert.equal(series(44,15),1)
   assert.equal(width(),.8)
  }
 }
 BattleDisplay.fast=true
 const b=new TravelBudget()
 for(let n=0;n<1000;n++)assert(!b.sample(1/60))
 assert.equal(b.scale(393,659,3100000),.8)
})

test('all five steps are paid once, increase the same street strike and cannot overflow the cap after a reload',()=>{
 for(let job=0;job<3;job++){
  let last=0
  for(let rank=0;rank<=5;rank++){
   let g=start(job)
   const s=g.s
   s.gold=100000;s.jade=1500
   for(let i=1;i<=rank;i++){
    const goal=[30,100,260,600,1200][i-1]
    while((g.growth.bladeKills||0)<goal-1)g.trainBlade()
    assert.equal(g.temper(),false)
    g.trainBlade()
    const cash=s.gold,jade=s.jade
    s.jade=i*6-1
    assert.equal(g.temper(),false)
    assert.equal(s.gold,cash)
    s.jade=jade;s.gold=i*900-1
    assert.equal(g.temper(),false)
    assert.equal(s.jade,jade)
    s.gold=cash
    assert(g.temper())
    assert.equal(s.gold,cash-i*900)
    assert.equal(s.jade,jade-i*6)
   }
   g=reopen(g)
   const bill=temperOffer(g.s)
   assert.equal(bill.n,rank)
   assert.equal(bill.gain,Math.floor(g.s.equipped[0].power*rank*.08))
   if(rank===5){
    g.trainBlade()
    assert.equal(g.growth.bladeKills,1200)
    assert.equal(g.temper(),false)
   }
   const w=g.roads
   Object.assign(g.hero,{x:-15,y:41});w.d.red=true;w.civilians[0].hostile=true
   E.reseed(33);w.swing(0,1,Math.PI)
   assert(w.damage>last,'job '+job+' rank '+rank+' damage '+w.damage+' after '+last)
   last=w.damage
  }
 }
})

test('after the crown the field streak uses only manual hits, same target once, no ghost, no AFK or passive credit',()=>{
 const hero=start(),r=hero.roads,d=r.d,h=hero.hero
 Object.assign(h,{x:5,y:41});hero.mobs=[]
 function swing(kind){
  hero.cds[0]=0;hero.auto=kind==='idle'?2:0
  const m=hero.spawn({x:5.65,y:41})
  if(kind==='ghost')m.ghost=true
  m.max=m.life=1;hero.target=m
  if(kind==='passive')hero.hit(m,123456,false)
  else hero.manualSkill(0)
  assert(m.dead,kind)
  hero.hit(m,123456,false,false,false,true)
 }
 swing('before')
 assert.equal(d.chain,0)
 d.firstCrown=true
 const ledger=JSON.stringify(r.roll)
 for(const mode of ['idle','ghost','passive']){swing(mode);assert.equal(d.chain,0)}
 swing('hand')
 assert.equal(d.chain,1);assert.equal(d.chainLeft,18)
 assert.equal(d.total,0)
 assert.equal(JSON.stringify(r.roll),ledger)
 for(let i=0;i<350;i++)r.tick(.05)
 assert.equal(d.chain,1)
 for(let i=0;i<11;i++)r.tick(.05)
 assert.equal(d.chain,0)
 swing('hand');hero.auto=2;r.tick(.05)
 assert.equal(d.chain,0)
 assert.equal(d.best,1)
})
test('the last direct kill earns a permanent title with an actual shockwave and respects the finite city roll',()=>{
 const g=start(),r=g.roads,h=g.hero,d=r.d
 d.firstCrown=true;d.chain=9999;d.chainLeft=13
 const events=[]
 g.emit=(kind,e)=>{if(kind==='fieldWave')events.push(e)}
 Object.assign(h,{x:5,y:41})
 g.mobs=[]
 const m=g.spawn({x:5.6,y:41}),a=g.spawn({x:9.6,y:41})
 m.life=1;a.life=1;g.target=m
 const old=JSON.stringify(r.roll)
 g.manualSkill(0)
 assert(m.dead&&a.dead)
 assert.equal(d.chain,10001)
 assert.equal(d.best,10001)
 assert.equal(d.invincible,true)
 assert.equal(events.length,1)
 assert(events[0].radius>5)
 assert.equal(d.total,0)
 assert.equal(JSON.stringify(r.roll),old)
 const copy=reopen({s:g.checkpoint()})
 assert(copy.roads.d.invincible)
 assert.equal(copy.roads.d.best,10001)
})
test('the wounded emperor falls back on foot before the flag, with no refill, immunity or replacement',()=>{
 const g=start(2),r=g.roads,h=g.hero,k=r.king,uid=k.uid
 Object.assign(h,{x:-15,y:41})
 r.draw(r.civilians[0]);r.star(6)
 Object.assign(k,{x:-15,y:36,hostile:true,life:k.max*.35})
 const life=k.life
 for(let i=0;i<20;i++)r.battle(.05)
 assert.ok(k.y<32&&k.y>30&&k.recall)
 assert.equal(k.life,life);assert.equal(r.king,k);assert.equal(k.uid,uid)
 assert(!r.d.war)
 r.hit(k,250000)
 assert.ok(k.life<life&&!k.dead)
 r.hit(k,k.max*100)
 assert.ok(k.dead)
 for(let i=0;i<120;i++)r.battle(.05)
 assert.equal(r.king,k)
 assert.equal(k.life,0)
 assert.equal(r.civilians.filter(m=>m.role==='emperor').length,1)
})
test('after the market front goes down, the last files outside 26 tiles still have a physical route to the fight',()=>{
 const ctx=load({seed:790,now,patch:s=>s+'\nPursuit.heat.fill(Infinity,1)'})
 const g=hero(ctx,{job:0,n:35,level:790,power:810,grade:5,rank:64}),r=g.roads,d=r.d
 Object.assign(g.hero,{x:-15,y:41})
 r.draw(r.civilians[0]);r.star(5);r.fill();g.press=true
 const ids=new Set(r.army.map(m=>m.uid))
 assert.equal(ids.size,300)
 let reserves=false,last=0
 for(let i=0;i<3600&&r.army.length;i++){
  if(r.tell?.left<=.2&&!g.cds[1])g.manualSkill(1)
  if(g.rage===100&&!g.cds[3])g.manualSkill(3)
  if(g.hero.x<-16)g.joy.x=1;else if(g.hero.x>-14)g.joy.x=-1
  g.update(.05)
  if(r.army.some(m=>m.line===3&&m.relief))reserves=true
  assert(r.roll.lost>=last);last=r.roll.lost
  assert.equal(r.roll.lost+r.army.length+r.roll.rest.length,300)
  assert(r.army.every(m=>ids.has(m.uid)))
 }
 assert(reserves)
 assert.equal(r.roll.lost,300)
 assert.equal(r.army.length,0)
 assert.equal(d.cuffs,0)
})

test('counterattackers breaking the gate and being defeated do not incriminate its defender',()=>{
 const g=start(),w=g.roads,d=w.d
 Object.assign(g.hero,{x:-7,y:41})
 d.crowned=true;d.owner='赤月義軍';d.walked=true
 const gate=w.block(-15,26)
 w.startWar(true)
 const attackers=w.civilians.filter(v=>v.battle===d.war.id)
 assert.equal(attackers.length,24)
 const initial=[d.heat,d.stars,d.last,d.total]
 for(let i=0;i<200&&!gate.dead;i++)w.battle(.05)
 assert(gate.dead)
 const destroyed=w.events.find(v=>v.type==='break'&&v.name===gate.name)
 assert(attackers.some(v=>v.uid===destroyed.attacker))
 assert.deepEqual([d.heat,d.stars,d.last,d.total],initial)
 w.hit(attackers[0],1e8)
 assert(attackers[0].dead)
 assert.deepEqual([d.heat,d.stars,d.last,d.total],[...initial.slice(0,3),initial[3]+1])
 // A real civilian is not protected by the exception for incoming troops.
 const resident=w.civilians.find(v=>v.role==='crowd'&&!v.dead)
 w.hit(resident,1e8)
 assert(resident.dead&&d.stars===1&&d.heat>initial[0])
})
test('the player still incurs the normal charges when invading the palace and breaking its gate',()=>{
 const g=start(),w=g.roads,d=w.d
 Object.assign(g.hero,{x:-15,y:29})
 d.red=true;w.startWar()
 const m=w.civilians.find(v=>v.battle===d.war.id)
 w.smash(w.block(-15,26),1e8)
 assert.equal(d.stars,1)
 assert.equal(d.heat,2)
 assert.equal(d.why,'撞破皇城門')
 w.hit(m,1e8)
 assert(m.dead&&d.heat>2)
})

test('native WebKit street blits survive moderate dips and still fall back for sustained heavy load',()=>{
 const source=require('node:fs').readFileSync(require.resolve('../../display.js'),'utf8')
 const {FrameBudget,BattleDisplay}=require('node:vm').runInNewContext(source+'\n;({FrameBudget,BattleDisplay})',{navigator:{maxTouchPoints:5,userAgent:'AppleWebKit'},devicePixelRatio:3})
 const budget=new FrameBudget(true,true),normal=new FrameBudget(true)
 const series=(b,fps,n)=>{
  let changes=0
  for(let i=0;i<n;i++)if(b.sample(1/fps))changes++
  return changes
 }
 const scale=b=>b.scale(393,659,3100000)
 assert.equal(series(normal,24,100),1)
 assert.equal(series(budget,24,100),0)
 assert.equal(scale(budget),1)
 const borderline=new FrameBudget(true,true)
 assert.equal(series(borderline,19,45),0)
 assert.equal(series(borderline,19,30),1)
 assert.equal(series(budget,15,40),1)
 assert.equal(scale(budget),.8)
 assert.equal(series(budget,60,300),0)
 BattleDisplay.fast=true
 assert.equal(scale(new FrameBudget(true,true)),.8)
})
