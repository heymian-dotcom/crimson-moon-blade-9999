'use strict'
// 36 件神器逐件實測（不抽樣）。同一角色、同一亂數種子，比較「共鳴該神器」與「沒有神器」。
//  清怪：真實野外地圖手動清怪 90 秒；首領：手動打真正的 V20 首領 60 秒；各三個種子
//  觸發率：技能命中時，神器有沒有改變這一下的傷害（Relics.strike 前後之比）
//  覺醒：扣除每級固定 +3% 攻擊之後，五覺有沒有改變機制本身
const {load,hero,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const {treasures}=load()
const jobOf=id=>id<=12||id>=32&&id!==0?0:id<=23?1:2
const range=(a,b)=>a.length===3?avg(a):b
function run(id,level,seed,job,scene){
 // 固定時鐘：避開血月，令神器 32 以平時效果計算
 const now=Date.UTC(2026,11,28,3,5),E=load({seed,now}),n=16,rank=E.tier(n,false,false)+2
 const g=hero(E,{job,level:120,n,grade:4,rank,power:Math.round((rank*8+24)*1.2),k:9000})
 g.s.journey.artifacts={};g.s.journey.bound=[]
 if(id){g.s.journey.artifacts[id]=level;g.s.journey.bound=[id]}
 g.rerate();g.hp=g.max;const base=g.s.journey.artifacts[id]?1+.03*level:1
 E.Relics.victory=()=>{} // 測試期間不可隨機得到第二件神器
 let strikes=0,changed=0,gain=0,dealt=0,kills=0,hurt=0,deaths=0;const events=new Set()
 const strike=E.Relics.strike;E.Relics.strike=function(G,m,d,c,i){const r=strike.call(E.Relics,G,m,d,c,i);strikes++;if(Math.abs(r-d)>1){changed++;gain+=r/d}return r}
 const hit=g.hit.bind(g);g.hit=(m,d,...r)=>{if(!m.dead)dealt+=Math.min(d,1e9);hit(m,d,...r)}
 g.emit=(k,z)=>{events.add(k==='edge'?'edge:'+z.kind:k);if(k==='down')kills++;if(k==='hurt')hurt+=z/g.max;if(k==='revive')deaths++}
 let boss=null
 if(scene==='首領'){
  g.mobs=[];g.realm=E.Realm.state(g.s);g.s.k=0 // 只留一隻首領，不再自動召喚第二隻
  boss=E.Realm.summon(g,g.land.closest({x:g.hero.x+1.4,y:g.hero.y}),2);boss.artifact=0;boss.life=boss.max=1e12;boss.alert=99
 }
 const T=(scene==='首領'?60:90)*20
 for(let t=1;t<=T;t++){
  manual(g,t,{dash:120});g.update(.05)
  if(boss){boss.life=Math.max(boss.life,5e11);if(!g.mobs.includes(boss))g.mobs.push(boss)}
 }
 return {dps:dealt/(T/20)/base,kills:kills/(T/1200),hurt:hurt/(T/1200),deaths,strikes,changed,gain,events}
}
// 固定受擊：每 0.7 秒受到最大血量 8% 的普通攻擊，護體一好就用；量度 60 秒扣血、氣絕次數
function guard(id,level,job){
 const E=load({seed:9,now:Date.UTC(2026,11,28,3,5)}),g=hero(E,{job,level:120,n:16,power:500})
 g.s.journey.artifacts=id?{[id]:level}:{};g.s.journey.bound=id?[id]:[];g.rerate();g.hp=g.max;g.mobs=[];g.monster=()=>{};g.petCd=1e9;g.divine.absorb=d=>d
 const m=g.spawn({x:g.hero.x+1,y:g.hero.y},1);m.life=m.max=1e12;let hurt=0,deaths=0
 g.emit=(k,z)=>{if(k==='hurt')hurt+=z;if(k==='revive')deaths++}
 for(let t=0;t<1200;t++){
  if(!g.stun){g.press=true;g.target=m;if(!g.cds[1])g.manualSkill(1);if(!g.cds[2])g.manualSkill(2);if(t%80===0)g.manualSkill(4);if(t%14===0&&t%80){g.invul=0;g.parryUntil=-1;g.harm(g.max*.08,m)}}
  g.update(.05);m.x=g.hero.x+1;m.y=g.hero.y
 }
 return {hurt:hurt/g.max,deaths}
}
const p=(a,b)=>((a/b-1)*100).toFixed(1)+'%',rows=[],only=process.argv[2]?.split(',').map(Number)
const baseCache={}
for(let id=1;id<=36;id++){
 if(only&&!only.includes(id))continue
 const job=jobOf(id),r={編號:id,名稱:treasures[id].name,職業:['戰士','法師','道士'][job]}
 for(const scene of ['清怪','首領']){
  const seeds=[11,29,47],B=baseCache[job+scene]??=seeds.map(s=>run(0,0,s,job,scene)),A=seeds.map(s=>run(id,0,s,job,scene)),F=seeds.map(s=>run(id,5,s,job,scene))
  const m=(a,k)=>avg(a.map(x=>x[k]))
  if(scene==='清怪'){r.擊殺每分=p(m(A,'kills'),m(B,'kills'));r.五覺擊殺每分=p(m(F,'kills'),m(B,'kills'))}
  else{r.首領傷害=p(m(A,'dps'),m(B,'dps'));r['五覺扣除攻擊後']=p(m(F,'dps'),m(A,'dps'))}
  const sum=k=>A.reduce((a,x)=>a+x[k],0),n=sum('changed')
  r[scene+'觸發']=(n/Math.max(1,sum('strikes'))*100).toFixed(0)+'%';r[scene+'倍率']=n?(sum('gain')/n).toFixed(2):'—'
  const seen=a=>new Set(a.flatMap(x=>[...x.events])),old=seen(B),add=[...seen(A)].filter(k=>!old.has(k)&&!['clear','enter','progress','wild','revive','skillUp','practice','star','loot','improved'].includes(k)&&!k.startsWith('edge'))
  if(add.length)r.新畫面事件=[...new Set([...(r.新畫面事件||'').split(' ').filter(Boolean),...add])].join(' ')
 }
 const g0=baseCache['guard'+job]??=guard(0,0,job),g1=guard(id,0,job)
 r.受擊場景承傷=p(g1.hurt,g0.hurt);r.受擊場景氣絕=g0.deaths+'→'+g1.deaths
 r.新畫面事件??='—';rows.push(r)
}
console.table(rows)
save(only?'02-relics-'+only[0]+'.json':'02-relics.json',rows)
for(const j in baseCache)if(Array.isArray(baseCache[j]))console.log(j,baseCache[j].map(x=>[x.kills.toFixed(1),Math.round(x.dps),x.hurt.toFixed(2),x.deaths].join('/')).join('  '))
