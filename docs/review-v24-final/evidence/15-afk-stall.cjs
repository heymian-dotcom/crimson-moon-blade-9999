'use strict'
// 掛機死循環：自動推圖到「裝備達標、但章節未親手突破」的尾王門口後，會否永久停住。
// 角色：野外 30 張普通圖已清，六個尾王等候，未親手打過尾王（即只掛機的玩家）；身上為自然模擬 3 小時的裝備水平。
// 「未達標」= 裝備未夠自動打尾王；「達標」= 裝備剛夠。逐版本執行，找出由哪一版開始。
// 最後一組讀目前的程式，修復之後用它驗收：重新入圖不多於 20 次、擊殺不少於 150。
// 正常推圖五分鐘會入圖 5 至 8 次；死循環時是 6,000 次。只有一隻尾王達標時重入同一張圖，多隻達標時輪流換圖。
const {load,save}=require('./lib.cjs')
const now=Date.UTC(2026,11,28,1,5),rows=[]
const versions=[['V18.0','e830d08'],['正式分支 V18.1','1f9cb84'],['V18.2','817f63f'],['V18.3','0c2b9f8'],['V19.1','65cea03'],['V24','6b5da59'],['目前程式（MOON_ROOT）',undefined]]
function state(E,power,job=0){
 const s={...E.saveBase(),chosen:true,job,level:40,time:now}
 for(let n=0;n<36;n++)s.quests['f'+n]=n%6===5?{...E.newQuest(),step:6}:{...E.newQuest(),wins:1,done:true,step:6,count:1}
 s.forge=[40,40,40,40,40,40]
 s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:slot%3,grade:4,rank:40,power,mod:slot}))
 s.n=4;return s
}
for(const [name,commit] of versions)for(const power of [260,520]){
 const E=load({commit,seed:3,now}),g=new E.Adventure(state(E,power));if(E.startJourney)E.startJourney(g.s)
 let enters=0;g.emit=k=>{if(k==='enter')enters++}
 g.auto=1;const k0=g.s.k,gold=g.s.gold,t0=process.hrtime.bigint()
 let steps=0;for(;steps<20*300;steps++){g.update(.05);if(Number(process.hrtime.bigint()-t0)>8e9)break}
 const ms=Number(process.hrtime.bigint()-t0)/1e6
 const pass=E.waitingKings(g.s).filter(q=>E.canSweepGate(g.kit,q)).length
 rows.push({版本:name,'六件合計（連鍛造）':Math.round(g.kit.power),氣魄:Math.round(g.kit.resolve),達標尾王:pass,遊戲秒數:Math.round(steps/20),擊殺:g.s.k-k0,金幣增加:g.s.gold-gold,重新入圖次數:enters,'每步毫秒':+(ms/steps).toFixed(3),停在:'野外'+(g.s.n+1)+(g.s.raid?'（副本）':''),模式:g.auto})
}
console.table(rows)
// 八小時離線結算的實際時間與收益（與 idle.js 相同做法）
const off=[];for(const power of [260,520]){
 const E=load({seed:3,now}),g=new E.Adventure(state(E,power));E.startJourney(g.s);g.auto=1;const k=g.s.k,t0=Date.now();let i=0
 for(;i<8*3600*20;i++){g.update(.05);if(i%2000===0&&Date.now()-t0>25000)break}
 const sec=(Date.now()-t0)/1000;off.push({六件合計:power*6,已計遊戲小時:+(i/72000).toFixed(2),用時秒:+sec.toFixed(1),'推算八小時結算要':Math.round(sec*576000/i)+' 秒',擊殺:g.s.k-k})
}
console.table(off);save('15-afk-stall.json',{逐版本:rows,八小時離線:off})
