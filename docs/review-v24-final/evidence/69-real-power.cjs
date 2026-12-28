'use strict'
// 同一個戰力比之下，自然成長的角色實際輸出及承受力，比「標準角色」（研習、熟練、神器、詞綴全部是零）高多少。
// 做法：同一張野外圖，面前放一隻不會死、不還手的首領，亂按六十秒，計每秒傷害 ÷ 該圖標準攻擊。
// 用法：node 69-real-power.cjs
const fs=require('fs'),path=require('path'),{load,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const jobs=['戰士','法師','道士'],HP=[12500,9650,10500],now=Date.UTC(2026,11,28,4,0),nat=path.join(__dirname,'data/natural')
function dps(g,E,seconds=60){ // 木樁氣血＝135 萬 × 標準攻擊，精英身分（否則戰士會一刀秒殺），每步補滿、不會破防（處決按最大氣血計傷害，不是這裏要量的）
 const h=g.hero,spot=g.land.closest({x:h.x+1.6,y:h.y});g.mobs=[];g.nodes=[];g.legend=null
 const m={id:0,name:'木樁',x:spot.x,y:spot.y,life:1,max:1,speed:0,damage:0,boss:true,elite:true,cd:1e9,flash:0,poison:0,stopped:0,scale:1,atk:0,home:{...spot}}
 const full=Math.round(1350000*(1+.17*g.tier));let total=0;m.max=full
 g.mobs.push(m);g.target=m;let t=0
 while(t<seconds*20){m.life=full;g.mobs=[m];g.target=m;m.x=spot.x;m.y=spot.y;m.dead=0;m.cd=1e9;m.stopped=0;m.posture=undefined;m.broken=0;g.hp=g.max;manual(g,t,{dodge:false});g.update(.05);total+=full-m.life;t++}
 return total/seconds
}
const rows=[]
for(const job of [0,1,2]){
 const base=[1,2,3].map(k=>{const E=load({seed:50+k,now}),g=hero(E,{job,level:60,n:16,power:400}),A=E.BotBrain.budget(g),c=g.compute.bind(g);g.compute=()=>{c();g.atk=A;g.max=Math.round(HP[job]*1.1*A)};g.compute();return dps(g,E)/A}),b=avg(base)
 rows.push({職業:jobs[job],角色:'標準角色（其他勝率腳本用）',戰力比:1,'每秒傷害（標準攻擊的倍數）':Math.round(b),同一戰力比之下的實際輸出:'×1',研習:'0',熟練:'0'})
 for(const name of ['10m','30m','1h','2h','4.5h','10h']){
  const raw=fs.readFileSync(path.join(nat,job+'-'+name+'.json'),'utf8');let ratio=0,s
  const one=[1,2,3].map(k=>{const E=load({seed:50+k,now});s=JSON.parse(raw);s.raid=s.hard=false;const g=new E.Adventure(s);g.cancel();const A=1+.17*g.tier;ratio=g.atk/A;return dps(g,E)/A})
  rows.push({職業:jobs[job],角色:'自然 '+name.replace('m',' 分鐘').replace('h',' 小時'),戰力比:+ratio.toFixed(2),'每秒傷害（標準攻擊的倍數）':Math.round(avg(one)),同一戰力比之下的實際輸出:'×'+(avg(one)/ratio/b).toFixed(2),研習:s.studies[job].join('/'),熟練:s.practice.join('/')})
 }
}
for(const r of rows)console.log(Object.values(r).join(' | '))
save('69-real-power.json',rows)
