const test=require('node:test'),assert=require('node:assert/strict')
const {chromium,webkit}=require('playwright')
test('two mobile browsers can enter, chat, move and use guest controls', {timeout:60000}, async t=>{
 const {host}=await import('../../server/start.mjs')
 const game=host({code:'test-local'}),url=await game.ready
 // Close the two auto-reconnecting clients before waiting for HTTP
 // shutdown. Always stop the host, even if launch or browser cleanup fails.
 let browser
 t.after(async()=>{
  try{await browser?.close()}finally{await game.stop()}
 })
 browser=await (process.env.WEBKIT?webkit:chromium).launch(process.env.WEBKIT?{}:{executablePath:process.env.CHROMIUM})
 const errors=[]
 const [p,q]=await Promise.all(['霜華','炎雀'].map(async(name,i)=>{
  const page=await browser.newPage({viewport:i?{width:667,height:375}:{width:375,height:667},hasTouch:true,isMobile:true})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  await page.fill('#code','test-local');await page.fill('#name',name)
  await page.tap('[data-job="'+i+'"]');await page.tap('#join')
  await page.waitForSelector('#stage:visible')
  return page
 }))
 await p.waitForFunction(()=>document.querySelector('#area').textContent.includes('2 人'))
 await p.tap('#talk');await p.fill('#body input','去打王');await p.tap('#body button')
 await q.waitForFunction(()=>document.querySelector('#feed').textContent.includes('去打王'))
 const r=await p.locator('#pad').boundingBox()
 await p.mouse.move(r.x+r.width*.85,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(460)
 await p.mouse.up();await p.tap('#skill');await p.tap('#guard')
 assert([...game.world.users.values()].some(v=>v.x>5))
 if(process.env.WORLD_SHOTS)for(const [i,page] of [p,q].entries())await page.screenshot({path:process.env.WORLD_SHOTS+i+'.png'})
 await p.tap('#panel');await p.getByText('公告與郵件').tap();await p.fill('#body input','MOON24-0-2');await p.getByText('傳承一次').tap()
 await p.waitForFunction(()=>document.querySelector('#note').textContent.includes('元老'))
 await p.tap('#panel');await p.getByText('傳送',{exact:true}).tap();await p.getByText('冰河谷',{exact:true}).tap()
 await p.waitForFunction(()=>document.querySelector('#area').textContent.includes('冰河谷'))
 assert.deepEqual(errors,[])
})
