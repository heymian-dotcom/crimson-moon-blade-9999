// 檢查 docs/review-v24-final/ 內所有相對連結、錨點、截圖是否存在。用法：node check-links.mjs
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs'
import {dirname,join,normalize} from 'node:path'
import {fileURLToPath} from 'node:url'
const base=fileURLToPath(new URL('../../',import.meta.url)),files=[...readdirSync(base).filter(f=>f.endsWith('.md')).map(f=>join(base,f)),join(base,'evidence/README.md')].filter(existsSync)
// GitHub 的標題錨點規則：轉小寫，刪去文字、數字、底線、連字號、空格以外的字元，空格轉連字號；重複的加 -1、-2
const slug=t=>t.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/<[^>]+>/g,'').replace(/[`*]/g,'').trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu,'').replace(/ /g,'-')
const memo=new Map
const anchors=f=>{if(memo.has(f))return memo.get(f);const s=new Set,n={};let code=false;for(const l of readFileSync(f,'utf8').split('\n')){if(l.startsWith('```'))code=!code;for(const m of l.matchAll(/<a id="([^"]+)"/g))s.add(m[1]);const h=!code&&l.match(/^#{1,6}\s+(.*)$/);if(h){const k=slug(h[1]);s.add(k in n?k+'-'+ ++n[k]:(n[k]=0,k))}}memo.set(f,s);return s}
let bad=0,links=0,images=0
for(const f of files){const text=readFileSync(f,'utf8').replace(/```[\s\S]*?```/g,'')
 for(const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)){const u=m[1];if(/^(https?:|mailto:)/.test(u))continue;links++
  const [p,h]=u.split('#'),t=p?normalize(join(dirname(f),decodeURIComponent(p))):f
  if(/\.(jpg|png|webp)$/.test(t))images++
  if(!existsSync(t)){bad++;console.log(f.replace(base,''),'找不到檔案',u);continue}
  if(h&&!statSync(t).isDirectory()&&!anchors(t).has(decodeURIComponent(h))){bad++;console.log(f.replace(base,''),'找不到錨點',u)}}}
console.log(`${files.length} 份文件，${links} 個相對連結（${images} 個指向截圖），錯誤 ${bad}`);process.exitCode=bad?1:0
