'use strict'
// 全新角色（Lv.1、沒有裝備）做正式決鬥，對新秀、好手、霸主的勝率。亂按：不避；識玩：殺招落地前格擋或閃避。
// 用法：node 71-new-duel.cjs [每格場數]；量度試行版用 MOON_ROOT、MOON_OUT；BAL='{"DuelBalance":{"young":[0.5,30]}}' 只在記憶體試數值
const {load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const N=+(process.argv[2]||12),jobs=['戰士','法師','道士'],rows=[],bal=JSON.parse(process.env.BAL||'{}')
const patch=Object.keys(bal).length?src=>{for(const [k,v] of Object.entries(bal)){const at=src.search(new RegExp('^const '+k+'=','m')),end=src.indexOf('\n',at);if(at<0)throw Error('沒有 '+k);src=src.slice(0,end)+'\nObject.assign('+k+','+JSON.stringify(v)+')'+src.slice(end)}return src}:undefined
function act(g,E,v,skilled,tell){
 const near=tell&&tell.lanes.some(l=>E.pathDistance(g.hero,l.a,l.b)<=l.r+.2)
 if(skilled&&near&&tell.left<.26){if(!g.cds[1])g.manualSkill(1);else if(!g.cds[4])g.manualSkill(4)}
 if(E.dist(v,g.hero)<(g.s.job?g.job.range-.2:2.25))for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100))g.manualSkill(i)
 if(!skilled&&g.hp<g.max*.5&&!g.cds[1])g.manualSkill(1)
}
for(const job of [0,1,2])for(const [name,rank] of [['新秀',0],['好手',1],['霸主',5]]){
 const row={職業:jobs[job],對手:name}
 for(const [label,skilled] of [['亂按',false],['識玩',true]]){let win=0,time=0
  for(let i=0;i<N;i++){
   const E=load({seed:100+i*13+job,now:Date.UTC(2026,11,28,3,5),patch}),s={...E.saveBase(),chosen:true,job},g=new E.Adventure(s);E.startJourney?.(s)
   const list=g.social.list.filter(v=>g.social.eligible(v)&&v.id%6===rank),v=list[i%list.length];let over=null
   g.emit=(k,z)=>{if(k==='pkResult')over=z.won}
   if(!v||!g.social.startPK(v))throw Error('不可開戰')
   let t=0;for(;t<1900&&over==null;t++){if(g.chasing!==v&&g.social.duel)g.tap(v,v);act(g,E,v,skilled,g.social.duel?.tell);g.update(.05)}
   if(over)win++;time+=t*.05
  }
  row[label]=Math.round(win/N*100)+'%';row[label+'秒']=Math.round(time/N)
 }
 rows.push(row)
}
console.table(rows);save('71-new-duel'+(process.env.TAG?'-'+process.env.TAG:'')+'.json',rows)
