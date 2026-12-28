'use strict'
// 新角色由第一分鐘開始，只做「正式決鬥」（社交 → 電腦玩家 → 挑戰），亂撳普攻與技能，不格擋不閃避。
// 對照：同一新角色手動在野外清怪同樣時間。量度神裝、至尊數目及戰力。
const {load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const jobs=['戰士','法師','道士'],rows=[]
function fresh(job,seed){const E=load({seed,now:Date.UTC(2026,11,28,3,5)}),s={...E.saveBase(),chosen:true,job};const g=new E.Adventure(s);E.startJourney?.(s);return {E,g}}
function stat(g,out){const e=g.s.equipped.filter(Boolean);return {...out,分鐘:(g.clock/60).toFixed(1),等級:g.s.level,戰力評分:g.rating,身上神裝:e.filter(x=>x.grade===4).length,身上至尊:e.filter(x=>x.grade===5).length,背包:g.s.bag.length}}
for(const job of [0,1,2]){
 for(const mode of ['只做決鬥','野外手動清怪']){
  const {E,g}=fresh(job,31+job),f=g.social;let win=0,lose=0,firstSix=null,first5=null,g4=0,g5=0
  g.emit=(k,z)=>{if(k==='pkResult'){z.won?win++:lose++;for(const p of z.won?z.prizes:[]){if(p.grade===4)g4++;if(p.grade===5){g5++;first5??=g.clock}}}if(k==='loot'&&z.g?.grade>=4&&mode!=='只做決鬥'){z.g.grade===5?(g5++,first5??=g.clock):g4++}}
  for(let t=0;t<600*20;t++){
   if(mode==='只做決鬥'&&!g.social.duel&&!g.stun&&!g.wait){
    const v=g.social.list.filter(v=>g.social.eligible(v)).sort((a,b)=>a.id%6-b.id%6)[0];if(v)g.social.startPK(v)
   }
   const v=g.social.duel?.v;if(v&&g.chasing!==v)g.tap(v,v)
   manual(g,t,{dodge:false});g.update(.05)
   if(firstSix==null&&g.s.equipped.every(x=>x&&x.grade>=4))firstSix=g.clock
  }
  rows.push(stat(g,{職業:jobs[job],做法:mode,勝:win,負:lose,神裝掉落:g4,至尊掉落:g5,首件至尊秒:first5==null?'—':Math.round(first5),六件齊神裝以上分鐘:firstSix==null?'—':(firstSix/60).toFixed(1)}))
 }
}
// 檢查舊版時用 TAG 分開檔名，例如 TAG=v180 MOON_ROOT=<V18.0 複本>
console.table(rows);save('07-duel-farm'+(process.env.TAG?'-'+process.env.TAG:'')+'.json',rows)
