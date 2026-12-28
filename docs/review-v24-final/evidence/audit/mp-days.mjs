// 多人工作量，全部由路線圖任務加總。09、01、FINAL 引用同一套數字，避免各寫各的。
import {first} from './road-a.mjs'
import {third} from './road-c.mjs'
const V=x=>[...first,...third].find(v=>v.ver===x),sum=l=>l.reduce((s,t)=>{if(!(t.days>=0))throw Error('任務沒有人日 '+JSON.stringify(t).slice(0,80));return s+t.days},0)
const pick=(v,name)=>{const t=[...V(v).must,...V(v).should,...V(v).later].filter(t=>t.name.startsWith(name));if(t.length!==1)throw Error('找到 '+t.length+' 項 '+name);return t[0].days}
const r=n=>+n.toFixed(1),arch=sum(V('V24.2').must.slice(0,4))
export const core=r(pick('V24.2','黃金對照')+pick('V24.2','共用核心第一批')+pick('V28','核心第 4 步')+pick('V28','核心第 5 步')+pick('V28','核心第 6 步')+pick('V28','核心第 8 步'))
export const part={模組:r(pick('V24.2','ES 模組')+pick('V24.2','型別')),核心:core,
 快照:r(pick('V28','二進位快照')+pick('V28','本地預測')),房間:pick('V28','Colyseus'),資料庫:pick('V28','PostgreSQL'),快取:pick('V28','Valkey'),
 帳號:pick('V28','帳號恢復'),攻城進程:pick('V29','獨立攻城進程'),部署:r(pick('V29','部署設定')+pick('V29','監控')),四幕:pick('V29','多人四幕攻城')}
export const infra=r(part.快照+part.房間+part.資料庫+part.快取+part.帳號+part.攻城進程+part.部署)
export const friend=arch+sum(V('V28').must),fifty=friend+sum(V('V28').should)+sum(V('V29').must),hundred=fifty+sum(V('V29').should)+sum(V('V30').must)+sum(V('V30').should)+sum(V('V30').later)
export const near=n=>Math.round(n/5)*5
