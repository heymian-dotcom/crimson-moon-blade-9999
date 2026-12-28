'use strict'
// 舊 BUG_REPORT 中可以用引擎重驗的項目：07、09、11、16、20、24。瀏覽器項目見 browser/b7-old-bugs.cjs 及官方驗收。
const {load,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs'),out={}
{ // BUG-09：零裝備轉職後開紅，輸了有沒有損失、贏了拿到甚麼
 const rows=[];for(const job of [1,2]){const E=load({seed:2024}),g=hero(E,{job:0,level:411,n:35,grade:5,power:900,rank:80});g.changeJob(job);g.social.join(1);g.s.wear=false
  const r=g.social.street,v=g.social.list.find(v=>r.hostile(v)&&v.id%4===3);const armed=r.arm(),engaged=!!r.engage(v);let loot='',lost='未能開戰'
  if(r.battle){const n=g.pickups.length;const w=v;const bag=g.s.gold;g.invul=0;const l=g.social.loseTo?.(w);lost=l?'裝備 '+(l.power||''):'冇嘢可以跌';}
  rows.push({轉去:['','法師','道士'][job],身上裝備:g.s.equipped.filter(Boolean).length,可否開紅:armed,可否開戰:engaged,開戰後輸掉:lost,提示:''})}
 console.table(rows);out.BUG09=rows
}
{ // BUG-11：自動換裝與真正最佳配搭的攻擊、氣血差距
 const rows=[];for(const job of [0,1,2]){const E=load({seed:500+job}),g=hero(E,{job,level:40,n:9,gear:false,k:3000});g.s.wear=true;g.s.library={};g.auto=2
  for(let i=0;i<72000;i++)g.update(.05)
  const s=g.s,worn=s.equipped.slice(),base={atk:g.atk,hp:g.max,set:g.setBonus},score=g.atk*Math.sqrt(g.max);const pool=[0,1,2,3,4,5].map(slot=>[worn[slot],...s.bag.filter(o=>o.slot===slot&&o.job===job),...Object.values(s.library).filter(o=>o.slot===slot&&o.job===job)].filter(Boolean).sort((a,b)=>b.power-a.power).filter((o,i,a)=>a.findIndex(x=>x.set===o.set&&x.power===o.power)===i).slice(0,7))
  let best={score:0};const pick=[];const go=k=>{if(k===6){s.equipped=pick.slice();g.compute();const v=g.atk*Math.sqrt(g.max);if(v>best.score)best={score:v,atk:g.atk,hp:g.max,set:g.setBonus};return}for(const o of pool[k]){pick[k]=o;go(k+1)}};if(pool.every(p=>p.length))go(0);s.equipped=worn;g.rerate()
  rows.push({職業:['戰士','法師','道士'][job],自動攻擊:+base.atk.toFixed(2),最佳攻擊:+best.atk?.toFixed(2),自動氣血:base.hp,最佳氣血:best.hp,自動同套:base.set,最佳同套:best.set,綜合落後:((1-score/best.score)*100).toFixed(1)+'%'})}
 console.table(rows);out.BUG11=rows
}
{ // BUG-09 續：零裝備（Lv.60，道士及法師）亂撳開紅 30 場，贏幾多、每場掉甚麼
 const rows=[];for(const job of [1,2]){let win=0,n=0,drops=[];for(let seed=1;seed<=30;seed++){const E=load({seed}),g=hero(E,{job:0,level:60,n:16,grade:4,power:300});g.changeJob(job);g.s.wear=false;g.social.join(0);const r=g.social.street,v=g.social.list.find(v=>r.hostile(v)&&v.id%6===1);if(!v)continue;Object.assign(v,g.land.closest({x:g.hero.x+3,y:g.hero.y}));r.arm();if(!r.engage(v))continue;n++;let end=null;const em=g.emit;g.emit=function(k,z,...q){if(k==='streetEnd')end=z.reason;return em.call(this,k,z,...q)};const k0=r.battle.kills;let b=r.battle
   for(let t=0;t<1200&&!end;t++){g.auto=0;g.press=true;g.manualUntil=g.clock+4;const f=r.battle?.target;if(f&&!f.dead)g.target=f;for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100))g.manualSkill(i);g.update(.05)}
   if(b.kills>0){win++;drops.push(...b.drops.map(d=>d.power))}}
  rows.push({職業:['','法師','道士'][job],身上裝備:0,場數:n,至少殺一人:win,掉落件數:drops.length,掉落戰力中位:drops.sort((a,b)=>a-b)[drops.length>>1]||0,落敗損失:'無'})}
 console.table(rows);out.BUG09勝率=rows
}
{ // BUG-20：贖金與收入比較
 const E=load({seed:9}),rows=[];for(const [level,n,power,rank] of [[20,3,60,8],[60,16,300,34],[100,34,700,70]]){const g=hero(E,{level,n,power,rank}),item=g.s.equipped[0];g.auto=2;const gold=g.s.gold;for(let i=0;i<12000;i++)g.update(.05);const hour=(g.s.gold-gold)*6;const fee=Math.round(500+power*(12+g.tier));rows.push({等級:level,每件戰力:power,每小時掛機金幣:Math.round(hour),首次贖金:500,其後贖金:fee,其後贖金等於掛機分鐘:+(fee/hour*60).toFixed(1)})}
 out.BUG20收入=rows;console.table(rows)
}
{ // BUG-24：在線與離線每小時擊殺（同一 0.05 秒步長；在線用 frameStep(1/60)，離線用 idle.js 同一寫法 update(.05)）
 const rows=[];for(const job of [0,1,2]){const run=live=>avg([5,6].map(seed=>{const E=load({seed}),g=hero(E,{job,level:40,n:9,power:200});g.auto=2;const k=g.s.k;if(live)for(let i=0;i<60*1200;i++)g.frameStep(1/60);else for(let i=0;i<24000;i++)g.update(.05);return (g.s.k-k)*3}));const a=run(true),b=run(false);rows.push({職業:['戰士','法師','道士'][job],在線每小時擊殺:a,離線每小時擊殺:b,差:((b/a-1)*100).toFixed(1)+'%'})}
 console.table(rows);out.BUG24=rows
}
save('19-old-bugs.json',out)
