'use strict'
// 操作反應：由手指碰到螢幕計起，多久出招、多久扣血、多久開始走動。三個版本用同一套觸控注入，可以直接比較。
// 出招：cds 由 0 變正數一刻；扣血：木樁第一次受傷；走動：畫面鏡頭第一次移動（已包括插值延遲）。
// 只限 Chromium（多點觸控注入）。桌面模擬，不代表真機螢幕及系統延遲。
// 用法：[TAG=v180] node b18-response.cjs [版本目錄] [職業] [次數]
const {open,character}=require('./web.cjs'),{save}=require('../lib.cjs'),root=process.argv[2]||undefined,job=+(process.argv[3]||0),N=+(process.argv[4]||30)
const stat=a=>{a=a.filter(v=>v!=null).sort((x,y)=>x-y);return a.length?{中位:+a[a.length>>1].toFixed(1),九成五:+a[Math.min(a.length-1,Math.floor(a.length*.95))].toFixed(1),次數:a.length}:{次數:0}}
;(async()=>{
 const t=await open({root,size:'i15',save:character({job,level:40,n:3,grade:4,power:200})}),{page,cdp}=t
 await page.evaluate(()=>{if(menu)close();G.auto=0;G.invul=1e9;G.monster=()=>{};G.mobs=[];const m=G.spawn({x:G.hero.x+1,y:G.hero.y},1);m.life=m.max=1e15;m.alert=9;window.__m=m;G.target=m
  window.__t={down:0,cast:null,hurt:null,move:null,px:0};document.addEventListener('pointerdown',()=>{__t.down=performance.now();__t.cast=__t.hurt=__t.move=null;__t.px=P.x},true)
  const s=G.skill.bind(G);G.skill=(i,...a)=>{const b=G.cds[i];const r=s(i,...a);if(!(b>0)&&G.cds[i]>0)__t.cast??=performance.now()-__t.down;return r}
  const h=G.hit.bind(G);G.hit=(v,...a)=>{if(v===__m)__t.hurt??=performance.now()-__t.down;const r=h(v,...a);__m.life=1e15;return r}
  const d=P.draw.bind(P);P.draw=(...a)=>{const r=d(...a);if(Math.abs(P.x-__t.px)>.3)__t.move??=performance.now()-__t.down;return r}
  setInterval(()=>{G.mp=G.maxMp??G.mp;if(!__m.free){__m.x=G.hero.x+1;__m.y=G.hero.y}},16)})
 const at=s=>page.evaluate(s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width}},s)
 const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:p.y,id:1}]:[]})
 const tap=async(sel,wait,hold=60)=>{const p=await at(sel),out=[];for(let i=0;i<N;i++){await touch('touchStart',p);await page.waitForTimeout(hold);await touch('touchEnd');await page.waitForTimeout(wait+i%7*9);out.push(await page.evaluate(()=>({cast:__t.cast,hurt:__t.hurt})));await page.evaluate(()=>{G.cds=G.cds.map(()=>0);G.wait=0;G.strike=0})}return out}
 const hit=await tap('#hit',700),shield=await tap('#shield',350),dash=await tap('#dash',500)
 const j=await at('#joystick'),walk=[];for(let i=0;i<N;i++){const k=i%2?0:Math.PI;await touch('touchStart',{x:j.x+Math.cos(k)*j.w*.34,y:j.y});await page.waitForTimeout(320);await touch('touchEnd');walk.push(await page.evaluate(()=>__t.move));await page.waitForTimeout(260+i%7*9)}
 const r={版本:process.env.TAG||'v24',職業:['戰士','法師','道士'][job],普攻出招毫秒:stat(hit.map(v=>v.cast)),普攻扣血毫秒:stat(hit.map(v=>v.hurt)),護體出招毫秒:stat(shield.map(v=>v.cast)),瞬步出招毫秒:stat(dash.map(v=>v.cast)),搖桿到畫面移動毫秒:stat(walk),錯誤:t.errors.length}
 console.log(JSON.stringify(r,null,1));save('b18-response'+(process.env.TAG?'-'+process.env.TAG:'')+'-'+job+'.json',r);await t.close();process.exit(0)
})().catch(e=>{console.error(String(e.stack||e).slice(0,600));process.exit(1)})
