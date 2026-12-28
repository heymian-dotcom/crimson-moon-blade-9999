'use strict'
// 成長加速模擬（不是真人試玩）。由全新角色開始，逐 0.05 秒執行遊戲正式引擎。
// 用法：node 08-growth.cjs <職業> <模式：auto|manual|mixed> <小時> [種子]
//  auto   全程自動做任務，從不手動
//  manual 全程手動：走去任務目標、長按普攻、技能好就用、腳下有圈就避；章節尾王當作打贏並扣兩分鐘
//  mixed  每小時頭十分鐘手動，其餘五十分鐘自動
// FIX_STALL=1 會在記憶體補上「章節未突破就不要自動去尾王門口」，用來估計修好掛機死循環之後的成長（不改遊戲檔案）
// 不使用正式決鬥、赤月深入等已證實的捷徑，另有腳本單獨測量。
const {load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const [,,J=0,mode='auto',H=1,seedArg=1]=process.argv,job=+J,hours=+H,jobs=['戰士','法師','道士']
const fix=src=>{const a='(!awaitsKing(n,d,h,q)||canSweep(this.kit,bossNeed(n,d,h)))',b='pending.find(gate=>canSweepGate(this.kit,gate))',c='waitingKings(this.s).some(gate=>canSweepGate(this.kit,gate))'
 for(const x of [a,b,c])if(src.split(x).length!==2)throw Error('修復實驗找不到源碼片段')
 return src.replace(a,'(!awaitsKing(n,d,h,q)||(d||!s.journey||s.journey.chapter>Math.floor(n/6))&&canSweep(this.kit,bossNeed(n,d,h)))').replace(b,'pending.find(gate=>(gate.d||!s.journey||s.journey.chapter>gate.region)&&canSweepGate(this.kit,gate))').replace(c,'waitingKings(this.s).some(gate=>(gate.d||!this.s.journey||this.s.journey.chapter>gate.region)&&canSweepGate(this.kit,gate))')}
let clock=Date.UTC(2026,11,28,0,0);const E=load({seed:900+job*7+ +seedArg*101,now:()=>clock,patch:process.env.FIX_STALL?fix:null})
const s={...E.saveBase(),chosen:true,job},g=new E.Adventure(s);E.startJourney(s)
const {dist}=E,marks=[1/60,1/6,.5,1,2,3,4,6,8,10,16,24].filter(h=>h<=hours+1e-9),first={},rows=[]
let w,deaths=0,kings=0,kingTry=0;const grade=[0,0,0,0,0,0]
const reset=()=>w={t:s.seconds,k:s.k,gold:0,jade:0,spent:s.autoGrow?.spent||0,g4:0,g5:0,drops:0,deaths:0,bored:0};reset()
const mark=k=>first[k]??=+(s.seconds/60).toFixed(1)
const collect=g.collect.bind(g);g.collect=o=>{if(!o.claimed){w.gold+=o.gold;w.jade+=o.jade;if(o.g){w.drops++;grade[o.g.grade]++;if(o.g.grade===4){w.g4++;if(s.jobKills>1)mark('首件神裝（不計首殺贈送）')}if(o.g.grade===5){w.g5++;mark('首件至尊')}}}collect(o)}
g.emit=(k,z)=>{
 if(k==='revive'){w.deaths++;deaths++}
 if(k==='message'&&String(z).startsWith('神器開光'))mark('首件神器')
 if(k==='transform')mark('外觀第'+(z.after+1)+'階')
 if(s.equipped.every(o=>o?.grade>=4))mark('六件神裝以上');if(s.equipped.every(o=>o?.grade>=5))mark('六件至尊')
}
function king(){ // 尾王：以正式結算入口計算獎勵，當作 120 秒打贏
 const battle={result:{won:true,time:90,clean:false,swift:false},mode:'gate',region:g.region,rank:g.gateRank,seal:0,hearts:2,elapsed:120,g:{s}}
 const r=E.settleCrown(g,battle);if(r)kings++;return !!r
}
let hold=null,held=null
function play(t){
 if(g.auto)g.cancel()
 if(g.stun||g.wait)return
 if(g.kingReady){king();return}
 if(g.q.done){g.next();g.auto=0;return}
 const h=g.hero,boss=g.legend&&!g.legend.dead?g.legend:null
 // 目標一經選定就走到為止（避免在兩個等距目標之間來回），有當值首領就先去打
 if(!hold||hold.dead||hold.remove||(hold.life==null?!g.nodes.includes(hold):!g.mobs.includes(hold))||g.q.sub&&!hold.quest||boss&&hold!==boss||held!==g.q)hold=boss||g.objective(),held=g.q
 const goal=hold,near=g.nearest(g.mobs,h,m=>!m.dead&&(!m.boss||m===goal||m.legend!=null)&&dist(m,h)<g.job.range+1.1&&g.land.clear(h,m))
 if(near){if(!g.target||g.target.dead||dist(g.target,h)>g.job.range+1.2)g.target=near;if(g.goTo)g.cancelNav();manual(g,t)}
 else{g.press=false;if(goal&&(t%10===0||!g.way.length))g.tap(goal,goal.life?goal:null)}
}
const start=Date.now();let i=0,t=0
// SAVES=1,2,4.5：到達指定小時就把這個自然成長的虛構角色存入 data/natural/，供首領測試使用
const saves=(process.env.SAVES||'').split(',').filter(Boolean).map(Number)
while(i<marks.length){
 const hand=mode==='manual'||mode==='mixed'&&s.seconds%3600<600
 if(hand)play(t);else{if(!g.auto&&!g.stun){g.press=false;g.auto=1}}
 g.update(.05);clock+=50;t++
 if(saves.length&&s.seconds>=saves[0]*3600){const h=saves.shift();save(`natural/${job}-${h}h.json`,JSON.stringify(s)+'\n')}
 if(s.journey.chapter>0)mark('突破第'+s.journey.chapter+'章')
 if(s.level>=g.levelCap){mark('撞到第'+(s.journey.chapter+1)+'章等級上限');w.bored++}
 if(s.seconds>=marks[i]*3600){
  const min=(s.seconds-w.t)/60,e=s.equipped.filter(Boolean)
  rows.push({時間:marks[i]<1?Math.round(marks[i]*60)+' 分鐘':marks[i]+' 小時',等級:s.level,章節:s.journey.chapter+1,地圖:(s.hard?'噩夢':s.raid?'副本':'野外')+(s.n+1),攻擊倍率:+g.atk.toFixed(2),戰力:g.rating,外觀階:g.form+1,
   身上品階:e.map(x=>x.grade).join(''),'擊殺/分':+((s.k-w.k)/min).toFixed(1),'神裝/時':Math.round(w.g4/min*60),'至尊/時':+(w.g5/min*60).toFixed(1),神器:Object.keys(s.journey.artifacts||{}).length,金幣:s.gold,儲備經驗:s.xp,'撞上限時間':Math.round(100*w.bored/20/(s.seconds-w.t))+'%',氣絕:w.deaths})
  reset();i++
 }
}
console.log('#',jobs[job],mode,hours+' 小時','用時',((Date.now()-start)/1000).toFixed(0)+' 秒','全部掉落（精良→至尊）',grade.join('/'),'尾王',kings,'氣絕',deaths)
console.log('首次（分鐘）',JSON.stringify(first))
for(const r of rows)console.log(Object.values(r).join(' | '))
save(`08-growth-${job}-${mode}-${hours}h${process.env.FIX_STALL?'-fixed':''}.json`,{職業:jobs[job],mode,hours,seed:+seedArg,全部掉落:grade,首次分鐘:first,rows})
