'use strict'
// 一夜築城：未築城／石牆／箭樓 對攻城及守城的實際影響。裝備落後的 Lv.70 玩家（攻擊為該圖標準 0.56 倍），霸業，每格 N 場。
const {load,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs'),N=+(process.argv[2]||8),side=process.argv[3]||'both',rows=[]
for(const defend of side==='both'?[false,true]:[side==='守'])for(const fort of [0,1,2])for(const style of ['全自動','亂撳']){
 let win=0,time=[],walls=0
 for(let i=0;i<N;i++){
  const E=load({seed:31+i*97,now:Date.UTC(2026,11,28,1,5)}),s={...E.saveBase(),chosen:true,job:0,level:70}
  for(let n=0;n<=16;n++)s.quests['f'+n]={...E.newQuest(),wins:1,done:true,step:6,count:1}
  s.n=16;s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0};s.equipped=Array.from({length:6},(_,slot)=>({job:0,slot,set:slot%3,mod:slot,grade:4,rank:22,power:240}))
  const g=new E.Adventure(s);E.startJourney(s);s.journey.chapter=2;g.social.join(0);g.social.fill();g.social.data.fort=fort;if(defend)g.social.data.owner=g.social.clan;const seed=g.land;let sum=null;g.emit=(e,z)=>{if(e==='siegeResult')sum=z}
  g.social.siege(2,defend);walls=g.land.props.filter(p=>/^fort[15]$/.test(p.kind||'')).length
  for(let t=0;t<250*20&&!sum;t++){const w=g.social.war,h=g.hero
   if(style==='全自動')g.auto=1;else if(w&&!g.stun){const p=g.social.siegeGoal;if(p&&E.dist(p,h)>(p.life?g.job.range:2)){if(t%6===0||!g.way.length)g.tap(p,p.life?p:null)}else{if(p?.life)g.target=p;manual(g,t,{dodge:false})}}
   g.update(.05)}
  if(sum){if(sum.won)win++;time.push(sum.time)}
 }
 rows.push({模式:defend?'守城':'攻城',築城:['未築','石牆','箭樓'][fort],打法:style,勝率:Math.round(100*win/N)+'%',平均秒:Math.round(avg(time)),場內擺設:walls})
}
console.table(rows);save('32-fort-'+side+'.json',rows)
