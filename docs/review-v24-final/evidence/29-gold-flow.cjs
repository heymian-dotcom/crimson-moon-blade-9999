'use strict'
// 金幣收入與支出。自動升級全開。a：真正由零開始的新角色，三職業全自動推圖三小時（未到死循環）；b、c：Lv.100 後期角色留圖三小時。
// 初版的 a 誤用了已有裝備的角色，令頭三小時收入偏高，已改為由 saveBase() 開始。
const {load,hero,save}=require('./lib.cjs'),rows=[]
// FORGE=1：試算鍛造金幣加倍率，公式與 44 相同
const forge=src=>{const a='const forgePrice=n=>[450+n*240,4+n*3]';if(src.split(a).length!==2)throw Error('找不到鍛造價錢');return src.replace(a,'const forgePrice=n=>[Math.round((450+n*240)*Math.min(5,1+n/25)),4+n*3]')}
function run(label,job,opts,hours,mode){
 let now=Date.UTC(2026,11,28,1,0);const E=load({seed:6,now:()=>now,patch:process.env.FORGE?forge:null});let g,s
 if(opts){g=hero(E,{job,...opts});s=g.s;s.gold=0;s.jade=0;s.autoGrow={forge:true,study:true,reserve:0,spent:0,jade:0,forged:0,trained:0}}
 else{s={...E.saveBase(),chosen:true,job};g=new E.Adventure(s);E.startJourney(s)}
 let pick=0,last=s.gold;const c=g.collect.bind(g);g.collect=o=>{if(!o.claimed)pick+=o.gold;return c(o)}
 let at=0,jadeAt=0,jadeLast=s.jade,forged=0;for(let t=0;t<hours*72000;t++){g.auto=mode;g.update(.05);now+=50;if(t%72000===71999){const spent=s.autoGrow.spent-at,income=spent+s.gold-last;at=s.autoGrow.spent;last=s.gold;rows.push({情況:label,職業:['戰士','法師','道士'][job],第幾小時:(t+1)/72000,等級:s.level,總收入:Math.round(income),其中拾取:Math.round(pick),支出:Math.round(spent),回收率:Math.round(100*spent/Math.max(1,income))+'%',手上金幣:Math.round(s.gold),手上靈玉:s.jade,靈玉收入:s.jade-jadeLast+s.autoGrow.jade-jadeAt,靈玉支出:s.autoGrow.jade-jadeAt,鍛造次數:s.autoGrow.forged-forged,最低鍛造:Math.min(...s.forge),餘下技能點:Math.max(0,s.level-s.studies[s.job].reduce((a,b)=>a+b,0))});pick=0;jadeAt=s.autoGrow.jade;jadeLast=s.jade;forged=s.autoGrow.forged}}
}
const which=process.argv[2]||'all'
if(which==='all'||which==='a')for(const job of [0,1,2])run('新角色全自動',job,null,3,1)
if(which==='all'||which==='b')run('Lv.100 後期留圖',0,{level:100,n:30,grade:5,power:700,rank:60,chapter:6},3,2)
if(which==='all'||which==='c')run('Lv.100 後期留圖',1,{level:100,n:30,grade:5,power:700,rank:60,chapter:6},3,2)
console.table(rows);save('29-gold-flow-'+which+(process.env.FORGE?'-forge':'')+'.json',rows)
