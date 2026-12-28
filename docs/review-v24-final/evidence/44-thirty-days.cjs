'use strict'
// 三十日加速模擬（不是真人）。每日：親手玩四十分鐘（打章節尾王、當值首領、任務），然後一晚八小時離線掛機。
// 離線部分只載入 idle.js 所用的五個檔案，步長 0.05 秒，與遊戲結算相同。
// 用法：node 44-thirty-days.cjs <職業> <日數> [種子]；FIX_STALL=1 在記憶體修好掛機死循環。
// 不使用正式決鬥、赤月深入、護鏢等捷徑。尾王當作打贏並扣兩分鐘。
const {load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const [,,J=0,D=7,seedArg=1]=process.argv,job=+J,days=+D,jobs=['戰士','法師','道士'],MIN=+(process.env.MINUTES||40)
const fix=src=>{const a='(!awaitsKing(n,d,h,q)||canSweep(this.kit,bossNeed(n,d,h)))',b='pending.find(gate=>canSweepGate(this.kit,gate))',c='waitingKings(this.s).some(gate=>canSweepGate(this.kit,gate))'
 for(const x of [a,b,c])if(src.split(x).length!==2)throw Error('修復實驗找不到源碼片段')
 return src.replace(a,'(!awaitsKing(n,d,h,q)||(d||!s.journey||s.journey.chapter>Math.floor(n/6))&&canSweep(this.kit,bossNeed(n,d,h)))').replace(b,'pending.find(gate=>(gate.d||!s.journey||s.journey.chapter>gate.region)&&canSweepGate(this.kit,gate))').replace(c,'waitingKings(this.s).some(gate=>(gate.d||!this.s.journey||this.s.journey.chapter>gate.region)&&canSweepGate(this.kit,gate))')}
// FORGE=1：在記憶體試算「鍛造金幣加倍率」：(450＋240×等級)×(1＋等級÷25，最高 5 倍)，靈玉不變。EXCHANGE=1：每日最多用 250 萬金幣換 5,000 靈玉。
const forge=src=>{const a='const forgePrice=n=>[450+n*240,4+n*3]';if(src.split(a).length!==2)throw Error('找不到鍛造價錢');return src.replace(a,'const forgePrice=n=>[Math.round((450+n*240)*Math.min(5,1+n/25)),4+n*3]')}
const FORGE=!!process.env.FORGE,EXCHANGE=!!process.env.EXCHANGE
let clock=Date.UTC(2026,11,28,12,0);const patch=process.env.FIX_STALL||FORGE?src=>{if(process.env.FIX_STALL)src=fix(src);return FORGE?forge(src):src}:null,opt={seed:700+job*13+ +seedArg*97,now:()=>clock,patch}
const E=load(opt),O=load({...opt,files:['lands','clans','relics','realm','field']}),{dist}=E
let state={...E.saveBase(),chosen:true,job};const seen=new Set,rows=[],first={};let w,peak=0
const fresh=(k,v)=>{const id=k+':'+v;if(!seen.has(id)){seen.add(id);w[k]=(w[k]||0)+1;first[k]=[...(first[k]||[]),rows.length+1]}}
const done=s=>Object.values(s.quests).filter(q=>q.done).length
for(let day=1;day<=days;day++){
 w={low:1,deaths:0,g4:0,g5:0};const t0=Date.now(),plan0={...(state.autoGrow||{spent:0,jade:0,forged:0,trained:0})},gold0=state.gold,jade0=state.jade,swap=EXCHANGE?Math.min(5000,Math.floor(state.gold/500)):0;state.gold-=swap*500;state.jade+=swap
 // 一　親手玩
 {const s=state,g=new E.Adventure(s);E.startJourney(s);let hold=null,held=null,t=0,farm=false;const end=s.seconds+MIN*60,k0=s.k
  const settle=()=>{const r=E.settleCrown(g,{result:{won:true,time:90,clean:false,swift:false},mode:'gate',region:g.region,rank:g.gateRank,seal:0,hearts:2,elapsed:120,g:{s}});if(r)fresh('首領','六王'+g.region+'-'+g.gateRank);return r}
  // 每日一上線，先逐章親手打等候中的尾王
  for(let turn=0;turn<18;turn++){const gate=E.waitingKings(s).find(q=>q.d||q.region===s.journey.chapter);if(!gate||s.seconds>=end)break;g.enter(gate.n,gate.d,gate.h);g.auto=0;if(!g.kingReady||!settle())break}
  const collect=g.collect.bind(g);g.collect=o=>{if(!o.claimed){if(o.g?.grade===4)w.g4++;if(o.g?.grade===5)w.g5++}collect(o)}
  g.emit=(k,z)=>{if(k==='revive')w.deaths++;if(k==='message'&&String(z).startsWith('神器開光'))fresh('神器',z);if(k==='transform')fresh('外觀',z.after)}
  while(s.seconds<end){
   if(g.auto)g.cancel()
   if(!g.stun&&!g.wait){
    if(g.kingReady)settle()
    else if(g.q.done&&!farm){const n=s.n,r=s.raid,h=s.hard;g.next();g.auto=0;if(s.n===n&&s.raid===r&&s.hard===h)farm=true}
    else if(farm){ // 全部通關：留在同一張圖親手清怪，清完重入
     const h=g.hero,m=g.nearest(g.mobs,h,m=>!m.dead);if(!m){g.enter(s.n,s.raid,s.hard);g.auto=0}
     else if(dist(m,h)<g.job.range+1.1&&g.land.clear(h,m)){g.target=m;if(g.goTo)g.cancelNav();manual(g,t)}else{g.press=false;if(t%10===0||!g.way.length)g.tap(m,m)}
    }
    else{
     const h=g.hero,boss=g.legend&&!g.legend.dead?g.legend:null
     if(!hold||hold.dead||hold.remove||(hold.life==null?!g.nodes.includes(hold):!g.mobs.includes(hold))||g.q.sub&&!hold.quest||boss&&hold!==boss||held!==g.q)hold=boss||g.objective(),held=g.q
     const goal=hold,near=g.nearest(g.mobs,h,m=>!m.dead&&(!m.boss||m===goal||m.legend!=null)&&dist(m,h)<g.job.range+1.1&&g.land.clear(h,m))
     if(near){if(!g.target||g.target.dead||dist(g.target,h)>g.job.range+1.2)g.target=near;if(g.goTo)g.cancelNav();manual(g,t)}
     else{g.press=false;if(goal&&(t%10===0||!g.way.length))g.tap(goal,goal.life?goal:null)}
    }
   }
   g.update(.05);clock+=50;t++;w.low=Math.min(w.low,Math.max(0,g.hp/g.max))
   if(t%10===0){fresh('地圖',(s.hard?'噩夢':s.raid?'副本':'野外')+s.n);for(const m of g.mobs)if(!m.dead&&!m.boss&&!m.rare&&!m.wild&&dist(m,h0(g))<8)fresh('怪物',m.name.replace('精英・',''))}
   if(s.journey.chapter>0)for(let c=1;c<=s.journey.chapter;c++)fresh('突破',c)
  }
  g.improve?.();w.day=s.k-k0;w.after=g.rating;w.level=s.level;s.pendingDrops=g.pickups.map(o=>({...o}));s.pos={seed:g.land.seed,x:g.hero.x,y:g.hero.y}
 }
 // 二　八小時離線
 state=JSON.parse(JSON.stringify(state));state.time=clock
 {const s=state,g=new O.Adventure(s),k0=s.k,all=done(s)>=108;g.auto=all?2:1;let last=s.k,idle=0
  const collect=g.collect.bind(g);g.collect=o=>{if(!o.claimed){if(o.g?.grade===4)w.n4=(w.n4||0)+1;if(o.g?.grade===5)w.n5=(w.n5||0)+1}collect(o)}
  for(let i=1;i<=576000;i++){g.update(.05);clock+=50;if(i%1200===0){if(s.k===last)idle++;last=s.k}}
  g.improve();s.pendingDrops=g.pickups.map(o=>({...o}));s.pos={seed:g.land.seed,x:g.hero.x,y:g.hero.y};w.night=s.k-k0;w.idle=idle
  rows.push({日:day,等級:s.level,章節:s.journey.chapter+1,通關:done(s),戰力:g.rating,外觀階:g.form+1,身上品階:s.equipped.filter(Boolean).map(x=>x.grade).join(''),神器:Object.keys(s.journey.artifacts||{}).length,金幣:s.gold,靈玉:s.jade,儲備經驗:s.xp,
   新地圖:w.地圖||0,新怪物:w.怪物||0,新首領:w.首領||0,新神器:w.神器||0,新外觀:w.外觀||0,日間神裝:w.g4,日間至尊:w.g5,夜間神裝:w.n4||0,夜間至尊:w.n5||0,日間最低氣血:Math.round(w.low*100)+'%',氣絕:w.deaths,日間擊殺:w.day,夜間擊殺:w.night,夜間停頓分鐘:w.idle,
   金幣收入:s.gold-gold0+s.autoGrow.spent-plan0.spent+swap*500,...(EXCHANGE?{兌換用去金幣:swap*500}:{}),金幣支出:s.autoGrow.spent-plan0.spent,靈玉收入:s.jade-jade0+s.autoGrow.jade-plan0.jade-swap,靈玉支出:s.autoGrow.jade-plan0.jade,鍛造次數:s.autoGrow.forged-plan0.forged,技能加點:s.autoGrow.trained-plan0.trained,最低鍛造:Math.min(...s.forge),餘下技能點:Math.max(0,s.level-s.studies[job].reduce((a,b)=>a+b,0))})
 }
 state=JSON.parse(JSON.stringify(state));state.time=clock;clock+=15*3600e3+20*60e3
 // SAVE_DAYS=1,3：把該日完結時的虛構角色存入 data/natural/，供其他測試使用
 if((process.env.SAVE_DAYS||'').split(',').includes(String(day)))save(`natural/${job}-day${day}${+seedArg===1?'':'-s'+seedArg}.json`,JSON.stringify(state)+'\n')
 console.log(((Date.now()-t0)/1000).toFixed(0)+'秒',Object.values(rows.at(-1)).join(' | '))
 save(`44-days-${job}-${MIN}m${process.env.FIX_STALL?'-fixed':''}${FORGE?'-forge':''}${EXCHANGE?'-exchange':''}.json`,{職業:jobs[job],每日親手分鐘:MIN,修好死循環:!!process.env.FIX_STALL,...(FORGE?{鍛造金幣加倍率:true}:{}),...(EXCHANGE?{每日金換玉:true}:{}),首次:first,rows})
}
function h0(g){return g.hero}
