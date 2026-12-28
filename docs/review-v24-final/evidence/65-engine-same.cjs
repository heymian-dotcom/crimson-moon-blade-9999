'use strict'
// ROAD_TO_V24 對 V19.0 的驗收：「用同一批亂數種子，一小時掛機、PK 及攻城的結果與轉換前相同」。
// 由 git 歷史讀出 V18.3（0c2b9f8）及 V19.0（1ef5bf8），同一種子逐格重播，比較每一個結果。
// 用法：node 65-engine-same.cjs [掛機分鐘] [每職業 PK 場數] [每職業攻城場數]
const {load,save}=require('./lib.cjs')
const MIN=+(process.argv[2]||60),PK=+(process.argv[3]||20),SIEGE=+(process.argv[4]||6),jobs=['戰士','法師','道士'],now=Date.UTC(2026,11,28,1,5)
const sides={'V18.3':'0c2b9f8','V19.0':'1ef5bf8'}
const r2=v=>Math.round(v*100)/100
function world(commit,seed,job,level){
 const E=load({commit,seed,now}),s={...E.saveBase(),chosen:true,job,level:level||1}
 if(level){
  for(let n=0;n<=16;n++)s.quests['f'+n]={...E.newQuest(),wins:1,done:true,step:6,count:1}
  s.n=16;s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0}
  s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:slot%3,mod:slot,grade:4,rank:37,power:520}))
 }
 const g=new E.Adventure(s);if(level&&s.journey)s.journey.chapter=2
 return {E,g,s}
}
function idle(commit,job){
 const {g,s}=world(commit,77+job,job);g.auto=1
 const out=[]
 for(let i=1;i<=MIN*1200;i++){g.update(.05);if(i%12000===0)out.push([s.k,s.gold,s.jade,s.level,s.drops,r2(g.hero.x),r2(g.hero.y),r2(g.hp)].join('/'))}
 return out
}
function street(commit,job,i){
 const {E,g}=world(commit,100+i*31,job,60);g.social.join(0)
 const r=g.social.street,v=g.social.list.find(v=>r.hostile(v))
 Object.assign(v,g.land.closest({x:g.hero.x+3,y:g.hero.y}));r.arm();r.engage(v)
 let end=null;g.emit=(k,z)=>{if(k==='streetEnd')end=z.reason};g.auto=1
 let t=0;for(;t<1600&&!end;t++){const f=r.focus?.();if(f&&g.chasing!==f)g.tap(f,f);if(f&&E.dist(f,g.hero)<(job?5:2.3))for(const k of [3,2,0])if(!g.cds[k]&&(k!==3||g.rage>=100))g.manualSkill(k);g.update(.05)}
 return [end,t,r2(g.hp),r2(g.hero.x)].join('/')
}
function duel(commit,job,i){
 const {E,g}=world(commit,900+i*17,job,60),f=g.social,v=f.list.find(v=>f.eligible(v)&&v.id%6===i%6)||f.list.find(v=>f.eligible(v))
 if(!v||!f.startPK(v))return 'none'
 let done=null;g.emit=(k,z)=>{if(k==='pkResult')done=z}
 let t=0;for(;t<1900&&!done;t++){if(g.chasing!==v&&f.duel)g.tap(v,v);if(E.dist(v,g.hero)<(job?5:2.3))for(const k of [3,2,0])if(!g.cds[k]&&(k!==3||g.rage>=100))g.manualSkill(k);g.update(.05)}
 return [!!done?.won,t,r2(g.hp),r2(g.hero.x)].join('/')
}
function siege(commit,job,i){
 const {g}=world(commit,31+i*97+job*7,job,70);g.social.join(0);g.social.fill()
 let sum=null;g.emit=(e,z)=>{if(e==='siegeResult')sum=z};g.social.siege(i%3,false)
 let t=0;for(;t<5000&&!sum;t++){g.auto=1;g.update(.05)}
 return [!!sum?.won,sum?.time,t,g.s.gold,g.s.drops,r2(g.hp)].join('/')
}
const rows=[]
for(const [name,fn,n] of [['掛機 '+MIN+' 分鐘（每十分鐘一個快照）',(c,j)=>idle(c,j),1],['街頭開紅',street,PK],['正式決鬥',duel,PK],['攻城（三難度輪流）',siege,SIEGE]])for(const job of [0,1,2]){
 const list=c=>Array.from({length:n},(_,i)=>fn(c,job,i)).flat(),a=list(sides['V18.3']),b=list(sides['V19.0'])
 const diff=a.map((v,i)=>v===b[i]?null:{序號:i,'V18.3':v,'V19.0':b[i]}).filter(Boolean)
 rows.push({項目:name,職業:jobs[job],比較次數:a.length,相同:a.length-diff.length,例子:a[a.length-1],不同:diff.slice(0,3)})
 console.log(name,jobs[job],'比較',a.length,'相同',a.length-diff.length,'例',a[a.length-1],diff.length?JSON.stringify(diff[0]):'')
}
save('65-engine-same.json',{說明:'V18.3＝0c2b9f8，V19.0＝1ef5bf8；同一批亂數種子，逐項比較。快照欄位：擊殺/金幣/靈玉/等級/掉落/位置/氣血；戰鬥欄位：結果/格數/氣血/位置',結果:rows})
