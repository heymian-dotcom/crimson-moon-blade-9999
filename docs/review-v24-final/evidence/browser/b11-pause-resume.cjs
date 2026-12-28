'use strict'
// 命中停頓（任何一秒 ≤140 ms）、切走及返回、切換地圖及職業。WEBKIT=1 用 WebKit。
const {open,character}=require('./web.cjs'),{save}=require('../lib.cjs')
;(async()=>{
 const t=await open({size:'i15',save:character({level:80,n:0,grade:5,power:500,rank:40,k:9000})}),{page}=t,out={引擎:process.env.WEBKIT?'WebKit':'Chromium'}
 await page.evaluate(()=>{if(menu)close();G.invul=1e9;window.__f=[];const f=G.freeze.bind(G);G.freeze=(...a)=>{const r=f(...a);if(r)__f.push([performance.now(),r]);return r};for(let i=0;i<8;i++){const m=G.spawn(G.land.closest({x:G.hero.x+1+i%3,y:G.hero.y+i%2}),1);m.life=m.max=1e10}window.__go=setInterval(()=>{G.auto=0;G.press=true;G.manualUntil=G.clock+3;for(const i of [3,2,0])if(!G.cds[i]&&(i!==3||G.rage>=100))G.manualSkill(i)},60)})
 await page.waitForTimeout(16000)
 const f=await page.evaluate(()=>{clearInterval(__go);G.press=false;return __f});let worst=0;for(let i=0;i<f.length;i++){let s=0;for(let j=i;j<f.length&&f[j][0]-f[i][0]<1000;j++)s+=f[j][1];worst=Math.max(worst,s)}
 out.停頓次數=f.length;out.任何一秒停頓最多毫秒=Math.round(worst*1000);out.平均每秒停頓毫秒=Math.round(f.reduce((s,x)=>s+x[1],0)/16*1000)
 // 切走 3 秒再返回
 out.切走返回=await page.evaluate(async()=>{let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true});toggleAuto(1);await new Promise(r=>setTimeout(r,400));G.press=true;const a={auto:G.auto,s:S.seconds};hid=true;document.dispatchEvent(new Event('visibilitychange'));const at=S.seconds;await new Promise(r=>setTimeout(r,3000));const during=S.seconds-at;hid=false;document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,500));return {離開期間遊戲秒數:+during.toFixed(2),返回後半秒遊戲秒數:+(S.seconds-at-during).toFixed(2),返回後掛機模式保留:G.auto===a.auto,選單:menu||'無',已存檔:!!localStorage.getItem('crimson-six-v2')}})
 // 三職業 × 六境，再來回副本
 out.切換=await page.evaluate(async()=>{if(menu)close();const bad=[],raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));let n=0;for(const j of [1,2,0])for(const r of [0,1,2,3,4,5]){choosing=j;chooseRole();S.quests['f'+r*6]??=newQuest();for(let i=0;i<=r*6;i++)S.quests['f'+i]={...newQuest(),wins:1,done:true,step:6,count:1};if(!G.enter(r*6))bad.push('入不到 '+r);if(menu)close();await preload();await raf();n++;const cv=document.querySelector('canvas'),d=cv.getContext('2d').getImageData(cv.width>>1,cv.height>>1,1,1).data;if(d[3]===0)bad.push('畫面空白 '+j+'/'+r);if(G.s.job!==j)bad.push('職業不符');for(const b of document.querySelectorAll('#controls button[data-s]')){const want=G.job.skills[+b.dataset.s],got=b.lastElementChild.textContent.trim();if(got!==want)bad.push('技能掣未更新 '+j+' '+got+'≠'+want)}}return {組合:n,問題:[...new Set(bad)]}})
 out.頁面錯誤=t.errors;console.log(JSON.stringify(out,null,1));save('b11-pause-resume-'+out.引擎.toLowerCase()+'.json',out);process.exit(0)
})().catch(e=>{console.error(String(e.stack||e).slice(0,500));process.exit(1)})
