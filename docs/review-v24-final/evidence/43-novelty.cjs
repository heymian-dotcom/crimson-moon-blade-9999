'use strict'
// 新鮮感時間線（加速模擬，不是真人感受）。用同一個成長模擬，逐十分鐘記錄「第一次遇到的東西」及「有沒有危險」。
// 用法：node 43-novelty.cjs <職業> <auto|manual|mixed> <小時> [種子]
// 新事物＝第一次走近的怪物名稱、第一次打贏的首領名稱、第一次進入的地圖、外觀升階、第一次取得的神器、第一次穿上的品階、章節突破。
// 危險＝氣血曾經低於五成、一次扣血多過一成的次數、氣絕。
const {load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const [,,J=0,mode='manual',H=4,seedArg=1]=process.argv,job=+J,hours=+H,jobs=['戰士','法師','道士']
const fix=src=>{const a='(!awaitsKing(n,d,h,q)||canSweep(this.kit,bossNeed(n,d,h)))',b='pending.find(gate=>canSweepGate(this.kit,gate))',c='waitingKings(this.s).some(gate=>canSweepGate(this.kit,gate))'
 for(const x of [a,b,c])if(src.split(x).length!==2)throw Error('修復實驗找不到源碼片段')
 return src.replace(a,'(!awaitsKing(n,d,h,q)||(d||!s.journey||s.journey.chapter>Math.floor(n/6))&&canSweep(this.kit,bossNeed(n,d,h)))').replace(b,'pending.find(gate=>(gate.d||!s.journey||s.journey.chapter>gate.region)&&canSweepGate(this.kit,gate))').replace(c,'waitingKings(this.s).some(gate=>(gate.d||!this.s.journey||this.s.journey.chapter>gate.region)&&canSweepGate(this.kit,gate))')}
let clock=Date.UTC(2026,11,28,0,0);const E=load({seed:900+job*7+ +seedArg*101,now:()=>clock,patch:process.env.FIX_STALL?fix:null})
const s={...E.saveBase(),chosen:true,job},g=new E.Adventure(s);E.startJourney(s);const {dist}=E
const seen=new Set,kinds=['地圖','怪物','首領','外觀','神器','品階','突破'],blank=()=>({low:1,hits:0,deaths:0,g5:0,power:0,...Object.fromEntries(kinds.map(k=>[k,0]))}),rows=[];let w=blank(),peak=0,last=g.hp
const fresh=(k,v)=>{const id=k+':'+v;if(!seen.has(id)){seen.add(id);w[k]++}}
const collect=g.collect.bind(g);g.collect=o=>{if(!o.claimed&&o.g?.grade===5)w.g5++;collect(o)}
g.emit=(k,z)=>{
 if(k==='revive')w.deaths++
 if(k==='message'&&String(z).startsWith('神器開光'))fresh('神器',z)
 if(k==='transform')fresh('外觀',z.after)
 for(const o of s.equipped)if(o)fresh('品階',o.grade)
}
function king(){const r=E.settleCrown(g,{result:{won:true,time:90,clean:false,swift:false},mode:'gate',region:g.region,rank:g.gateRank,seal:0,hearts:2,elapsed:120,g:{s}});if(r)fresh('首領','六王'+g.region)}
let hold=null,held=null
function play(t){
 if(g.auto)g.cancel()
 if(g.stun||g.wait)return
 if(g.kingReady){king();return}
 if(g.q.done){g.next();g.auto=0;return}
 const h=g.hero,boss=g.legend&&!g.legend.dead?g.legend:null
 if(!hold||hold.dead||hold.remove||(hold.life==null?!g.nodes.includes(hold):!g.mobs.includes(hold))||g.q.sub&&!hold.quest||boss&&hold!==boss||held!==g.q)hold=boss||g.objective(),held=g.q
 const goal=hold,near=g.nearest(g.mobs,h,m=>!m.dead&&(!m.boss||m===goal||m.legend!=null)&&dist(m,h)<g.job.range+1.1&&g.land.clear(h,m))
 if(near){if(!g.target||g.target.dead||dist(g.target,h)>g.job.range+1.2)g.target=near;if(g.goTo)g.cancelNav();manual(g,t)}
 else{g.press=false;if(goal&&(t%10===0||!g.way.length))g.tap(goal,goal.life?goal:null)}
}
const alive=new Map;let t=0
while(s.seconds<hours*3600){
 const hand=mode==='manual'||mode==='mixed'&&s.seconds%3600<600
 if(hand)play(t);else if(!g.auto&&!g.stun){g.press=false;g.auto=1}
 g.update(.05);clock+=50;t++
 const frac=g.hp/g.max;w.low=Math.min(w.low,Math.max(0,frac));if(last/g.max-frac>.1)w.hits++;last=g.hp
 if(t%10===0){
  fresh('地圖',(s.hard?'噩夢':s.raid?'副本':'野外')+s.n)
  for(const m of g.mobs){
   if(m.dead)continue
   if(!m.boss&&!m.rare&&!m.wild&&dist(m,g.hero)<8)fresh('怪物',m.name.replace('精英・',''))
   if(m.boss||m.rare||m.wild||m.legend!=null)alive.set(m,m.name)
  }
  for(const [m,name] of alive)if(m.dead||m.life<=0){fresh('首領',name);alive.delete(m)}else if(!g.mobs.includes(m))alive.delete(m)
  if(s.journey.chapter>0)fresh('突破',s.journey.chapter)
  if(g.rating>peak*1.1){if(peak)w.power++;peak=g.rating}
 }
 if(s.seconds>=(rows.length+1)*600){rows.push({分鐘:(rows.length+1)*10,新事物:kinds.reduce((a,k)=>a+w[k],0),...Object.fromEntries(kinds.map(k=>[k,w[k]])),'變強一成':w.power,至尊:w.g5,最低氣血:Math.round(w.low*100)+'%',重擊:w.hits,氣絕:w.deaths});w=blank()}
}
// 第一段「連續三十分鐘，每十分鐘新事物不多過一件，而且氣血沒有低過五成」
const dull=r=>r&&r.新事物<=1&&parseInt(r.最低氣血)>=50,dry=r=>r&&r.新事物-r.地圖<=0
const start=rows.findIndex((r,i)=>dull(r)&&dull(rows[i+1])&&dull(rows[i+2])),only=rows.findIndex((r,i)=>dry(r)&&dry(rows[i+1])&&dry(rows[i+2]))
const out={職業:jobs[job],mode,hours,修好死循環:!!process.env.FIX_STALL,'首段沉悶（分鐘）':start<0?null:start*10,'首段只剩換地圖（分鐘）':only<0?null:only*10,rows}
console.log('#',out.職業,mode,'沉悶由',out['首段沉悶（分鐘）'],'只剩換地圖由',out['首段只剩換地圖（分鐘）'])
console.log(Object.keys(rows[0]).join(' | '));for(const r of rows)console.log(Object.values(r).join(' | '))
save(`43-novelty-${job}-${mode}-${hours}h${process.env.FIX_STALL?'-fixed':''}.json`,out)
