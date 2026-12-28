'use strict'
// 連續施法專測：左手一直推搖桿，右手快速連按四招、按住普攻時加按技能、冷卻未完就提早按。
// 分清楚「按下有收到」「真的施放」「冷卻中被拒」三件事；被拒時畫面有沒有即時提示亦記錄。
// Chromium 用真正多點觸控注入。用法：node b22-chain-cast.cjs [職業] [處理器減速倍數]
const {open,character}=require('./web.cjs'),{save}=require('../lib.cjs'),job=+(process.argv[2]||0),thr=+(process.argv[3]||0)
;(async()=>{
 const t=await open({size:'i15',throttle:thr,save:character({job,level:60,n:9,grade:4,power:260,k:1500})}),{page,cdp,errors}=t
 await page.evaluate(()=>{if(menu)close();G.auto=0;window.__k={down:{},done:{},toast:0};document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('[data-s]');if(b)__k.down[b.dataset.s]=(__k.down[b.dataset.s]||0)+1},true)
  const q=G.skill.bind(G);G.skill=(i,at,m)=>{const before=G.cds[i],rage=G.rage;const v=q(i,at,m);if(m&&(G.cds[i]>before))__k.done[i]=(__k.done[i]||0)+1;return v}
  window.__dummy=false;setInterval(()=>{G.invul=9;G.hp=G.max;if(__dummy){const m=G.mobs.find(m=>!m.dead&&!m.boss);if(m){m.life=m.max=1e15;m.x=G.hero.x+1.1;m.y=G.hero.y;m.stopped=9;G.target=m}}},16)})
 const at=s=>page.evaluate(s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width}},s)
 const j=await at('#joystick'),B={0:await at('#hit'),1:await at('#shield'),2:await at('#light'),4:await at('#dash')},ult=await page.evaluate(()=>{const b=document.querySelector('[data-s="3"]').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}});B[3]=ult
 let k=0;const stick=()=>({x:j.x+Math.cos(k+=.15)*j.w*.35,y:j.y+Math.sin(k)*j.w*.35,id:1}),send=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts})
 const reset=(c=0)=>page.evaluate(c=>{G.cds=[0,0,0,0,0];G.rage=100;G.stun=0;G.wait=0;__k.down={};__k.done={}},c),read=()=>page.evaluate(()=>({down:{...__k.down},done:{...__k.done},hold:joyId!==null}))
 const press=async(i,hold=40,extra=[])=>{const p={x:B[i].x,y:B[i].y,id:2};await send('touchStart',[stick(),...extra,p]);await page.waitForTimeout(hold);await send('touchEnd',[p])}
 await send('touchStart',[stick()]);const out={職業:['戰士','法師','道士'][job],減速:thr||1}
 // 一　四招連放，三種手速
 out.四招連放=[];for(const gap of [40,90,180]){let sent=0,got=0,cast=0,kept=0;for(let n=0;n<10;n++){await reset();const seq=[1,2,4,3];for(const i of seq){await press(i);sent++;await page.waitForTimeout(gap)}await page.waitForTimeout(150);const r=await read();got+=[1,2,3,4].reduce((a,i)=>a+(r.down[i]||0),0);cast+=[1,2,3,4].reduce((a,i)=>a+Math.min(1,r.done[i]||0),0);kept+=r.hold?1:0}out.四招連放.push({兩招相隔毫秒:gap+40,按下:sent,頁面收到:got,真的施放:cast,搖桿一直按住:kept+'/10'})}
 // 二　按住普攻，同時用另一隻手指按技能；放開技能後普攻要繼續
 // 身邊放一隻不死木樁，否則按住普攻沒有目標；另做一組不加按技能的對照
 {await page.evaluate(()=>{__dummy=true});const res={};for(const extra of [false,true]){let ok=0,cast=0,hits=0;for(let n=0;n<10;n++){await reset();const h={x:B[0].x,y:B[0].y,id:3};await send('touchStart',[stick(),h]);await page.waitForTimeout(150);if(extra)await press(2,40,[h]);await page.waitForTimeout(500);const a0=(await read()).done[0]||0;await page.waitForTimeout(1500);const end=await read();hits+=(end.done[0]||0)-a0;if((end.done[0]||0)>a0)ok++;if(end.done[2])cast++;await send('touchEnd',[h]);await page.waitForTimeout(80)}res[extra?'加按技能':'只按住普攻']={次數:10,技能施放:cast,之後普攻繼續:ok,其後一秒半普攻次數:+(hits/10).toFixed(1)}}out.按住普攻再按技能=res;await page.evaluate(()=>{__dummy=false})}
 // 三　冷卻餘下時間不同，提早按
 out.提早按=[];for(const i of [0,2,1,4])for(const left of [.05,.12,.2,.4]){let cast=0;for(let n=0;n<8;n++){await reset();await page.evaluate(([i,l])=>{G.cds[i]=l},[i,left]);await press(i,30);await page.waitForTimeout(520);const r=await read();if(r.done[i])cast++}out.提早按.push({招式:['普攻','護體','技能',,'瞬步'][i],冷卻餘下秒數:left,最後有施放:cast+'/8'})}
 // 四　冷卻中按下，畫面有沒有「未得」的提示（文字、震動或按鈕樣式變化）
 {await reset();await page.evaluate(()=>{G.cds[2]=3});const snap=()=>page.evaluate(()=>{const b=document.querySelector('#light');return {樣式:b.className,文字:b.innerText.trim(),提示:document.querySelector('#toast')?.innerText||''}});const a=await snap();const p={x:B[2].x,y:B[2].y,id:2};await send('touchStart',[stick(),p]);await page.waitForTimeout(50);const b=await snap();await send('touchEnd',[p]);out.冷卻中按下={按之前:a,按下時:b}}
 await send('touchEnd',[stick()]);out.錯誤=errors;console.log(JSON.stringify(out,null,1));save(`b22-chain-cast-${job}${thr?'-'+thr+'x':''}.json`,out);await t.close();process.exit(0)
})().catch(e=>{console.error(String(e.stack||e).slice(0,700));process.exit(1)})
