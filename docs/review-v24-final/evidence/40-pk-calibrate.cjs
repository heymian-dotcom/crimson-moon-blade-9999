'use strict'
// 街頭開紅校準試驗：只在測試記憶體內改兩個倍率，找出最接近設計勝率的組合。不改遊戲檔案。
// 倍率：b＝敵人普通攻擊對玩家的傷害，s＝敵人殺招對玩家的傷害。
// DR=1 時加入控制遞減：同一敵人十二秒內被冰封或暈眩，依次為 100%、50%、25%、免疫。
// GUARD=秒數 時，開紅期間防禦技的減傷時間不超過該秒數（現時戰士 2.7、法師 4、道士 1.6）。
// 用法：[DR=1] [GUARD=1.6] node 40-pk-calibrate.cjs <職業 0-2> <每格場數> <b 列表> <s 列表>
const {load,hero,save}=require('./lib.cjs')
const job=+(process.argv[2]??0),N=+(process.argv[3]||24),B=(process.argv[4]||'.7,1,1.3').split(',').map(Number),S=(process.argv[5]||'.5,.75,1').split(',').map(Number)
const jobs=['戰士','法師','道士'],HP=[12500,9650,10500],R=[.6,.8,1,1.4,2],goal=[[0,1,40,100,100],[34,85,100,100,100]]
function street(rho,skilled,seed,b,s){
 const E=load({seed,now:Date.UTC(2026,11,28,3,5)}),g=hero(E,{job,level:60,n:16,power:400})
 const A=E.BotBrain.budget(g),c=g.compute.bind(g);g.compute=()=>{c();g.atk=A*rho;g.max=Math.round(HP[job]*1.1*A*rho)};g.compute();g.hp=g.max
 g.social.join(0);const r=g.social.street,v=g.social.list.find(v=>r.hostile(v)&&v.id%6===1)
 const deal=r.deal.bind(r);r.deal=(v,t,m)=>deal(v,t,t===g.hero?m*(m>3?s:b):m)
 Object.assign(v,g.land.closest({x:g.hero.x+3,y:g.hero.y}));r.arm();r.engage(v)
 let end=null,potion=1;g.emit=(k,z)=>{if(k==='streetEnd')end=z.reason};const t0=g.clock
 while(!end&&g.clock-t0<80){
  const f=r.focus();if(f&&g.chasing!==f)g.tap(f,f)
  const reach=job?g.job.range-.2:2.25,tell=r.enemies.map(e=>e.street.tell).find(t=>t&&t.lanes.some(l=>E.pathDistance(g.hero,l.a,l.b)<=l.r+.2))
  if(skilled&&tell&&tell.left<.26){if(!g.cds[1])g.manualSkill(1);else if(!g.cds[4])g.manualSkill(4)}
  if(f&&E.dist(f,g.hero)<reach)for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100)&&(!skilled||job||i!==3||g.counterUntil>g.clock||f.street?.role==='首領'))g.manualSkill(i)
  if(!skilled&&g.hp<g.max*.5&&!g.cds[1])g.manualSkill(1)
  if(skilled&&g.hp<g.max*.45&&!r.battle?.called)r.rally()
  if(potion&&!g.stun&&g.hp<g.max*.45){potion=0;r.drink?.()}
  // 出招（上面）與每步更新都可能加冰封，所以兩處都要檢查
  limit(r.enemies,g);if(process.env.GUARD)g.guard=Math.min(g.guard,+process.env.GUARD);g.update(.05);limit(r.enemies,g)
 }
 return end==='清場'
}
function limit(list,g){
 if(!process.env.DR)return
 for(const e of list){
  const was=e.seen||0,now=e.stopped||0
  if(now>was+.05){
   const d=e.dr=e.dr&&g.clock-e.dr.at<12?{n:e.dr.n+1,at:g.clock}:{n:0,at:g.clock}
   e.stopped=Math.max(was,now*[1,.5,.25,0][Math.min(3,d.n)])
  }
  e.seen=e.stopped||0
 }
}
const rows=[]
for(const b of B)for(const s of S){
 const out=[false,true].map((k,m)=>R.map(rho=>{let w=0;for(let i=0;i<N;i++)w+=street(rho,k,100+i*31,b,s);return Math.round(100*w/N)}))
 const ok=out.flat().filter((v,i)=>Math.abs(v-goal.flat()[i])<=10).length,gap=out.flat().reduce((n,v,i)=>n+Math.max(0,Math.abs(v-goal.flat()[i])-10),0)
 rows.push({職業:jobs[job],普通攻擊倍率:b,殺招倍率:s,亂按:out[0].join('/'),識玩:out[1].join('/'),合格格數:ok,超出總和:gap});console.log(Object.values(rows.at(-1)).join(' | '))
}
rows.sort((a,b)=>b.合格格數-a.合格格數||a.超出總和-b.超出總和)
rows.forEach(r=>{r.控制遞減=process.env.DR?'有':'沒有';r.防禦技減傷上限秒=process.env.GUARD||'現況'})
save('40-pk-calibrate-'+job+(process.env.TAG?'-'+process.env.TAG:'')+'.json',rows)
