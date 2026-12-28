'use strict'
// 第二章突破條件「破防處決一次」：普通玩法會不會自然做到？知道方法之後又要多久？裝備愈強會不會反而做不到？
// 規則（field.js:1105、1649）：精英破防值 100、首領 260；破防期間氣血低過四分一（首領 18%）再放怒技才算。
//   甲、照常玩：同一個程式玩家親手清怪四十分鐘，怒氣一滿就放，數有沒有觸發。
//   乙、知道方法，打珍獸：用全蓄力斬打破防，留怒技收尾，十分鐘。
//   丙、知道方法，打越境首領：先打到剩四成多，再用全蓄力斬打破防，留怒技收尾，十分鐘。
// 角色用自然成長的存檔（08 的一、兩小時；44 的第一晚掛機八小時之後）。用法：node 57-execute-gate.cjs [種子數] [職業]
const fs=require('fs'),path=require('path'),{load,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const N=+(process.argv[2]||6),only=process.argv[3],dir=path.join(process.env.MOON_OUT||path.join(__dirname,'data'),'natural'),jobs=['戰士','法師','道士']
function run(file,seed,plan,minutes){
 let clock=Date.UTC(2026,11,29,12,0);const E=load({seed,now:()=>clock}),s=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8')),{dist}=E
 s.autoGrow={...(s.autoGrow||{}),forge:true,study:true,reserve:0};s.time=clock
 if(plan!=='照常玩'&&(s.raid||s.hard))Object.assign(s,{raid:false,hard:false})
 const g=new E.Adventure(s);E.startJourney(s);s.journey.executed=false
 const ratio=g.atk/E.BotBrain.budget(g),r={處決:0,首次分鐘:null,破防:0,擊殺:0,未破防先死:0,裝備倍數:ratio,地圖:(s.hard?'噩夢':s.raid?'副本':'野外')+(s.n+1),等級:s.level}
 const t0=s.seconds,emit=g.emit;let broke=new Set();g.emit=(k,z)=>{if(k==='finishMove'){r.處決++;r.首次分鐘??=+((s.seconds-t0)/60).toFixed(1)}if(k==='edge'&&z.kind==='破防'){r.破防++;broke.add(z.target)}}
 const want=m=>plan==='打越境首領'?m.boss:m.elite===1||m.rare,kill=g.kill.bind(g);g.kill=(m,...a)=>{if(plan!=='照常玩'&&want(m)){r.擊殺++;if(!broke.has(m))r.未破防先死++}return kill(m,...a)}
 let hold=null,since=-9
 for(let t=0;t<minutes*1200;t++){
  if(g.auto)g.cancel()
  if(!g.stun&&!g.wait){
   if(plan==='照常玩'&&(g.kingReady||g.q.done)){const n=s.n,d=s.raid,h=s.hard;g.next();g.auto=0;if(s.n===n&&s.raid===d&&s.hard===h){g.enter(s.n,s.raid,s.hard);g.auto=0}}
   else if(plan==='照常玩'){
    const h=g.hero,near=g.nearest(g.mobs,h,m=>!m.dead&&!m.boss&&dist(m,h)<g.job.range+1.1&&g.land.clear(h,m))
    if(near){if(!g.target||g.target.dead||dist(g.target,h)>g.job.range+1.2)g.target=near;if(g.goTo)g.cancelNav();manual(g,t)}
    else{const goal=g.nearest(g.mobs,h,m=>!m.dead&&!m.boss);g.press=false;if(!goal){g.enter(s.n,s.raid,s.hard);g.auto=0}else if(t%10===0||!g.way.length)g.tap(goal,goal)}
   }else{
    const h=g.hero,m=hold&&!hold.dead&&!hold.remove&&g.mobs.includes(hold)?hold:(hold=g.nearest(g.mobs,h,m=>!m.dead&&want(m)));g.press=false
    if(!m){g.enter(s.n,s.raid,s.hard);g.auto=0;continue}
    const d=dist(m,h),cap=m.boss?.18:.25,part=m.life/m.max;g.target=m
    if(g.zones.some(z=>z.left<.22&&Math.hypot(z.x-h.x,z.y-h.y)<z.radius+.4)&&!g.cds[1])g.manualSkill(1)
    if(d>(m.boss&&part>.45?g.job.range:2.2)||!g.land.clear(h,m)){if(t%8===0||!g.way.length)g.tap(m,m)}
    else{if(g.goTo||g.way.length)g.cancelNav()
     if(m.broken>g.clock){if(part<=cap&&g.rage>=100&&!g.cds[3])g.manualSkill(3);else if(part>cap)g.press=true}
     // 首領剩四成五以上照常打（不用怒技）；其後只用全蓄力斬。蓄力要按住 0.85 秒以上，放手後 1.1 秒先可以再蓄
     else if(m.boss&&part>.45||g.rage<100&&part>cap+.12){g.press=true;if(!g.cds[2])g.manualSkill(2);since=g.clock}
     else if(g.clock-since>=1.15){since=g.clock;g.charge(.9,Math.atan2(m.y-h.y,m.x-h.x))}}
   }
  }
  g.update(.05);clock+=50
 }
 return r
}
const rows=[]
for(const j of only==null?[0,1,2]:[+only])for(const [file,label] of [[`${j}-1h.json`,'親手玩一小時'],[`${j}-2h.json`,'親手玩兩小時'],[`${j}-day1.json`,'親手四十分鐘＋掛機一晚'],[`${j}-10h.json`,'親手玩十小時']]){
 if(!fs.existsSync(path.join(dir,file)))continue
 for(const [plan,minutes] of [['照常玩',40],['打珍獸',10],['打越境首領',10]]){
  const a=Array.from({length:N},(_,i)=>run(file,31+i*17,plan,minutes)),hit=a.filter(v=>v.處決)
  const row={職業:jobs[j],角色:label,地圖:a[0].地圖,等級:a[0].等級,裝備倍數:+a[0].裝備倍數.toFixed(2),打法:plan,每次分鐘:minutes,'做到處決的次數':hit.length+'/'+N,平均首次分鐘:hit.length?+avg(hit.map(v=>v.首次分鐘)).toFixed(1):null,每小時處決:Math.round(avg(a.map(v=>v.處決))*60/minutes),每小時破防:Math.round(avg(a.map(v=>v.破防))*60/minutes),每小時擊殺該目標:plan==='照常玩'?null:Math.round(avg(a.map(v=>v.擊殺))*60/minutes),未破防先死:plan==='照常玩'?null:Math.round(100*avg(a.map(v=>v.未破防先死/(v.擊殺||1))))+'%'}
  rows.push(row);console.log(Object.values(row).join(' | '))}
}
save(`57-execute-gate${only==null?'':'-'+only}.json`,rows)
