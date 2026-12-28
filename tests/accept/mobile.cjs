const {test}=require('node:test'),assert=require('node:assert/strict')
test('initial transfer and playable controls on four viewports',async t=>{
 const {chromium,webkit}=require('playwright')
 const app=require('child_process').spawn(process.execPath,['docs/review-v17/evidence/browser/server.cjs'],{env:{...process.env,PORT:process.env.WEBKIT?18493:18492}})
 t.after(()=>app.kill())
 await require('events').once(app.stdout,'data')
 const browser=await (process.env.WEBKIT?webkit:chromium).launch(process.env.WEBKIT?{}:{executablePath:process.env.CHROMIUM})
 t.after(()=>browser.close())
 const p=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true})
 const requests=[]
 p.on('response',r=>requests.push(r.body().then(b=>b.length).catch(()=>0)))
 await p.goto('http://127.0.0.1:'+(process.env.WEBKIT?18493:18492)+'/')
 await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&menu==='classes')
 await p.waitForTimeout(600)
 const bytes=(await Promise.all(requests)).reduce((x,y)=>x+y,0)
 assert(bytes>0&&bytes<=3000000,bytes+' byte opening')
 await p.evaluate(()=>{action('enterRole');G.collect({gold:0,xp:0,jade:0,g:{job:0,set:2,grade:5,mod:0,slot:0,power:90,rank:1}});G.invul=100;hud(0)})
 let failures=[]
 for(const [width,height] of [[375,667],[667,375],[393,659],[852,393]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(250)
  const issues=await p.evaluate(()=>{
   const bad=[...Rescue.log],boxes=[]
   for(const e of document.querySelectorAll('#play button,#joystick')){
    if(!e.offsetParent||e.closest('#shade')||getComputedStyle(e).pointerEvents==='none')continue
    const r=e.getBoundingClientRect(),name=e.id||e.dataset.op
    if(r.width<43.99||r.height<43.99||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)bad.push([name,r.width,r.height,r.left,r.top])
    for(const [b,k] of boxes)if(b.left<r.right-.01&&b.right>r.left+.01&&b.top<r.bottom-.01&&b.bottom>r.top+.01)bad.push([name,k])
    boxes.push([r,name])
   }
   return bad
  })
  if(issues.length)failures.push([width,issues])
 }
 console.log('opening bytes',bytes)
 assert.deepEqual(failures,[],JSON.stringify(failures))
})
