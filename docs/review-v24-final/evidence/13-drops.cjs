'use strict'
// 各掉落來源的品階及詞綴。全部經正式發獎函數。
const {load,hero,save}=require('./lib.cjs')
const now=Date.UTC(2026,11,28,1,5),rows=[]
function tally(name,items,note=''){const g=[0,0,0,0,0,0];let a=0,high=0;for(const o of items){g[o.grade]++;if(o.grade>=3){high++;if(o.affix)a++}}
 rows.push({來源:name,件數:items.length,神裝:(100*g[4]/items.length).toFixed(1)+'%',至尊:(100*g[5]/items.length).toFixed(1)+'%','傳說以上帶詞綴':high?Math.round(100*a/high)+'%':'—',備註:note})}
function fresh(seed=8,o={}){const E=load({seed,now}),g=hero(E,{level:60,n:10,power:200,...o});return {E,g}}
{ // 普通怪：手動與掛機每擊殺機率
 for(const auto of [0,2]){const {g}=fresh();g.auto=auto;const items=[],n=120000;for(let i=0;i<n;i++){g.pickups=[];g.s.pity=0;g.drop({x:1,y:1},0);const o=g.pickups[0];if(o.g){g.collect(o);items.push(o.g)}}
  tally(auto?'普通怪・掛機':'普通怪・手動',items,`每擊殺掉裝 ${(100*items.length/n).toFixed(1)}%；未計保底：神裝 ${(100*items.filter(x=>x.grade===4).length/n).toFixed(3)}%、至尊 ${(100*items.filter(x=>x.grade===5).length/n).toFixed(3)}%`)}
}
{const {g}=fresh();const items=[];for(let i=0;i<6000;i++){g.pickups=[];g.s.pity=0;g.drop({x:1,y:1},2);const o=g.pickups[0];g.collect(o);items.push(o.g)}tally('秘寶箱／野外首領（稀有度 2）',items)}
{ // 正式決鬥
 const {g}=fresh();const items=[];for(let i=0;i<1500;i++){const f=g.social;f.list.forEach(v=>{v.dead=0});const v=f.list.find(v=>f.eligible(v));f.startPK(v);g.emit=(k,z)=>{if(k==='pkResult')items.push(z.prizes[0])};f.finishPK(true)}tally('正式決鬥勝出',items,'每勝一場必得')}
{ // 攻城
 const items=[];for(let i=0;i<40;i++){const {g}=fresh(i+1);g.social.join(0);g.social.siege(0,false);g.emit=(k,z)=>{if(k==='siegeResult')items.push(...z.prizes)};g.social.end(true)}tally('攻城勝出（任何難度）',items,'每勝一場六件')}
{ // 六王
 const items=[];for(let i=0;i<60;i++){const {E,g}=fresh(i+1,{n:5});g.s.quests.f5={...E.newQuest(),step:6,count:0,done:false,wins:0};g.s.journey.chapter=0;g.enter(5,false,false,true);const r=E.settleCrown(g,{result:{won:true,time:90,clean:false,swift:false},mode:'practice',region:0,rank:0,seal:0,hearts:2,elapsed:90,g:{s:g.s}});if(r)items.push(...r.items)}tally('六王試煉',items)}
{ // 野外大王：真正爭奪流程，擊殺後逐件執起
 const items=[];let n=0
 for(let i=0;i<40;i++){const {E,g}=fresh(i+1,{level:120,power:600});const c=E.enterOutland(g,i%18,1)||g.contest,f=g.contest;if(!f)continue;n++
  f.boss.life=1;f.personal=f.boss.max;f.expedition&&(f.expedition.passed=f.expedition.steps.length);f.fell(null)
  for(const o of [...f.drops]){o.lock=0;o.age=2;f.take(o);items.push(o.g)}}
 tally('野外大王／異境大王現場爭奪',items,n+' 場')}
console.table(rows);save('13-drops.json',rows)
