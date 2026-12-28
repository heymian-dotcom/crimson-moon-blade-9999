// 流量及每月成本估算。流量公式由 22、24 號實測擬合；價格只列已查到的公開價。沒有真實營運數據，全部是估算。
import {put} from './out.mjs'
const measured=[[10,20.8],[40,57.2],[100,134.6],[200,262],[300,395],[400,523]],n=measured.length,mx=measured.reduce((s,p)=>s+p[0],0)/n,my=measured.reduce((s,p)=>s+p[1],0)/n
const b=measured.reduce((s,[x,y])=>s+(x-mx)*(y-my),0)/measured.reduce((s,[x])=>s+(x-mx)**2,0),a=my-b*mx,json=k=>a+b*k // KB/秒/人，同圖 k 人
const month=30.4*86400,TB=1e9 // KB → TB
const tiers=[[10,12,0,0,3,0,1],[50,24,0,0,12,0,1],[100,24,25,0,12,0,1],[500,72,30,15,27,12,21],[1000,216,147,60,53,12,31],[5000,684,420,120,160,24,96],[10000,1200,758,240,290,36,176]]
const rows=tiers.map(([peak,host,db,cache,backup,lb,ops])=>{
 const avg=peak/2,hot=avg/3,rest=(avg-hot)/11
 const now=(hot*json(hot)+(avg-hot)*json(rest))*month/TB // 現有原型：十二張圖，三分一人聚在一張
 const plan=avg*5*month/TB // 完成二進位、差異、視野之後，每人以 5 KB/秒（實測試算 1.2–2.8，另留協定開支）規劃
 const free=[0.5,4,4,8,10,35,60][tiers.findIndex(t=>t[0]===peak)],over=x=>Math.max(0,x-free)*1000*.93*.01
 const base=host+db+cache+backup+lb+ops
 return {高峰在線:peak,現有原型每月TB:+now.toFixed(1),現有原型超額流量費:Math.round(over(now)),改造後每月TB:+plan.toFixed(1),主機:host,資料庫及登入:db,快取:cache,備份:backup,負載平衡:lb,監控域名:ops,改造後每月USD:Math.round(base+over(plan)),改造後每月HKD:Math.round((base+over(plan))*7.8)}
})
console.log('流量擬合：每人每秒 KB =',a.toFixed(1),'+',b.toFixed(2),'× 同圖人數；誤差',measured.map(([x,y])=>Math.round((json(x)/y-1)*100)+'%').join(' '))
console.table(rows);const phone={同圖百人現有每小時MB:Math.round(134.6*3600/1000),改造後每小時MB:Math.round(5*3600/1000)};console.log(phone)
put('35-cost-model.json',JSON.stringify({擬合:{a,b},rows,phone},null,1))
