'use strict'
// 突變測試：逐件拿走 36 件神器的戰鬥效果（令它變成完全無效），再跑開發者的「每件神器一條行為測試」。
// 如果效果已經拿走而測試仍然通過，代表那條測試並沒有驗證這件神器的玩法。全部在臨時目錄進行。
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process'),{ROOT,save}=require('./lib.cjs')
const base=fs.mkdtempSync(path.join(os.tmpdir(),'moon-mut-')),src=fs.readFileSync(path.join(ROOT,'relics.js'),'utf8')
const names=[...src.matchAll(/\{name:'([^']+)',slot/g)].map(m=>m[1])
function mutate(id){
 let t=src
 // strike() 內的 case，以及 cast()、defend()、grant 之外所有 includes(id) 判斷，全部改成永不成立
 t=t.replace(new RegExp('(\\n\\s+case )'+id+'(:)'),'$1-'+id+'$2').replace(new RegExp('ids\\.includes\\('+id+'\\)','g'),'false')
 return t
}
function copy(id,control){
 const d=path.join(base,'m'+id);fs.mkdirSync(path.join(d,'docs/review-v17/evidence'),{recursive:true});fs.mkdirSync(path.join(d,'tests/accept'),{recursive:true})
 for(const f of fs.readdirSync(ROOT))if(/\.(js|json|mjs|html|css)$/.test(f))fs.copyFileSync(path.join(ROOT,f),path.join(d,f))
 fs.copyFileSync(path.join(ROOT,'docs/review-v17/evidence/engine.cjs'),path.join(d,'docs/review-v17/evidence/engine.cjs'));fs.copyFileSync(path.join(ROOT,'tests/accept/v19.1.cjs'),path.join(d,'tests/accept/v19.1.cjs'))
 let t=control?src.replace('+.03*ids.reduce((n,id)=>n+j.artifacts[id],0)',''):mutate(id),g=fs.readFileSync(path.join(d,'field.js'),'utf8');if(id===35)g=g.replace(/this\.attuned\?\.includes\(35\)\?17\.5:7/,'7');fs.writeFileSync(path.join(d,'field.js'),g);fs.writeFileSync(path.join(d,'relics.js'),t)
 return {d,changed:t!==src||id===35}
}
const run=(id,control)=>new Promise(ok=>{const {d,changed}=copy(id,control);const p=spawn(process.execPath,['--test','--test-reporter=tap',path.join(d,'tests/accept/v19.1.cjs')],{cwd:d});let o='';p.stdout.on('data',x=>o+=x);p.on('exit',code=>ok({id,name:names[id-1],changed,code,passed:[...o.matchAll(/^\s*ok \d+ - /gm)].length,failed:[...o.matchAll(/^\s*not ok \d+ - (.*)$/gm)].map(m=>m[1])}))})
;(async()=>{
 const list=Array.from({length:36},(_,i)=>i+1),rows=[];const work=async()=>{for(let id;(id=list.shift());)rows.push(await run(id))};await Promise.all([work(),work(),work()])
 const control=await run(99,true) // 對照組：只拿走「每級覺醒 +3% 攻擊」，保留全部機制
 rows.sort((a,b)=>a.id-b.id);const caught=rows.filter(r=>r.failed.length),missed=rows.filter(r=>!r.failed.length)
 const out={方法:'拿走單件神器的全部戰鬥效果後，重跑 tests/accept/v19.1.cjs',神器總數:36,成功改動:rows.filter(r=>r.changed).length,每次執行測試數:[...new Set(rows.map(r=>r.passed+r.failed.length))],對照組_只拿走每級百分之三攻擊時失敗的測試數:control.failed.length,測試能發現:caught.map(r=>r.id+' '+r.name),測試仍全部通過:missed.map(r=>r.id+' '+r.name)};console.log(JSON.stringify(out,null,1));save('26-mutation.json',out);fs.rmSync(base,{recursive:true,force:true})
})()
