const test=require('node:test'),assert=require('node:assert/strict')
const {Adventure,saveBase,Realm,legendNames}=require('../../docs/review-v17/evidence/engine.cjs')(65)
const hero=()=>new Adventure({...saveBase(),chosen:true,time:1,k:12})
test('one day catch-up on one map does not mutate neighbours',()=>{
 const s=saveBase(),r=Realm.state(s,0,0),other=Realm.state(s,1,0)
 r.heat=70;r.flags[0]=83;Realm.state(s,0,86400000)
 assert.deepEqual([r.mist,r.heat,r.flags[0],other.mist],[100,0,59,12])
 assert.equal(Realm.state(s,0,86400000).flags[0],59)
})
for(let id=0;id<Realm.limit;id++)test('outdoor legend '+legendNames[id]+' telegraphs and requires manual play',()=>{
 const g=hero();g.realm=Realm.state(g.s);const m=Realm.summon(g,{...g.hero},id)
 const health=m.life;g.auto=1;g.hit(m,99999999,true);assert.equal(m.life,health)
 g.auto=0;g.manualUntil=10;Realm.tick(g,m,4)
 assert(g.zones.length||g.mobs.some(e=>e.summon&&e!==m))
 assert(g.zones.every(z=>z.left>0))
 g.hit(m,health*10,true);if(!m.dead)g.hit(m,health*10,true)
 assert(m.dead);assert.equal(g.s.journey.kings[id],1)
})
test('failed extraction loses only unbanked loot; banking is idempotent',()=>{
 const g=hero(),j=g.s.journey
 assert(Realm.delve(g));j.depth.loot=[2,3]
 const before=JSON.stringify(g.s.equipped)
 Realm.extract(g,true);assert.equal(JSON.stringify(g.s.equipped),before);assert(!j.artifacts)
 j.depth={loot:[1]};assert(Realm.extract(g));assert(!Realm.extract(g));assert.equal(j.artifacts[1],0)
})
for(const fort of [1,2])test('built fort '+fort+' has a walkable route to the throne after breach',()=>{
 const g=hero(),f=g.social;g.s.level=40;g.s.journey.chapter=1;f.join(0);f.data.fort=fort;assert(f.siege())
 const w=f.war;f.takeDown(w.gate,true)
 assert(g.land.path(g.hero,w.throne).length>0)
})
