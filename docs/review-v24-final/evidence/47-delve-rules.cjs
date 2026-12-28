'use strict'
// 深入、護鏢、宣戰的防刷規則。V24.1 修好前後都用同一腳本；每行都要「合格」。
// 用法：node 47-delve-rules.cjs
const {load,hero,save}=require('./lib.cjs'),{manual}=require('./bot.cjs'),rows=[]
let clock=Date.UTC(2026,11,28,3,5)
const make=(seed,o={})=>{const E=load({seed,now:()=>clock}),g=hero(E,{job:0,level:120,n:0,power:500,chapter:2,...o});g.s.journey.artifacts={};g.s.journey.bound=[];g.s.journey.stones=0;return {E,g,j:g.s.journey}}
const kill=(g)=>{g.manualUntil=1e9;g.stun=g.wait=0;const m=g.legend;m.life=1;m.shieldUntil=0;g.hit(m,1e9,true)}
const have=j=>Object.keys(j.artifacts).length
// 直接走到第 n 層並打贏，不靠操作
const down=(E,g,n)=>{for(let i=0;i<n;i++){E.Realm.delve(g);kill(g)}}
{ // 一、打贏一層後，第二層首領未死就換地圖
 const {E,g,j}=make(3);down(E,g,6);const loot=j.depth.loot.length;E.Realm.delve(g);const b=have(j),s=j.stones;g.enter(1)
 rows.push({規則:'換地圖當失敗',情況:'暫存 '+loot+' 件，首領未死就換圖',結果:'神器 '+b+' → '+have(j)+'，神鑄石 '+s+' → '+j.stones,合格:have(j)===b&&j.stones===s})
}
{ // 二、首領未死時可否撤離
 const {E,g,j}=make(4);down(E,g,1);E.Realm.delve(g);const r=E.Realm.leave?E.Realm.leave(g):E.Realm.extract(g)
 rows.push({規則:'首領未死不可撤離',情況:'第二層開打後立即撤離',結果:r?'可以':'不可以',合格:!r})
}
{ // 三、撤離要走到指定點企滿五秒，受傷重新計
 const {E,g,j}=make(5);down(E,g,1);const t0=g.clock;let sec=null,reset=null
 if(!E.Realm.leave){E.Realm.extract(g);sec=0}
 else{E.Realm.leave(g);const e=j.depth.exit;g.mobs=[];Object.assign(g.hero,{x:e.x,y:e.y});for(let i=0;i<60;i++)g.update(.05);const left=e.left;g.hp-=1;g.update(.05);reset=e.left>left;while(j.depth&&g.clock-t0<30){g.mobs=[];Object.assign(g.hero,{x:e.x,y:e.y});g.update(.05)}sec=+(g.clock-t0).toFixed(1)}
 rows.push({規則:'撤離要企滿五秒',情況:'三秒後受傷一次',結果:sec+' 秒離開'+(reset==null?'':reset?'，受傷有重新計時':'，受傷沒有重新計時'),合格:sec>=7.9&&reset===true})
}
{ // 四、每層神器機率
 const n=Array(8).fill(0),k=[];for(let seed=1;seed<=60;seed++){const {E,g,j}=make(seed);for(let f=1;f<=7;f++){const b=j.depth?.loot.length||0;E.Realm.delve(g);kill(g);if(j.depth.loot.length>b)n[f]++}}
 for(let f=1;f<=7;f++)k.push(Math.round(n[f]/60*100)+'%')
 rows.push({規則:'第一、二層沒有神器',情況:'第 1 至 7 層神器率，各 60 次（第五層首次必得奪命鎖鏈）',結果:k.join('、'),合格:n[1]+n[2]===0})
}
{ // 五、每日三次有獎
 const {E,g,j}=make(6),got=[];for(let i=0;i<5;i++){const b=have(j)+j.stones;down(E,g,6);E.Realm.extract(g);got.push(have(j)+j.stones-b)}
 rows.push({規則:'每日三次有獎',情況:'同日連續五次深入到第六層',結果:'每次神器加神鑄石 '+got.join('、'),合格:got[2]>0&&got[3]===0&&got[4]===0})
}
{ // 六、低級地圖不可變易
 const a=make(7,{level:60,power:300}),b=make(7,{level:60,power:300,n:10});for(const x of [a,b])for(let k=0;k<=10;k++)x.g.s.quests['f'+k]={...x.E.newQuest(),wins:1,done:true,step:6,count:1}
 a.E.Realm.delve(a.g);b.E.Realm.delve(b.g);rows.push({規則:'難度跟本人進度',情況:'已去到野外 11，分別在野外 1 及 11 開始',結果:'首領氣血 '+a.g.legend.max+' 對 '+b.g.legend.max,合格:a.g.legend.max>=b.g.legend.max*.75})
}
for(const kind of ['escort','war']){ // 七、八、三十分鐘不停接任務，只打普通怪計不計
 const {E,g}=make(5,{level:60,n:10,power:200});g.social.join(0);g.mobs=g.mobs.filter(m=>!m.wild);let done=0;const gold=g.s.gold;g.emit=(k,z)=>{if(k==='message'&&/佔領度增加|護鏢成功/.test(z))done++}
 for(let t=0;t<1800*20;t++){if(!g.stun&&!g.wait&&!E.Realm.state(g.s).contract)E.Realm.contract(g,kind);manual(g,t);g.update(.05);clock+=50}
 rows.push({規則:(kind==='war'?'宣戰':'護鏢')+'每日三次',情況:'三十分鐘不停接',結果:'完成 '+done+' 次',合格:done>=1&&done<=3})
}
{ // 九、任務開始後只打普通怪
 const {E,g}=make(5,{level:60,n:10,power:200});g.social.join(0);let done=0;g.emit=(k,z)=>{if(k==='message'&&/護鏢成功/.test(z))done++};E.Realm.contract(g,'escort');g.auto=0;g.manualUntil=1e9
 for(const m of [...g.mobs])if(!m.summon&&!m.boss&&!m.dead)g.hit(m,1e9,true)
 rows.push({規則:'普通怪不計入護鏢',情況:'任務敵人一隻未殺，只殺野怪',結果:done?'護鏢成功':'未完成',合格:!done})
}
for(const r of rows)r.合格=r.合格?'合格':'不合格'
console.table(rows);save('47-delve-rules'+(process.env.TAG?'-'+process.env.TAG:'')+'.json',rows)
