// Dual-thumb: hold the stick with one finger for 8 s while another finger alternates attack/skills at ~9 taps/s.
const {open,shots}=require('./lib.cjs')
const size=process.argv[2],thr=Number(process.argv[3]||0)
;(async()=>{
 const t=await open({size,throttle:thr})
 const {page,cdp}=t
 await page.evaluate(()=>{G.invul=1e9;window.__c={cast:0,down:0,move:0,stops:0,last:null};const o=castInput;const m=G.manualSkill.bind(G);G.manualSkill=(...a)=>{__c.cast++;return m(...a)}
  document.addEventListener('pointerdown',e=>{if(e.target.closest('.skill'))__c.down++},true)
  setInterval(()=>{const p=[G.hero.x,G.hero.y];if(__c.last){const d=Math.hypot(p[0]-__c.last[0],p[1]-__c.last[1]);__c.move+=d;if(d<.01)__c.stops++}__c.last=p},100)})
 const c=async s=>page.evaluate(s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width}},s)
 const j=await c('#joystick'),hit=await c('#hit'),sk=[await c('#shield'),await c('#light'),await c('#dash')]
 const send=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts})
 const stick=k=>({x:j.x+Math.cos(k)*j.w*.35,y:j.y+Math.sin(k)*j.w*.35,id:1})
 await send('touchStart',[{x:j.x,y:j.y,id:1}])
 const t0=Date.now();let taps=0,k=0
 while(Date.now()-t0<8000){
  k+=.22
  await send('touchMove',[stick(k)])
  const b=taps%5===4?sk[Math.floor(taps/5)%3]:hit
  await send('touchStart',[stick(k),{x:b.x,y:b.y,id:2}])
  await page.waitForTimeout(35)
  await send('touchMove',[stick(k+.05),{x:b.x,y:b.y,id:2}])
  await send('touchEnd',[{x:b.x,y:b.y,id:2}]);taps++
  await page.waitForTimeout(45)
 }
 const mid=await page.evaluate(()=>({joy:[G.joy.x,G.joy.y],joyId,downId,press:G.press,scale:visualViewport.scale,scroll:[scrollX,scrollY]}))
 await send('touchEnd',[stick(k)])
 await page.waitForTimeout(200)
 const end=await page.evaluate(()=>({...__c,last:undefined,joy:[G.joy.x,G.joy.y],joyId,downId,press:G.press,pressed:document.querySelectorAll('.skill.pressed').length}))
 console.log(size,'throttle',thr,'taps',taps,JSON.stringify(mid),'=>',JSON.stringify(end),'errors',t.errors)
 await t.browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
