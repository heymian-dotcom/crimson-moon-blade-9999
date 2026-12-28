'use strict'
// 24 位 V20 首領逐隻審計。
//  甲、招式指紋：英雄企定，逐階段記錄首領自己（Realm.tick）放出的所有警示圈：相對位置、半徑、秒數。
//  乙、實戰：同一機械人以「章節合理裝備」手動挑戰，量度擊殺秒數、氣絕、被擊中次數；分別測「不避」「識避」「企定不出招」。
const {load,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const now=Date.UTC(2026,11,28,1,5) // 晴天、非血月
const E0=load({now}),names=E0.legendNames,moves=['衝鋒','照影','散射','召援','冰環','時返','處決','裂地']
const round=x=>Math.round(x*10)/10
function print(n,stage){
 const E=load({seed:4,now}),g=hero(E,{job:0,level:80,n:16,power:400});g.mobs=[];g.s.k=0;g.realm=E.Realm.state(g.s);g.realm.weather=0
 const L=g.land,spot=L.free.find(p=>[-6,6].every(d=>L.pass(p.x+d,p.y))&&[-5,5].every(d=>L.pass(p.x,p.y+d)))||L.free[200];Object.assign(g.hero,spot)
 const m=E.Realm.summon(g,{x:spot.x+3,y:spot.y},n);m.life=m.max*[.9,.5,.2][stage];const start=m.pulse
 const waves=[];g.zone=(p,r,d,t)=>{waves.at(-1).push([round(p.x-g.hero.x),round(p.y-g.hero.y),r,round(t)]);return {}}
 let minions=0;const spawn=g.spawn.bind(g);g.spawn=(...a)=>{minions++;return spawn(...a)}
 let gap=0;for(let w=0;w<3;w++){m.pulse=0;waves.push([]);E.Realm.tick(g,m,.05);gap=m.pulse}
 return {waves,minions,gap:round(gap),dmg:.22+stage*.05,sprite:m.id}
}
const A=names.map((name,n)=>{const s=[0,1,2].map(k=>print(n,k));return {n,name,s}})
// 同餘數的首領：後者是否只是前者加額外圈
const sub=(a,b)=>a.every(x=>b.some(y=>x.every((v,i)=>v===y[i])))
const rows=A.map(({n,name,s})=>{
 const base=A[n%8],same=n<8?'—':s.every((p,k)=>p.waves.every((w,i)=>sub(base.s[k].waves[i],w)))
 const zones=s.map(p=>avg(p.waves.map(w=>w.length)))
 return {編號:n+1,首領:name,招式:moves[n%8],'三階段每次圈數':zones.map(round).join('／'),'三階段間隔秒':s.map(p=>p.gap).join('／'),'三階段傷害佔血量':s.map(p=>Math.round(p.dmg*100)+'%').join('／'),每輪召喚:s.map(p=>p.minions/3).join('／'),
  與首八隻比較:n<8?'原型':same?`完全包含「${names[n%8]}」全部招式，只多 ${round(zones[0]-avg(base.s[0].waves.map(w=>w.length)))} 個圈`:'有不同',外觀編號:s[0].sprite}
})
console.log('圖像編號種類（同一張地圖）',new Set(rows.map(r=>r.外觀編號)).size)
// 乙、實戰
function fight(n,setup,style,seed){
 const E=load({seed,now}),g=hero(E,{job:setup.job,level:setup.level,n:setup.n,power:setup.power,rank:setup.rank,chapter:6});E.Relics.victory=()=>{};E.startJourney(g.s)
 g.mobs=g.mobs.filter(m=>!m.wild);g.realm=E.Realm.state(g.s);g.s.k=0
 const m=E.Realm.summon(g,g.land.closest({x:g.hero.x+4,y:g.hero.y}),n);let deaths=0,hurt=0;g.emit=(k)=>{if(k==='revive')deaths++;if(k==='hurt')hurt++}
 const max=300*20;for(let t=0;t<max;t++){
  if(m.dead)return {sec:t/20,deaths,hurt}
  if(!g.stun){if(style==='企定'){g.cancel()}else{if(E.dist(g.hero,m)>g.job.range)g.tap(m,m);else g.target=m;manual(g,t,{dodge:style==='識避'})}}
  g.update(.05)
 }
 return {sec:300,deaths,hurt}
}
// 章節合理裝備：來自 08-growth 手動一小時、三小時附近的實測等級與戰力
const setups={'一小時玩家・第11關':{job:0,level:50,n:10,power:160,rank:14},'法師・第17關':{job:1,level:75,n:16,power:240,rank:22},'道士・第17關':{job:2,level:75,n:16,power:240,rank:22}}
for(const r of rows){
 const n=r.編號-1
 for(const [k,s] of Object.entries(setups))for(const style of ['不避','識避']){const f=[7,19].map(x=>fight(n,s,style,x));r[k+'・'+style]=round(avg(f.map(x=>x.sec)))+' 秒／氣絕 '+avg(f.map(x=>x.deaths))}
}
const idle=fight(6,setups['一小時玩家・第11關'],'企定',7)
for(const r of rows)console.log(Object.values(r).join(' | '))
console.log('企定 300 秒（判官）',JSON.stringify(idle))
save('10-bosses.json',rows)
