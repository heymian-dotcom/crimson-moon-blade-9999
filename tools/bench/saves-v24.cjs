// Evaluate only the pinned game commits. Uses synthetic characters, no browser storage or network.
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict')
const releases=require('../../docs/review-v24/changes.json')
const root=require('node:path').join(__dirname,'../..')
function load(commit){
 const run=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:8e6})
 const present=new Set(run('ls-tree','--name-only',commit).split('\n'))
 const names=['lands','clans','relics','realm','field','challenge','world-kings','guild-rally','field-kings','king-skills','outlands','archive','street']
 const src=names.map(n=>n+'.js').filter(f=>present.has(f)).map(f=>run('show',commit+':'+f)).join('\n')
 const math=Object.create(Math)
 let seed=24177
 math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 return new Function('Math',src+'\nreturn {Adventure,saveBase,HeroArchive}')(math)
}
function check(version,E,current,prior){
 const s=E.saveBase(),g=new E.Adventure(s)
 for(const job of [0,1,2]){
  g.changeJob(job);g.auto=1
  for(let i=0;i<300;i++)g.update(.05)
  for(let slot=0;slot<6;slot++)g.collect({gold:10,jade:1,xp:1,trophy:true,g:{job,set:1,slot,grade:5,power:480+slot,rank:50,mod:slot}})
 }
 s.time=Date.now()
 const raw=JSON.stringify(s)
 current.HeroArchive.validate(raw)
 const hero=new current.Adventure(JSON.parse(raw))
 assert.equal(hero.s.level,s.level);assert.equal(hero.s.k,s.k);assert(hero.s.gold>=s.gold)
 assert(hero.atk+1e-8>=g.atk&&hero.max>=g.max,version+' attack or hp lost')
 const powers=kit=>kit.equipped.map(o=>o?.power)
 assert.deepEqual(powers(hero.s),powers(s))
 for(const job of [0,1])assert.deepEqual(powers(hero.s.loadouts[job]),powers(s.loadouts[job]))
 const back=JSON.stringify(hero.s)
 prior.HeroArchive.validate(back)
 const old=new prior.Adventure(JSON.parse(back))
 assert.deepEqual(powers(old.s),powers(s));assert.equal(old.s.level,s.level)
 old.update(.05);assert(Number.isFinite(old.rating))
 console.log(version,'→ V24 → previous OK')
}
const current=load(releases.at(-1).commit)
let prior=load(releases[0].previous)
for(const r of releases){
 const E=load(r.commit)
 check(r.version,E,current,prior)
 prior=E
}
