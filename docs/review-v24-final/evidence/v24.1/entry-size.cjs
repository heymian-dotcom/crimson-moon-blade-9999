'use strict'
const {serve}=require('../browser/web.cjs')
const {ROOT}=require('../lib.cjs'),{join}=require('node:path')
const {gzipSync}=require('node:zlib'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const app=await serve(),b=await require('playwright')[process.env.WEBKIT?'webkit':'chromium'].launch()
 try{
  const p=await b.newPage({viewport:{width:393,height:659},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  const issues=[]
  p.on('pageerror',e=>issues.push(e.message));p.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url())})
  await p.addInitScript(()=>{
   const mo=new MutationObserver(()=>{
    if(document.querySelector('#enterRole')&&document.getElementById('splash')?.hidden){
      window.__entry=performance.now();mo.disconnect()
    }
   })
   mo.observe(document,{subtree:true,childList:true,attributes:true})
  })
  await p.goto(app.url,{waitUntil:'commit'})
  await p.waitForFunction(()=>window.__entry)
  await p.waitForFunction(()=>firstLook().every(k=>art[k]))
  await p.waitForTimeout(3000)
  const rows=await p.evaluate(()=>performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource')).filter(r=>r.name.startsWith('http:')).map(r=>({file:new URL(r.name).pathname.slice(1)||'index.html',at:Math.round(r.responseEnd-__entry),before:r.responseEnd<=__entry,started:r.startTime<=__entry})))
  for(const r of rows){const data=fs.readFileSync(join(ROOT,r.file));r.bytes=/\.(js|html|css|mjs)$/.test(r.file)?gzipSync(data).length:data.length}
  const sum=f=>rows.filter(f).reduce((a,b)=>a+b.bytes,0),all=sum(()=>true),interactive=sum(r=>r.before)
  const result={strategy:'resource responseEnd relative to first interactive character selection, gzip text only',requests:rows.length,interactive,gzipWithPreload:all,preload:all-interactive,issues}
  console.log(JSON.stringify(result))
  if(process.env.MOON_OUT){
   fs.mkdirSync(process.env.MOON_OUT,{recursive:true})
   const filename='entry-'+(process.env.WEBKIT?'webkit':'chromium')+'.json'
   fs.writeFileSync(join(process.env.MOON_OUT,filename),JSON.stringify({result,rows},null,2)+'\n')
  }
  assert.deepEqual(issues,[])
  assert.ok(interactive<=1100000&&all<=1600000)
 }finally{await b.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
