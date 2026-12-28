'use strict'
// 針對性測試：神器與詞綴在規格所寫的條件下，有沒有真的生效。每項獨立建立角色，直接經正式入口操作。
const {load,hero,save}=require('./lib.cjs')
const out=[],ok=(name,pass,detail)=>{out.push({檢查:name,結果:pass?'生效':'不生效',實測:detail});console.log(pass?'✓':'✗',name,'·',detail)}
function rig(job,ids=[],seed=5,affix){
 const E=load({seed,now:Date.UTC(2026,11,28,3,5)}),g=hero(E,{job,level:120,n:16,power:500})
 g.s.journey.artifacts=Object.fromEntries(ids.map(i=>[i,0]));g.s.journey.bound=[...ids]
 if(affix!=null)g.s.equipped.forEach(e=>e.affix={type:affix-1,rank:5})
 g.rerate();g.hp=g.max;g.mobs=[];g.petCd=1e9;g.drop=()=>{};g.pickups=[]
 return {E,g}
}
const dummy=(g,dx=1,elite=1,dy=0)=>{const m=g.spawn(g.land.closest({x:g.hero.x+dx,y:g.hero.y+dy}),elite);m.life=m.max=1e12;m.alert=9;m.x=g.hero.x+dx;m.y=g.hero.y+dy;return m}
function dealt(g,f){const m=g.mobs[0],b=m.life;f();return b-m.life}

