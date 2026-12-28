'use strict'
// 異境十八張逐張實際打一次：三職業、第一層，由程式玩家正常移動、出招、格擋、按封印掣，不直接改首領氣血。
// 識玩：見招走位，擋得到就用護體，封印每半秒按對一個掣。亂按：企定出招，封印隨便按。
// 用法：[MOON_ROOT=…] node 61-outlands.cjs [種子數]
const {load,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs'),now=Date.UTC(2026,11,28,1,5),N=+(process.argv[2]||2),names=['戰士','法師','道士'],rows=[]
function play(id,job,skilled,seed){
 const E=load({seed,now}),g=hero(E,{job,level:100,n:12,power:600,rank:45,grade:4}),{dist}=E;if(!E.enterOutland(g,id,1,now))return null
 const f=g.contest;let deaths=0,press=0,errors='';const emit=g.emit;g.emit=function(k,...a){if(k==='revive')deaths++;return emit?.call(this,k,...a)};const home=g.expedition.home,run=g.expedition;g.auto=0
 let t=0;try{for(;t<20*300&&g.contest===f;t++){
  const p=run.seal,h=g.hero,b=f.boss,c=f.skills.cue
  if(p&&t-press>=10){press=t;const right=p.type===4?p.target:p.keys[p.done],key=skilled?right:Math.floor(E.dist({x:t%7,y:0},{x:0,y:0}))%4,age=p.limit-p.time;if(!skilled||(p.type!==2||Math.abs(age%1.6-.88)<.25)&&(p.type!==5||age>1.35))E.strikeSeal(f,key);else press=t-9}
  else if(f.alive){let move=null
   if(skilled&&c){if(f.skills.counter)g.manualSkill(1);else if(f.skills.clear(c,h)<.25){let best=-1e9;for(let k=0;k<16;k++)for(const l of [1,2,3]){const a=k*Math.PI/8,q={x:h.x+l*Math.cos(a),y:h.y+l*Math.sin(a)};if(!g.land.pass(q.x,q.y))continue;const v=Math.min(1,f.skills.clear(c,q))-l*.05-dist(q,b)*.02;if(v>best){best=v;move=a}}}}
   if(move!=null){g.press=false;g.joy={x:Math.cos(move),y:Math.sin(move)}}else{g.joy={x:0,y:0};if(dist(h,b)>g.job.range)g.tap(b,b);else{g.target=b;if(g.goTo||g.way.length)g.cancelNav();manual(g,t,{dodge:skilled})}}}
  else{g.press=false;g.joy={x:0,y:0};const o=f.drops.find(o=>!o.claimed);if(o&&t%8===0)g.tap(o,o)}
  g.update(.05)}}catch(e){errors=String(e.message).slice(0,80)}
 return {完成:!!run.credit,秒:t/20,氣絕:deaths,獎品:run.prizes.length,回到原圖:g.s.n===home.n&&!g.contest,錯誤:errors,原因:f.reason||''}
}
for(let id=0;id<18;id++){const E=load({now}),row={編號:id,異境:E.Outlands[id].map,首領:E.Outlands[id].boss};for(const skilled of [true,false]){const a=[];for(let job=0;job<3;job++)for(let i=0;i<N;i++)a.push(play(id,job,skilled,11+i*19+job*7));const ok=a.filter(x=>x.完成);row[skilled?'識玩':'亂按']={場數:a.length,完成:ok.length,平均秒:ok.length?Math.round(avg(ok.map(x=>x.秒))):null,每場氣絕:+avg(a.map(x=>x.氣絕)).toFixed(1),錯誤:a.filter(x=>x.錯誤).length,未能返回原圖:a.filter(x=>!x.回到原圖).length,每次獎品:+avg(ok.map(x=>x.獎品)).toFixed(1),未完成原因:[...new Set(a.filter(x=>!x.完成).map(x=>x.原因||'超時'))].join('、')}}
 rows.push(row);console.log(id,row.異境,row.首領,'識玩',Object.values(row.識玩).join('/'),'｜亂按',Object.values(row.亂按).join('/'))}
save('61-outlands.json',rows)
