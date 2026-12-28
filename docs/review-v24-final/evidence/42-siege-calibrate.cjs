'use strict'
// 攻城校準試驗：只在測試記憶體內改守軍（連城門）氣血倍率 e，不改遊戲檔案。
// 角色合乎該圖標準（1.0 倍）；LAG=1 改用裝備落後的角色（0.56 倍）。
// 用法：node 42-siege-calibrate.cjs <場數> <職業> <難度 0-2> <e 列表>
const {load,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const now=Date.UTC(2026,11,28,1,5),N=+(process.argv[2]||12),jobs=['戰士','法師','道士'],only=[+process.argv[3]||0],level=+(process.argv[4]||2),list=(process.argv[5]||'.85,.95').split(',').map(Number)
const kits=process.env.LAG?{'裝備落後（0.56 倍）':{level:70,n:16,gear:{grade:4,rank:22,power:240}}}:{'合乎標準（1.0 倍）':{level:70,n:16,gear:{grade:4,rank:37,power:575}}},rows=[]
for(const job of only)for(const [name,k] of Object.entries(kits))for(const diff of [level])for(const e of list)for(const style of ['全自動','亂撳','識玩']){
 let win=0,time=[],downs=0,prize=[]
 for(let i=0;i<N;i++){
  const E=load({seed:31+i*97+job*7,now}),s={...E.saveBase(),chosen:true,job,level:k.level}
  for(let n=0;n<=k.n;n++)s.quests['f'+n]={...E.newQuest(),wins:1,done:true,step:6,count:1}
  s.n=k.n;s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0}
  if(k.gear)s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:slot%3,mod:slot,...k.gear}))
  const g=new E.Adventure(s);E.startJourney?.(s);if(k.level>=66&&s.journey)s.journey.chapter=2;g.social.join(0);g.social.fill()
  let sum=null;g.emit=(k,z)=>{if(k==='siegeResult')sum=z;if(k==='revive')downs++}
  g.social.siege(diff,false)
  for(const v of [...g.social.list.filter(v=>v.side===-1),g.social.war.gate])v.life=v.max=Math.round(v.max*e)
  for(let t=0;t<250*20&&!sum;t++){
   const w=g.social.war,h=g.hero
   if(style==='全自動')g.auto=1
   else if(w&&!g.stun){
    const p=g.social.siegeGoal,drum=style==='識玩'&&w.drum&&!w.drum.claimed&&E.dist(w.drum,h)<9?w.drum:null
    if(style==='識玩'&&!w.volley)g.social.volley()
    if(drum&&E.dist(drum,h)>1.2){if(t%6===0)g.tap(drum)}
    else if(!drum&&p&&E.dist(p,h)>(p.life?g.job.range:2)){if(t%6===0||!g.way.length)g.tap(p,p.life?p:null)}
    else{if(p?.life)g.target=p;manual(g,t,{dodge:style==='識玩'})}
   }
   g.update(.05)
  }
  if(sum){if(sum.won){win++;prize.push(...sum.prizes)}time.push(sum.time)}
 }
 rows.push({職業:jobs[job],角色:name,難度:['奪城','血戰','霸業'][diff],守軍氣血倍率:e,打法:style,勝率:Math.round(100*win/N)+'%',平均秒:Math.round(avg(time)),每場倒地:(downs/N).toFixed(1),勝出獎勵:prize.length?[['神裝',4],['至尊',5]].map(([n,k])=>[n,prize.filter(p=>p.grade===k).length/win]).filter(v=>v[1]).map(v=>v[0]+' '+v[1]+' 件').join('＋')+'，戰力中位 '+prize.map(p=>p.power).sort((a,b)=>a-b)[prize.length>>1]:'—'})
}
for(const r of rows)console.log(Object.values(r).join(' | '))
save('42-siege-calibrate-'+level+'-'+only[0]+(process.env.TAG?'-'+process.env.TAG:'')+'.json',rows)
