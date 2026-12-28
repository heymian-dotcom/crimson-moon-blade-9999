'use strict'
// 同一套防禦標準：野外、野外爭王、六王試煉，護體應該都是 0.30 秒、瞬步都是 0.24 秒。
// 做法：先不出手跑一次，記下真正被打中的時刻；再用同一個種子，提早不同時間出手，找出最早仍然算「完美」的一刻。
// 只讀取遊戲目錄。用法：MOON_ROOT=<遊戲目錄> node 49-guard-standard.cjs
const {load,save}=require('./lib.cjs'),NOW=Date.UTC(2026,11,28,3,5),want={1:.30,4:.24},rows=[]
const fresh=seed=>{const E=load({seed,now:NOW}),g=new E.Adventure({...E.saveBase(),chosen:true});return [E,g]}
const tell=g=>{const log=[];g.emit=(k,d)=>{if(k==='edge'&&/完美格擋|極限閃避/.test(d.kind)||k==='fieldParry')log.push(g.clock)};return log}
const modes={
 野外:(seed,i,lead)=>{ // 傷害在指定時刻落下，與遊戲同一入口 harm()
  const [,g]=fresh(seed),log=tell(g);g.mobs=[];g.monster=()=>{};const m=g.spawn({x:g.hero.x+1,y:g.hero.y},1);m.life=m.max=1e9
  if(i==null)return 1
  for(let t=0;t<40&&!log.length;t++){if(Math.abs(g.clock-(1-lead))<.0251)g.manualSkill(i);g.update(.05);if(g.clock>=1-1e-9){g.invul=0;g.harm(100,m);break}}
  return log.length>0},
 野外爭王:(seed,i,lead,T)=>{ // 真正的大王招式。首領第一次對準玩家出手
  const [E,g]=fresh(seed),log=tell(g);if(!E.FieldHunt.start(g,true))return null
  const S=g.contest.skills,hit=S.impact.bind(S);let at=null;S.impact=(p,...a)=>{if(p===g.hero)at??=g.clock;return hit(p,...a)};S.target=()=>g.hero
  let pressed=false;for(let t=0;t<20*12&&at==null&&!log.length;t++){g.hp=g.max;g.invul=0;if(i!=null&&!pressed&&g.clock+.05>T-lead+1e-9){pressed=true;g.cds.fill(0);g.joy={x:0,y:0};g.manualSkill(i);g.invul=0}g.update(.05);if(i!=null&&g.clock>T+.3)break}
  return i==null?at:log.length>0},
 六王試煉:(seed,i,lead,T)=>{
  const [E,g]=fresh(seed),f=new E.CrownBattle(g,{region:0,rank:0},E.rng(seed)),end=f.resolve.bind(f);let at=null,good=null
  f.resolve=ok=>{const c=f.cue;if(['fire','lane','cross','sweep','salvo'].includes(c?.kind)&&at==null){at=f.clockNow;good=!!c.perfect}return end(ok)};f.clockNow=0
  let pressed=false;for(let t=0;t<30*20&&at==null&&f.active;t++){if(i!=null&&!pressed&&f.clockNow+1/30>T-lead+1e-9){pressed=true;g.cds.fill(0);f.cast(i);if(f.cue?.perfect){good=true;break}}f.clockNow+=1/30;f.tick(1/30)}
  return i==null?at:!!good}
}
for(const [name,run] of Object.entries(modes))for(const i of [1,4]){
 let best=0,tried=0
 for(let seed=1;seed<=12;seed++){const T=run(seed);if(T==null)continue;tried++
  for(let lead=.60;lead>=.08;lead-=.02)if(run(seed,i,lead,T)){best=Math.max(best,lead);break}}
 rows.push({模式:name,招式:i===1?'護體':'瞬步',規格秒:want[i],最早仍算完美秒:tried?+best.toFixed(2):'沒有遇到',測試局數:tried,合格:tried&&Math.abs(best-want[i])<=.051?'合格':'不合格'})
}
console.table(rows);save('49-guard-standard.json',rows)
