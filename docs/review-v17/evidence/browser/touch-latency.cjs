// (1) Finger down on a skill button -> engine runs the skill -> result on screen. One finger, because Event Timing skips a second touch.
//     dual-thumb.cjs covers two fingers.
// (2) Mage fire wall: right thumb drags to a point and releases while the left thumb keeps steering.
// Software rasteriser: compare variants, do not read the numbers as iPhone latency.
const {open}=require('./lib.cjs')
const mode=process.argv[2],variant=process.argv[3]||'base',size=process.argv[4]||'i15'
const rich={v:2,n:0,raid:false,hard:false,level:200,xp:0,gold:5000,jade:50,k:9000,boss:9,seconds:9000,job:0,chosen:true,hasSeenForms:true,equipped:Array.from({length:6},(_,slot)=>({job:0,slot,set:5,grade:5,rank:80,power:900,mod:slot%6})),forge:[60,60,60,60,60,60],pet:8,skin:-1,muted:true,library:{},quests:{},drops:900,first:false,mode:0,cast:0,stats:{},pity:0,legacy:0,seen:{},wear:true,bag:[],returnTo:0,rank:0,practice:[1300,1300,1300,1300,1300],autoSkills:[true,true,true,true,true],growth:{0:{soul:Array(6).fill(12000),highest:8,look:-1}}}
const mid=(a,q=.5)=>Math.round([...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*q))])
;(async()=>{
 const drag=mode==='drag',t=await open({size,save:drag?null:rich,job:drag?1:0}),{page,cdp}=t
 const at=s=>page.evaluate(s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width}},s)
 const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 await page.evaluate(()=>{G.invul=1e9})
 if(mode==='war')await page.evaluate(()=>{G.social.join(0);G.social.fill();G.social.siege(2,false);G.auto=0})
 await page.waitForTimeout(600)
 const j=await at('#joystick'),b=await at('#light'),stick=k=>({x:j.x+Math.cos(k)*j.w*.33,y:j.y+Math.sin(k)*j.w*.33,id:1})
 if(!drag){
  await page.evaluate(v=>{
   if(v==='noblur')Object.defineProperty(CanvasRenderingContext2D.prototype,'shadowBlur',{get(){return 0},set(){}})
   window.__lat=[];window.__paint=[];let cur=null
   document.addEventListener('pointerdown',e=>{if(e.target.closest('[data-s]'))cur=e.timeStamp},true)
   const s=G.skill.bind(G);G.skill=(i,at,m)=>{if(cur!==null&&i===2){__lat.push(performance.now()-cur);cur=null}return s(i,at,m)}
   // Event Timing: duration runs from the touch to the frame that presents its result (8 ms steps).
   new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==='pointerdown'&&e.target?.closest?.('[data-s]'))__paint.push(e.duration)}).observe({type:'event',durationThreshold:16})
  },variant)
  // Same skill spam as draw-cost.cjs, so the siege is at its heaviest.
  if(mode==='war')await page.evaluate(()=>{let c=0;setInterval(()=>{G.rage=100;G.cds.fill(0);G.invul=9;G.hp=G.max;G.manualSkill(c%4===0?3:c%4===1?2:0);c++},260)})
  const N=30
  for(let i=0;i<N;i++){
   await page.evaluate(()=>{G.cds.fill(0);G.stun=0;G.wait=0;G.hp=G.max;G.invul=9})
   await send('touchStart',[{x:b.x,y:b.y,id:2}]);await page.waitForTimeout(40)
   await send('touchEnd',[{x:b.x,y:b.y,id:2}]);await page.waitForTimeout(130+i*37%90)
  }
  await page.waitForTimeout(300)
  const [r,shown]=await page.evaluate(()=>[__lat,__paint])
  console.log(mode,variant,size,'taps',N,'executed',r.length,'| touch->skill ms median',mid(r),'p95',mid(r,.95),'| touch->on screen ms median',mid(shown),'p95',mid(shown,.95),'n',shown.length,'| errors',t.errors.length)
 }else{
  // Compare the point the engine was given with the centre it actually used: same bearing, and as far as terrain and range allow.
  await page.evaluate(()=>{window.__w=[];const c=G.castWall.bind(G);G.castWall=p=>{__w.push({p:p&&{x:p.x,y:p.y},h:{x:G.hero.x,y:G.hero.y}});return c(p)}
   const e=G.emit;G.emit=(k,d)=>{if(k==='firewall')__w.at(-1).c={x:d.x,y:d.y};return e.call(G,k,d)}})
  await send('touchStart',[{x:j.x,y:j.y,id:1}]);await send('touchMove',[stick(0)])
  let held=0;const N=16
  for(let i=0;i<N;i++){
   await page.evaluate(()=>{G.cds.fill(0);G.walls=[];G.stun=0;G.wait=0;G.hp=G.max;G.invul=9})
   const a=i*Math.PI*2/N,q={x:t.width/2+Math.cos(a)*80,y:t.height/2+Math.sin(a)*80}
   await send('touchStart',[stick(i*.4),{x:b.x,y:b.y,id:2}])
   for(let k=1;k<=6;k++){await send('touchMove',[stick(i*.4+k*.05),{x:b.x+(q.x-b.x)*k/6,y:b.y+(q.y-b.y)*k/6,id:2}]);await page.waitForTimeout(16)}
   await send('touchEnd',[{...q,id:2}]);await page.waitForTimeout(60)
   if(await page.evaluate(()=>Math.hypot(G.joy.x,G.joy.y)>.5))held++
  }
  const r=await page.evaluate(()=>__w),deg=(p,h)=>Math.atan2(p.y-h.y,p.x-h.x)*180/Math.PI
  const aimed=r.filter(o=>o.p&&o.c&&Math.hypot(o.c.x-o.h.x,o.c.y-o.h.y)>.2),err=aimed.map(o=>Math.abs((deg(o.c,o.h)-deg(o.p,o.h)+540)%360-180))
  const short=aimed.filter(o=>Math.min(5.6,Math.hypot(o.p.x-o.h.x,o.p.y-o.h.y))-Math.hypot(o.c.x-o.h.x,o.c.y-o.h.y)>.2).length
  console.log('drag',size,'drags',N,'cast',r.length,'with aim',r.filter(o=>o.p).length,'| bearing error max',Math.max(...err).toFixed(1)+' deg','| stopped short by terrain',short,'| stick still held',held,'| errors',t.errors.length)
 }
 await t.browser.close()
})().catch(e=>{console.error(mode,variant,String(e).slice(0,400));process.exit(1)})
