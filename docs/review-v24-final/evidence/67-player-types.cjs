'use strict'
// 四類玩家的時間點實測（程式玩家，用正式引擎加速執行，不是真人）。
// 用法：node 67-player-types.cjs pk [版本 commit]      喜歡 PK：自然存檔各開紅十分鐘，數每小時勝負、爆裝、失裝；--min=120 改為連續兩小時，--job=0 只跑一個職業，--names=1h 只跑一個存檔，--tag=2h 另存檔名
//       node 67-player-types.cjs old <職業>            高戰力老玩家：在 V18.0 玩一日（親手兩小時、掛機二十二小時），再升級到 V24 親手玩三小時
//       node 67-player-types.cjs collect               喜歡收藏：十個時間點已有幾多格神裝、至尊、神器（讀現有數據及自然存檔）
const fs=require('fs'),path=require('path'),{load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const opt=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]??process.env[n.toUpperCase()],[,,part='pk',arg]=process.argv.filter(a=>!a.startsWith('--')),jobs=['戰士','法師','道士'],nat=path.join(__dirname,'data/natural')
const read=n=>fs.readFileSync(path.join(nat,n+'.json'),'utf8')
let clock=Date.UTC(2026,11,28,4,0)

if(part==='pk'){
 const MIN=+(opt('min')||10),only=opt('job')?[+opt('job')]:[0,1,2],names=(opt('names')||'10m,30m,1h,2h,4.5h,10h').split(','),commit=arg||undefined,rows=[],BotBrain=(E,g)=>1+.17*g.tier
 function act(E,g,f,skilled,tells){
  const reach=g.s.job?g.job.range-.2:2.25,tell=tells.find(t=>t&&t.lanes.some(l=>E.pathDistance(g.hero,l.a,l.b)<=l.r+.2))
  if(skilled&&tell&&tell.left<.26){if(!g.cds[1])g.manualSkill(1);else if(!g.cds[4])g.manualSkill(4)}
  if(f&&E.dist(f,g.hero)<reach)for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100)&&(!skilled||g.s.job||i!==3||g.counterUntil>g.clock||f.street?.role==='首領'))g.manualSkill(i)
  if(!skilled&&g.hp<g.max*.5&&!g.cds[1])g.manualSkill(1)
 }
 function run(job,name,skilled,seed,only=0){
  const E=load({commit,seed,now:()=>clock}),s=JSON.parse(read(job+'-'+name)),g=new E.Adventure(s)
  g.cancel();if(s.raid)g.enter(s.n,false,false)
  const F=g.social,r=F.street;if(F.clan<0)F.join(0)
  const w={fights:0,won:0,lost:0,left:0,kills:0,g4:0,g5:0,gone:0,paid:0,rest:0},power0=g.rating,ratio=g.atk/BotBrain(E,g)
  const collect=g.collect.bind(g);g.collect=o=>{if(!o.claimed&&o.pk&&o.g){if(o.g.grade===4)w.g4++;if(o.g.grade===5)w.g5++}collect(o)}
  g.emit=(k,z)=>{if(k==='streetEnd'){w.kills+=z.b.kills;if(z.b.lost)w.gone++;z.reason==='清場'?w.won++:z.reason==='戰敗'?w.lost++:w.left++}}
  let wait=0,potion=1
  for(let i=0;i<MIN*60*20;i++){
   if(!g.stun&&!g.wait){
    const b=r.battle
    if(!b){
     potion=1
     while(F.data.loot[0]&&s.gold>=(F.data.loot[0].fee||500)){const before=s.gold;F.reclaim(0);w.paid+=before-s.gold;if(s.gold===before)break}
     if(skilled&&g.hp<g.max*.8&&wait<300){wait++;w.rest++}
     else{
      if(!r.red)r.arm()
      const v=g.nearest(F.list,g.hero,v=>r.hostile(v))
      if(v&&E.dist(v,g.hero)<=11){if(r.engage(v)){w.fights++;wait=0}}
      else if(v&&i%20===0)g.tap({x:v.x,y:v.y})
     }
    }else{
     const f=r.focus();if(f&&g.chasing!==f)g.tap(f,f)
     act(E,g,f,skilled,r.enemies.map(e=>e.street.tell))
     if(skilled&&g.hp<g.max*.45&&!b.called)r.rally()
     if(potion&&g.hp<g.max*.45){potion=0;r.drink?.()}
    }
   }
   g.update(.05);clock+=50
   if(only&&w.won+w.lost+w.left>=only)break
  }
  return {...w,ratio:+ratio.toFixed(2),power0,power1:g.rating,level:s.level,map:s.n+1}
 }
 for(const job of only)for(const name of names)for(const skilled of [false,true]){
  const all=[1,2,3].map(k=>run(job,name,skilled,4000+k*37+job*7)),sum=k=>all.reduce((a,x)=>a+x[k],0),per=k=>Math.round(sum(k)/all.length*60/MIN)
  const end=sum('won')+sum('lost');let first=0;for(let k=0;k<30;k++)first+=run(job,name,skilled,9000+k*41,1).won
  const row={職業:jobs[job],玩了:name.replace('m',' 分鐘').replace('h',' 小時'),打法:skilled?'識玩':'亂按',等級:all[0].level,地圖:all[0].map,戰力比:all[0].ratio,第一場勝率:Math.round(100*first/30)+'%',每小時戰鬥:per('fights'),勝率:end?Math.round(100*sum('won')/end)+'%':'—',每小時殺人:per('kills'),每小時爆神裝:per('g4'),每小時爆至尊:per('g5'),每小時失裝:per('gone'),十分鐘戰力變化:Math.round(100*(all.reduce((a,x)=>a+x.power1/x.power0,0)/all.length-1))+'%'}
  rows.push(row);console.log(Object.values(row).join(' | '))
 }
 save('67-player-pk'+(commit?'-'+commit:'')+(opt('tag')?'-'+opt('tag'):'')+'.json',rows)
}

