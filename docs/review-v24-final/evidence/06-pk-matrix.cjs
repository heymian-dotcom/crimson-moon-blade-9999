'use strict'
// PK 勝率：三職業 × 戰力比 × 打法 × 兩種場景。開發者的 tools/bench/pk.cjs 只測戰士街頭開紅。
// 用法：node 06-pk-matrix.cjs <職業 0-2> <每格場數> [神器編號]
const {load,hero,save}=require('./lib.cjs')
const job=+(process.argv[2]??0),N=+(process.argv[3]||40),relic=+(process.argv[4]||0),jobs=['戰士','法師','道士'],HP=[12500,9650,10500]
function make(rho,seed){
 const E=load({seed,now:Date.UTC(2026,11,28,3,5)}),g=hero(E,{job,level:60,n:16,power:400})
 if(relic){g.s.journey.artifacts={[relic]:0};g.s.journey.bound=[relic]}
 const A=E.BotBrain.budget(g),c=g.compute.bind(g);g.compute=()=>{c();g.atk=A*rho;g.max=Math.round(HP[job]*1.1*A*rho)};g.compute();g.hp=g.max;return {E,g}
}
function act(g,E,f,skilled,tells){
 const reach=job?g.job.range-.2:2.25
 const tell=tells.find(t=>t&&t.lanes.some(l=>E.pathDistance(g.hero,l.a,l.b)<=l.r+.2))
 if(skilled&&tell&&tell.left<.26){if(!g.cds[1])g.manualSkill(1);else if(!g.cds[4])g.manualSkill(4)}
 if(f&&E.dist(f,g.hero)<reach)for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100)&&(!skilled||job||i!==3||g.counterUntil>g.clock||f.street?.role==='首領'))g.manualSkill(i)
 if(!skilled&&g.hp<g.max*.5&&!g.cds[1])g.manualSkill(1)
}
function street(rho,skilled,seed){
 const {E,g}=make(rho,seed);g.social.join(0);const r=g.social.street,v=g.social.list.find(v=>r.hostile(v)&&v.id%6===1)
 Object.assign(v,g.land.closest({x:g.hero.x+3,y:g.hero.y}));r.arm();r.engage(v)
 let end=null,potion=1;g.emit=(k,z)=>{if(k==='streetEnd')end=z.reason};const t0=g.clock
 while(!end&&g.clock-t0<80){
  const f=r.focus();if(f&&g.chasing!==f)g.tap(f,f)
  act(g,E,f,skilled,r.enemies.map(e=>e.street.tell))
  if(skilled&&g.hp<g.max*.45&&!r.battle?.called)r.rally()
  if(potion&&!g.stun&&g.hp<g.max*.45){potion=0;r.drink?.()}
  g.update(.05)
 }
 return {win:end==='清場',t:g.clock-t0}
}
function duel(rho,skilled,seed,rank){
 const {E,g}=make(rho,seed),f=g.social,v=f.list.find(v=>v.id%6===rank&&f.eligible(v))
 if(!v||!f.startPK(v))return {win:false,t:0}
 let done=null;const t0=g.clock;g.emit=(k,z)=>{if(k==='pkResult')done=z}
 while(!done&&g.clock-t0<92){if(g.chasing!==v&&f.duel)g.tap(v,v);act(g,E,v,skilled,[f.duel?.tell]);g.update(.05)}
 return {win:!!done?.won,t:g.clock-t0}
}
const rows=[]
for(const [scene,fn] of [['街頭開紅',street],['決鬥・好手',(a,b,c)=>duel(a,b,c,1)],['決鬥・霸主',(a,b,c)=>duel(a,b,c,5)]])for(const skilled of [false,true]){
 const r={職業:jobs[job],場景:scene,打法:skilled?'識格擋閃避':'亂撳'}
 for(const rho of [.6,.8,1,1.4,2]){let w=0,t=0;for(let i=0;i<N;i++){const x=fn(rho,skilled,100+i*31);w+=x.win;t+=x.t}r['×'+rho]=Math.round(100*w/N)+'%（'+Math.round(t/N)+' 秒）'}
 rows.push(r);console.log(Object.values(r).join(' | '))
}
save('06-pk-matrix-'+job+(relic?'-relic'+relic:'')+'.json',rows)
