'use strict'
// 同級亂按勝率只有約 24% 的原因：以開發者的 tools/bench/pk.cjs 為底，一次只改一樣，其餘照舊。
//  步長：基準用 1/30 秒；真正遊戲由 frameStep 固定每步 1/20 秒。
//  模組：基準沒有載入 relics.js 及 realm.js（神器、世界）；真正遊戲有。
// 用法：node 51-pk-step.cjs [每格場數]
const fs=require('fs'),path=require('path'),{ROOT,save}=require('./lib.cjs'),N=+(process.argv[2]||200)
const raw=fs.readFileSync(path.join(ROOT,'tools/bench/pk.cjs'),'utf8'),once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('pk.cjs 已改，找不到：'+a);return s.replace(a,b)}
const rows=[]
for(const [name,step,full] of [['原樣：1/30 秒，欠兩個模組',0,0],['只改步長為 1/20 秒',1,0],['只補齊模組',0,1],['兩樣都改（最接近真正遊戲）',1,1]]){
 let src=raw.replace(/^\/\/.*\n/,'');src=once(src,"R=require('path').join(__dirname,'../../')","R="+JSON.stringify(ROOT+'/'))
 if(step)src=once(src,'g.update(1/30)','g.update(.05)')
 if(full)src=once(src,"const files=['lands','clans',","const files=['lands','clans','relics','realm',")
 const out=[],fake={log:()=>{},table:r=>out.push(...r)}
 new Function('require','process','console','__dirname',src)(require,{argv:['','',String(N),'','','','','',"1"]},fake,path.join(ROOT,'tools/bench'))
 for(const r of out)rows.push({設定:name,打法:r.打法,戰力比:r.戰力比,勝率:r.勝率,平均秒:r.平均秒,場數:N})
}
console.table(rows);save('51-pk-step.json',rows)
