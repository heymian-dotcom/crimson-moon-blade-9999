'use strict'
// 擊殺效率：同一角色、同一地圖、同一種子，親手打對全自動掛機，V18.0、正式 V18.1、V24 三個版本。
//  親手：bot.cjs 模擬會操作的手機玩家（長按普攻、技能好就用、腳下有圈就避），自己行去最近的怪，不靠自動尋路。
//  全自動：遊戲自己的「自動練功」（auto=2）。
//  兩者都在野外自由練功，不做任務；每格十分鐘，三個種子。
// 用法：node 52-kill-rate.cjs [職業 0-2] [分鐘] [種子數]
const {load,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs'),names=['戰士','法師','道士'],only=process.argv[2]==null?[0,1,2]:[+process.argv[2]],MIN=+(process.argv[3]||10),N=+(process.argv[4]||3)
const versions=[['V18.0','e830d08'],['正式 V18.1','1f9cb84'],['V24',undefined]],stages=[['第 7 關 Lv.30',{level:30,n:6,power:120,rank:16}],['第 17 關 Lv.70',{level:70,n:16,power:575,rank:37}]]
const now=Date.UTC(2026,11,28,1,5),rows=[]
function run(commit,job,setup,hand,seed){
 const E=load({commit,seed,now}),g=hero(E,{job,...setup,journey:!commit}),dt=g.frameStep?.05:1/30,k=g.s.k;let deaths=0,hold=null,basic=0,cast=0
 g.emit=e=>{if(e==='revive')deaths++}
 const skill=g.skill.bind(g);g.skill=(i,...a)=>{const b=g.cds[i],r=skill(i,...a);if(!(b>0)&&g.cds[i]>0){cast++;if(!i)basic++}return r}
 if(!hand)g.auto=2
 for(let t=0;t<MIN*60/dt;t++){
  if(hand&&!g.stun&&!g.wait){
   if(g.auto)g.cancel()
   const h=g.hero,ok=m=>m&&!m.dead&&!m.remove&&!m.boss&&g.mobs.includes(m)
   if(!ok(hold))hold=g.nearest(g.mobs,h,m=>ok(m)&&m.legend==null)
   const near=g.nearest(g.mobs,h,m=>ok(m)&&E.dist(m,h)<g.job.range+1.1&&g.land.clear(h,m))
   if(near){g.target=near;if(g.goTo)g.cancelNav?.();manual(g,t)}
   else{g.press=false;if(hold&&(t%8===0||!g.way.length))g.tap(hold,hold)}
  }
  g.update(dt)
 }
 return {kill:(g.s.k-k)/MIN,deaths,basic:basic/MIN,cast:cast/MIN}
}
for(const job of only)for(const [stage,setup] of stages){let base={}
 for(const [name,commit] of versions){const r={職業:names[job],地圖:stage,版本:name}
  for(const [style,hand] of [['親手',true],['全自動',false]]){const a=Array.from({length:N},(_,i)=>run(commit,job,setup,hand,11+i*7));const k=avg(a.map(x=>x.kill));base[style]??=k
   r[style+'擊殺每分鐘']=+k.toFixed(1);r[style+'對V18.0']=((k/base[style]-1)*100).toFixed(0)+'%';r[style+'普攻每分鐘']=Math.round(avg(a.map(x=>x.basic)));r[style+'氣絕']=+avg(a.map(x=>x.deaths)).toFixed(1)}
  r.親手對全自動=((r.親手擊殺每分鐘/r.全自動擊殺每分鐘-1)*100).toFixed(0)+'%';rows.push(r);console.log(Object.values(r).join(' | '))}}
save('52-kill-rate'+(only.length===1?'-'+only[0]:'')+'.json',rows)
