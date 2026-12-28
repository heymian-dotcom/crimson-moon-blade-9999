'use strict'
// 正式決鬥校準試驗：只在測試記憶體內改對手氣血倍率 h、傷害倍率 d，並停用自動回血。不改遊戲檔案。
// RATIO=1 時對手傷害改用街頭開紅同一套戰力壓縮（現時按玩家自己最大血量的百分比，裝備影響不到承受力）。
// RANK=1 或 RANK=5 只測好手或霸主。
// 用法：[RATIO=1] [RANK=1] node 41-duel-calibrate.cjs <職業 0-2> <每格場數> <h 列表> <d 列表>
const {load,hero,save}=require('./lib.cjs')
const job=+(process.argv[2]??0),N=+(process.argv[3]||24),H=(process.argv[4]||'2,3,4').split(',').map(Number),D=(process.argv[5]||'1,1.4').split(',').map(Number)
const jobs=['戰士','法師','道士'],HP=[12500,9650,10500],R=[.6,.8,1,1.4,2]
function duel(rho,skilled,seed,rank,h,d){
 const E=load({seed,now:Date.UTC(2026,11,28,3,5)}),g=hero(E,{job,level:60,n:16,power:400})
 const A=E.BotBrain.budget(g),c=g.compute.bind(g);g.compute=()=>{c();g.atk=A*rho;g.max=Math.round(HP[job]*1.1*A*rho)};g.compute();g.hp=g.max
 const f=g.social,v=f.list.find(v=>v.id%6===rank&&f.eligible(v))
 if(!v||!f.startPK(v))return null
 v.life=v.max=Math.round(v.max*h);v.force*=d;g.rest=99
 if(process.env.RATIO)v.force/=Math.min(1.8,Math.max(.55,(g.max/(13750*A))**.625))
 let done=null;const t0=g.clock;g.emit=(k,z)=>{if(k==='pkResult')done=z}
 while(!done&&g.clock-t0<92){
  if(g.chasing!==v&&f.duel)g.tap(v,v)
  const reach=job?g.job.range-.2:2.25,tell=f.duel?.tell,danger=tell&&tell.lanes.some(l=>E.pathDistance(g.hero,l.a,l.b)<=l.r+.2)
  if(skilled&&danger&&tell.left<.26){if(!g.cds[1])g.manualSkill(1);else if(!g.cds[4])g.manualSkill(4)}
  if(E.dist(v,g.hero)<reach)for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100)&&(!skilled||job||i!==3||g.counterUntil>g.clock))g.manualSkill(i)
  if(!skilled&&g.hp<g.max*.5&&!g.cds[1])g.manualSkill(1)
  g.update(.05)
 }
 return {win:!!done?.won,out:!done||done.timeout,t:g.clock-t0}
}
const rows=[]
for(const h of H)for(const d of D)for(const [name,rank] of [['好手',1],['霸主',5]]){
 if(process.env.RANK&&rank!==+process.env.RANK)continue
 const r={職業:jobs[job],對手:name,氣血倍率:h,傷害倍率:d}
 for(const k of [false,true]){
  let sec=0;r[k?'識玩':'亂按']=R.map(rho=>{let w=0;for(let i=0;i<N;i++){const x=duel(rho,k,100+i*31,rank,h,d);w+=x.win;if(rho===1)sec+=x.t}return Math.round(100*w/N)}).join('/');r[(k?'識玩':'亂按')+'同級秒']=Math.round(sec/N)
 }
 rows.push(r);console.log(Object.values(r).join(' | '))
}
save('41-duel-calibrate-'+job+(process.env.TAG?'-'+process.env.TAG:'')+'.json',rows)
