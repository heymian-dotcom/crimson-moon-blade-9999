'use strict'
// Engine continuation from the persisted empty city, after a real campaign.
// Walk east, hold attack and release it. On map 18, the mage also uses
// normal guard and ultimate inputs against elites. No monster, timer,
// weapon, title or health is set here.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {load}=require('../../docs/review-v24-final/evidence/lib.cjs')
const seed=790,now=1798430400000,E=load({seed,now})
const g=new E.Adventure(E.HeroArchive.validate(fs.readFileSync(process.argv[2],'utf8'))),r=g.roads,h=g.hero,d=r.d
const record=()=>({x:h.x,y:h.y,level:g.s.level,job:g.s.job,area:g.s.n,clock:g.clock,city:d.city.cleared,role:d.crowned,
 alive:r.living.length,army:r.army.length,kills:g.s.k,total:d.total,chain:d.chain,best:d.best,title:!!d.invincible})
const before=record(),unrest=JSON.stringify(r.roll)
assert(before.city&&before.role&&before.alive===0&&before.army===0&&before.x<0&&!before.title&&!before.chain&&!d.red)
const milestones=[],emit=g.emit.bind(g),keys=[]
let waves=0
r.observe=e=>{if(e.type==='streak')milestones.push({...e,...record()})}
g.emit=(name,data)=>{if(name==='fieldWave')waves++;emit(name,data)}
g.tap({x:5,y:41})
for(let i=0;i<1600&&h.x<4.6;i++)g.update(.05)
assert(h.x>=4.6)
const arrival=record()
g.cancel();g.press=true
let breaks=0,peak=0,previous=0,at=g.clock,longest=0
for(let n=0;n<480000&&!d.invincible;n++){
 if(before.job===1){
  if(g.hp<g.max*.94&&!g.cds[1]){keys.push([n,'q']);g.manualSkill(1)}
  if(g.aim()?.elite&&g.rage>=100&&!g.cds[3]){keys.push([n,'r']);g.manualSkill(3)}
 }
 g.update(.05)
 if(d.chain!==previous){
  if(previous>d.chain)breaks++
  else longest=Math.max(longest,g.clock-at)
  previous=d.chain;at=g.clock;peak=Math.max(peak,d.chain)
 }
 if(n%20===0)assert(g.hero===h&&g.roads===r&&g.press&&!g.auto&&!d.red&&!d.stars&&!g.stun&&!r.army.length&&!r.living.length&&h.x>=0,JSON.stringify({...record(),hp:g.hp,held:g.press,stars:d.stars,stun:g.stun}))
}
const final=record()
if(process.env.TITLE_SAVE)fs.writeFileSync(process.env.TITLE_SAVE+'.inputs.json',JSON.stringify({
 seed,step:.05,walk:[5,41],hold:arrival.clock,release:final.clock,keys
}))
console.log(JSON.stringify({seed,before,arrival,milestones,final,waves,peak,breaks,longest,skills:keys.length}))
assert(final.chain>=10000&&final.title&&final.kills-before.kills>=10000&&waves>0)
assert.deepEqual(milestones.slice(-7).map(e=>e.count),[50,100,300,500,1000,3000,10000])
assert.equal(d.total,before.total)
assert.equal(JSON.stringify(r.roll),unrest)
g.press=false;g.cancel()
for(let n=0;n<381;n++)g.update(.05)
assert.equal(d.chain,0)
const raw=JSON.stringify(g.checkpoint())
const next=new E.Adventure(E.HeroArchive.validate(raw)),v=next.roads.d
assert.equal(v.best,final.best)
assert(v.invincible&&v.city.cleared&&!next.roads.living.length&&!next.roads.army.length&&!v.chain)
console.log(JSON.stringify({validated:true,bytes:Buffer.byteLength(raw),best:v.best,title:v.invincible}))
if(process.env.TITLE_SAVE)fs.writeFileSync(process.env.TITLE_SAVE,raw)
