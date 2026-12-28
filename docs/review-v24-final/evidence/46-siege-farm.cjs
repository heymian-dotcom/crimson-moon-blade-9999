'use strict'
// 同一個角色同一日連續攻城：獎勵會不會無限累積。12 每場都用新角色，看不到這一點。
// 用法：node 46-siege-farm.cjs <場數> <職業 0-2> [難度 0-2，不填就三個都測]
const {load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const N=+(process.argv[2]||10),job=+(process.argv[3]||0),only=process.argv[4],rows=[]
for(const style of ['全自動','識玩'])for(const diff of only==null?[0,1,2]:[+only]){
 const E=load({seed:31+job*7,now:Date.UTC(2026,11,28,1,5)}),s={...E.saveBase(),chosen:true,job,level:70}
 for(let n=0;n<=16;n++)s.quests['f'+n]={...E.newQuest(),wins:1,done:true,step:6,count:1}
 s.n=16;s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0};s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:slot%3,mod:slot,grade:4,rank:37,power:575}))
 const g=new E.Adventure(s);E.startJourney(s);s.journey.chapter=2;g.social.join(0);g.social.fill();let sum=null,wins=0,fought=0;const got={4:0,5:0};g.emit=(e,z)=>{if(e==='siegeResult')sum=z};const t0=g.clock
 for(let i=0;i<N;i++){
  sum=null;for(let t=0;t<20*30&&(g.stun||g.wait);t++)g.update(.05)
  if(!g.social.siege(diff,false))break
  fought++
  for(let t=0;t<250*20&&!sum;t++){const w=g.social.war,h=g.hero
   if(style==='全自動')g.auto=1
   else if(w&&!g.stun){const p=g.social.siegeGoal,drum=w.drum&&!w.drum.claimed&&E.dist(w.drum,h)<9?w.drum:null;if(!w.volley)g.social.volley();if(drum&&E.dist(drum,h)>1.2){if(t%6===0)g.tap(drum)}else if(!drum&&p&&E.dist(p,h)>(p.life?g.job.range:2)){if(t%6===0||!g.way.length)g.tap(p,p.life?p:null)}else{if(p?.life)g.target=p;manual(g,t,{dodge:true})}}
   g.update(.05)}
  if(sum?.won){wins++;for(const p of sum.prizes)got[p.grade]=(got[p.grade]||0)+1}
 }
 rows.push({職業:['戰士','法師','道士'][job],打法:style,難度:['奪城','血戰','霸業'][diff],場數:fought,勝出:wins,神裝:got[4],至尊:got[5],分鐘:+((g.clock-t0)/60).toFixed(1)})
}
console.table(rows);save('46-siege-farm'+(process.env.TAG?'-'+process.env.TAG:'')+'-'+job+'.json',rows)
