'use strict'
// 擊退次數及擊殺速度：手動十分鐘，三張地圖各十個種子取平均。用來驗收 V24-24。
// 用法：node 45-knockback.cjs <職業 0|1|2>。固定時鐘，重跑結果相同。
// 單一種子的擊殺速度本身有約一成上落，所以要看十個種子的平均。
const lib=require('./lib.cjs'),{hero,save,avg}=lib,{manual}=require('./bot.cjs')
const job=+(process.argv[2]||0),rows=[]
for(const [label,o] of [['Lv.1 新手圖',{level:1,n:0,power:20,rank:1,grade:1,k:0}],['Lv.40 第 9 圖',{level:40,n:8,power:220,rank:22}],['Lv.90 第 30 圖',{level:90,n:29,power:600,rank:60}]]){
 const kills=[],fly=[],wall=[]
 for(let seed=1;seed<=10;seed++){
  const E=lib.load({seed:100*seed+job,now:Date.UTC(2026,11,28,3,5)}),g=hero(E,{job,...o}),k0=g.s.k;let n=0,w=0
  const em=g.emit;g.emit=function(k,d,...r){if(k==='edge'&&d.kind==='撞牆')w++;return em.call(this,k,d,...r)}
  const sl=g.slide.bind(g)
  g.slide=dt=>{
   const before=[...(g.slides||[])].map(([m,s])=>[m,s,m.x,m.y,m.elite||m.boss]);sl(dt)
   for(const [m,s,x,y,big] of before){s._d=(s._d||0)+Math.hypot(m.x-x,m.y-y);if(s._d>.5&&!s._c){s._c=1;if(!big)n++}}
  }
  for(let t=0;t<12000;t++){manual(g,t,{dash:90});g.frameStep?g.frameStep(.05):g.update(.05)}
  kills.push((g.s.k-k0)/10);fly.push(n);wall.push(w)
 }
 rows.push({職業:['戰士','法師','道士'][job],場景:label,每分鐘擊殺:+avg(kills).toFixed(1),十分鐘擊退平均:Math.round(avg(fly)),最少:Math.min(...fly),最多:Math.max(...fly),十分鐘撞牆平均:Math.round(avg(wall))})
}
console.table(rows);save('45-knockback-'+job+(process.env.TAG?'-'+process.env.TAG:'')+'.json',rows)
