'use strict'
// 今日一刀：真觸控操作三次，核對同日同一盤面、三次上限、重新載入不會多得次數、翌日重設、逾時不扣次數、碎片及最佳紀錄。
// 用法：[WEBKIT=1] node b21-daily-blade.cjs
const {open,character,SHOTS}=require('./web.cjs'),{save}=require('../lib.cjs'),wk=!!process.env.WEBKIT
;(async()=>{
 const t=await open({size:'i15',dsf:2,save:character({job:0,level:40,n:8,grade:4,power:200})}),{page,cdp,errors}=t,r={引擎:wk?'WebKit':'Chromium'}
 const touch=wk?(type,p)=>page.evaluate(([type,p])=>{const b=document.querySelector('#bladeBoard');b.setPointerCapture=()=>{};b.dispatchEvent(new PointerEvent({touchStart:'pointerdown',touchMove:'pointermove',touchEnd:'pointerup'}[type],{pointerId:7,pointerType:'touch',isPrimary:true,clientX:p.x,clientY:p.y,button:0,buttons:type==='touchEnd'?0:1,bubbles:true}))},[type,p]):(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:p.x,y:p.y,id:1}]})
 // 盤面：讀回畫布的障礙及妖怪像素作指紋（未蓄力時）
 const enter=async()=>{await page.evaluate(()=>{if(menu)close();action('journey');action('blade')});await page.waitForTimeout(250)}
 const board=()=>page.evaluate(()=>{const b=document.querySelector('#bladeBoard'),d=b.getContext('2d').getImageData(0,0,640,470).data;let h=7,red=0,wall=0;for(let i=0;i<d.length;i+=16){h=(h*31+d[i]*3+d[i+1]*5+d[i+2]*7)>>>0;if(d[i]>220&&d[i+1]<130&&d[i+2]<90)red++;if(d[i]===121&&d[i+1]===100)wall++}return {h,red,wall}})
 const rect=()=>page.evaluate(()=>{const q=document.querySelector('#bladeBoard').getBoundingClientRect();return {x:q.x,y:q.y,w:q.width,h:q.height}})
 const state=()=>page.evaluate(()=>({次數:S.journey.blade?.tries??0,最佳:S.journey.blade?.best??null,碎片:S.journey.shards||0,戰績:S.journey.blade?.result||'',金幣:S.gold,文字:document.querySelector('#bladeTime')?.innerText||document.querySelector('#panel')?.innerText.slice(0,120)}))
 await enter();const first=await board();r.盤面=first;const box=await rect();r.盤面闊度像素=Math.round(box.w)
 // 短按移動
 await touch('touchStart',{x:box.x+box.w*.5+40,y:box.y+box.h*.5+30});await page.waitForTimeout(60);await touch('touchEnd',{x:box.x+box.w*.5+40,y:box.y+box.h*.5+30});await page.waitForTimeout(80);r.短按移動不扣次數=(await state()).次數===0
 r.三刀=[]
 for(const [n,deg] of [35,150,-80].entries()){if(n)await enter();const q=await rect(),c={x:q.x+q.w/2,y:q.y+q.h/2},a=deg*Math.PI/180
  await touch('touchStart',c);for(let k=1;k<=10;k++){await touch('touchMove',{x:c.x+Math.cos(a)*q.w*.4*k/10,y:c.y+Math.sin(a)*q.h*.4*k/10});await page.waitForTimeout(95)}
  if(!n)await page.screenshot({path:SHOTS+`/daily-blade-${wk?'webkit':'chromium'}-1-aim.jpg`,quality:84,type:'jpeg'})
  await touch('touchEnd',{x:c.x+Math.cos(a)*q.w*.4,y:c.y+Math.sin(a)*q.h*.4});await page.waitForTimeout(150);r.三刀.push(await state());if(!n)await page.screenshot({path:SHOTS+`/daily-blade-${wk?'webkit':'chromium'}-2-result.jpg`,quality:84,type:'jpeg'})}
 await enter();r.第四次還可以出刀=await page.evaluate(()=>!!document.querySelector('#bladeBoard'));r.第四次畫面=(await state()).文字
 await page.evaluate(()=>save(true));await page.reload({waitUntil:'load'});await page.waitForFunction(()=>{try{return ready===true}catch{return false}},null,{timeout:30000});await enter();r.重新載入後還可以出刀=await page.evaluate(()=>!!document.querySelector('#bladeBoard'))
 // 翌日：把頁面的時鐘撥快一日，再撥回今日
 const shift=ms=>page.evaluate(ms=>{window.__now??=Date.now;const real=window.__now;Date.now=()=>real.call(Date)+ms},ms)
 await shift(86400000);await enter();r.翌日次數重設=(await state()).次數===0;const second=await board();r.翌日盤面不同=second.h!==first.h
 // 逾時：等二十秒，不出刀
 await page.waitForFunction(()=>!document.querySelector('#bladeBoard'),null,{timeout:26000});r.逾時不扣次數=(await state()).次數===0
 const shards=(await state()).碎片;r.碎片累積=shards;r.碎片用途=await page.evaluate(()=>[...document.scripts].length&&'見源碼搜尋');delete r.碎片用途
 // 調時鐘可否重覆玩：撥前一日已證明可以；這是單機遊戲，只影響自己
 await shift(0);await enter();r.撥回今日之後再得三次=await page.evaluate(()=>!!document.querySelector('#bladeBoard'))
 // 另一部裝置同一日盤面相同
 const u=await open({size:'se',save:character({job:2,level:20,n:2,grade:3,power:80})});await u.page.evaluate(()=>{if(menu)close();action('journey');action('blade')});await u.page.waitForTimeout(250);r.另一部裝置同日盤面相同=await u.page.evaluate(()=>{const b=document.querySelector('#bladeBoard'),d=b.getContext('2d').getImageData(0,0,640,470).data;let h=7;for(let i=0;i<d.length;i+=16)h=(h*31+d[i]*3+d[i+1]*5+d[i+2]*7)>>>0;return h})===first.h;await u.close()
 r.錯誤=errors;console.log(JSON.stringify(r,null,1));save(`b21-daily-blade-${wk?'webkit':'chromium'}.json`,r);await t.close();process.exit(0)
})().catch(e=>{console.error(String(e.stack||e).slice(0,700));process.exit(1)})
