'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {open,character}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
async function veteran(t,opts={}){
 const save=character({level:790,n:35,rank:80,power:810,grade:5},s=>{s.hasSeenForms=true;s.noCinema=true})
 const session=await open({save,...opts})
 t.after(async()=>{await session.close();assert.deepEqual(session.errors,[]);assert.deepEqual(session.missing,[])})
 await session.page.evaluate(()=>{if(menu)close();G.cancel()})
 return session.page
}
test('the character and journey show the real Lv.790 target and idle.js crosses it',async t=>{
 const p=await veteran(t)
 for(const op of ['info','journey']){
  const hint=await p.evaluate(k=>{action(k);const text=$('panel').textContent;close();return text},op)
  assert.match(hint,/209 隻本區普通怪升到 Lv.791/)
 }
 const result=await p.evaluate(()=>new Promise((resolve,reject)=>{
  const w=new Worker('idle.js?v='+appBuild)
  w.onerror=e=>{w.terminate();reject(Error(e.message))}
  w.onmessage=({data:{state,done}})=>{
   if(done){w.terminate();resolve({level:state.level,xp:state.xp,k:state.k-S.k})}
  }
  w.postMessage({state:JSON.parse(JSON.stringify(S)),seconds:480,mode:2})
 }))
 assert.ok(result.level>790&&result.xp>=0&&result.k>150,JSON.stringify(result))
})
