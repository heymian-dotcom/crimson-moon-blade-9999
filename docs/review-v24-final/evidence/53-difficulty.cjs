'use strict'
// 五層難度：普通怪、精英、V20 首領、六王（試煉、修羅、煉獄）各要玩家做幾多事先贏。
//  甲、普通怪及精英：合乎標準的裝備，企定只按普攻／全自動／識玩，量度幾刀、幾秒、失血、氣絕。
//  乙、六王：以遊戲自己的 CrownBattle 執行，玩家只經正常入口移動、出招、格擋。走位方法取自倉庫 tests/challenge.cjs。
//     四種玩家的「看漏或做錯機率」是假設，用來估計要試幾次，不是真人數據。
// 用法：node 53-difficulty.cjs <A｜B> [種子數]
const {load,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs'),part=process.argv[2]||'A',N=+(process.argv[3]||(part==='A'?10:8)),names=['戰士','法師','道士'],now=Date.UTC(2026,11,28,1,5),rows=[]
if(part==='A'){
 // 攻擊及氣血直接定為該圖標準的 1.0 倍或 0.6 倍（BotBrain.budget），不受裝備隨機影響
 const maps=[['第 2 關',{level:15,n:1,chapter:0}],['第 17 關',{level:70,n:16,chapter:2}],['第 35 關',{level:150,n:34,chapter:5}]],HP=[12500,9650,10500]
 for(const job of [0,1,2])for(const [label,set] of maps)for(const ratio of [1,.6])for(const kind of ['普通怪','精英'])for(const style of ['企定按普攻','全自動','識玩']){
  const a=Array.from({length:N},(_,i)=>{
   const E=load({seed:31+i*17,now}),g=hero(E,{job,...set}),A=E.BotBrain.budget(g),c=g.compute.bind(g);g.compute=()=>{c();g.atk=A*ratio;g.max=Math.round(HP[job]*1.1*A*ratio)};g.compute();g.hp=g.max;g.s.k=5000;g.mobs=[];g.nodes=[]
   const m=g.spawn(g.land.closest({x:g.hero.x+(style==='企定按普攻'?1.2:4),y:g.hero.y}),kind==='精英'?1:0);m.alert=5;const extra=[];
   let hits=0,deaths=0,t=0;const hp0=g.hp,harm=[];g.emit=(e,z)=>{if(e==='revive')deaths++;if(e==='damage'&&z.m===m)hits++}
   const h=g.harm.bind(g);g.harm=(...x)=>{const b=g.hp,r=h(...x);if(g.hp<b)harm.push(b-g.hp);return r}
   if(style==='全自動')g.auto=2
   for(;t<60*20&&!m.dead&&!m.remove;t++){
    if(style==='企定按普攻'){g.auto=0;g.press=true;g.manualUntil=g.clock+4;g.target=m}
    else if(style==='識玩'){if(E.dist(g.hero,m)>g.job.range)g.tap(m,m);else{g.target=m;manual(g,t)}}
    g.update(.05)
   }
   return {sec:t/20,hits,deaths,loss:harm.reduce((x,y)=>x+y,0)/g.max,won:!!(m.dead||m.remove)}})
  rows.push({職業:names[job],地圖:label,戰力比:ratio,敵人:kind,打法:style,擊倒率:Math.round(100*avg(a.map(x=>+x.won)))+'%',平均秒:+avg(a.map(x=>x.sec)).toFixed(1),傷害次數:+avg(a.map(x=>x.hits)).toFixed(1),失血佔上限:Math.round(100*avg(a.map(x=>x.loss)))+'%',氣絕:+avg(a.map(x=>x.deaths)).toFixed(2)})
 }
 for(const r of rows)console.log(Object.values(r).join(' | '))
}else{
 const players=[['完美反應（0 失誤）',.58,0],['熟手（5% 失誤）',.6,.05],['一般（15% 失誤）',.72,.15],['新手（30% 失誤）',.85,.3]],ranks=['試煉','修羅','煉獄']
 // 每章合理裝備：到達該章尾王時的等級上限及裝備
 const kit=[{level:40,n:5,power:160,rank:14},{level:65,n:11,power:330,rank:26},{level:90,n:17,power:575,rank:37},{level:115,n:23,power:700,rank:52},{level:140,n:29,power:850,rank:68,grade:5},{level:160,n:35,power:950,rank:82,grade:5}]
 function fight(region,rank,job,wait,slip,seed,gear){
  const E=load({seed,now}),g=hero(E,{job,...(gear||kit[region]),chapter:gear?6:region}),r=E.rng(900+seed),f=new E.CrownBattle(g,{region,rank,seal:0},E.rng(12+seed)),{dist,ringCenter,ringRadius,crownClearance}=E;let judged=null,bad=false,attack=0
  const respond=()=>{const c=f.cue;if(!c)return;if(judged!==c){judged=c;bad=r()<slip}if(bad||f.duration-f.left<wait)return
   const h=f.g.hero
   if(c.kind==='guard'){if(f.canParry&&f.left<c.window-.2)f.cast(1);return}
   if(c.kind==='mirror'){f.select(c.real);return}
   if(c.kind==='eggs'){const i=c.targets.findIndex(p=>!p.hit);if(f.duration-f.left>=wait+i*.36)f.select(i);return}
   if(f.safe)return
   if(f.decision===c){if(f.canParry&&f.nextHit<.16)f.cast(1);return}
   f.decision=c;if(c.kind==='haven'){f.tap(c);return}
   let aim=null,best=-Infinity;for(let i=0;i<56;i++)for(let l=1;l<=4.3;l+=.46){const a=i*Math.PI/28,p={x:h.x+l*Math.cos(a),y:h.y+l*Math.sin(a)};if(dist(p,ringCenter)>ringRadius-.07)continue;const v=Math.min(c.kind==='salvo'?.2:.6,crownClearance(c,p))-l*.085-dist(p,f.boss)*.018;if(v>best){best=v;aim=p}}
   if(aim)f.tap(aim)}
  for(let n=0;n<240*30&&f.active;n++){respond();if(f.phase==='open'&&f.elapsed>=attack&&f.queued==null){if(!f.g.chasing)f.tap(f.boss);else if(!f.g.cds[2])f.cast(2);else if(f.g.rage===100)f.cast(3);attack=f.elapsed+.22}f.tick(1/30)}
  return {won:!!f.result?.won,time:f.elapsed,reason:f.result?.reason,left:f.hearts}
 }
 for(let rank=0;rank<3;rank++)for(const [who,wait,slip,gear] of [...players,['新手（30% 失誤），但穿頂級至尊',.85,.3,{level:180,n:35,power:950,rank:90,grade:5}]]){const per=[];let all=[]
  for(let region=0;region<6;region++){const a=[];for(let job=0;job<3;job++)for(let i=0;i<N;i++)a.push(fight(region,rank,job,wait,slip,7+i*13+job*101+region*977,gear));per.push(Math.round(100*avg(a.map(x=>+x.won))));all.push(...a)}
  const p=avg(all.map(x=>+x.won));rows.push({難度:ranks[rank],玩家:who,每王勝率:per.map(x=>x+'%').join('／'),平均勝率:Math.round(100*p)+'%',估計要試幾次:p?+(1/p).toFixed(1):'十次以上',勝出平均秒:Math.round(avg(all.filter(x=>x.won).map(x=>x.time)))||null,輸因:['fallen','timeout'].map(k=>({fallen:'倒下',timeout:'超時'})[k]+' '+all.filter(x=>x.reason===k).length).join('、'),場數:all.length});console.log(Object.values(rows.at(-1)).join(' | '))}
}
save('53-difficulty-'+part+'.json',rows)
