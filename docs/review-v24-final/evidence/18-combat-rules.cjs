'use strict'
// V18.1 驗收項目的獨立驗證。不沿用開發者的測試寫法：開發者把技能逐招強制施放，這裏由正常冷卻、正常步進開始。
// 用法：node 18-combat-rules.cjs <A|B|C|D|E|F>（分段執行，避免單次過長）
const lib=require('./lib.cjs'),{hero,save,avg}=lib,{manual}=require('./bot.cjs'),part=process.argv[2]||'A',out={}
// 固定時鐘：世界事件及天氣按真實時間轉換，不固定的話每次重跑略有出入
const load=o=>lib.load({now:Date.UTC(2026,11,28,3,5),...o})
const step=(g,dt)=>g.frameStep?g.frameStep(dt):g.update(dt),names=['戰士','法師','道士']
if(part==='A'){ // 不同幀率結果是否相同（自動；及手動長按加每兩秒一輪技能，輸入落在 0.1 秒邊界）
 const rows=[]
 for(const job of [0,1,2])for(const mode of ['自動','手動'])for(const seed of [1,2]){
  const run=fps=>{const E=load({seed,now:1767000000000}),g=hero(E,{job,level:30,n:5,power:120,rank:14});let ev=0;const o=g.emit;g.emit=function(k,...a){ev++;return o.call(this,k,...a)};if(mode==='自動')g.auto=1
   for(let i=0;i<fps*90;i++){if(mode==='手動'){g.press=true;g.manualUntil=g.clock+4;const t=i/fps;if(Math.abs(t*2-Math.round(t*2))<1e-9){const k=[2,1,3,4][Math.round(t*2)%4];g.manualSkill(k)}}step(g,1/fps)}
   return JSON.stringify([g.hero.x,g.hero.y,g.hp,g.s.k,g.s.drops,g.s.gold,g.s.xp,ev,g.mobs.map(m=>[m.x,m.y,m.life])])}
  const a=run(30),b=run(60),c=run(120),d=run(50);rows.push({職業:names[job],操作:mode,種子:seed,'30=60':a===b,'60=120':b===c,'50=60（除不盡）':d===b})}
 console.table(rows);out.幀率一致=rows
}
if(part==='B'){ // 格擋與位移的完美時間窗，逐毫秒掃描；攻擊落在正常 0.05 秒計算步
 const rows=[]
 for(const scene of ['野外','野外爭王'])for(const [skill,want] of [[1,.30],[4,.24]])for(const fps of [30,60,120]){
  let best=0,worst=1
  for(let phase=0;phase<4;phase++)for(let lead=.18;lead<=.36;lead+=.002){
   const E=load({seed:3}),g=hero(E,{job:0,level:50,n:0,power:300});g.mobs=[];g.monster=()=>{};let ok=false,blows=0;g.emit=(k,d)=>{if(k==='edge'&&/完美格擋|極限閃避/.test(d.kind)||k==='fieldParry')ok=true}
   let f=null;if(scene==='野外爭王'){g.social.join(0);g.social.fill();g.contest?.leave?.();E}
   // 傷害在指定計算步打出：用真正的 harm()，與遊戲中的圈、首領招式落點同一入口
   const T=2,m=g.spawn({x:g.hero.x+1,y:g.hero.y},1);m.life=m.max=1e9;const tick=g.update.bind(g);g.update=dt=>{tick(dt);if(!blows&&g.clock>=T-1e-9){blows=1;g.invul=0;g.harm(100,m)}}
   const at=T-lead+phase*.0041;let pressed=false,real=0
   while(!blows){const dt=1/fps;if(!pressed&&real+dt>at){const part=at-real;pressed=true;/* 輸入事件在兩格之間到達，遊戲在下一格開始前處理 */g.manualSkill(skill)}real+=dt;step(g,dt)}
   const actual=T-at;if(ok)best=Math.max(best,actual);else worst=Math.min(worst,actual)}
  if(scene==='野外')rows.push({場景:scene,招式:skill===1?'護體':'瞬步',規格秒:want,幀率:fps,最早仍成功秒:+best.toFixed(3),最遲失敗秒:+worst.toFixed(3),最大誤差毫秒:Math.round(Math.max(Math.abs(best-want),Math.abs(worst-want))*1000)})
 }
 console.table(rows);out.時間窗=rows
}
if(part==='C'){ // 真實手動十分鐘：玩家實際會見到幾多次擊退、撞牆、破防、處決、連鎖
 const rows=[]
 for(const job of [0,1,2])for(const [label,o] of [['Lv.1 新手圖',{level:1,n:0,power:20,rank:1,grade:1,k:0}],['Lv.40 第 9 圖',{level:40,n:8,power:220,rank:22}],['Lv.90 第 30 圖',{level:90,n:29,power:600,rank:60}]]){
  const E=load({seed:21+job}),g=hero(E,{job,...o}),c={};let slid=0,fly=0,kills=g.s.k;const em=g.emit;g.emit=function(k,d,...r){const n=k==='edge'?d.kind:k==='finishMove'?'處決':null;if(n)c[n]=(c[n]||0)+1;return em.call(this,k,d,...r)}
  // 每次擊退各計一次（同一隻怪復活後再被打飛，再計一次）
  const sl=g.slide.bind(g);g.slide=dt=>{const before=[...(g.slides||[])].map(([m,s])=>[m,s,m.x,m.y,m.elite||m.boss]);sl(dt);for(const [m,s,x,y,big] of before){s._d=(s._d||0)+Math.hypot(m.x-x,m.y-y);if(s._d>.5&&!s._c){s._c=1;big?slid++:fly++}}}
  for(let t=0;t<12000;t++){manual(g,t,{dash:90});step(g,.05)}
  const min=10;rows.push({職業:names[job],場景:label,擊殺每分:Math.round((g.s.k-kills)/min),普通怪滑行半格以上:fly,精英或首領滑行半格以上:slid,撞牆:c.撞牆||0,破防:c.破防||0,打斷:c.打斷||0,處決:c.處決||0,完美格擋:c.完美格擋||0,極限閃避:c.極限閃避||0,連鎖技:['破陣','迴天','斷岳','餘燼','蒸汽爆','碎冰','毒獸','引爆','替身'].reduce((s,k)=>s+(c[k]||0),0)})}
 console.table(rows);out.十分鐘實戰=rows
}
if(part==='D'){ // 掛機不會觸發完美閃避；九條連鎖在正常冷卻下能否做到、做到後增加幾多傷害
 const rows=[],combos=[[['破陣',[4,2]],['迴天',[1,3]],['斷岳',[2,0]]],[['餘燼',[4,0]],['蒸汽爆',[2,3]],['碎冰',[3,0]]],[['毒獸',[2,3]],['引爆',[3,0]],['替身',[4,1]]]]
 for(const job of [0,1,2]){const E=load({seed:8}),g=hero(E,{job,level:60,n:16,power:300});g.auto=2;let bad=0;const em=g.emit;g.emit=function(k,d,...r){if(k==='edge'&&/極限閃避|完美格擋/.test(d.kind))bad++;return em.call(this,k,d,...r)};for(let i=0;i<36000;i++)step(g,.05);rows.push({職業:names[job],半小時掛機觸發完美次數:bad})}
 console.table(rows);out.掛機完美=rows;const list=[]
 for(const job of [0,1,2])for(const [name,[a,b]] of combos[job]){
  const run=(order,gap)=>{const E=load({seed:4}),g=hero(E,{job,level:60,n:16,power:300});g.mobs=[];g.monster=()=>{};let got=false;const em=g.emit;g.emit=function(k,d,...r){if(k==='edge'&&d.kind===name)got=true;return em.call(this,k,d,...r)}
   const v=Array.from({length:5},(_,i)=>{const m=g.spawn({x:g.hero.x+1.2+.2*i,y:g.hero.y+.3*(i-2)},1);m.life=m.max=1e10;return m});g.rage=100;g.target=v[0]
   for(let t=0;t<40;t++){step(g,.05)}g.rage=100;g.cds.fill(0);const hp=v.map(m=>m.life);if(name==='斷岳'){g.chain=2;g.chainUntil=g.clock+1.3}if(name==='迴天')g.counterUntil=g.clock+2
   g.manualSkill(order[0],v[0]);for(let t=0;t<gap;t++)step(g,.05);if(name==='斷岳')g.chain=2;g.manualSkill(order[1],v[0]);for(let t=0;t<220-gap;t++)step(g,.05);return [v.reduce((s,m,i)=>s+hp[i]-m.life,0),got]}
  const [linked,got]=run([a,b],8),[loose]=run([a,b],30);list.push({職業:names[job],連鎖:name,觸發:got,連住放傷害:Math.round(linked/1e4)/100+' 百萬',隔開放傷害:Math.round(loose/1e4)/100+' 百萬',增幅:Math.round(100*(linked/loose-1))+'%'})}
 console.table(list);out.九連鎖=list
}
if(part==='E'){ // 蓄力沒有最短時間：輕掃一下（0.02 秒）與正常普攻、滿蓄力的每秒傷害
 const rows=[]
 for(const job of [0,1,2])for(const [label,hold] of [['長按普攻',null],['輕掃蓄力（按住 0.05 秒）',.05],['滿蓄力（按住 0.85 秒）',.85]]){
  const E=load({seed:6}),g=hero(E,{job,level:60,n:16,power:300});g.mobs=[];g.monster=()=>{};const v=Array.from({length:5},(_,i)=>{const m=g.spawn({x:g.hero.x+1+.3*i,y:g.hero.y+.2*(i-2)},1);m.life=m.max=1e12;return m}),pos=v.map(m=>[m.x,m.y]);g.target=v[0];let held=0
  for(let t=0;t<1200;t++){v.forEach((m,i)=>{m.x=pos[i][0];m.y=pos[i][1]});if(hold===null)g.press=true;else{g.press=false;held+=.05;if(g.clock>=g.chargedUntil&&held>=hold){g.charge(hold,0);held=0}}step(g,.05)}
  const one=1e12-v[0].life,all=v.reduce((s,m)=>s+1e12-m.life,0);rows.push({職業:names[job],做法:label,'單體每秒傷害（百萬）':+(one/60e6).toFixed(2),'五隻合計每秒（百萬）':+(all/60e6).toFixed(2)})}
 console.table(rows);out.蓄力=rows
}
if(part==='F'){ // 一小時掛機擊殺：同一角色、同一種子，V18.0、工作分支 V18.1、正式分支 V18.1、V24
 const rows=[],vs=[['V18.0','e830d08'],['工作分支 V18.1','7a6f6d4'],['正式分支 V18.1','1f9cb84'],['V24',undefined]]
 for(const job of [0,1,2]){let base;for(const [name,commit] of vs){const ks=[],xs=[];for(const seed of [11,12]){const E=load({commit,seed}),g=hero(E,{job,level:30,n:6,power:120,rank:16,journey:name==='V24'});g.auto=2;const k=g.s.k,gold=g.s.gold;const dt=g.frameStep?.05:1/30;for(let i=0;i<1800/dt;i++)g.update(dt);ks.push((g.s.k-k)*2);xs.push((g.s.gold-gold)*2)}const k=avg(ks);base??=k;rows.push({職業:names[job],版本:name,每小時擊殺:Math.round(k),相對V18:((k/base-1)*100).toFixed(1)+'%',每小時金幣:Math.round(avg(xs))})}}
 console.table(rows);out.掛機擊殺=rows
}
save(`18-combat-rules-${part}.json`,out)
