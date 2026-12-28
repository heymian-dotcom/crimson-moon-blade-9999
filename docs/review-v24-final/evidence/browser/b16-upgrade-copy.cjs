'use strict'
// 升級前自動備份：換版本時有沒有抄低原文、重開會否重覆抄、只留三份、空間滿時仍可進入遊戲。
// V24 沒有這個功能，第一行應為「沒有備份」；V24.1 完成後五行都要合格。用法：MOON_ROOT=<遊戲目錄> node b16-upgrade-copy.cjs
const {serve,character}=require('./web.cjs'),{save}=require('../lib.cjs'),root=process.env.MOON_ROOT
;(async()=>{
 const wk=!!process.env.WEBKIT,app=await serve(root),b=await require('playwright')[wk?'webkit':'chromium'].launch(),ctx=await b.newContext({viewport:{width:393,height:659},hasTouch:true}),p=await ctx.newPage(),key='crimson-six-v2',rows=[]
 let raw=character({job:0,level:60,n:12,grade:4,power:300,k:2500,journey:true});if(typeof raw!=='string')raw=JSON.stringify(raw)
 const start=async()=>{await p.goto(app.url);await p.waitForFunction(()=>{try{return ready}catch{return false}},null,{timeout:30000});return p.evaluate(k=>({等級:S.level,備份:Object.keys(localStorage).filter(v=>v.startsWith(k+'-up-')).sort()}),key)}
 const put=(k,v)=>p.evaluate(([k,v])=>localStorage.setItem(k,v),[k,v]),blank=async()=>{await p.goto(app.url+'manifest.json').catch(()=>{});await p.evaluate(()=>localStorage.clear())}
 await blank();await put(key,raw);let r=await start();const same=r.備份.length?await p.evaluate(([k,raw])=>localStorage.getItem(k)===raw,[r.備份[0],raw]):false
 rows.push({情況:'舊版存檔第一次由新版打開',結果:r.備份.length?r.備份.length+' 份，與原文'+(same?'一字不差':'不同'):'沒有備份',合格:same})
 r=await start();rows.push({情況:'同一版本再打開',結果:r.備份.length+' 份',合格:r.備份.length===1})
 for(const v of ['A','B','C','D']){await p.goto(app.url+'manifest.json').catch(()=>{});await p.evaluate(([k,v,n])=>{const s=JSON.parse(localStorage.getItem(k));s.build=v;s.away={time:Date.now()+n*1000,mode:0};localStorage.setItem(k,JSON.stringify(s))},[key,v,v.charCodeAt(0)]);r=await start()}
 rows.push({情況:'連續換五個版本',結果:r.備份.map(v=>v.split('-up-')[1]).join('、')||'沒有備份',合格:r.備份.length===3})
 rows.push({情況:'多了版本欄位的存檔仍可載入',結果:'等級 '+r.等級,合格:r.等級===60})
 await blank();await put(key,raw);const left=await p.evaluate(()=>{let n=0;for(let size=1<<20;size>64;size>>=1)for(;;)try{localStorage.setItem('fill'+n,'x'.repeat(size));n++}catch{break}return n});r=await start()
 rows.push({情況:'儲存空間已滿（填了 '+left+' 格）',結果:'仍可進入，等級 '+r.等級,合格:r.等級===60})
 for(const x of rows)x.合格=x.合格?'合格':'不合格';console.table(rows);save('b16-upgrade-copy'+(process.env.TAG?'-'+process.env.TAG:'')+(wk?'-webkit':'')+'.json',rows);await b.close();process.exit(0)
})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)})
