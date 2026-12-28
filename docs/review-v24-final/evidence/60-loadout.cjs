'use strict'
// BUG-11 重驗（按原報告的條件：隨進度換圖，不是留在同一張圖）：自動換裝及「一鍵最強」與真正最佳配搭差多少？
// 分數＝攻擊倍率 × √氣血上限，由遊戲自己的 compute() 算出，已包括套裝、詞綴、神器。最佳配搭：每個部位取戰力最高的七個不同選擇，全部組合逐一計算。
// 「一鍵最強」直接執行 play.js 的 best() 原文。用法：[MOON_ROOT=…] node 60-loadout.cjs <存檔資料夾>…
//   存檔由 08-growth（SAVES=1,2,4.5,10）及 44-thirty-days（SAVE_DAYS=1）產生，全部是程式玩家自然成長的虛構角色。
const fs=require('fs'),path=require('path'),{load,save,ROOT,avg}=require('./lib.cjs'),names=['戰士','法師','道士'],now=Date.UTC(2026,11,29,12,0)
const text=fs.readFileSync(path.join(ROOT,'play.js'),'utf8'),from=text.indexOf('function best(){'),body=text.slice(from+16,text.indexOf('\n}\n',from)),oneKey=new Function('S','putOn','G','preload','close','toast',body)
const dirs=process.argv.slice(2),rows=[];if(!dirs.length)dirs.push(path.join(process.env.MOON_OUT||path.join(__dirname,'data'),'natural'))
const seen=new Set()
for(const dir of dirs)for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))){if(seen.has(f))continue;seen.add(f)
 const E=load({seed:7,now}),s=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));s.time=now;const g=new E.Adventure(s),worn=s.equipped.slice(),score=()=>g.atk*Math.sqrt(g.max);g.compute();const auto=score()
 const pool=[0,1,2,3,4,5].map(slot=>[worn[slot],...s.bag.filter(o=>o.slot===slot&&o.job===s.job),...Object.values(s.library).filter(o=>o.slot===slot&&o.job===s.job)].filter(Boolean).sort((a,b)=>b.power-a.power).filter((o,i,a)=>a.findIndex(x=>x.set===o.set&&x.power===o.power)===i).slice(0,7))
 if(!pool.every(p=>p.length)){console.log(f,'未穿齊六件，略過');continue}
 let top={v:0};const pick=[],go=k=>{if(k===6){s.equipped=pick.slice();g.compute();const v=score();if(v>top.v)top={v,atk:g.atk,hp:g.max,sets:pick.map(o=>o.set)};return}for(const o of pool[k]){pick[k]=o;go(k+1)}};go(0)
 s.equipped=worn.slice();g.compute();const lib=JSON.stringify(s.library),bag=JSON.stringify(s.bag);oneKey(s,v=>{s.equipped[v.slot]=v},{rerate(){}},()=>{},()=>{},()=>{});g.compute();const key=score();s.equipped=worn.slice();s.library=JSON.parse(lib);s.bag=JSON.parse(bag);g.compute()
 const same=a=>Math.max(...a.map(x=>a.filter(y=>y===x).length))
 rows.push({存檔:f.replace('.json',''),職業:names[s.job],等級:s.level,可選套裝種類:new Set(pool.flat().map(o=>o.set)).size,自動換裝同套件數:same(worn.map(o=>o.set)),最佳同套件數:same(top.sets),自動換裝落後:+(100*(1-auto/top.v)).toFixed(1),一鍵最強落後:+(100*(1-key/top.v)).toFixed(1),自動攻擊:+g.atk.toFixed(1),最佳攻擊:+top.atk.toFixed(1),自動氣血:g.max,最佳氣血:top.hp})}
console.table(rows);const a=rows.map(r=>r.自動換裝落後),k=rows.map(r=>r.一鍵最強落後),sum={存檔數:rows.length,自動換裝平均落後:+avg(a).toFixed(1),自動換裝最多落後:Math.max(...a),一鍵最強平均落後:+avg(k).toFixed(1),一鍵最強最多落後:Math.max(...k),一鍵最強比自動換裝更差:rows.filter(r=>r.一鍵最強落後>r.自動換裝落後+.05).length};console.log(sum)
save('60-loadout.json',{總計:sum,rows})
