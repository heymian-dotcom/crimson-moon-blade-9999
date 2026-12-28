'use strict'
// 控制類神器 19「雷池法冠」、22「絕對零度」：冰封時間、對精英鎖控、野外 PK 對電腦玩家的影響。
// 規格 EQUIPMENT_V2 要求 PK 神器效果乘 0.7，同一目標五秒內控制遞減 100／50／25／免疫。
const {load,hero,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const now=Date.UTC(2026,11,28,3,5),out={}
function make(ids,seed=5,power=500){
 const E=load({seed,now}),g=hero(E,{job:1,level:120,n:16,power})
 g.s.journey.artifacts=Object.fromEntries(ids.map(i=>[i,0]));g.s.journey.bound=[...ids];g.rerate();g.hp=g.max;g.petCd=1e9
 return {E,g}
}
// 一、怒技冰封時間
out.怒技冰封秒數={}
for(const [name,ids] of [['沒有神器',[]],['19 雷池法冠',[19]],['22 絕對零度',[22]]]){
 const {g}=make(ids);g.mobs=[];g.monster=()=>{};const m=g.spawn({x:g.hero.x+2,y:g.hero.y},1);m.life=m.max=1e12;g.target=m;g.rage=100;g.manualSkill(3)
 out.怒技冰封秒數[name]=+m.stopped.toFixed(2)
}
// 二、精英被冰封後持續普攻，60 秒內不能行動的時間
out.精英被鎖比例={}
for(const [name,ids] of [['沒有神器',[]],['22 絕對零度',[22]]]){
 const {g}=make(ids);g.mobs=[];const m=g.spawn({x:g.hero.x+2,y:g.hero.y},1);m.life=m.max=1e12;m.alert=99;g.target=m;g.rage=100;let stop=0
 for(let t=0;t<1200;t++){g.hp=g.max;g.press=true;g.target=m;g.manualUntil=g.clock+4;if(g.rage>=100)g.manualSkill(3);if(m.stopped>0)stop++;g.update(.05);m.alert=99}
 out.精英被鎖比例[name]=(stop/12).toFixed(0)+'%'
}
// 三、正式 PK：戰力只有對手標準的六成、八成，不格擋，只長按普攻及放技能
out.決鬥勝率={}
for(const ratio of [.6,.8,1])for(const [name,ids] of [['沒有神器',[]],['22 絕對零度',[22]],['19 雷池法冠',[19]]]){
 let win=0,n=40
 for(let k=0;k<n;k++){
  const {E,g}=make(ids,100+k);const want=E.BotBrain.budget(g)*ratio
  g.compute=(f=>function(){f.call(g);g.atk*=want/g.atk0;})(g.compute);g.atk0=g.atk;g.atk=want
  const f=g.social,v=f.list.find(v=>f.eligible(v));if(!v||!f.startPK(v))continue
  let done=null;const fin=f.finishPK.bind(f);f.finishPK=(w,...r)=>{done??=w;return fin(w,...r)}
  for(let t=0;t<1800&&done===null;t++){manual(g,t,{dodge:false});g.update(.05)}
  if(done)win++
 }
 out.決鬥勝率[`戰力比 ${ratio} · ${name}`]=win/n*100+'%'
}
console.log(JSON.stringify(out,null,1));save('04-control-pk.json',out)
