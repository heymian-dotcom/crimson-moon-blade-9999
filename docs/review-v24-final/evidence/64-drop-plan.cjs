'use strict'
// 新掉落表試算：以 08-growth.cjs 的 PLAN 選項，在記憶體改掉落率，量三職業、多個種子的手動結果。不改遊戲檔案。
// 用法：node 64-drop-plan.cjs <小時> <種子數> <方案> [方案…]　　方案寫法同 PLAN，例如 0.05,0.04,0.03,named；「now」是目前程式
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{save}=require('./lib.cjs')
const [,,H='1',N='3',...plans]=process.argv,hours=+H,seeds=+N,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'plan-')),out=[],jobs=['戰士','法師','道士'],avg=a=>a.reduce((x,y)=>x+y,0)/a.length
for(const plan of plans.length?plans:['now'])for(let job=0;job<3;job++){
 const all=[]
 for(let seed=1;seed<=seeds;seed++){
  const env={...process.env,MOON_OUT:tmp};if(plan==='now')delete env.PLAN;else env.PLAN=plan
  const r=spawnSync(process.execPath,[path.join(__dirname,'08-growth.cjs'),job,'manual',hours,seed],{env,encoding:'utf8'});if(r.status)throw Error(r.stderr)
  const f=`08-growth-${job}-manual-${hours}h${plan==='now'?'':'-plan-'+plan.replaceAll(',','-').replaceAll(':','_')}${seed>1?'-s'+seed:''}.json`;all.push(JSON.parse(fs.readFileSync(path.join(tmp,f))))
 }
 const last=all.map(d=>d.rows.at(-1)),h=all.map(d=>d.rows.find(r=>r.時間==='1 小時')||d.rows.at(-1)),pick=(k)=>all.map(d=>d.首次分鐘[k]??null)
 const row={方案:plan,職業:jobs[job],每小時神裝:+(avg(all.map(d=>d.全部掉落[4]))/hours).toFixed(1),每小時至尊:+(avg(all.map(d=>d.全部掉落[5]))/hours).toFixed(1),首件神器分鐘:pick('首件神器'),六件神裝以上分鐘:pick('六件神裝以上'),第一小時神器:h.map(r=>r.神器),最後神器:last.map(r=>r.神器),最後等級:last.map(r=>r.等級),最後攻擊倍率:last.map(r=>r.攻擊倍率),氣絕:all.map(d=>d.rows.reduce((n,r)=>n+r.氣絕,0)),突破第1章:pick('突破第1章')}
 out.push(row);console.log(JSON.stringify(row))
}
save(`64-drop-plan-${hours}h${process.env.TAG||''}.json`,out)
