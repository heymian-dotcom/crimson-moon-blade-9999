// 核對開發者的改動清單 docs/review-v24/changes.json：逐版與 git diff 比較檔案名單。
// 用法（倉庫根目錄，需要完整提交歷史）：node docs/review-v24-final/evidence/74-changes-json.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const root=new URL('../../../',import.meta.url),list=JSON.parse(readFileSync(new URL('docs/review-v24/changes.json',root),'utf8'))
const rows=list.map(r=>{
 const real=execFileSync('git',['diff','--name-only',r.previous,r.commit],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(Boolean)
 const said=(Array.isArray(r.changed)?r.changed:Object.keys(r.changed)).map(x=>typeof x==='string'?x:x.path||x.file||x.name)
 return {版本:r.version,提交:r.commit.slice(0,7),實際檔案:real.length,清單檔案:said.length,漏寫:real.filter(f=>!said.includes(f)),多寫:said.filter(f=>!real.includes(f))}
})
const out={版本數:rows.length,檔案項目:rows.reduce((s,r)=>s+r.實際檔案,0),不符:rows.reduce((s,r)=>s+r.漏寫.length+r.多寫.length,0),逐版:rows}
writeFileSync(new URL('./data/74-changes-json.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
console.log(rows.map(r=>`${r.版本}　${r.提交}　實際 ${r.實際檔案}　清單 ${r.清單檔案}　漏 ${r.漏寫.length}　多 ${r.多寫.length}`).join('\n'));console.log('合共',out.檔案項目,'不符',out.不符)
