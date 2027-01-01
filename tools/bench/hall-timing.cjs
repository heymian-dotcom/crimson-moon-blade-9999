'use strict'
// Same save and original 7000 ms touch budget as browser-24.3. Keep the
// locator's round trip (including any stability checks) separate from the
// first browser input event, the DOM change and the next animation callback.
const assert=require('node:assert/strict')
const {open}=require('../../docs/review-v24-final/evidence/browser/web.cjs')
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const vm=process.env.WEBKIT?'webkit':'chromium',count=+(process.argv[2]||5)
const seed=790,opts={level:790,n:35,job:0,rank:64,power:810,grade:5,seed}
async function one(index){
 const {s}=hero(load({commit:'9401145',seed}),opts)
 const save=JSON.stringify({...s,gold:40000,jade:400,build:'24.2.2',muted:true,hasSeenForms:true})
 const run=await open({size:'i15',dsf:3,save}),p=run.page
 const transport=[]
 try{
  assert.equal(await p.evaluate(()=>localStorage.getItem(key+'-up-24.2.2')),save)
  const base=await p.evaluate(()=>{
   if(menu)close()
   G.cancel()
   const marks=[]
   const button=e=>e.target.closest?.('[data-op]')?.dataset.op
   document.addEventListener('pointerdown',e=>{
    const op=button(e)
    if(op==='hall'||op==='bladeForge')marks.push({op,down:performance.now(),trusted:e.isTrusted,touch:e.pointerType==='touch'})
   },true)
   document.addEventListener('click',e=>{
    const m=marks.at(-1)
    if(!m||button(e)!==m.op)return
    m.click=performance.now()-m.down
    requestAnimationFrame(()=>{m.next=performance.now()-m.down})
   },true)
   window.addEventListener('click',()=>{
    const m=marks.at(-1)
    if(!m||m.click==null||m.done!=null)return
    m.done=performance.now()-m.down
    m.forge=S.forge[0];m.power=G.rating
    m.shown=!!document.querySelector('#panel [data-op=bladeForge]')&&
     (m.op==='hall'||document.querySelector('.hallNote')?.textContent.includes('武器鍛造'))
   })
   window.timedHall=marks
   return {rating:G.rating,forge:S.forge[0],gold:S.gold,blade:S.equipped[0].uid}
  })
  for(let i=0;i<=4;i++){
   const target=i?p.locator('#panel [data-op="bladeForge"]:visible').first():p.locator('#settings')
   const now=performance.now()
   await target.tap({timeout:7000})
   transport.push(+(performance.now()-now).toFixed(2))
  }
  await p.waitForFunction(()=>timedHall.length===5&&timedHall.every(m=>m.next!=null),null,{timeout:7000})
  const end=await p.evaluate(()=>({marks:timedHall,gold:S.gold,blade:S.equipped[0].uid,errors:Rescue.log}))
  assert.equal(end.blade,base.blade);assert(end.gold<base.gold)
  end.marks.forEach((m,i)=>{
   assert(m.trusted&&m.touch&&m.shown)
   assert.equal(m.forge,base.forge+i)
   if(i)assert(m.power>end.marks[i-1].power)
   else assert.equal(m.power,base.rating)
  })
  for(const e of [end.errors,run.errors,run.missing])assert.deepEqual(e,[])
  console.log(JSON.stringify({vm,seed,index,transport,base,...end}))
 }catch(e){
  console.error(await p.evaluate(()=>window.timedHall).catch(()=>null))
  throw e
 }finally{await run.close()}
}
;(async()=>{for(let i=0;i<count;i++)await one(i)})().catch(e=>{console.error(e);process.exitCode=1})
