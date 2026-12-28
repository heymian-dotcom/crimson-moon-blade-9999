'use strict'
// 殘血時間：親手玩（會閃避、不閃避）時，氣血低過一半、35% 的時間佔幾多；自動回血（跌穿 42% 即補 44%，15 秒一次）用過幾多次。
// 對照：在記憶體拿走自動回血。用自然存檔，在該角色正常推進的位置玩，不改任何遊戲檔案。
// 用法：node 75-low-health.cjs [分鐘]
const fs=require('fs'),path=require('path'),{load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs'),N=+(process.argv[2]||10),rows=[]
const off=src=>{const a='this.hp<this.max*.42&&this.healCd<=0';if(src.split(a).length!==2)throw Error('找不到自動回血');return src.replace(a,'false&&this.healCd<=0')}
for(const [label,patch] of [['現況',undefined],['拿走自動回血',off]])for(const dodge of [true,false])for(const at of ['1h','2h','4.5h','10h'])for(const job of [0,1,2]){
 let now=Date.UTC(2026,11,28,1,0),heals=0,falls=0;const E=load({seed:11,now:()=>now,patch}),s=JSON.parse(fs.readFileSync(path.join(__dirname,'data/natural',job+'-'+at+'.json'),'utf8')),g=new E.Adventure(s,()=>{}),k=s.k
 let half=0,low=0,alive=0,least=1,was=g.hp>0
 for(let t=0;t<N*1200;t++){manual(g,t,{dodge});const cd=g.healCd;g.update(.05);now+=50;if(g.healCd>cd+1)heals++ // 自動回血會把冷卻設為 15 秒
  const p=g.hp/g.max;if(g.hp>0){alive++;if(p<.5)half++;if(p<.35)low++;if(p<least)least=p}
  if(was&&g.hp<=0)falls++;was=g.hp>0}
 rows.push({版本:label,打法:dodge?'識閃避':'不閃避',存檔:at,職業:['戰士','法師','道士'][job],等級:s.level,每分鐘擊殺:Math.round((s.k-k)/N),'低過五成的時間%':+(100*half/alive).toFixed(1),'低過三成半的時間%':+(100*low/alive).toFixed(1),最低氣血:Math.round(least*100)+'%',自動回血次數:heals,氣絕:falls})
}
const rowsOf=(v,d)=>rows.filter(x=>x.版本===v&&x.打法===d),mean=(l,k)=>+(l.reduce((a,x)=>a+x[k],0)/l.length).toFixed(1),sum=[]
for(const v of ['現況','拿走自動回血'])for(const d of ['識閃避','不閃避']){const l=rowsOf(v,d);sum.push({版本:v,打法:d,每分鐘擊殺:mean(l,'每分鐘擊殺'),'低過五成的時間%':mean(l,'低過五成的時間%'),'低過三成半的時間%':mean(l,'低過三成半的時間%'),最低一次:Math.min(...l.map(x=>parseInt(x.最低氣血)))+'%',每十分鐘自動回血:+(mean(l,'自動回血次數')*10/N).toFixed(1),每十分鐘氣絕:+(mean(l,'氣絕')*10/N).toFixed(1)})}
console.table(rows);console.table(sum);save('75-low-health.json',{平均:sum,逐項:rows})
