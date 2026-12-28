const fs=require('fs'),R=require('path').join(__dirname,'../../../')
const order=['battle-screen','lands','clans','field','hunt','scenery','paint','clan-ui','fitting','challenge','crown-paint','crown-ui','world-kings','guild-rally','field-kings','king-skills','field-effects','field-ui','war-board','outlands','outland-ui','guide','archive','save-desk','divine-fx','armory','street','red-ui','drill','play']
const src=Object.fromEntries(order.map(n=>[n,fs.readFileSync(R+n+'.js','utf8')]))
const def={}
for(const n of order){def[n]=new Set()
 for(const l of src[n].split('\n')){
  let m=l.match(/^(?:async )?function\*? (\w+)|^class (\w+)/);if(m){def[n].add(m[1]||m[2]);continue}
  m=l.match(/^(?:const|let|var) (.+)/);if(!m)continue
  // names at depth 0 of a declaration list
  let depth=0,buf='',parts=[];for(const ch of m[1]){if('([{'.includes(ch))depth++;if(')]}'.includes(ch))depth--;if(ch===','&&depth===0){parts.push(buf);buf=''}else buf+=ch}parts.push(buf)
  for(const p of parts){const k=p.match(/^\s*([$\w]+)\s*(=|$)/);if(k)def[n].add(k[1])}
 }}
const strip=s=>s.replace(/\/\/[^\n]*/g,'').replace(/'(?:[^'\\\n]|\\.)*'/g,"''")
let globals=0,edges=[],fwd=[]
for(const n of order)globals+=def[n].size
for(const a of order){const code=strip(src[a])
 for(const b of order)if(a!==b){const used=[...def[b]].filter(k=>k.length>1&&!def[a].has(k)&&new RegExp('(?<![.\\w$])'+k.replace('$','\\$')+'(?![\\w$])').test(code))
  if(used.length){edges.push([a,b,used.length]);if(order.indexOf(b)>order.indexOf(a))fwd.push(a+'→'+b+' ('+used.slice(0,4).join(',')+')')}}}
const pair=new Set(edges.map(([a,b])=>a+'>'+b));const cyc=edges.filter(([a,b])=>a<b&&pair.has(b+'>'+a)).map(([a,b])=>a+'⇄'+b)
console.log('模組',order.length,'頂層全域名稱',globals,'跨檔依賴邊',edges.length,'互相依賴',cyc.length,cyc.join(' '))
console.log('引用較後載入檔案',fwd.length)
const out=order.map(n=>[n,edges.filter(e=>e[0]===n).length,edges.filter(e=>e[1]===n).length]).sort((a,b)=>b[1]+b[2]-a[1]-a[2]).slice(0,9)
console.table(out.map(([n,o,i])=>({檔案:n,依賴幾多檔:o,被幾多檔依賴:i})))
// engine files that touch UI-only helpers, and class sizes
for(const [f,c] of [['field','Adventure'],['clans','Fellowship'],['paint','Painter'],['field-kings','FieldHunt'],['challenge','CrownBattle']]){const s=src[f].slice(src[f].indexOf('class '+c));const lines=s.split('\n');let end=lines.findIndex((l,i)=>i>0&&l==='}');console.log(c,end+1,'行，方法',(lines.slice(0,end).filter(l=>/^ (static |get |set )?\w+\(.*\)\{/.test(l)).length))}
