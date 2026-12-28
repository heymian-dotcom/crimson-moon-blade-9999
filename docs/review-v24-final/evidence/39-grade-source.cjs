'use strict'
// 一小時內的神裝及至尊來自哪裏。新角色，手動及全自動各一小時（加速模擬），按來源分類。
// 來源以 drop() 的稀有度分：0＝普通怪，1＝精英、鬼怪或任務寶箱，2＝稀有首領及秘寶箱；其餘（地上爭王戰利品等）直接經 collect() 入袋。
const {load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs'),jobs=['戰士','法師','道士'],rows=[]
for(const job of [0,1,2])for(const mode of ['手動','全自動']){
 let clock=Date.UTC(2026,11,28,0,0);const E=load({seed:900+job*7+101,now:()=>clock}),s={...E.saveBase(),chosen:true,job},g=new E.Adventure(s);E.startJourney(s)
 const from=new WeakMap(),c={},add=(k,q)=>{const v=c[k]??={件數:0,神裝:0,至尊:0};v.件數++;if(q===4)v.神裝++;if(q===5)v.至尊++}
 const drop=g.drop.bind(g);g.drop=function(m,r=0){const n=g.pickups.length;drop(m,r);for(const p of g.pickups.slice(n))if(p.g)from.set(p,['普通怪','精英及任務寶箱','稀有首領及秘寶箱'][r]??r)}
 const collect=g.collect.bind(g);g.collect=o=>{if(!o.claimed&&o.g)add(from.get(o)||'其他',o.g.grade);collect(o)}
 const {dist}=E;let hold=null,held=null
 for(let t=0;t<72000;t++){
  if(mode==='全自動')g.auto=1
  else{if(g.auto)g.cancel()
   if(!g.stun&&!g.wait){
    if(g.kingReady){const r=E.settleCrown(g,{result:{won:true,time:90,clean:false,swift:false},mode:'gate',region:g.region,rank:g.gateRank,seal:0,hearts:2,elapsed:120,g:{s}});if(r){for(const q of r.items||[])add('六王及尾王',q.grade)}}
    else if(g.q.done){g.next();g.auto=0}
    else{const h=g.hero,boss=g.legend&&!g.legend.dead?g.legend:null
     if(!hold||hold.dead||hold.remove||(hold.life==null?!g.nodes.includes(hold):!g.mobs.includes(hold))||g.q.sub&&!hold.quest||boss&&hold!==boss||held!==g.q)hold=boss||g.objective(),held=g.q
     const near=g.nearest(g.mobs,h,m=>!m.dead&&(!m.boss||m===hold||m.legend!=null)&&dist(m,h)<g.job.range+1.1&&g.land.clear(h,m))
     if(near){if(!g.target||g.target.dead||dist(g.target,h)>g.job.range+1.2)g.target=near;if(g.goTo)g.cancelNav();manual(g,t)}
     else{g.press=false;if(hold&&(t%10===0||!g.way.length))g.tap(hold,hold.life?hold:null)}}
   }}
  g.update(.05);clock+=50
 }
 const all=Object.values(c).reduce((a,v)=>a+v.神裝+v.至尊,0)
 for(const [k,v] of Object.entries(c))rows.push({職業:jobs[job],玩法:mode,來源:k,...v,佔神裝以上:Math.round(100*(v.神裝+v.至尊)/Math.max(1,all))+'%'})
 rows.push({職業:jobs[job],玩法:mode,來源:'合計',件數:Object.values(c).reduce((a,v)=>a+v.件數,0),神裝:Object.values(c).reduce((a,v)=>a+v.神裝,0),至尊:Object.values(c).reduce((a,v)=>a+v.至尊,0),佔神裝以上:'100%'})
}
console.table(rows);save('39-grade-source.json',rows)
