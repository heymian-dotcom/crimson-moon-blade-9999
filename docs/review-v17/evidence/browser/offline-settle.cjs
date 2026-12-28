const {open}=require('./lib.cjs')
;(async()=>{
 const t=await open({size:'i15'}),{page}=t
 await page.evaluate(()=>{toggleAuto(1)});await page.waitForTimeout(800)
 const r=await page.evaluate(async()=>{
  let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true})
  hid=true;document.dispatchEvent(new Event('visibilitychange'));S.away.time-=8*3600*1000
  hid=false;document.dispatchEvent(new Event('visibilitychange'))
  const s=performance.now();action('settle')
  await new Promise(r=>{const iv=setInterval(()=>{if(menu==='reward'){clearInterval(iv);r()}},50)})
  return {ms:Math.round(performance.now()-s),text:document.getElementById('panel').innerText.replace(/\n+/g,' | ').slice(0,260)}
 })
 console.log('八小時離線結算',JSON.stringify(r),'errors',t.errors.length);await t.browser.close()
})().catch(e=>{console.error('settle',e);process.exit(1)})
