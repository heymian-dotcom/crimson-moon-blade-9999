'use strict'
// 完美閃避：最後一刻瞬步「離開紅圈」算不算？規格（GAME_DESIGN_V2.md:27、140）是敵招落下前 0.24 秒內瞬步就算，原地留下殘影代替捱打。
//   甲、直接造一個落在主角身上的紅圈，落下前 0.1／0.2 秒向 16 個方向瞬步。
//   乙、由一隻精英自己放圈，落下前約 0.15 秒瞬步。
//   丙、程式玩家正常清怪十分鐘（bot.cjs，見到腳下有圈就瞬步），數落下前 0.24 秒內在圈中瞬步的次數及其中判極限閃避的次數。
// 用法：[MOON_ROOT=…] [TAG=v24] node 58-dodge-out.cjs；V18.1 正式版及試行版各跑一次作對照
const {load,hero,save}=require('./lib.cjs'),{manual}=require('./bot.cjs'),names=['戰士','法師','道士'],tag=process.env.TAG||'v24',now=Date.UTC(2026,11,28,1,5)
const step=g=>g.frameStep?g.frameStep(.05):g.update(.05),watch=g=>{let n=0;const e=g.emit;g.emit=function(k,z,...r){if(k==='edge'&&z&&/極限閃避/.test(z.kind))n++;return e.call(this,k,z,...r)};return ()=>n}
const fresh=g=>{g.cds.fill(0);g.nextDodge=-9;g.dodgeReady=-9;g.stun=0;g.hp=g.max},inside=(z,h)=>Math.hypot(z.x-h.x,z.y-h.y)<=z.radius,out={版本:tag,直接造圈:[],精英放圈:[],正常清怪十分鐘:[]}
for(const job of [0,1,2]){
 for(const left of [.1,.2]){let cast=0,leave=0,judged=0,stay=0,stayJudged=0
  for(let k=0;k<16;k++){const E=load({seed:5+k,now}),g=hero(E,{job,level:40,n:8,power:220,rank:22,chapter:2});g.mobs=[];g.nodes=[];const m=g.spawn({x:g.hero.x+6,y:g.hero.y},1);m.cd=99;m.alert=0;m.stopped=99
   for(let i=0;i<20;i++)step(g);fresh(g);const count=watch(g),z={x:g.hero.x,y:g.hero.y,radius:1.6,left,total:1,m};g.zones=[z];const a=k*Math.PI/8;g.joy={x:Math.cos(a),y:Math.sin(a)};if(g.manualSkill(4)===false)continue;g.joy={x:0,y:0};cast++;const gone=!inside(z,g.hero);for(let i=0;i<8;i++)step(g);if(gone){leave++;judged+=count()>0}else{stay++;stayJudged+=count()>0}}
  out.直接造圈.push({職業:names[job],落下前秒:left,瞬步次數:cast,離開紅圈:leave,離開後判極限閃避:judged,仍在圈內:stay,圈內判極限閃避:stayJudged})}
 {let cast=0,leave=0,judged=0;for(let seed=1;seed<=8;seed++){const E=load({seed:seed*13,now}),g=hero(E,{job,level:40,n:8,power:220,rank:22,chapter:2}),count=watch(g);g.mobs=[];const m=g.spawn({x:g.hero.x+2.2,y:g.hero.y},1);m.life=m.max=1e12;m.cd=.3
   for(let t=0;t<20*90;t++){g.hp=g.max;const z=g.zones.find(v=>v.left<=.15+1e-6&&v.left>.05&&!v.seen&&inside(v,g.hero));if(z){z.seen=1;fresh(g);cast++;const a=Math.atan2(g.hero.y-m.y,g.hero.x-m.x)+Math.PI/2;g.joy={x:Math.cos(a),y:Math.sin(a)};g.manualSkill(4);g.joy={x:0,y:0};if(!inside(z,g.hero))leave++}step(g)}judged+=count()}
  out.精英放圈.push({職業:names[job],最後一刻瞬步:cast,離開紅圈:leave,判極限閃避:judged})}
 {let dash=0,judged=0,n=0;for(const seed of [21,22,23,24]){const E=load({seed,now}),g=hero(E,{job,level:40,n:8,power:220,rank:22,chapter:2}),count=watch(g),cast=g.manualSkill;g.manualSkill=function(i,...a){const near=i===4&&!(g.cds[4]>0)&&g.zones.some(z=>z.left<=.24&&inside(z,g.hero));if(near)dash++;return cast.call(this,i,...a)};for(let t=0;t<12000;t++){manual(g,t,{dash:90});step(g)}judged+=count();n++}
  out.正常清怪十分鐘.push({職業:names[job],落下前在圈中瞬步:+(dash/n).toFixed(1),判極限閃避:+(judged/n).toFixed(1)})}
}
for(const k of ['直接造圈','精英放圈','正常清怪十分鐘']){console.log(tag,k);for(const r of out[k])console.log('  '+Object.entries(r).map(([a,b])=>a+' '+b).join('｜'))}
save(`58-dodge-out-${tag}.json`,out)
