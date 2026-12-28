'use strict'
// 攻城：全自動／亂撳／識玩 × 三難度 × 三種角色。用法：node 12-siege.cjs <每格場數> [職業 0-2] [角色 0-2]
// 角色：Lv.1 空手；裝備落後（攻擊只有該圖標準的 0.56 倍）；合乎標準（1.0 倍，08 的真實成長曲線在 0.8 至 1.3 倍之間）。
// 七十級的角色必定已突破頭兩章；不設定的話，加了攻城資格之後會被擋在門外
const {load,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const now=Date.UTC(2026,11,28,1,5),N=+(process.argv[2]||12),jobs=['戰士','法師','道士'],only=process.argv[3]==null?[0,1,2]:[+process.argv[3]]
const kits={'新角色 Lv.1 空手':{level:1,n:0},'裝備落後（0.56 倍）':{level:70,n:16,gear:{grade:4,rank:22,power:240}},'合乎標準（1.0 倍）':{level:70,n:16,gear:{grade:4,rank:37,power:575}}},pick=process.argv[4],rows=[]
for(const job of only)for(const [name,k] of Object.entries(kits).filter((_,i)=>pick==null||i===+pick))for(const diff of [0,1,2])for(const style of ['全自動','亂撳','識玩']){
 let win=0,time=[],downs=0,prize=[]
 for(let i=0;i<N;i++){
  const E=load({seed:31+i*97+job*7,now}),s={...E.saveBase(),chosen:true,job,level:k.level}
  for(let n=0;n<=k.n;n++)s.quests['f'+n]={...E.newQuest(),wins:1,done:true,step:6,count:1}
  s.n=k.n;s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0}
  if(k.gear)s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:slot%3,mod:slot,...k.gear}))
  const g=new E.Adventure(s);E.startJourney?.(s);if(k.level>=66&&s.journey)s.journey.chapter=2;g.social.join(0);g.social.fill()
  let sum=null;g.emit=(e,z)=>{if(e==='siegeResult')sum=z;if(e==='revive')downs++}
  g.social.siege(diff,false)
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
 rows.push({職業:jobs[job],角色:name,難度:['奪城','血戰','霸業'][diff],打法:style,勝率:Math.round(100*win/N)+'%',平均秒:Math.round(avg(time)),每場倒地:(downs/N).toFixed(1),勝出獎勵:prize.length?[['神裝',4],['至尊',5]].map(([n,k])=>[n,prize.filter(p=>p.grade===k).length/win]).filter(v=>v[1]).map(v=>v[0]+' '+v[1]+' 件').join('＋')+'，戰力中位 '+prize.map(p=>p.power).sort((a,b)=>a-b)[prize.length>>1]:'—'})
}
for(const r of rows)console.log(Object.values(r).join(' | '))
// 檢查舊版時用 TAG 分開檔名，避免蓋過 V24 的結果
save('12-siege'+(process.env.TAG?'-'+process.env.TAG:'')+(only.length===1?'-'+only[0]:'')+(pick==null?'':'-'+pick)+'.json',rows)
