'use strict'
// 24 位首領：改用自然成長的角色（08-growth 手動模式的存檔）再打一次。
// 10-bosses.cjs 的角色是人手建立，裝備只有該圖標準的五至六成，即「裝備落後」；這裏量度一般玩家按自己進度打的情況。
// 裝備倍數＝攻擊倍率 ÷ BotBrain.budget(該圖階級)，1 倍即合乎該圖標準。
// 用法：先跑 SAVES=1,2,4.5,10 node 08-growth.cjs <職業> manual 10，再跑 node 56-boss-natural.cjs [種子數]
const fs=require('fs'),path=require('path'),{load,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const now=Date.UTC(2026,11,28,1,5),S=+(process.argv[2]||3),dir=path.join(process.env.MOON_OUT||path.join(__dirname,'data'),'natural'),seeds=Array.from({length:S},(_,i)=>7+i*12)
function fight(n,setup,style,seed){
 const E=load({seed,now});let g
 if(setup.save){const s=JSON.parse(fs.readFileSync(path.join(dir,setup.save),'utf8'));if(setup.n!=null)Object.assign(s,{n:setup.n,raid:false,hard:false});if(s.raid)Object.assign(s,{raid:false,hard:false});s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0};s.pendingDrops=[];delete s.pos;g=new E.Adventure(s)}
 else g=hero(E,{...setup,chapter:6})
 E.startJourney(g.s);E.Relics.victory=()=>{};g.mobs=g.mobs.filter(m=>!m.wild);g.realm=E.Realm.state(g.s);g.s.k=0
 const m=E.Realm.summon(g,g.land.closest({x:g.hero.x+4,y:g.hero.y}),n),ratio=g.atk/E.BotBrain.budget(g),map=(g.s.hard?'噩夢':'野外')+(g.s.n+1),lv=g.s.level;let deaths=0,low=1;g.emit=k=>{if(k==='revive')deaths++}
 for(let t=0;t<6000;t++){low=Math.min(low,Math.max(0,g.hp/g.max));if(m.dead)return {sec:t/20,deaths,low,ratio,map,lv};if(!g.stun){if(E.dist(g.hero,m)>g.job.range)g.tap(m,m);else g.target=m;manual(g,t,{dodge:style==='識避'})}g.update(.05)}
 return {sec:300,deaths,low,ratio,map,lv,stuck:true}
}
const jobs=['戰士','法師','道士'],list=[]
for(const j of [0,1,2])for(const h of ['1','2','4.5','10'])list.push({label:`${jobs[j]}・自然 ${h} 小時・當時所在地圖`,setup:{save:`${j}-${h}h.json`}})
list.push({label:'戰士・自然 1 小時・第 11 關',setup:{save:'0-1h.json',n:10}},{label:'法師・自然 4.5 小時・第 17 關',setup:{save:'1-4.5h.json',n:16}},{label:'道士・自然 4.5 小時・第 17 關',setup:{save:'2-4.5h.json',n:16}})
// 同一角色只改每件裝備戰力，看裝備愈強是否愈安全
for(const power of [100,400,1200])list.push({label:`戰士・Lv.80・第 17 關・每件戰力 ${power}`,setup:{job:0,level:80,n:16,power}})
const rows=[]
for(const {label,setup} of list){const row={角色:label};for(const style of ['不避','識避']){const r=[];for(let n=0;n<24;n++)for(const x of seeds)r.push(fight(n,setup,style,x));const ok=r.filter(v=>!v.stuck);if(style==='不避')Object.assign(row,{地圖:r[0].map,等級:r[0].lv,裝備倍數:+r[0].ratio.toFixed(2)});row[style]={場數:r.length,平均秒:+avg(ok.map(v=>v.sec)).toFixed(1),最短:Math.min(...ok.map(v=>v.sec)),最長:Math.max(...ok.map(v=>v.sec)),每場氣絕:+avg(ok.map(v=>v.deaths)).toFixed(2),平均最低氣血:Math.round(100*avg(ok.map(v=>v.low)))+'%',程式玩家卡住:r.length-ok.length}}
 rows.push(row);console.log(label,row.地圖,'Lv.'+row.等級,row.裝備倍數+'倍',...['不避','識避'].map(k=>k+' '+row[k].平均秒+'秒（'+row[k].最短+'–'+row[k].最長+'）氣絕'+row[k].每場氣絕+' 最低血'+row[k].平均最低氣血+' 卡'+row[k].程式玩家卡住))}
save('56-boss-natural.json',{每隻首領場數:S,rows})
