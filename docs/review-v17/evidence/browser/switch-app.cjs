// App switching: which screens silently forfeit offline idle rewards?
const {open}=require('./lib.cjs')
;(async()=>{
 const t=await open({size:'i15'})
 const {page}=t
 await page.evaluate(()=>{
  let hid=false
  Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true})
  window.__hide=v=>{hid=v;document.dispatchEvent(new Event('visibilitychange'))}
 })
 const trial=async(name,setup)=>{
  await page.evaluate(()=>{if(menu)close();toggleAuto(1)})
  await page.waitForTimeout(250)
  await page.evaluate(setup);await page.waitForTimeout(150)
  const before=await page.evaluate(()=>({menu,auto:G.auto}))
  const r=await page.evaluate(()=>{
   __hide(true)
   const mode=S.away.mode
   S.away.time-=6*3600*1000 // six hours in the pocket
   __hide(false)
   return {mode,menuAfter:menu,offer:menu==='away'}
  })
  console.log(name.padEnd(18),'切走前 auto=',before.auto,'menu=',before.menu||'-','→ 記錄模式',r.mode,'返嚟有冇結算:',r.offer?'有':'冇')
  await page.evaluate(()=>{if(menu==='away')action('skip')})
 }
 await trial('戰場掛機中',()=>{})
 await trial('開住神裝頁',()=>action('gear'))
 await trial('開住圖鑑',()=>action('bestiary'))
 await trial('開住升級頁',()=>action('growth'))
 // The harvest screen itself
 await page.evaluate(()=>{if(menu)close();toggleAuto(1)})
 await page.evaluate(()=>{__hide(true);S.away.time-=65*1000;__hide(false);action('settle')})
 await page.waitForFunction(()=>menu==='reward',null,{timeout:20000})
 const r=await page.evaluate(()=>{const a=G.auto;__hide(true);const mode=S.away.mode;S.away.time-=6*3600*1000;__hide(false);return {a,mode,offer:menu==='away'}})
 console.log('掛機收穫畫面'.padEnd(18),'auto=',r.a,'→ 記錄模式',r.mode,'返嚟有冇結算:',r.offer?'有':'冇')
 console.log('errors',t.errors);await t.browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
