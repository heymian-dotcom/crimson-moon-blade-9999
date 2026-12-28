'use strict'
// 赤月深入輪流換地圖，多久集齊全部可得神器。首領次序每圖相差 5，所以換三張圖就會見齊 24 隻。
const {load,hero,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
let clock=Date.UTC(2026,11,28,3,5);const rows=[]
for(const [name,o] of [['Lv.60 戰士',{job:0,level:60,power:300}],['Lv.80 道士',{job:2,level:80,power:400}]]){
 const E=load({seed:3,now:()=>clock}),g=hero(E,{...o,n:0}),j=g.s.journey;j.artifacts={};j.bound=[];j.stones=0
 let map=0,deaths=0;const times=[];g.emit=k=>{if(k==='revive')deaths++}
 for(let t=0;t<40*1200;t++){
  const d=j.depth
  if(!g.stun&&!g.wait){if(!d)E.Realm.delve(g);else if(d.ready){if(d.floor>=8){E.Realm.extract(g);map=(map+1)%6;g.enter(map)}else E.Realm.delve(g)}}
  if(g.legend&&!g.legend.dead&&!g.stun){if(E.dist(g.hero,g.legend)>g.job.range)g.tap(g.legend,g.legend);else g.target=g.legend}
  manual(g,t);g.update(.05);clock+=50
  const n=Object.keys(j.artifacts).length;while(times.length<n)times.push(+(g.clock/60).toFixed(1))
 }
 const have=Object.keys(j.artifacts).map(Number)
 rows.push({角色:name,四十分鐘神器種類:times.length,第10件分鐘:times[9]??'—',第20件分鐘:times[19]??'—',最後一件分鐘:times.at(-1),氣絕:deaths,剩餘神鑄石:j.stones,攞唔到編號:Array.from({length:36},(_,i)=>i+1).filter(i=>!have.includes(i)).join(',')})
}
console.table(rows);save('17-delve-collect.json',rows)
