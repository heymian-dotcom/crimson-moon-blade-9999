const test=require('node:test'),assert=require('node:assert/strict')
const {Adventure,saveBase,Relics,treasures,affixes}=require('../../docs/review-v17/evidence/engine.cjs')(90)
function hero(){
 const g=new Adventure({...saveBase(),chosen:true,time:1})
 return g
}
test('24 affix ranges, manual-only top tier, one shared roll for mirrors',()=>{
 const g=hero(),s=g.s,item={uid:1}
 s.library[0]={uid:1}
 assert.equal(affixes.length,24);for(const [,a] of affixes)assert.equal(a.length,5)
 for(let i=0;i<500;i++){Relics.roll(s,item,true);assert(item.affix.rank<5);assert.equal(item.affix,s.library[0].affix)}
})
test('manual pity, duplicates, resonance and unbinding',()=>{
 const g=hero(),j=Relics.book(g.s);j.pity=5;Relics.victory(g,1);assert.deepEqual(j.bound,[1])
 Relics.grant(g,1);assert.equal(j.stones,3)
 Relics.grant(g,2);assert(g.resonance)
 Relics.bind(g.s,2);g.rerate();assert(!g.resonance)
 g.auto=1;Relics.victory(g,4);assert(!(4 in j.artifacts))
})
for(let id=1;id<=Relics.limit;id++)test(treasures[id].name+' · activate, awaken, combat and reload',()=>{
 const g=hero(),j=Relics.book(g.s),base=g.atk
 assert(Relics.grant(g,id));j.artifacts[id]=3;g.rerate();assert(g.atk>base)
 const m=g.mobs[0];g.hp=g.max*.7;g.guard=.2
 Relics.cast(g,4);const n=Relics.strike(g,m,13000,true,2)
 assert(Number.isFinite(n)&&n>=13000);assert(Relics.defend(g,m,1000)>=0)
 const h=new Adventure(JSON.parse(JSON.stringify(g.s)));assert(h.attuned.includes(id));assert.equal(h.s.journey.artifacts[id],3)
})
