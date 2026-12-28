'use strict'
// 20 號神器「蓄雷靈鏈」與蓄力斬共用同一個計時器 chargedUntil。量度：瞬步後多久才可以再蓄力；沒有瞬步時蓄力斬的傷害。
// 用法：MOON_ROOT=<遊戲目錄> node 50-relic-charge.cjs
const {load,hero,save}=require('./lib.cjs'),rows=[]
for(const bound of [[],[20]]){
 const make=()=>{const E=load({seed:5,now:Date.UTC(2026,11,28,3,5)}),g=hero(E,{job:1,level:60,n:16,power:300});Object.assign(g.s.journey,{artifacts:{20:0},bound});g.rerate();g.mobs=[];g.monster=()=>{};g.traits.crit=-9;const m=g.spawn({x:g.hero.x+1,y:g.hero.y},1);m.life=m.max=1e12;m.elite=1;for(let t=0;t<20;t++)g.update(.05);return [g,m]}
 const [a,x]=make();a.manualSkill(4);let wait=null;for(let t=0;t<120&&wait==null;t++){a.update(.05);Object.assign(a.hero,{x:x.x-1,y:x.y});const life=x.life;a.charge(1,0);if(x.life<life)wait=+((t+1)*.05).toFixed(2)}
 const [b,y]=make(),life=y.life;b.charge(1,0)
 rows.push({綁定神器:bound.length?'20 號':'沒有',瞬步後可以蓄力要等秒:wait??'六秒內不可以',沒有瞬步時蓄力傷害:life-y.life})
}
rows[1].蓄力傷害倍數=+(rows[1].沒有瞬步時蓄力傷害/rows[0].沒有瞬步時蓄力傷害).toFixed(2)
console.table(rows);save('50-relic-charge.json',rows)
