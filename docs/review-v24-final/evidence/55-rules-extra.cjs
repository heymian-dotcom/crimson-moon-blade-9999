'use strict'
// 三條倉庫測試沒有直接驗證的規則：
//   甲、離線折算：首八小時全數、其後四小時四成；再用同一角色真正結算 8、12、24 小時，看收益是否跟足。
//   乙、自動升級：隨機造 3,000 個狀態，檢查會不會花過保留金額、花成負數、花錯總數、升超等級、忽略開關。
//   丙、失裝後自動升級預留 500 金，夠不夠贖回裝備？逐級比較真正贖金。
// 用法：[MOON_ROOT=…] node 55-rules-extra.cjs [真正結算用的職業]
const {load,hero,save}=require('./lib.cjs'),now=Date.UTC(2026,11,28,1,5),out={}
{const E=load({now}),want=s=>Math.floor(s<=28800?s:28800+Math.min(14400,s-28800)*.4),list=[0,59,60,3600,28799,28800,28801,36000,43200,43201,86400,864000,-3600];let bad=0
 out.離線折算=list.map(s=>{const got=E.offlineCredit(s),w=want(s);if(got!==w)bad++;return {離線小時:+(s/3600).toFixed(3),折算小時:+(got/3600).toFixed(3),應為小時:+(w/3600).toFixed(3),相符:got===w}})
 for(let s=0;s<90000;s+=7)if(E.offlineCredit(s)!==want(s))bad++
 out.離線折算不符=bad;console.log('甲　離線折算不符',bad,'｜',out.離線折算.map(r=>r.離線小時+'→'+r.折算小時).join('、'))}
{// 真正結算：照 idle.js 的做法逐格推進。用留圖模式，避開 V24-01 死循環，只看時間折算
 const job=+(process.argv[2]||0),rows=[]
 for(const h of [8,12,24]){const E=load({seed:9,now}),g=hero(E,{job,level:60,n:16,power:400,rank:37,chapter:6}),s=JSON.parse(JSON.stringify(g.s)),credit=E.offlineCredit(h*3600),a=new E.Adventure(s);a.auto=2;const k=s.k,gold=s.gold;for(let i=0;i<credit*20;i++)a.update(.05)
  rows.push({離線小時:h,折算小時:+(credit/3600).toFixed(2),擊殺:s.k-k,金幣:Math.round(s.gold-gold)})}
 for(const r of rows){r.擊殺對八小時=+(r.擊殺/rows[0].擊殺).toFixed(2);r.金幣對八小時=+(r.金幣/rows[0].金幣).toFixed(2)}
 out.真正結算=rows;for(const r of rows)console.log('　',Object.entries(r).map(([a,b])=>a+' '+b).join('｜'))}
{const E=load({seed:77,now}),r=E.rng(20261228),pick=a=>a[Math.floor(r()*a.length)],price=n=>[450+n*240,4+n*3],lesson=n=>240+100*n+2*n*n,sum=a=>a.reduce((x,y)=>x+y,0)
 const fail={花過保留金額:0,花成負數:0,總數不符:0,升超等級:0,忽略開關:0,欠餘額仍花:0,最低一格以外被加:0,未選職業仍花:0};let spent=0,N=3000
 for(let t=0;t<N;t++){
  const g=hero(E,{job:t%3,level:1+Math.floor(r()*180),n:Math.floor(r()*36),power:100,rank:10}),s=g.s
  s.gold=Math.floor(10**(r()*7));s.jade=Math.floor(10**(r()*5));s.forge=s.forge.map(()=>Math.floor(r()*r()*120));s.studies={[s.job]:[0,0,0,0,0].map(()=>Math.floor(r()*s.level/6))}
  const p=E.growthPlan(s);p.forge=r()<.7;p.study=r()<.7;p.reserve=pick([0,1000,10000,100000]);if(r()<.05)s.chosen=false
  const refund=r()<.3?Math.floor(r()*50000):0,fresh=r()<.5;if(refund)s.recycled={gold:refund,time:now-(fresh?60e3:6*60e3)}
  const loss=r()<.3;if(loss)s.company={...(s.company||{}),loot:[{job:s.job,id:1,gear:s.equipped[0],fee:500}]}
  const hold=Math.max(p.reserve,refund&&fresh?refund:0,loss?500:0),b={gold:s.gold,jade:s.jade,forge:[...s.forge],study:[...s.studies[s.job]]};E.autoSpend(s)
  const a={gold:s.gold,jade:s.jade,forge:s.forge,study:s.studies[s.job]};let gold=0,jade=0
  for(let i=0;i<6;i++)for(let k=b.forge[i];k<a.forge[i];k++){const c=price(k);gold+=c[0];jade+=c[1]}
  for(let i=0;i<5;i++)for(let k=b.study[i];k<a.study[i];k++)gold+=lesson(k)
  const df=sum(a.forge)-sum(b.forge),ds=sum(a.study)-sum(b.study);if(df||ds)spent++
  if((df||ds)&&a.gold<hold)fail.花過保留金額++;if(a.gold<0||a.jade<0)fail.花成負數++;if(b.gold-a.gold!==gold||b.jade-a.jade!==jade)fail.總數不符++;if(ds>0&&sum(a.study)>s.level)fail.升超等級++
  if(!p.forge&&df||!p.study&&ds)fail.忽略開關++;if(b.gold<hold&&(df||ds))fail.欠餘額仍花++;if(!s.chosen&&(df||ds))fail.未選職業仍花++
  // 每次只應加最低一格：加完之後，被加過的格不應高過其餘未加的格超過一級
  if(df&&a.forge.some((v,i)=>v>b.forge[i]&&v>Math.min(...a.forge)+1))fail.最低一格以外被加++
 }
 out.自動升級={隨機狀態:N,有花費的狀態:spent,...fail};console.log('乙　',JSON.stringify(out.自動升級))}
{const E=load({now}),rows=[];for(const [n,level] of [[0,10],[5,38],[11,62],[17,88],[23,118],[29,148],[35,178]]){const T=1+8*(n%6)+2*Math.floor(n/6),rank=T,power=Math.round((rank*8+30)*1.18),fee=E.BotBrain.ransom({power},T)
  // 剛失裝、手上金幣剛好夠贖金：自動升級跑一次之後還夠不夠
  const g=hero(E,{level,n,power,rank}),s=g.s;s.gold=Math.max(fee,500);s.jade=1e6;s.forge=[0,0,0,0,0,0];s.company={...(s.company||{}),loot:[{job:0,id:1,gear:s.equipped[0],fee}]};s.autoGrow={forge:true,study:true,reserve:0,spent:0,jade:0,forged:0,trained:0};E.autoSpend(s)
  rows.push({地圖:n+1,地圖階級:T,每件戰力:power,贖金:fee,系統預留:500,自動升級後剩餘:s.gold,仍夠贖回:s.gold>=fee})}
 out.贖金=rows;console.log('丙　');for(const r of rows)console.log('　',Object.entries(r).map(([a,b])=>a+' '+b).join('｜'))}
save('55-rules-extra.json',out)
