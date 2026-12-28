'use strict'
// 守城：Lv.1 空手、裝備落後（0.56 倍）、合乎標準（1.0 倍），全自動，三個難度，各 6 場。確認守城有沒有挑戰，及獎勵。
// 用法：node 33-defend-weak.cjs [職業 0-2]（預設戰士；法師、道士的輸出檔名加上職業編號）
const {load,save,avg}=require('./lib.cjs'),rows=[],job=+(process.argv[2]||0),names=['戰士','法師','道士']
for(const [name,level,n,gear] of [['Lv.1 空手',1,0,null],['裝備落後（0.56 倍）',70,16,{grade:4,rank:22,power:240}],['合乎標準（1.0 倍）',70,16,{grade:4,rank:37,power:575}]])for(const diff of [0,1,2]){let win=0,time=[],prize=0,shut=false,gate=[]
 for(let i=0;i<6;i++){const E=load({seed:31+i*97+job*7,now:Date.UTC(2026,11,28,1,5)}),s={...E.saveBase(),chosen:true,job,level};for(let k=0;k<=n;k++)s.quests['f'+k]={...E.newQuest(),wins:1,done:true,step:6,count:1};s.n=n;s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0};if(gear)s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:slot%3,mod:slot,...gear}))
  const g=new E.Adventure(s);E.startJourney(s);if(level>=66)s.journey.chapter=2;g.social.join(0);g.social.fill();g.social.data.owner=g.social.clan;let sum=null;g.emit=(e,z)=>{if(e==='siegeResult')sum=z};g.social.siege(diff,true);const w=g.social.war;let low=1;if(!w){shut=true;break}
  for(let t=0;t<250*20&&!sum;t++){g.auto=1;g.update(.05);if(w.gate)low=Math.min(low,Math.max(0,w.gate.life/w.gate.max))}
  gate.push(low);if(sum){if(sum.won){win++;prize+=sum.prizes?.length||0}time.push(sum.time)}}
 rows.push({職業:names[job],角色:name,難度:['奪城','血戰','霸業'][diff],打法:'全自動守城',勝率:shut?'不可報名':Math.round(win/6*100)+'%',平均秒:shut?'—':Math.round(avg(time)),城門最低血量:shut?'—':Math.round(avg(gate)*100)+'%',每勝獎勵件數:win?prize/win:0})}
console.table(rows);save('33-defend'+(job?'-'+job:'')+'.json',rows)
