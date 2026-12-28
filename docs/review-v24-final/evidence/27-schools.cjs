'use strict'
// 八大流派（同流派兩件、三覺、共鳴）對沒有神器的同職業角色：清怪速度及首領傷害。規格：流派之間清怪效率差不超過 25%。
// 固定時鐘；清怪每組八個種子、每個四分鐘取平均，首領傷害三個種子、每個兩分鐘取平均。三職業分三個子程序同時跑，再合併。
const {load:raw,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const load=o=>raw({now:Date.UTC(2026,11,28,3,5),...o})
const S=[['血戰',0,[[1,2],[1,3],[3,4]]],['斷魂',0,[[5,6],[5,7],[6,7]]],['鐵壁',0,[[9,10],[10,12],[9,12]]],['焚野',1,[[13,14],[13,15],[14,16]]],['驚雷',1,[[17,18],[17,20],[18,19]]],['霜天',1,[[21,22],[22,23],[21,23]]],['獸王',2,[[24,25],[24,26],[26,27]]],['萬毒',2,[[28,29],[28,30],[28,31]]]]
const dress=(g,ids)=>{g.s.journey.artifacts=Object.fromEntries(ids.map(i=>[i,3]));g.s.journey.bound=[...ids];g.rerate()}
function clear(job,ids){return avg([31,32,33,34,35,36,37,38].map(seed=>{const E=load({seed}),g=hero(E,{job,level:60,n:16,power:300});dress(g,ids);const v=E.Relics.victory;E.Relics.victory=()=>{};const k=g.s.k;for(let t=0;t<4800;t++){manual(g,t);g.update(.05)}E.Relics.victory=v;return (g.s.k-k)/4}))}
function boss(job,ids){return avg([7,8,9].map(seed=>{const E=load({seed}),g=hero(E,{job,level:60,n:16,power:300});dress(g,ids);g.mobs=[];const m=g.spawn({x:g.hero.x+1.2,y:g.hero.y},2);m.life=m.max=1e13;const mo=g.monster;g.monster=()=>{};for(let t=0;t<2400;t++){g.target=m;m.x=g.hero.x+1.2;m.y=g.hero.y;manual(g,t,{dodge:false});g.update(.05)}g.monster=mo;return 1e13-m.life}))}
if(process.env.SHARD){
 const job=+process.env.SHARD,base=[clear(job,[]),boss(job,[])],rows=[]
 for(const [name,j,pairs] of S)if(j===job){const r=pairs.map(p=>[p,clear(job,p),boss(job,p)]).sort((a,b)=>b[1]-a[1])[0];rows.push({流派:name,職業:['戰士','法師','道士'][job],最佳兩件:r[0].join('+'),每分鐘擊殺:+r[1].toFixed(1),相對無神器:Math.round((r[1]/base[0]-1)*100)+'%',首領傷害相對無神器:Math.round((r[2]/base[1]-1)*100)+'%'})}
 process.stdout.write(JSON.stringify({base:base[0],rows}))
}else{
 const {execFile}=require('child_process')
 const run=j=>new Promise((ok,no)=>execFile(process.execPath,[__filename],{env:{...process.env,SHARD:String(j)},maxBuffer:1e7},(e,o)=>e?no(e):ok(JSON.parse(o))))
 Promise.all([0,1,2].map(run)).then(all=>{
  const rows=all.flatMap(a=>a.rows),k=rows.map(r=>r.每分鐘擊殺),spread=Math.round((Math.max(...k)/Math.min(...k)-1)*100)
  console.table(rows);console.log('最快與最慢流派相差',spread+'%','；無神器基準每分鐘擊殺',all.map(a=>a.base.toFixed(1)).join('／'))
  save('27-schools.json',{基準每分鐘擊殺:all.map(a=>+a.base.toFixed(1)),流派:rows,最快與最慢相差百分比:spread})
 })
}
