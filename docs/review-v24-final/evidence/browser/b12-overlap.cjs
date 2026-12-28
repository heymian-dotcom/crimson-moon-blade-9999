'use strict'
// 戰鬥中：目標血條、首領資料、提示字、公告有沒有同右邊按鈕或左上資料互相遮擋；主角附近有幾多面積被介面蓋住。
const {open,character,sizes}=require('./web.cjs'),{save}=require('../lib.cjs')
;(async()=>{
 const t=await open({size:'i15',save:character({level:80,n:9,grade:5,power:500})}),{page}=t,rows=[]
 await page.evaluate(()=>{if(menu)close();G.invul=1e9;G.auto=0;const m=G.spawn(G.land.closest({x:G.hero.x+1.5,y:G.hero.y}),1);m.life=m.max=1e10;G.target=m;window.__m=m;G.combo=12;G.comboAt=G.clock;hud(0);toast('神裝已同步 · 撳「神裝」試穿試招',9)})
 for(const [name,[width,height]] of Object.entries(sizes)){await page.setViewportSize({width,height});await page.waitForTimeout(350)
  rows.push(await page.evaluate(name=>{G.target=__m;G.press=true;G.manualUntil=G.clock+2;for(let i=0;i<8;i++)G.update(.05);hud(0.2);const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>2&&r.height>2&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05&&!e.closest('[hidden]')},box=e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom}},name2=e=>e.id||e.dataset.op||e.className
   const info=[...document.querySelectorAll('#play *')].filter(e=>vis(e)&&!e.closest('button')&&!e.querySelector('button')&&e.children.length<=2&&e.textContent.trim()&&!e.closest('#joystick')),btn=[...document.querySelectorAll('#play button')].filter(vis),bad=[]
   for(const a of info)for(const b of btn){if(b.contains(a)||a.contains(b))continue;const x=box(a),y=box(b),w=Math.min(x.r,y.r)-Math.max(x.l,y.l),h=Math.min(x.b,y.b)-Math.max(x.t,y.t);if(w>4&&h>4)bad.push(name2(a)+'「'+a.textContent.trim().slice(0,10)+'」被 '+name2(b)+' 遮 '+Math.round(w)+'×'+Math.round(h))}
   const cx=innerWidth/2,cy=innerHeight*.42,R=innerWidth>innerHeight?innerHeight*.42:innerWidth*.42;let hit=0,all=0;for(let a=0;a<36;a++)for(const k of [.35,.6,.85,1]){const x=cx+Math.cos(a/36*6.283)*R*k,y=cy+Math.sin(a/36*6.283)*R*k;if(x<0||y<0||x>innerWidth||y>innerHeight)continue;all++;if(btn.some(b=>{const r=box(b);return x>=r.l&&x<=r.r&&y>=r.t&&y<=r.b}))hit++}
   return {視窗:name+' '+innerWidth+'×'+innerHeight,互相遮擋:[...new Set(bad)].join('；')||'無',主角周圍被按鈕蓋住:Math.round(100*hit/all)+'%'}},name))}
 for(const r of rows)console.log(JSON.stringify(r));save('b12-overlap.json',rows);process.exit(0)
})().catch(e=>{console.error(String(e.stack||e).slice(0,500));process.exit(1)})