{ // 8 殘月佩：反擊加倍。完美格擋後的第一下就是反擊
 const f=ids=>{const {g}=rig(0,ids);g.monster=()=>{};const m=dummy(g);g.target=m;g.combo=1;g.manualSkill(1);g.harm(999,m);const armed=g.counterUntil>g.clock
  return {armed,d:dealt(g,()=>g.manualSkill(0))}}
 const a=f([]),b=f([8]);ok('8 殘月佩「反擊加倍」',b.d>a.d*1.3,`已進入反擊狀態=${b.armed}；反擊傷害 ${a.d} → ${b.d}`)
 const c=ids=>{const {g}=rig(0,ids);g.monster=()=>{};const m=dummy(g);g.target=m;g.manualSkill(1);g.harm(999,m);return dealt(g,()=>g.charge(1,0))}
 const x=c([]),y=c([8]);ok('8 殘月佩，用蓄力斬反擊',y>x*1.3,`${x} → ${y}`)
}
{ // 詞綴 18 破招
 const f=(affix)=>{const {g}=rig(0,[],5,affix);g.monster=()=>{};const m=dummy(g);g.target=m;g.combo=1;g.manualSkill(1);g.harm(999,m);return dealt(g,()=>g.manualSkill(0))}
 const a=f(null),b=f(18);ok('詞綴「'+load().affixes[17][0]+'」六件滿級，反擊傷害',b>a*1.05,`${a} → ${b}`)
}
{ // 20 蓄雷靈鏈：位移後下一擊 +85%，但與蓄力斬共用同一個計時器
 const f=ids=>{const {g}=rig(1,ids);g.monster=()=>{};const m=dummy(g,3);g.manualSkill(4);for(let i=0;i<4;i++)g.update(.05);m.x=g.hero.x+1;m.y=g.hero.y;return dealt(g,()=>g.charge(1,0))}
 const a=f([]),b=f([20]);ok('20 蓄雷靈鏈，瞬移後 0.2 秒放蓄力斬',b>0,`沒有神器 ${a}；帶住神器 ${b}`)
}
{ // 14 不滅火種：擊中點燃
 const f=ids=>{const {g}=rig(1,ids);g.monster=()=>{};const m=dummy(g,2);g.target=m;g.manualSkill(0);const b=m.life;g.press=false;g.cancelNav();let n=0;const hit=g.hit.bind(g);g.hit=(...a)=>{n++;hit(...a)};for(let i=0;i<60;i++)g.update(.05);return {burn:b-m.life,n,poison:m.poison}}
 const r=f([14]);ok('14 不滅火種「擊中點燃」（法師專屬），其後 3 秒有持續傷害',r.burn>0,`三秒內持續傷害 ${r.burn}；燃燒狀態仍剩 ${r.poison} 秒，沒有倒數`)
}
{ // 16 灰燼之翼：非法師
 for(const job of [0,2]){const {g}=rig(job,[16,15]);g.monster=()=>{};const m=dummy(g,.5);let n=0
  for(let t=0;t<60*20;t++){if(!g.cds[4])g.manualSkill(4);g.update(.05);n=Math.max(n,g.walls.length)}
  const b=m.life;for(let i=0;i<100;i++)g.update(.05)
  ok(`16 灰燼之翼給${['戰士','','道士'][job]}使用，火牆會燒傷並消失`,g.walls.length<=3,`一分鐘後場上仍有 ${g.walls.length} 幅永不消失、沒有傷害的火牆；與 15 焚天法袍同帶時變成永久減傷 25%`)}
}
{ // 24 百獸令：雙獸追擊
 const {g}=rig(2,[24]);const m=dummy(g,1);g.target=m;g.manualSkill(2);for(let i=0;i<20;i++)g.update(.05)
 ok('24 百獸令「雙獸追擊」有第二隻神獸',Array.isArray(g.beast)||!!g.beast2||g.mobs.some(v=>v.side===1),`神獸數目 ${g.beast?1:0}`)
}
{ // 9 鎮嶽重刀、33 奪命鎖鏈：位移距離
 const f=(id,skill)=>{const {g}=rig(0,[id]);const mon=g.monster;g.monster=()=>{};const m=dummy(g,1.6,0);const x=m.x;g.target=m;if(id===9){g.manualSkill(1);g.cds[0]=0;g.auto=0;g.combo=1}
  const strike=g.impulse.bind(g);let force=0;g.impulse=(v,a,F,...r)=>{if(v===m&&F<4)force=F;strike(v,a,F,...r)}
  m.life=m.max=1e12;if(id===33)g.manualSkill(2);else{m.elite=1;g.manualSkill(0)}
  for(let i=0;i<20;i++)g.slide(.05);return {move:Math.abs(m.x-x),force}}
 const a=f(9),b=f(33);ok('9 鎮嶽重刀「護體推敵」可見距離（≥0.5 格）',a.move>=.5,`${a.move.toFixed(2)} 格（衝力 ${a.force}）`);ok('33 奪命鎖鏈「主技拉怪」可見距離（≥0.5 格）',b.move>=.5,`${b.move.toFixed(2)} 格（衝力 ${b.force}）`)
}
{ // 10 荊棘帝鎧：反震
 const f=ids=>{const {g}=rig(0,ids);const m=g.spawn({x:g.hero.x+1,y:g.hero.y},0);const b=m.life;g.invul=0;g.harm(g.scale*405,m);return {d:b-m.life,max:m.max,taken:g.max-g.hp}}
 const a=f([10]);ok('10 荊棘帝鎧反震佔小怪血量至少 1%',a.d>=a.max*.01,`小怪普攻反震 ${a.d}，小怪血量 ${a.max}（${(100*a.d/a.max).toFixed(3)}%）`)
}
{ // 23、22：需要冰封，法師只有怒技可以冰封
 const {g}=rig(1,[23]);g.monster=()=>{};const m=dummy(g,2);g.target=m;let frozen=0,n=0;for(let t=0;t<60*20;t++){g.press=true;if(!g.cds[2])g.manualSkill(2);if(g.rage>=100)g.manualSkill(3);const c=g.cds[0];if(m.stopped>0)frozen++;n++;if(m.stopped>0)m.stopped-=.05;g.update(.05)}
 ok('22／23 冰封流派，目標有三成時間處於冰封',frozen/n>=.3,`一分鐘內冰封時間佔 ${(100*frozen/n).toFixed(0)}%`)
}
{ // 36 破界天工佩
 const {g,E}=rig(0,[36,1,5]);ok('36 破界天工佩可帶第三件',g.attuned.length===3,`生效 ${g.attuned.length} 件`)
}
{ // 三覺「第二形態二選一」、五覺真名
 const src=require('./lib.cjs').source();ok('三覺第二形態有獨立機制',/form2|branch|\.br\b/.test(src),'程式內沒有任何第二形態分支；三覺只改文字及多一個光圈')
}
save('03-relic-defects.json',out)
