// 由逐項資料計算五種完成度。node score.mjs 會列印。每次載入都會重寫 data/audit-score.json，令 01 及 02 數字一致
import {writeFileSync} from 'node:fs'
import {v18} from './items-v18.mjs'
import {v19} from './items-v19.mjs'
import {v20} from './items-v20.mjs'
import {net} from './items-net.mjs'
export const versions=[...v18,...v19,...v20,...net]
// 營運準備的上限：沒有做的功能計 0；只有原型的功能最高計 0.5，因為未能照原設計向公眾提供。
for(const [,items] of versions)for(const r of items){
 if(r[1]==='none'||r[1]==='na')r[2][3]=0
 if(r[1]==='proto')r[2][3]=Math.min(.5,r[2][3])
}
export const marks={ok:'✅',part:'🟡',proto:'🟠',none:'🔴',bug:'❌',na:'⚪'}
export const weight={ok:1,part:.5,proto:.25,bug:.25,none:0,na:0}
const avg=a=>a.reduce((s,n)=>s+n,0)/a.length*100
export const score=items=>{
 const count=Object.fromEntries(Object.keys(marks).map(k=>[k,items.filter(r=>r[1]===k).length]))
 return {items:items.length,count,
  build:avg(items.map(r=>weight[r[1]])),
  design:avg(items.map(r=>r[2][0])),
  test:avg(items.map(r=>r[2][1])),
  play:avg(items.map(r=>r[2][2])),
  run:avg(items.map(r=>r[2][3])),
  days:items.reduce((s,r)=>s+(r[9]||0),0)}
}
const mean=(list,k)=>list.reduce((s,v)=>s+v[k],0)/list.length
export const table=versions.map(([name,items])=>({name,...score(items)}))
const keys=['build','design','test','play','run']
export const total=Object.fromEntries(keys.map(k=>[k,mean(table,k)]))
export const single=Object.fromEntries(keys.map(k=>[k,mean(table.slice(0,10),k)]))
export const online=Object.fromEntries(keys.map(k=>[k,mean(table.slice(10),k)]))
export const pooled=score(versions.flatMap(v=>v[1]))
if(process.argv[1].endsWith('score.mjs')){
 const f=n=>n.toFixed(0).padStart(4)
 for(const v of table)console.log(v.name.padEnd(6),String(v.items).padStart(3),Object.entries(v.count).map(([k,n])=>marks[k]+n).join(' '),keys.map(k=>f(v[k])).join(''),v.days.toFixed(1).padStart(7))
 console.log('全部平均',keys.map(k=>f(total[k])).join(''));console.log('單機平均',keys.map(k=>f(single[k])).join(''));console.log('多人平均',keys.map(k=>f(online[k])).join(''))
 console.log('逐項合計',pooled.items,JSON.stringify(pooled.count),keys.map(k=>f(pooled[k])).join(''),pooled.days.toFixed(1))
 for(const [name,items] of versions)for(const r of items){
  if(r[2].length!==4)console.log('分數不足',name,r[0])
  if(r[1]!=='ok'&&r.length!==10)console.log('欄位不足',name,r[0],r.length)
  if(r[1]==='ok'&&r.length!==7)console.log('✅ 欄位不符',name,r[0],r.length)
 }
}
writeFileSync(new URL('../data/audit-score.json',import.meta.url),JSON.stringify({table,total,single,online,pooled},(k,v)=>typeof v==='number'?+v.toFixed(1):v,1))