if(part==='old'){
 const job=+(arg||0),seen=new Set;let w
 const start=()=>w={地圖:0,怪物:0,首領:0,外觀:0,神器:0,low:1,deaths:0,g4:0,g5:0}
 const fresh=(k,v)=>{const id=k+':'+v;if(!seen.has(id)){seen.add(id);w[k]++}}
 // 親手打法與 08-growth.cjs 相同；全部通關後留在同一張圖清怪
 function session(E,g,seconds,hand){
  const s=g.s,{dist}=E,end=s.seconds+seconds,alive=new Map;let hold=null,held=null,t=0,farm=false
  const collect=g.collect.bind(g);g.collect=o=>{if(!o.claimed){if(o.g?.grade===4)w.g4++;if(o.g?.grade===5)w.g5++}collect(o)}
  g.emit=(k,z)=>{if(k==='revive')w.deaths++;if(k==='message'&&String(z).startsWith('神器開光'))fresh('神器',z);if(k==='transform')fresh('外觀',z.after)}
  while(s.seconds<end){
   if(!hand){if(!g.auto&&!g.stun){g.press=false;g.auto=1}}
   else{
    if(g.auto)g.cancel()
    if(!g.stun&&!g.wait){
     if(g.kingReady){const r=E.settleCrown(g,{result:{won:true,time:90,clean:false,swift:false},mode:'gate',region:g.region,rank:g.gateRank,seal:0,hearts:2,elapsed:120,g:{s}});if(!r)farm=true}
     else if(g.q.done&&!farm){const k=[s.n,s.raid,s.hard].join();g.next();g.auto=0;if([s.n,s.raid,s.hard].join()===k)farm=true}
     else{
      const h=g.hero,boss=g.legend&&!g.legend.dead?g.legend:null
      if(farm){const m=boss||g.nearest(g.mobs,h,m=>!m.dead);if(!m){g.enter(s.n,s.raid,s.hard);g.auto=0}else if(dist(m,h)<g.job.range+1.1&&g.land.clear(h,m)){g.target=m;if(g.goTo)g.cancelNav();manual(g,t)}else{g.press=false;if(t%10===0||!g.way.length)g.tap(m,m)}}
      else{
       if(!hold||hold.dead||hold.remove||(hold.life==null?!g.nodes.includes(hold):!g.mobs.includes(hold))||g.q.sub&&!hold.quest||boss&&hold!==boss||held!==g.q)hold=boss||g.objective(),held=g.q
       const goal=hold,near=g.nearest(g.mobs,h,m=>!m.dead&&(!m.boss||m===goal||m.legend!=null)&&dist(m,h)<g.job.range+1.1&&g.land.clear(h,m))
       if(near){if(!g.target||g.target.dead||dist(g.target,h)>g.job.range+1.2)g.target=near;if(g.goTo)g.cancelNav();manual(g,t)}
       else{g.press=false;if(goal&&(t%10===0||!g.way.length))g.tap(goal,goal.life?goal:null)}
      }
     }
    }
   }
   g.update(.05);clock+=50;t++;w.low=Math.min(w.low,Math.max(0,g.hp/g.max))
   if(t%10===0){
    fresh('地圖',(s.hard?'噩夢':s.raid?'副本':'野外')+s.n)
    for(const m of g.mobs){if(m.dead)continue;if(!m.boss&&!m.rare&&!m.wild&&dist(m,g.hero)<8)fresh('怪物',m.name.replace('精英・',''));else if(m.boss||m.rare||m.wild||m.legend!=null)alive.set(m,m.name)}
    for(const [m,name] of alive)if(m.dead||m.life<=0){fresh('首領',name);alive.delete(m)}else if(!g.mobs.includes(m))alive.delete(m)
   }
  }
 }
 const done=s=>Object.values(s.quests).filter(q=>q.done).length,photo=(g,s)=>({等級:s.level,戰力:g.rating,攻擊倍率:+g.atk.toFixed(1),身上品階:s.equipped.filter(Boolean).map(x=>x.grade).join(''),最低鍛造:Math.min(...s.forge),通關:done(s),外觀階:g.form+1,金幣:s.gold,靈玉:s.jade})
 const O=load({commit:'e830d08',seed:300+job*11,now:()=>clock}),s0={...O.saveBase(),chosen:true,job},g0=new O.Adventure(s0);start()
 session(O,g0,2*3600,true);const two=photo(g0,s0);session(O,g0,22*3600,false);g0.cancel();s0.time=clock
 const old=photo(g0,s0),raw=JSON.stringify(s0)
 const E=load({seed:700+job*11,now:()=>clock}),s=JSON.parse(raw),g=new E.Adventure(s);E.startJourney(s,true)
 const up=photo(g,s),rows=[];console.log('#',jobs[job],'V18.0 兩小時',JSON.stringify(two));console.log('V18.0 二十四小時',JSON.stringify(old));console.log('升級後',JSON.stringify(up),'章',s.journey.chapter+1,'券',s.journey.voucher)
 let past=0;for(const [name,sec] of [['1 分鐘',60],['10 分鐘',600],['30 分鐘',1800],['1 小時',3600],['3 小時',10800]]){
  start();session(E,g,sec-past,true);past=sec
  const p=photo(g,s),row={時間:name,...p,章節:s.journey.chapter+1,神器:Object.keys(s.journey.artifacts||{}).length,新地圖:w.地圖,新怪物:w.怪物,新首領:w.首領,新神器:w.神器,新外觀:w.外觀,神裝:w.g4,至尊:w.g5,最低氣血:Math.round(w.low*100)+'%',氣絕:w.deaths}
  rows.push(row);console.log(Object.values(row).join(' | '))
 }
 save('67-player-old-'+job+'.json',{職業:jobs[job],做法:'V18.0（e830d08）親手兩小時、掛機二十二小時，存檔後用 V24 打開，親手再玩三小時',V18兩小時:two,V18二十四小時:old,升級後:up,rows})
}

if(part==='collect'){
 const rows=[]
 for(const job of [0,1,2])for(const name of ['10m','30m','1h','2h','4.5h','10h']){
  const s=JSON.parse(read(job+'-'+name)),v=Object.values(s.library),j=s.journey
  const row={職業:jobs[job],玩了:name.replace('m',' 分鐘').replace('h',' 小時'),部位格:v.length+'／36',神裝或以上:v.filter(x=>x.grade>=4).length,至尊:v.filter(x=>x.grade===5).length,神器:Object.keys(j.artifacts||{}).length,最高覺醒:Math.max(0,...Object.values(j.artifacts||{})),未用神鑄石:j.stones,未用赤魂:j.dust}
  rows.push(row);console.log(Object.values(row).join(' | '))
 }
 save('67-player-collect.json',rows)
}
