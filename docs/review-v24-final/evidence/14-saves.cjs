'use strict'
// 存檔三程測試：舊版 → V24 → 舊版 → V24。角色由各版本自己的引擎實際打出來，包括三職業、行會、PK 失裝、上鎖。
// 開發者的 tools/bench/saves-v24.cjs 沒有測試正式分支現時的 V18.1（1f9cb84），這裏補上。
const {load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const now=Date.UTC(2026,11,28,1,5),rows=[]
const key=g=>g&&[g.job,g.set,g.slot,g.power,g.rank,g.grade,g.mod,g.sigil??''].join('/')
const kitOf=s=>({穿戴:s.equipped.map(key),圖鑑:Object.entries(s.library).map(([k,g])=>k+':'+key(g)).sort(),背包:s.bag.map(key).sort()})
const photo=s=>({level:s.level,gold:s.gold,jade:s.jade,k:s.k,forge:s.forge.join(),practice:s.practice.join(),studies:JSON.stringify(s.studies),wins:Object.values(s.quests).reduce((a,q)=>a+q.wins,0),loot:(s.company?.loot||[]).length,guild:s.company?.guild,kit:kitOf(s),others:Object.fromEntries(Object.entries(s.loadouts).map(([j,k])=>[j,kitOf({...k,library:k.library||{}})])),soul:JSON.stringify(s.growth)})
function diff(a,b){const out=[];for(const k in a)if(k==='gold'||k==='jade'){if(b[k]<a[k])out.push(`${k} ${a[k]}→${b[k]}`)}else if(JSON.stringify(a[k])!==JSON.stringify(b[k]))out.push(k);return out}
function make(commit,seed){
 const E=load({commit,seed,now}),s=E.saveBase(),g=new E.Adventure(s);s.chosen=true
 for(const job of [0,1,2]){g.changeJob(job);g.auto=1;for(let i=0;i<150*20;i++)g.update(.05);g.auto=0;for(let i=0;i<30*20;i++){manual(g,i,{skills:true});g.update(.05)}}
 g.cancel();for(let i=0;i<100&&g.stun;i++)g.update(.05)
 g.social.join(1);const v=g.social.list.find(v=>g.social.eligible(v));if(v&&g.social.startPK(v))g.social.finishPK(false)
 for(const o of s.equipped.concat(s.bag).filter(Boolean).slice(0,3))o.lock=true
 s.time=now;s.pos={x:g.hero.x,y:g.hero.y,seed:g.land.seed};return JSON.stringify(s)
}
const V24=()=>load({now})
for(const [name,commit] of [['V18.0','e830d08'],['正式分支 V18.1','1f9cb84']])for(const seed of [1,2]){
 const raw=make(commit,seed),r={來源:name,種子:seed,大小:Math.round(raw.length/1024)+' KB'}
 const A=load({commit,now}),B=V24();const before=photo(JSON.parse(raw))
 try{B.HeroArchive.validate(raw);r.V24接受='是'}catch(e){r.V24接受='拒絕 '+e.message}
 const g=new B.Adventure(JSON.parse(raw)),up=photo(g.s);r['升級後有變']=diff(before,up).join('、')||'無'
 r.升級後攻擊=((g.rating/new A.Adventure(JSON.parse(raw)).rating-1)*100).toFixed(1)+'%'
 // 在 V24 取得神器、詞綴、覺醒
 const j=B.startJourney(g.s,true);B.Relics.grant(g,5);B.Relics.grant(g,1);j.artifacts[5]=3;j.stones=9;j.dust=777;for(const e of g.s.equipped)if(e)B.Relics.roll(g.s,e)
 g.auto=1;for(let i=0;i<60*20;i++)g.update(.05);g.cancel();g.s.time=now+60000
 const mid=JSON.stringify(g.s),midPhoto=photo(JSON.parse(mid))
 try{A.HeroArchive.validate(mid);r.舊版接受倒退='是'}catch(e){r.舊版接受倒退='拒絕 '+e.message}
 const old=new A.Adventure(JSON.parse(mid));r['倒退後有變']=diff(midPhoto,photo(old.s)).join('、')||'無'
 old.auto=1;for(let i=0;i<60*20;i++)old.update(.05);old.cancel()
 const again=new (V24().Adventure)(JSON.parse(JSON.stringify(old.s))),jj=again.s.journey
 r['再升級後神器']=JSON.stringify(jj.artifacts);r.赤魂=j.dust+'→'+jj.dust;r.詞綴='穿戴 '+again.s.equipped.filter(e=>e?.affix).length+' 件仍有'
 rows.push(r)
}
for(const r of rows){console.log('—');for(const k in r)console.log('  '+k+'：'+r[k])}
// 未知裝備編號
const extra={};{
 const B=V24(),s=B.saveBase();s.chosen=true;s.time=now;const g=new B.Adventure(s);g.s.equipped[0]={job:0,set:40,slot:0,grade:5,rank:60,power:900,mod:1,uid:9};g.s.bag=[{job:0,set:41,slot:1,grade:5,rank:60,power:901,mod:1,uid:10}]
 const raw=JSON.stringify(g.s);try{const h=new (V24().Adventure)(JSON.parse(raw));extra.本機載入未來裝備='可以，穿戴顯示 '+B.gearTitle(h.s.equipped[0])+'，戰力 '+h.s.equipped[0].power;const back=JSON.parse(JSON.stringify(h.s));extra.再存檔後套裝編號=`set=${back.equipped[0].set} futureSet=${back.equipped[0].futureSet}`}catch(e){extra.本機載入未來裝備='失敗 '+e.message}
 try{V24().HeroArchive.validate(raw);extra.匯入或雲端讀取未來裝備='可以'}catch(e){extra.匯入或雲端讀取未來裝備='拒絕（'+e.message+'）'}
}
console.log(extra);save('14-saves.json',{三程:rows,未來裝備:extra})
