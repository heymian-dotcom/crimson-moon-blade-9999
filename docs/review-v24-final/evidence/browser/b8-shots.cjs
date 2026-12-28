'use strict'
// 截圖：供美術及手機覆核使用。用法：node b8-shots.cjs <組別> [版本目錄]；輸出 JPEG 到 ../shots/
const {open,character}=require('./web.cjs'),{ROOT}=require('../lib.cjs'),path=require('path'),group=process.argv[2],root=process.argv[3]||ROOT,tag=process.argv[4]||''
const dir=require('./web.cjs').SHOTS+'/',shot=(p,n)=>p.screenshot({path:dir+n+tag+'.jpg',type:'jpeg',quality:78})
const rich=(job,o={})=>character({job,level:90,n:o.n??0,grade:5,power:o.power??800,rank:80,k:20000,set:o.set??null,...o})
const start=async(save,size='i15')=>{const t=await open({root,size,save,dsf:2});await t.page.evaluate(()=>{if(menu)close();if(typeof S!=='undefined')S.hasSeenForms=true;S.muted=true;G.invul=1e9});await t.page.waitForTimeout(900);return t}
const G={
 async entry(){const t=await open({root,size:'i15',dsf:2,choose:false});await t.page.waitForTimeout(900);await shot(t.page,'01-class-select');await t.page.evaluate(()=>{action('select:1')});await t.page.waitForTimeout(500);await shot(t.page,'01-class-select-mage');await t.page.evaluate(()=>{action('select:0');action('enterRole')});await t.page.waitForTimeout(2600);await shot(t.page,'02-first-field');await t.close()},
 async fields(){for(const n of [0,6,12,18,24,30]){const t=await start(rich(0,{n}));await t.page.evaluate(()=>{if(menu)close()});await t.page.waitForTimeout(1200);await shot(t.page,'03-field-'+(n+1));await t.close()}},
 async land(){const t=await start(rich(1,{n:9}),'i15_land');await t.page.waitForTimeout(900);await shot(t.page,'04-landscape');await t.close();const u=await start(rich(2,{n:27}),'se');await u.page.waitForTimeout(900);await shot(u.page,'04-iphone-se');await u.close()},
 async gear(){for(const job of [0,1,2])for(const [name,o] of [['low',{grade:0,power:20,level:8,rank:1,k:50,set:0}],['high',{power:1600,set:5}]]){const t=await start(rich(job,o));await t.page.evaluate(()=>{G.mobs.forEach(m=>{if(Math.hypot(m.x-G.hero.x,m.y-G.hero.y)<4)m.remove=m.dead=true})});await t.page.waitForTimeout(700);await shot(t.page,'05-'+['warrior','mage','taoist'][job]+'-'+name);await t.close()}},
 async relic(){const E=require('../lib.cjs');for(const [job,ids,name] of [[0,[1,5],'blade'],[1,[17,22],'staff'],[2,[24,28],'sword']])for(const k of [null,0,5]){const t=await start(rich(job,{n:3,power:300,...(k==null?{}:{artifacts:Object.fromEntries(ids.map(i=>[i,k])),bound:ids})}));await t.page.evaluate(()=>{G.auto=0;const m=G.spawn(G.land.closest({x:G.hero.x+1.6,y:G.hero.y}),1);m.life=m.max=1e9;G.target=m;for(let i=0;i<6;i++){G.press=true;G.manualUntil=G.clock+5;G.manualSkill(0,m);G.update(.05)}G.cds.fill(0);G.manualSkill(2,m)});await t.page.waitForTimeout(160);await shot(t.page,'06-relic-'+name+'-'+(k==null?'none':k));await t.close()}},
}
module.exports={G,shot,start,rich,dir}
if(require.main===module)G[group]().then(()=>process.exit(0)).catch(e=>{console.error(group,String(e.stack||e).slice(0,500));process.exit(1)})
