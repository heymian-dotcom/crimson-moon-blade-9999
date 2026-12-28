'use strict'
// 六個視窗的戰場按鈕：大小、互相重疊、最近距離、有否超出畫面；再逐個打開主要選單量度細過 44 px 的按鈕及選單層數。
// 用法：[WEBKIT=1] node b5-controls.cjs [版本目錄]
const {open,character,sizes}=require('./web.cjs'),{save,ROOT}=require('../lib.cjs'),path=require('path')
const root=process.argv[2]||ROOT,wk=!!process.env.WEBKIT
;(async()=>{
 const s=character({level:60,n:12,grade:4,power:300,k:3000,journey:true,artifacts:{1:3,9:1},bound:[1,9]}),out={版本:path.basename(root),引擎:wk?'WebKit':'Chromium',戰場:[],選單:[]}
 const t=await open({root,size:'i15',save:s}),{page}=t;await page.evaluate(()=>{if(menu)close();G.invul=1e9;G.auto=0;hud(0)})
 for(const [name,[width,height]] of Object.entries(sizes)){
  await page.setViewportSize({width,height});await page.waitForTimeout(300)
  out.戰場.push(await page.evaluate(name=>{
   const list=[...document.querySelectorAll('#play button,#joystick')].filter(e=>e.offsetParent&&!e.closest('#shade')&&getComputedStyle(e).pointerEvents!=='none'&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();return {n:e.id||e.dataset.op,l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}})
   const small=list.filter(r=>r.w<43.99||r.h<43.99),off=list.filter(r=>r.l<0||r.t<0||r.r>innerWidth||r.b>innerHeight),over=[],gaps=[]
   for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const a=list[i],b=list[j],gx=Math.max(a.l-b.r,b.l-a.r),gy=Math.max(a.t-b.b,b.t-a.b);if(gx<0&&gy<0)over.push(a.n+'×'+b.n);else gaps.push([+Math.max(gx,gy).toFixed(1),a.n+'↔'+b.n])}
   gaps.sort((a,b)=>a[0]-b[0]);const J=list.find(r=>r.n==='joystick'),area=list.reduce((s,r)=>s+r.w*r.h,0)/(innerWidth*innerHeight)
   return {視窗:name+' '+innerWidth+'×'+innerHeight,按鈕:list.length,細過44:small.map(r=>r.n+' '+Math.round(r.w)+'×'+Math.round(r.h)).join(','),重疊:over.join(','),出界:off.map(r=>r.n).join(','),最近三對:gaps.slice(0,3).map(g=>g.join(' ')).join('；'),搖桿離左邊:Math.round(J.l),按鈕佔畫面:Math.round(area*100)+'%'}
  },name))
 }
 await page.setViewportSize({width:375,height:667})
 for(const op of ['gear','forge','growth','bestiary','codex','map','raids','guild','pet','settings','vault','kings','journey','news','relicBook','red','fieldHall','openPK','inventory','arts','border','echoes','delve']){
  const r=await page.evaluate(async op=>{try{if(menu)close();action(op)}catch(e){return {選單:op,錯誤:String(e).slice(0,80)}}await new Promise(r=>setTimeout(r,250));if(!menu)return {選單:op,狀態:'沒有打開'}
   const v=[...document.querySelectorAll('#panel button,#panel a')].filter(e=>e.offsetParent),small=v.filter(e=>{const r=e.getBoundingClientRect();return r.width<43.99||r.height<43.99});const p=$('panel');return {選單:op,名稱:menu,按鈕:v.length,細過44:small.length,'要捲幾多個畫面':+(p.scrollHeight/p.clientHeight).toFixed(1),字數:p.innerText.replace(/\s/g,'').length,最小字:Math.min(...[...p.querySelectorAll('*')].filter(e=>e.childNodes.length&&[...e.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())&&e.offsetParent).map(e=>parseFloat(getComputedStyle(e).fontSize)))}},op)
  out.選單.push(r)
 }
 console.table(out.戰場);console.table(out.選單);out.錯誤=t.errors;save(`b5-controls-${out.版本}-${wk?'webkit':'chromium'}.json`,out);process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
