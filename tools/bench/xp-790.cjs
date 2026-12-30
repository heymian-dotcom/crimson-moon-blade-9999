'use strict'
// 進度對照，同一存檔設定各跑 360 秒。離線欄載入 idle.js 使用的戰鬥模組。
const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
const now=1798430400000
for (const {ver,commit} of [{ver:"V24.1",commit:"80ba674"},{ver:"V24.1.1"}]){
 for(const job of [0,1,2]){
  const round=[]
  for(const files of [undefined,['lands','clans','relics','realm','field']]){
   const E=load({seed:790,now,commit,files}),g=hero(E,{level:790,job,n:35,power:810,rank:64}),s=g.s
   g.auto=2;let first=0
   for(let i=0;i<20*360;i++){
    g.update(.05)
    if(!first&&s.level>790)first=+(g.clock.toFixed(2))
   }
   round.push({k:s.k-5000,level:s.level,xp:s.xp,pct:+(s.xp*100/E.cost(s.level)).toFixed(4),first})
  }
  console.log(JSON.stringify({ver,job,online:round[0],offline:round[1]}))
 }
}
