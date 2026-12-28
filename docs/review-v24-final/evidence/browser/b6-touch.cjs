'use strict'
// 雙手操作：左手一直推住搖桿轉圈，右手每秒約 10 下輪流撳普攻、護體、技能、瞬步，歷時 8 秒；再測按住普攻時手指有輕微滑動會否變成蓄力。
// Chromium 用真正的多點觸控注入（CDP）；WebKit 沒有多點注入介面，只能派發兩個編號不同的指標事件，測到的是程式邏輯，不是 Safari 的手勢引擎。
// 另測真正想蓄力：手指拖離按鈕邊緣 50 像素應該每次都蓄力；拖出後再拖回應該取消。
// 用法：[WEBKIT=1] node b6-touch.cjs <se|i15|max|i15_land> <處理器減速倍數> [職業] [滑動次數]
const {open,character}=require('./web.cjs'),{save}=require('../lib.cjs'),size=process.argv[2]||'i15',thr=+(process.argv[3]||0),job=+(process.argv[4]||0),N=+(process.argv[5]||6),wk=!!process.env.WEBKIT
;(async()=>{
 const t=await open({size,throttle:thr,save:character({job,level:40,n:8,grade:4,power:200,k:1500,journey:true})}),{page,cdp}=t
 await page.evaluate(()=>{if(menu)close();G.auto=0;window.__c={down:{},run:{},move:0,stops:0,samples:0,zoom:1,scroll:0,charge:0,lat:[]};let cur=null
  document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('[data-s]');if(b){__c.down[b.dataset.s]=(__c.down[b.dataset.s]||0)+1;cur=[b.dataset.s,performance.now()]}},true)
  const cast=window.castInput;window.castInput=function(i,a){__c.run[i]=(__c.run[i]||0)+1;if(cur&&+cur[0]===i)__c.lat.push(performance.now()-cur[1]);return cast(i,a)}
  const ch=G.charge.bind(G);G.charge=(...a)=>{__c.charge++;return ch(...a)}
  let last=null;setInterval(()=>{G.invul=9;G.hp=G.max;const p=[G.hero.x,G.hero.y],v=visualViewport;if(last&&joyId!==null){__c.samples++;const d=Math.hypot(p[0]-last[0],p[1]-last[1]);__c.move+=d;if(d<.005)__c.stops++}last=p;__c.zoom=Math.max(__c.zoom,v.scale);__c.scroll=Math.max(__c.scroll,Math.abs(scrollX)+Math.abs(scrollY)+Math.abs(v.offsetTop))},100)})
 const at=s=>page.evaluate(s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width}},s)
 const j=await at('#joystick'),btn=[await at('#hit'),await at('#shield'),await at('#light'),await at('#dash')],stick=k=>({x:j.x+Math.cos(k)*j.w*.35,y:j.y+Math.sin(k)*j.w*.35,id:1})
 const send=wk?async(type,pts,meta)=>page.evaluate(([type,pts,meta])=>{const fire=(name,p,el)=>el.dispatchEvent(new PointerEvent(name,{pointerId:p.id,pointerType:'touch',isPrimary:p.id===1,clientX:p.x,clientY:p.y,button:name==='pointermove'?-1:0,buttons:name==='pointerup'?0:1,bubbles:true,cancelable:true}))
   for(const p of pts){const el=p.id===1?document.querySelector('#joystick'):document.elementFromPoint(p.x,p.y)||document.body;if(type==='touchStart'&&p.id===meta)fire('pointerdown',p,el);if(type==='touchMove')fire('pointermove',p,el);if(type==='touchEnd'&&p.id===meta)fire('pointerup',p,el)}},[type,pts,meta]):(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts})
 await send('touchStart',[{x:j.x,y:j.y,id:1}],1);const t0=Date.now();let taps=0,k=0;const sent=[0,0,0,0]
 while(Date.now()-t0<8000){k+=.22;await send('touchMove',[stick(k)]);const i=[0,2,0,4,0,1][taps%6],b=btn[{0:0,1:1,2:2,4:3}[i]];sent[{0:0,1:1,2:2,4:3}[i]]++
  await send('touchStart',[stick(k),{x:b.x,y:b.y,id:2}],2);await page.waitForTimeout(32);await send('touchMove',[stick(k+.05),{x:b.x+2,y:b.y+1,id:2}])
  if(wk)await send('touchEnd',[{x:b.x,y:b.y,id:2}],2);else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{x:b.x+2,y:b.y+1,id:2}]});taps++;await page.waitForTimeout(36)}
 const mid=await page.evaluate(()=>({搖桿仍按住:joyId!==null&&Math.hypot(G.joy.x,G.joy.y)>.5,普攻卡住:downId!==null}))
 // 按住普攻、手指慢慢向下滑 22 像素再放手（常見手汗滑動），重覆 6 次
 const c0=await page.evaluate(()=>__c.charge);const h=btn[0]
 for(let n=0;n<N;n++){await send('touchStart',[stick(k),{x:h.x,y:h.y,id:3}],3);for(let q=1;q<=5;q++){await send('touchMove',[stick(k),{x:h.x+q,y:h.y+q*4.4,id:3}]);await page.waitForTimeout(24)}if(wk)await send('touchEnd',[{x:h.x+5,y:h.y+22,id:3}],3);else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{x:h.x+5,y:h.y+22,id:3}]});await page.waitForTimeout(60)}
 const slip=await page.evaluate(c=>__c.charge-c,c0)
 // 拖離按鈕邊緣 50 像素（向上），企定 0.3 秒放手；第二組拖出後拖回按鈕中心才放手
 const pull=async back=>{const before=await page.evaluate(()=>__c.charge),far=h.w/2+50;for(let n=0;n<N;n++){await send('touchStart',[stick(k),{x:h.x,y:h.y,id:4}],4);const path=[.25,.5,.75,1,...(back?[.5,0]:[])];let p;for(const q of path){p={x:h.x-far*q*.35,y:h.y-far*q*.94,id:4};await send('touchMove',[stick(k),p]);await page.waitForTimeout(24)}await page.waitForTimeout(300);if(wk)await send('touchEnd',[p],4);else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[p]});await page.waitForTimeout(80)}return page.evaluate(c=>__c.charge-c,before)}
 const out=await pull(false),undo=await pull(true)
 await send('touchEnd',[stick(k)],1);await page.waitForTimeout(250)
 const r=await page.evaluate(()=>{const a=__c.lat.sort((x,y)=>x-y),q=p=>+(a[Math.floor(a.length*p)]||0).toFixed(1);return {按下事件:__c.down,執行:__c.run,走動格數:+__c.move.toFixed(1),推住但無移動樣本:__c.stops+'/'+__c.samples,最大縮放:__c.zoom,最大捲動:__c.scroll,'觸控到技能 p50':q(.5),'觸控到技能 p95':q(.95),放手後搖桿歸零:joyId===null&&G.joy.x===0&&G.joy.y===0,放手後普攻卡住:downId!==null||G.press,仍亮起按鈕:document.querySelectorAll('.skill.pressed').length}})
 const o={引擎:wk?'WebKit（指標事件）':'Chromium（多點觸控注入）',視窗:size,減速:thr||1,職業:job,右手點擊:taps,應收:sent,...mid,...r,輕滑變蓄力次數:slip+'/'+N,拖出五十像素變蓄力:out+'/'+N,拖出再拖回仍蓄力:undo+'/'+N,錯誤:t.errors};console.log(JSON.stringify(o));save(`b6-touch-${process.env.TAG?process.env.TAG+'-':''}${wk?'webkit':'chromium'}-${size}-${thr||1}x-${job}.json`,o);process.exit(0)
})().catch(e=>{console.error(String(e.stack||e).slice(0,500));process.exit(1)})
