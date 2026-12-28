'use strict'
// 「標準角色」（lib.cjs hero()）的開紅勝率為何與自然存檔相差甚遠：逐樣改一個條件，戰力比固定 1.0，亂按。
// 用法：node 70-standard-hero.cjs [每格場數，預設 40]
const {load,hero,save}=require('./lib.cjs'),HP=[12500,9650,10500],jobs=['戰士','法師','道士'],N=+(process.argv[2]||40)
function run(job,o,seed){
 const E=load({seed,now:o.now??Date.UTC(2026,11,28,3,5)}),g=hero(E,{job,level:o.level??60,n:o.n??16,power:400,...(o.hero||{})}),A=E.BotBrain.budget(g),c=g.compute.bind(g)
 g.compute=()=>{c();g.atk=A;g.max=Math.round(HP[job]*1.1*A)};g.compute();g.hp=g.max;g.social.join(0);const r=g.social.street
 const v=o.nearest?g.nearest(g.social.list,g.hero,v=>r.hostile(v)):g.social.list.find(v=>r.hostile(v)&&v.id%6===(o.id??1))
 Object.assign(v,g.land.closest({x:g.hero.x+3,y:g.hero.y}));r.arm();r.engage(v);let end=null,potion=1;g.emit=(k,z)=>{if(k==='streetEnd')end=z.reason};const t0=g.clock
 while(!end&&g.clock-t0<80){
  const f=r.focus();if(f&&g.chasing!==f)g.tap(f,f)
  if(f&&E.dist(f,g.hero)<(job?g.job.range-.2:2.25))for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100))g.manualSkill(i)
  if(g.hp<g.max*.5&&!g.cds[1])g.manualSkill(1);if(potion&&!g.stun&&g.hp<g.max*.45){potion=0;r.drink?.()};g.update(.05)
 }
 return end==='清場'
}
const cases=[['標準角色：第 17 關，指定一名對手，三套混穿',{}],['只改：六件同一套',{hero:{set:0}}],['只改：最近的對手',{nearest:1}],['只改：另一名對手（編號 2）',{id:2}],['只改：另一名對手（編號 5）',{id:5}],['只改：第 11 關',{n:10}],['只改：第 23 關',{n:22}],['只改：第 6 關',{n:5}],['只改：等級 50',{level:50}],
 ['第 23 關、最近對手、三套混穿',{n:22,nearest:1}],['第 23 關、最近對手、六件同一套',{hero:{set:0},n:22,nearest:1}],['第 6 關、最近對手、三套混穿',{n:5,nearest:1}],['第 6 關、最近對手、六件同一套',{hero:{set:0},n:5,nearest:1}]]
const rows=cases.map(([name,o])=>{const r={條件:name};for(const j of [0,1,2]){let w=0;for(let i=0;i<N;i++)w+=run(j,o,100+i*31);r[jobs[j]]=Math.round(100*w/N)+'%'}console.log(Object.values(r).join(' | '));return r})
save('70-standard-hero.json',rows)
