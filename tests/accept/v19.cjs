const test=require('node:test'),assert=require('node:assert/strict')
const engine=require('../../docs/review-v17/evidence/engine.cjs')
test('v2 envelope survives migration, mirror copies share an id, unknown sets kept',()=>{
 const {Adventure,saveBase}=engine(),s=saveBase(),item={job:0,slot:0,set:0,power:100,grade:2,rank:9,mod:1}
 s.library[0]=item;s.equipped[0]={...item};s.bag.push({...item,set:555})
 new Adventure(s);assert.equal(s.schema,2);assert.equal(s.v,2)
 assert.equal(item.uid,s.equipped[0].uid);assert.notEqual(s.bag[0].uid,item.uid)
 const copy=JSON.parse(JSON.stringify(s));new Adventure(copy);assert.equal(copy.gearSeq,s.gearSeq)
 assert.equal(copy.bag[0].futureSet,555);assert(copy.bag[0].lock)
})
test('typed local commands preserve target and bound diagonal movement',async()=>{
 const {LocalTransport,phase}=await import('../../engine.mjs')
 const driver={manualSkill(...a){this.last=a}},t=new LocalTransport(driver)
 t.send({kind:'move',x:3,y:4});assert.equal(driver.joy.x,.6)
 t.send({kind:'skill',slot:2,at:driver.joy});assert.deepEqual(driver.last,[2,driver.joy])
 assert.equal(phase(.4,[.7,.5,.2]),2)
})
