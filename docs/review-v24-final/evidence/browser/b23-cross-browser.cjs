'use strict'
// 跨瀏覽器讀檔：在一個瀏覽器按「匯出檔案」，把真正下載得到的檔案交給另一個瀏覽器的「匯入檔案」，讀檔後逐欄比較。
// 包括 Chromium → WebKit、WebKit → Chromium，以及由舊版 V18.0、正式版 V18.1 匯出再由 V24 匯入。
// 用法：[CHROMIUM=瀏覽器路徑] node b23-cross-browser.cjs <存檔.json> [V18.0 目錄] [正式 V18.1 目錄]
const fs=require('fs'),os=require('os'),path=require('path'),pw=require('playwright'),{serve,character}=require('./web.cjs'),{save,ROOT}=require('../lib.cjs')
const [,,file,v180,v181]=process.argv,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cross-')),natural=JSON.parse(fs.readFileSync(file,'utf8'))
const start=k=>k==='WebKit'?pw.webkit.launch():pw.chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function visit(browser,root,state){const app=await serve(root),ctx=await browser.newContext({viewport:{width:393,height:659},deviceScaleFactor:1,hasTouch:true,acceptDownloads:true}),page=await ctx.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(String(e.message).slice(0,200)))
 if(state)await ctx.addInitScript(s=>{if(!localStorage.getItem('crimson-six-v2'))localStorage.setItem('crimson-six-v2',s)},JSON.stringify(state))
 await page.goto(app.url,{waitUntil:'load'});await page.waitForFunction(()=>{try{return ready===true}catch{return false}},null,{timeout:60000});return {app,ctx,page,errors}}
const settle=async page=>{for(let i=0;;i++)try{await page.waitForTimeout(700);return await page.evaluate(()=>{if(menu)close();G.cancel();G.auto=0})}catch(e){if(i>4)throw e;await page.waitForFunction(()=>{try{return ready===true}catch{return false}},null,{timeout:60000})}}
// 匯出一刻的角色，以遊戲寫入檔案的同一份內容為準
async function exportFrom(browser,root,state,name){const v=await visit(browser,root,state);await settle(v.page);await v.page.evaluate(()=>action('vault'));await v.page.waitForTimeout(300)
 const [d]=await Promise.all([v.page.waitForEvent('download',{timeout:20000}),v.page.evaluate(()=>action('vaultExport'))]),to=path.join(tmp,name+'.json');await d.saveAs(to);const S0=await v.page.evaluate(()=>JSON.parse(JSON.stringify(S)));await v.ctx.close();v.app.close();return {to,name:d.suggestedFilename(),S:S0,bytes:fs.statSync(to).size,errors:v.errors}}
async function importTo(browser,root,x){const v=await visit(browser,root,character({level:7,n:0,grade:1,power:10,rank:1,chapter:0}));await settle(v.page);const before=await v.page.evaluate(()=>S.level);await v.page.evaluate(()=>action('vault'));await v.page.waitForTimeout(300);await v.page.setInputFiles('#saveFile',x.to)
 await v.page.waitForFunction(()=>document.querySelector('.compareSaves'),null,{timeout:15000});const shown=(await v.page.evaluate(()=>document.querySelector('.compareSaves').innerText)).replace(/\s+/g,' ').slice(0,160)
 let loads=0;v.page.on('load',()=>loads++);await Promise.all([v.page.waitForNavigation({waitUntil:'load',timeout:30000}),v.page.evaluate(()=>action('vaultApply'))]);await v.page.waitForFunction(()=>{try{return ready===true}catch{return false}},null,{timeout:60000});await settle(v.page)
 const got=await v.page.evaluate(()=>JSON.parse(JSON.stringify(S))),kept=await v.page.evaluate(()=>Object.keys(localStorage).some(k=>/backup|before|prev/i.test(k)));await v.ctx.close();v.app.close();return {before,got,shown,kept,loads,errors:v.errors}}
// 讀檔後會隨時間或位置自然改變的欄位不比較；其餘逐欄列出不同
const moving=new Set(['time','seconds','pos','away','pendingDrops','hour','last'])
const stable=v=>v&&typeof v==='object'?Array.isArray(v)?v.map(stable):Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
function differ(a,b){const out=[];for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(!moving.has(k)&&JSON.stringify(stable(a[k]))!==JSON.stringify(stable(b[k])))out.push(k+(k in a?'':'（新增）'));return out}
;(async()=>{const B={Chromium:await start('Chromium'),WebKit:await start('WebKit')},rows=[]
 const list=[['Chromium','WebKit',ROOT,'V24'],['WebKit','Chromium',ROOT,'V24'],...(v180?[['Chromium','WebKit',v180,'V18.0']]:[]),...(v181?[['WebKit','Chromium',v181,'正式 V18.1']]:[])]
 for(const [from,to,root,label] of list){const state=label==='V24'?natural:character({level:88,n:17,grade:5,power:520,rank:45,chapter:3});const x=await exportFrom(B[from],root,state,from+label.replace(/\W/g,'')),y=await importTo(B[to],ROOT,x),d=differ(x.S,y.got)
  const gear=s=>[...s.equipped,...s.bag,...Object.values(s.library)].filter(Boolean).length,row={匯出:from+' '+label,匯入:to+' V24',檔案位元組:x.bytes,匯入前等級:y.before,匯入後等級:y.got.level,原來等級:x.S.level,裝備總數:gear(x.S)+'→'+gear(y.got),金幣:x.S.gold+'→'+y.got.gold,不同欄位:d.join('、')||'無',有讀檔前備份:y.kept,讀檔後重新載入次數:y.loads,頁面錯誤:x.errors.length+y.errors.length}
  rows.push(row);console.log(Object.entries(row).map(([a,b])=>a+' '+b).join('｜'))}
 for(const b of Object.values(B))await b.close();fs.rmSync(tmp,{recursive:true,force:true});save('b23-cross-browser.json',rows);process.exit(0)
})().catch(e=>{console.error(String(e.stack||e).slice(0,1200));process.exit(1)})
