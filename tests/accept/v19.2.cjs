const test=require('node:test'),assert=require('node:assert/strict')
test('shadow exports only a bounded combat summary and rejects other origins',async()=>{
 const {profile,default:handler}=await import('../../netlify/functions/shadow.mjs')
 const good={name:'旅人1',job:1,look:4,tier:6,gear:Array(6).fill(3),practice:Array(5).fill(22),style:Array(12).fill(7)}
 assert.deepEqual(profile({...good,unrelated:123}),good)
 for(const field of [{name:'客服'},{job:3},{style:[-1]},{gear:Array(6).fill(1e20)}])assert(!profile({...good,...field}))
 assert.equal((await handler(new Request('https://test.invalid'))).status,403)
})
