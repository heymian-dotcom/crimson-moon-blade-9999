const test=require('node:test'),assert=require('node:assert/strict')
const engine=require('../../docs/review-v17/evidence/engine.cjs')
test('chapter caps bank experience, breaking the gate pays once',()=>{
 const {Adventure,saveBase}=engine()
 const g=new Adventure(saveBase());g.changeJob(0)
 g.s.level=40;g.s.xp=10000;g.gainLevels();assert.equal(g.s.level,40)
 g.breakthrough(0);assert(g.s.level>40);assert(g.s.level<=65)
 g.breakthrough(1);assert.equal(g.levelCap,65);g.s.journey.executed=true;g.breakthrough();assert.equal(g.levelCap,90)
})
test('idle drops exclude supreme, veteran gift cannot be claimed twice',()=>{
 const {Adventure,saveBase}=engine()
 const s={...saveBase(),level:325,time:1,chosen:true,jobKills:10}
 let g=new Adventure(s);assert.equal(s.journey.dust,500);s.journey.dust=9
 g=new Adventure(s);assert.equal(s.journey.dust,9);assert.equal(s.level,325)
 g.auto=1
 for(let i=0;i<5000;i++){g.drop(g.hero,i%3);assert((g.pickups.pop().g?.grade||0)<5)}
})
