'use strict'
// 補測零碎項目。用法：node 37-gap-checks.cjs <A 連撞擊飛|B 決鬥回血|C V18.3 對 V19.0 同種子|D 章節全開掛機曲線 職業|E 神器券及保底>
const {load,hero,save}=require('./lib.cjs'),which=process.argv[2],job=+(process.argv[3]||0),names=['戰士','法師','道士']
const T={
 A(){
  const E=load({seed:3}),g=hero(E,{level:30,n:0,power:100,grade:3}),L=g.land;g.auto=0;g.mobs=[]
  // 找一條可直行七格的空位
  const free=L.free.find(p=>Array.from({length:15},(_,i)=>L.pass(p.x+i*.5,p.y)).every(Boolean));Object.assign(g.hero,{x:free.x,y:free.y})
  const row=[1,1.5,2,2.5].map(d=>{const m=g.spawn({x:free.x+d,y:free.y});m.max=m.life=1e9;Object.assign(m,{x:free.x+d,y:free.y,stopped:9});return m}),x0=row.map(m=>m.x),l0=row.map(m=>m.life)
  g.impulse(row[0],0,7,1000);for(let i=0;i<30;i++)g.slide(.05)
  const chain=row.map((m,i)=>({第幾隻:i+1,被推格數:+(m.x-x0[i]).toFixed(2),受到傷害:Math.round(l0[i]-m.life)}))
  const lift={};for(const f of [7,9,10,13,14]){const m=row[3];Object.assign(m,{x:free.x+4,y:free.y,life:1e9});g.slides.clear();g.impulse(m,0,f,1);let top=0;for(let i=0;i<14;i++){g.slide(.05);top=Math.max(top,m.lift||0)}lift['衝力 '+f]=+top.toFixed(2)}
  g.slides.clear();g.mobs=[];for(let i=0;i<20;i++){const m=g.spawn({x:free.x+3,y:free.y});m.max=m.life=1e9;g.impulse(m,i,7,1)}
  return {連撞:chain,擊飛高度:lift,同時滑行上限:g.slides.size}
 },
 B(){
  const out=[];for(const kind of ['正式決鬥','街頭開紅','野外']){const E=load({seed:8}),g=hero(E,{level:60,power:400}),F=g.social;F.join(0);let v
   if(kind==='正式決鬥'){v=F.list.find(x=>F.eligible(x));F.startPK(v)}else if(kind==='街頭開紅'){v=F.list.find(x=>F.street.hostile(x));Object.assign(v,g.hero);F.street.arm();F.street.engage(v)}else g.mobs=[]
   // 企定、對手停手，量度四秒後的自然回復
   g.auto=0;g.hp=g.max*.4;g.rest=0;const h0=g.hp;for(let i=0;i<80;i++){for(const e of [...g.mobs,...(F.street.enemies||[])]){e.stopped=9;e.attack=9;e.cast=9}g.zones=[];g.invul=1;g.update(.05)}
   out.push({場景:kind,四秒內回復最大血量:Math.round(100*(g.hp-h0)/g.max)+'%'})}return out},
 C(){
  const run=(commit,j)=>{const E=load({seed:77,commit,now:1.76e12}),s={...E.saveBase(),chosen:true,job:j},g=new E.Adventure(s);g.auto=1;for(let i=0;i<20*1200;i++)g.update(.05);return [s.k,s.gold,s.jade,s.level,s.drops,Math.round(g.hero.x*100)]}
  return names.map((n,j)=>{const a=run('0c2b9f8',j),b=run('1ef5bf8',j);return {職業:n,'V18.3（擊殺、金幣、靈玉、等級、掉落、位置）':a.join('／'),'V19.0':b.join('／'),完全相同:a.join()===b.join()}})
 },
 D(){
  const E=load({seed:31+job}),s={...E.saveBase(),chosen:true,job},g=new E.Adventure(s);Object.assign(g.s.journey??=E.startJourney?.(s)||{},{chapter:6});g.auto=1;const at={}
  for(let h=1;h<=10;h++){for(let i=0;i<72000;i++)g.update(.05);at[h+' 小時']='Lv.'+g.s.level}
  return {職業:names[job],前提:'章節視為已突破，全自動推圖',...at,目標:'1 小時 Lv.45–52；10 小時 Lv.95–105'}
 },
 E(){
  const E=load({seed:4}),s={...E.saveBase(),chosen:true,job:0,level:325,time:1,jobKills:10},g=new E.Adventure(s),j=g.s.journey,out={老玩家禮盒:{赤魂:j.dust,神器券:j.voucher,稱號:j.legend}}
  const gap=auto=>{const g=hero(load({seed:9}),{level:30,n:4,k:50});g.auto=auto;let last=0,max=0,n=0;for(let i=0;i<60000;i++){g.drop(g.hero,0);const it=g.pickups.pop().g;if(!it)continue;n++;if(it.grade>=4){max=Math.max(max,n-last);last=n}}return max}
  out.連續幾多件冇神裝的最長紀錄={手動:gap(0),掛機:gap(1),規格:'手動 60、掛機 150'};return out
 }
}
const r=T[which]();console.log(JSON.stringify(r,null,1));save('37-gap-'+which+(which==='D'?'-'+job:'')+'.json',r)
