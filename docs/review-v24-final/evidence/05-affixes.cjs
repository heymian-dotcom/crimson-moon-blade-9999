'use strict'
// 24 種詞綴 × 三職業。六件全部帶同一詞綴的第 5 級（掛機抽不到的最高級），與沒有詞綴比較。
// 一件的效果約為下列數字的六分之一。只計機制，全部使用同一亂數種子。
const {load,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const now=Date.UTC(2026,11,28,3,5),{affixes}=load(),jobs=['戰士','法師','道士']
function make(job,type,seed){
 const E=load({seed,now}),n=16,rank=E.tier(n,false,false)+2,g=hero(E,{job,level:120,n,rank,power:Math.round((rank*8+24)*1.2),k:9000})
 E.Relics.victory=()=>{};if(type)g.s.equipped.forEach(e=>e.affix={type:type-1,rank:5})
 g.rerate();g.hp=g.max;return {E,g}
}
function clear(job,type,seed){const {g}=make(job,type,seed);let kills=0;g.emit=k=>{if(k==='down')kills++};for(let t=1;t<=1200;t++){manual(g,t,{dash:120});g.update(.05)}return kills}
function boss(job,type,seed){
 const {E,g}=make(job,type,seed);g.mobs=[];g.realm=E.Realm.state(g.s);g.s.k=0;const b=E.Realm.summon(g,g.land.closest({x:g.hero.x+1.4,y:g.hero.y}),2);b.life=b.max=1e12;b.alert=99
 let d0=0;const hit=g.hit.bind(g);g.hit=(m,d,...r)=>{if(m===b)d0+=d;hit(m,d,...r)}
 for(let t=1;t<=1000;t++){manual(g,t,{dash:120});g.update(.05);b.life=Math.max(b.life,5e11);if(!g.mobs.includes(b))g.mobs.push(b)}
 return d0
}
function guard(job,type){
 const {g}=make(job,type,9);g.mobs=[];g.monster=()=>{};g.petCd=1e9;g.divine.absorb=d=>d;const m=g.spawn({x:g.hero.x+1,y:g.hero.y},1);m.life=m.max=1e12;let hurt=0
 g.emit=(k,z)=>{if(k==='hurt')hurt+=z}
 for(let t=0;t<1200;t++){if(!g.stun){g.press=true;g.target=m;if(!g.cds[1])g.manualSkill(1);if(t%14===0){g.invul=0;g.parryUntil=-1;g.harm(g.max*.08,m)}}g.update(.05);m.x=g.hero.x+1;m.y=g.hero.y}
 return hurt/g.max
}
const p=(a,b)=>((a/b-1)*100).toFixed(1)+'%',job=process.argv[2]==null?null:+process.argv[2],rows=[]
for(const j of job==null?[0,1,2]:[job]){
 const S=[11,29],B={c:avg(S.map(s=>clear(j,0,s))),b:avg(S.map(s=>boss(j,0,s))),g:guard(j,0)}
 for(let t=1;t<=24;t++)rows.push({編號:t,詞綴:affixes[t-1][0],職業:jobs[j],清怪:p(avg(S.map(s=>clear(j,t,s))),B.c),首領傷害:p(avg(S.map(s=>boss(j,t,s))),B.b),承傷:p(guard(j,t),B.g)})
}
save(job==null?'05-affixes.json':'05-affixes-'+job+'.json',rows);console.log(rows.length)
