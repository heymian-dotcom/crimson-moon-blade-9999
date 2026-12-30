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
test('touching 開紅 starts the safe hunt, changing target, calling support and retreating all work',async t=>{
 const p=await veteran(t)
 const tap=key=>p.locator('[data-op="'+key+'"]:visible').first().tap({timeout:4500})
 await p.locator('#redDoor').tap()
 const intro=p.locator('[data-op="redHunt"]')
 await intro.waitFor({state:'visible',timeout:2500})
 assert.match(await p.locator('#panel').innerText(),/唔跌裝/)
 await intro.tap()
 await p.waitForFunction(()=>!!G.social.squad?.tell,null,{timeout:12000})
 assert.equal(await p.evaluate(()=>G.social.street.enemies.length),8)
 await tap('redNext')
 assert.ok(await p.evaluate(()=>!!G.target?.hunter))
 await tap('redCall')
 assert.ok(await p.evaluate(()=>G.social.street.battle.called))
 await tap('redReport')
 assert.match(await p.locator('#panel').innerText(),/八將/)
 assert.ok(await p.evaluate(()=>!JSON.parse(snapshot()).away.mode))
 await p.locator('#panel [data-op="redOff"]').tap()
 await p.waitForFunction(()=>!G.social.street.battle,null,{timeout:15000})
 assert.deepEqual(await p.evaluate(()=>[G.social.street.red,G.mobs.some(m=>m.hunter),S.company.loot.length,Rescue.log.length]),[false,false,0,0])
})
test('the two siege sizes, charge, orders and return to the field work via touch controls',async t=>{
 const p=await veteran(t)
 const tap=key=>p.locator('[data-op="'+key+'"]:visible').last().tap({timeout:6000})
 await p.evaluate(()=>{G.social.join(0);G.social.fill();action('guild')})
 await tap('siege')
 assert.match(await p.locator('#panel').innerText(),/20 對 24/)
 await tap('mass:0')
 assert.match(await p.locator('#panel').innerText(),/我方 10 人對敵方 11 人/)
 await tap('mass:1');await tap('beginSiege')
 await p.waitForFunction(()=>G.social.war?.large)
 assert.deepEqual(await p.evaluate(()=>[G.social.list.length,G.social.squad.members.length,JSON.parse(snapshot()).company.roster.length]),[43,4,24])
 await tap('guild')
 assert.match(await p.locator('#panel').innerText(),/先鋒/)
 await tap('order:2');assert.equal(await p.evaluate(()=>G.social.war.command),2)
 await tap('guild');await tap('fireNow')
 assert.equal(await p.evaluate(()=>G.social.war.fired),1)
 await tap('guild');await tap('retreat');await tap('quitWar')
 await p.waitForFunction(()=>!G.social.war)
 assert.deepEqual(await p.evaluate(()=>[S.n,S.company.loot.length,G.social.list.length,Rescue.log.length]),[35,0,24,0])
})
