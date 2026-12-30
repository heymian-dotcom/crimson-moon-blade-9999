'use strict'
// 用兩個全新的瀏覽器儲存空間，逐次按匯出、匯入、確認及重載。全程唔用正式站。
// node docs/review-v24-final/evidence/v24.1.1/file-transfer.cjs [已下載的離線 HTML]
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {load,hero}=require('../lib.cjs')
const {serve}=require('../browser/web.cjs')
const pw=require('playwright'),engine=process.env.WEBKIT?'webkit':'chromium'
const file=process.argv[2],previous='e830d08'
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'moon-file-transfer-'))
async function transfer(){
 const src=path.join(temp,'old')
 fs.mkdirSync(src)
 execFileSync('git',['archive','--format=tar','--output='+path.join(temp,'old.tar'),previous])
 execFileSync('tar',['xf',path.join(temp,'old.tar'),'-C',src])
 const old=await serve(src),today=file?null:await serve()
 let b
 try{
  b=await pw[engine].launch()
  const before=load({commit:previous,seed:825})
  const orig=hero(before,{job:0,level:790,n:35,power:810,rank:80,grade:5})
  Object.assign(orig.s,{xp:6360,time:Date.now(),muted:true,hasSeenForms:true,saveHint:true})
  orig.s.company.visited=true
  const errors=[],requests=[],record=[]
  const ready=p=>p.waitForFunction(()=>typeof ready!=='undefined'&&ready)
  const tap=(p,op)=>p.locator('[data-op="'+op+'"]:visible').first().tap()
  async function open(url,initial=null){
   const p=await b.newPage({viewport:{width:393,height:659},hasTouch:true,isMobile:true,deviceScaleFactor:1,acceptDownloads:true})
   p.setDefaultTimeout(50000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/*',route=>{
    const url=route.request().url()
    if(/^https?:/.test(url)&&!url.startsWith(old.url)&&!(today&&url.startsWith(today.url))){
     requests.push(new URL(url).hostname)
     return route.abort()
    }
    return route.continue()
   })
   await p.addInitScript(s=>{
    if(s&&!localStorage.getItem('crimson-six-v2'))localStorage.setItem('crimson-six-v2',JSON.stringify(s))
    // 停低自動戰鬥，令每次對照淨係相差指定嘅十份掉落。
    const raf=requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f)
   },initial)
   await p.goto(url,{waitUntil:'load'})
   await ready(p)
   return p
  }
  async function status(p,stage){
   const row=await p.evaluate(stage=>({stage,level:S.level,job:S.job,map:S.n,xp:S.xp,cost:cost(S.level),
    gold:S.gold,gear:S.equipped.map(v=>v&&[v.slot,v.set,v.grade,v.power,v.rank]),cloud:!!SaveDesk.linked}),stage)
   assert.equal(row.level,790);assert.equal(row.job,0);assert.equal(row.map,35);assert.equal(row.cloud,false)
   if(record.length){
    assert.equal(row.gold,record[0].gold);assert.deepEqual(row.gear,record[0].gear)
   }
   record.push(row)
   return row
  }
  async function hub(p){
   await p.evaluate(()=>{if(menu&&S.chosen)close();action('vault')})
   await p.waitForFunction(()=>menu==='vault')
  }
  async function write(p,n){
   await hub(p)
   const [download]=await Promise.all([p.waitForEvent('download'),tap(p,'vaultExport')])
   const dst=path.join(temp,n+'.json')
   await download.saveAs(dst)
   const raw=fs.readFileSync(dst,'utf8')
   await p.evaluate(async s=>{await HeroArchive.unpack(s)},raw)
   return dst
  }
  async function read(p,dst){
   await hub(p)
   const [chooser]=await Promise.all([p.waitForEvent('filechooser'),tap(p,'vaultImport')])
   await chooser.setFiles(dst)
   await p.waitForFunction(()=>document.querySelector('[data-op="vaultApply"]')!==null)
   await Promise.all([p.waitForEvent('load'),tap(p,'vaultApply')])
   await ready(p)
  }
  const a=await open(old.url,orig.s)
  const x=await status(a,'V18.0')
  assert.equal(x.xp,x.cost/2)
  const one=await write(a,1)
  const p=await open(file?pathToFileURL(path.resolve(file)).href:today.url)
  await read(p,one)
  const y=await status(p,'V24.1.1')
  assert.equal(y.xp,Math.ceil(y.cost/2))
  await read(a,await write(p,2))
  const back=await status(a,'V18.0')
  assert.equal(back.xp,6360)
  await a.evaluate(()=>{for(let i=0;i<10;i++)G.collect({gold:0,jade:0,xp:61})})
  const ten=await status(a,'V18.0 + 10')
  assert.equal(ten.xp,6970)
  await read(p,await write(a,3))
  const next=await status(p,'V24.1.1 + 10')
  assert.equal(next.xp,y.xp+Math.ceil(610*y.cost/x.cost))
  const outgoing=await write(p,4)
  const state=JSON.parse(JSON.parse(fs.readFileSync(outgoing,'utf8')).state)
  assert.equal(state.xp,6970)
  assert.equal(state.ascendedXp.xp,next.xp)
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  const gear=record[0].gear
  console.log(JSON.stringify({engine,offlineFile:!!file,gear,record:record.map(({gear,...r})=>r),errors,requests}))
 }finally{if(b)await b.close();old.close();today?.close()}
}
transfer().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(temp,{recursive:true,force:true}))
