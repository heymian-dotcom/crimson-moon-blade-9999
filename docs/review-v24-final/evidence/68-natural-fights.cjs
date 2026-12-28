'use strict'
// 用自然成長的存檔覆核 PK、決鬥、攻城難度。其他勝率腳本用「標準角色」（研習、鍛造、神器、詞綴全部是零），真實玩家不會是這樣。
// 用法：node 68-natural-fights.cjs street|duel|siege|defend <職業> <每格場數> [存檔，預設 1h,2h,4.5h]
//       node 68-natural-fights.cjs why <職業> <場數>     逐樣拿走研習、熟練、神器、詞綴、換裝，看看哪樣令同級亂按必勝
// MOON_ROOT 可指向其他版本；COMMIT=e830d08 由 git 讀舊版本。戰力比＝角色攻擊 ÷ 該圖標準攻擊；用換地圖的方法得出不同戰力比，角色本身不改。
// 每格輪流用戰力比最接近目標的三張野外圖，街頭及決鬥對手每場不同，避免只代表一張圖或一個對手。
// 校準試算（只在記憶體，不改遊戲）：DMG=1.5 敵人對玩家的傷害倍率、LIFE=1.2 敵人（攻城連城門）氣血倍率；FOES=好手 只跑一種對手；LEVELS=2 只跑霸業。
// 修補後的版本可以用 BAL 改常數（只在記憶體）：BAL='{"DuelBalance":{"life":4.2},"SiegeBalance":{"guard":[2,3,4]}}'。
const fs=require('fs'),path=require('path'),{load,save,avg}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const [,,part='street',J=0,count=30,names='1h,2h,4.5h']=process.argv,job=+J,N=+count,jobs=['戰士','法師','道士'],now=Date.UTC(2026,11,28,4,0)
const nat=path.join(__dirname,'data/natural'),read=n=>fs.readFileSync(path.join(nat,job+'-'+n+'.json'),'utf8')
const targets=(process.env.RATIOS||'.6,.8,1,1.4').split(',').map(Number),DMG=+(process.env.DMG||1),LIFE=+(process.env.LIFE||1),commit=process.env.COMMIT||undefined,bal=JSON.parse(process.env.BAL||'{}')
const patch=Object.keys(bal).length?src=>{for(const [k,v] of Object.entries(bal)){const at=src.search(new RegExp('^const '+k+'=','m')),end=src.indexOf('\n',at);if(at<0)throw Error('沒有 '+k);src=src.slice(0,end)+'\nObject.assign('+k+','+JSON.stringify(v)+')'+src.slice(end)}return src}:undefined
const strip={研習:s=>{s.studies[s.job]=s.studies[s.job].map(()=>0);s.autoGrow.study=false},熟練:s=>{s.practice=s.practice.map(()=>0)},神器:s=>{s.journey.artifacts={};s.journey.bound=[]},詞綴:s=>{for(const e of s.equipped)if(e)delete e.affix},自動換裝:s=>{s.wear=false},鍛造:s=>{s.forge=s.forge.map(()=>0);s.autoGrow.forge=false}}
function make(name,seed,map,off=[]){
 const E=load({commit,seed,now,patch}),s=JSON.parse(read(name));for(const k of off)strip[k](s)
 for(let i=0;i<36;i++){const q=s.quests['f'+i]??=E.newQuest();q.wins||=1;q.done=true}
 s.raid=s.hard=false;if(map!=null)s.n=map
 const g=new E.Adventure(s);g.cancel();if(map!=null&&s.n!==map)g.enter(map,false,false)
 for(const o of g.pickups||[])o.claimed??=false
 g.hp=g.max;return {E,s,g,A:1+.17*g.tier}
}
// 每個存檔：找出戰力比最接近目標的三張野外圖
const maps=new Map;function pick(name,want,k=3){
 if(!maps.has(name))maps.set(name,Array.from({length:36},(_,n)=>{const {g,A}=make(name,1,n);return {n,r:g.atk/A}}))
 return [...maps.get(name)].sort((a,b)=>Math.abs(a.r-want)-Math.abs(b.r-want)).slice(0,k)
}
function act(g,E,f,skilled,tells){
 const reach=g.s.job?g.job.range-.2:2.25,tell=tells.find(t=>t&&t.lanes.some(l=>E.pathDistance(g.hero,l.a,l.b)<=l.r+.2))
 if(skilled&&tell&&tell.left<.26){if(!g.cds[1])g.manualSkill(1);else if(!g.cds[4])g.manualSkill(4)}
 if(f&&E.dist(f,g.hero)<reach)for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100)&&(!skilled||g.s.job||i!==3||g.counterUntil>g.clock||f.street?.role==='首領'))g.manualSkill(i)
 if(!skilled&&g.hp<g.max*.5&&!g.cds[1])g.manualSkill(1)
}
function street(name,map,skilled,seed,off){
 const {E,g}=make(name,seed,map,off);g.social.join(0);const r=g.social.street,foes=g.social.list.filter(v=>r.hostile(v)),v=foes[(seed/31|0)%foes.length]
 if(DMG!==1){const deal=r.deal.bind(r);r.deal=(v,t,m)=>deal(v,t,t===g.hero?m*DMG:m)}
 if(LIFE!==1){const tag=r.tag.bind(r);r.tag=(v,side,role)=>{const ok=tag(v,side,role);if(ok&&side<0)v.max=v.life=Math.round(v.life*LIFE);return ok}}
 Object.assign(v,g.land.closest({x:g.hero.x+3,y:g.hero.y}));r.arm();if(!r.engage(v))return null
 let end=null,potion=1;g.emit=(k,z)=>{if(k==='streetEnd')end=z.reason};const t0=g.clock
 while(!end&&g.clock-t0<80){
  const f=r.focus();if(f&&g.chasing!==f)g.tap(f,f)
  act(g,E,f,skilled,r.enemies.map(e=>e.street.tell))
  if(skilled&&g.hp<g.max*.45&&!r.battle?.called)r.rally()
  if(potion&&!g.stun&&g.hp<g.max*.45){potion=0;r.drink?.()}
  g.update(.05)
 }
 return {win:end==='清場',t:g.clock-t0}
}
function duel(name,map,skilled,seed,rank){
 const {E,g}=make(name,seed,map),f=g.social,all=f.list.filter(v=>v.id%6===rank&&f.eligible(v)),v=all[(seed/31/3|0)%all.length];if(!v||!f.startPK(v))return null
 v.max=v.life=Math.round(v.max*LIFE);v.force*=DMG;let done=null;const t0=g.clock;g.emit=(k,z)=>{if(k==='pkResult')done=z}
 while(!done&&g.clock-t0<92){if(g.chasing!==v&&f.duel)g.tap(v,v);act(g,E,v,skilled,[f.duel?.tell]);g.update(.05)}
 return {win:!!done?.won,t:g.clock-t0}
}
function siege(name,map,style,seed,diff,defend=false){
 const {E,g}=make(name,seed,map);if(g.s.journey.chapter<2)g.s.journey.chapter=2;g.social.join(0);g.social.fill();let sum=null;g.emit=(e,z)=>{if(e==='siegeResult')sum=z}
 if(defend)g.social.data.owner=g.social.clan;g.social.siege(diff,defend);if(!g.social.war)return null
 if(LIFE!==1)for(const v of [...g.social.list.filter(v=>v.side===-1),...(defend?[]:[g.social.war.gate])])v.life=v.max=Math.round(v.max*LIFE)
 if(DMG!==1){const harm=g.harm.bind(g);g.harm=(d,...a)=>harm(d*DMG,...a)}
 for(let t=0;t<250*20&&!sum;t++){
  const w=g.social.war,h=g.hero
  if(style==='全自動')g.auto=1
  else if(w&&!g.stun){
   const p=g.social.siegeGoal,drum=style==='識玩'&&w.drum&&!w.drum.claimed&&E.dist(w.drum,h)<9?w.drum:null
   if(style==='識玩'&&!w.volley)g.social.volley()
   if(drum&&E.dist(drum,h)>1.2){if(t%6===0)g.tap(drum)}
   else if(!drum&&p&&E.dist(p,h)>(p.life?g.job.range:2)){if(t%6===0||!g.way.length)g.tap(p,p.life?p:null)}
   else{if(p?.life)g.target=p;manual(g,t,{dodge:style==='識玩'})}
  }
  g.update(.05)
 }
 return {win:!!sum?.won,t:sum?.time??250}
}
// fn(種子, 地圖)：三張圖輪流用
const rows=[],cell=(ms,fn)=>{let w=0,t=0,n=0;for(let i=0;i<N;i++){const x=fn(100+i*31,ms[i%ms.length].n);if(!x)continue;n++;w+=x.win;t+=x.t}return n?Math.round(100*w/n)+'%（'+Math.round(t/n)+' 秒）':'不可開戰'}
const tag=process.env.TAG?'-'+process.env.TAG:'',list=ms=>ms.map(m=>m.n+1).sort((a,b)=>a-b).join('、'),mid=ms=>+avg(ms.map(m=>m.r)).toFixed(2)
if(part==='why'){
 const name='1h',ms=pick(name,1)
 for(const [label,off] of [['原樣',[]],...Object.keys(strip).map(k=>['拿走'+k,[k]]),['研習、熟練、神器、詞綴全部拿走，不自動換裝',['研習','熟練','神器','詞綴','自動換裝']]]){
  const one=ms.map(m=>{const {g,A}=make(name,1,m.n,off);return {atk:g.atk/A,hp:g.max/([12500,9650,10500][job]*1.1*A)}})
  const r={職業:jobs[job],情況:label,地圖:list(ms),戰力比:+avg(one.map(x=>x.atk)).toFixed(2),血比:+avg(one.map(x=>x.hp)).toFixed(2),亂按:cell(ms,(s,n)=>street(name,n,false,s,off)),識玩:cell(ms,(s,n)=>street(name,n,true,s,off))}
  rows.push(r);console.log(Object.values(r).join(' | '))
 }
}else for(const name of names.split(',')){
 let past=''
 for(const want of targets){
  const ms=pick(name,want);if(list(ms)===past)continue;past=list(ms)
  const base={職業:jobs[job],玩了:name.replace('m',' 分鐘').replace('h',' 小時'),地圖:list(ms),戰力比:mid(ms)},add=r=>{rows.push(r);console.log(Object.values(r).join(' | '))}
  if(part==='street')add({...base,亂按:cell(ms,(s,n)=>street(name,n,false,s)),識玩:cell(ms,(s,n)=>street(name,n,true,s))})
  if(part==='duel')for(const [who,rank] of [['好手',1],['霸主',5]].filter(x=>!process.env.FOES||x[0]===process.env.FOES))add({...base,對手:who,亂按:cell(ms,(s,n)=>duel(name,n,false,s,rank)),識玩:cell(ms,(s,n)=>duel(name,n,true,s,rank))})
  if(part==='siege'||part==='defend')for(const d of (process.env.LEVELS||'0,1,2').split(',').map(Number))add({...base,難度:['奪城','血戰','霸業'][d],...Object.fromEntries(['全自動','亂撳','識玩'].map(k=>[k,cell(ms,(s,n)=>siege(name,n,k,s,d,part==='defend'))]))})
 }
}
save('68-natural-'+part+'-'+job+tag+'.json',rows)
