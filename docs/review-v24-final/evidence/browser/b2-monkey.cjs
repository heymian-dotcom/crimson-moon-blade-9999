'use strict'
// 隨機操作：沿用 docs/review-v17/evidence/browser/monkey.cjs 的操作內容，改用本目錄的伺服器，令 Chromium 與 WebKit 都可以跑。
// 用法：node b2-monkey.cjs <種子> <秒>
const fs=require('fs'),path=require('path'),web=require('./web.cjs'),{REPO,save}=require('../lib.cjs')
const src=fs.readFileSync(path.join(REPO,'docs/review-v17/evidence/browser/monkey.cjs'),'utf8').replace("console.log('seed',seed,JSON.stringify(r),'pageerrors',t.errors.slice(0,2));","done(r,t);")
const done=(r,t)=>{
 const o={種子:+process.argv[2],引擎:process.env.WEBKIT?'WebKit':'Chromium',步數:r.steps,操作種類:r.ops,例外:r.errs,自動攔截:r.caught,壞數值:r.bad,存檔驗證:r.valid,存檔位元組:r.save,頁面錯誤:t.errors,欠缺檔案:t.missing,結束位置:r.where,等級:r.lv}
 console.log(JSON.stringify(o))
 save(`b2-monkey-${process.env.WEBKIT?'webkit':'chromium'}-${process.argv[2]}.json`,o)
 // The random walk catches exceptions to log the sequence that led to
 // them. A completed walk with captured faults must still fail the run.
 const clean=r.steps>0&&r.valid==='ok'&&[r.errs,r.caught,r.bad,t.errors,t.missing].every(a=>a.length===0)
 process.exitCode=clean?0:1
 setTimeout(()=>process.exit(process.exitCode),300)
}
new Function('require','process','done',src)(id=>id==='./lib.cjs'?{open:o=>web.open({size:o.size,job:o.job})}:require(id),process,done)
