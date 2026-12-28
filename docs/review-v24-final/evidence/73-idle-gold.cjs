'use strict'
// 自然存檔掛機三十分鐘的金幣收入（自動升級全開），換算每十分鐘。用來定護鏢獎金、贖金。贖金以身上戰力最高一件計。
// 用法：node 73-idle-gold.cjs [分鐘]　；留圖＝auto 2，推圖＝auto 1
const fs=require('fs'),path=require('path'),{load,save}=require('./lib.cjs'),N=+(process.argv[2]||30),rows=[]
for(const at of ['1h','2h','4.5h','10h'])for(const job of [0,1,2])for(const mode of [2,1]){
 let now=Date.UTC(2026,11,28,1,0);const E=load({seed:7,now:()=>now}),s=JSON.parse(fs.readFileSync(path.join(__dirname,'data/natural',job+'-'+at+'.json'),'utf8')),g=new E.Adventure(s,()=>{})
 s.autoGrow??={forge:true,study:true,reserve:0,spent:0,jade:0,forged:0,trained:0};s.autoGrow.forge=s.autoGrow.study=true;s.autoGrow.reserve=0
 const spent=s.autoGrow.spent,gold=s.gold,best=s.equipped.filter(Boolean).reduce((a,b)=>a.power>b.power?a:b),fee=E.BotBrain.ransom(best,g.tier)
 for(let t=0;t<N*1200;t++){g.auto=mode;g.update(.05);now+=50}
 const per=Math.round((s.autoGrow.spent-spent+s.gold-gold)/N*10)
 rows.push({存檔:at,職業:['戰士','法師','道士'][job],模式:mode===2?'留圖':'推圖',等級:s.level,每十分鐘金幣:per,贖金:fee,贖金等於幾分鐘:+(fee/per*10).toFixed(1),鎖住章節:s.journey?.chapter})
}
console.table(rows);save('73-idle-gold.json',rows)
