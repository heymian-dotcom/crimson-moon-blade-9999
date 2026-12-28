'use strict'
// 逐張地圖巡查：36 張野外、36 個副本。每張自動戰鬥 5 分鐘，記錄有沒有例外、擊殺速度、怪物種類、地形可行走比例、起點到出口能否走到。
const {load,hero,save}=require('./lib.cjs'),rows=[]
for(const d of [false,true])for(let n=0;n<36;n++){
 const E=load({seed:40+n}),g=hero(E,{job:n%3,level:140,n:0,power:1200,grade:5,rank:90,k:30000});let err=''
 for(let i=0;i<36;i++)g.s.quests['d'+i]={...E.newQuest(),wins:1,done:true,step:8,count:1}
 let ok=false;try{ok=g.enter(n,d)}catch(e){err=String(e)}
 const L=g.land,free=L.free?.length||0,area=(L.w||0)*(L.h||0);let reach='';try{const p=L.route?L.route(g.hero,L.gate):L.path?.(g.hero,L.gate);reach=p?.length?p.length:'?'}catch{reach='錯'}
 const kinds=new Set(),k0=g.s.k,at=g.s.n;g.auto=2;let t=0
 try{for(;t<6000;t++){g.update(.05);if(t%20===0)for(const m of g.mobs)if(!m.boss)kinds.add(m.sprite||m.id)}}catch(e){err=String(e).slice(0,80)}
 rows.push({類型:d?'副本':'野外',編號:n+1,名稱:E.Realms[Math.floor(n/6)][d?'raids':'places'][n%6],入到:ok,尺寸:L.w+'×'+L.h,可行走:Math.round(100*free/area)+'%',地磚:E.Realms[Math.floor(n/6)].terrain[n%6],擊殺每分:+((g.s.k-k0)/5).toFixed(1),怪物種類:kinds.size,留在原圖:g.s.n===at||d,錯誤:err})
}
const f=rows.filter(r=>r.類型==='野外'),r=rows.filter(r=>r.類型==='副本'),kk=a=>a.map(x=>x.擊殺每分);console.table(rows)
const sum={例外:rows.filter(r=>r.錯誤).length,入不到:rows.filter(r=>!r.入到).length,野外擊殺每分:[Math.min(...kk(f)),Math.max(...kk(f))],副本擊殺每分:[Math.min(...kk(r)),Math.max(...kk(r))],尺寸種類:[...new Set(rows.map(r=>r.尺寸))],野外用過的地磚種類:new Set(f.map(r=>r.地磚)).size};console.log(sum);save('28-map-tour.json',{摘要:sum,地圖:rows})
