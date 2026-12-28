// Auto-only progression from a brand-new hero. No manual input at all.
const E=require('./engine.cjs')(Number(process.argv[4]||777)+Number(process.argv[2]),['lands','clans','field'])
const job=Number(process.argv[2]),hours=Number(process.argv[3])
const {Adventure,saveBase,Regalia,waitingKings,spentPoints}=E
const s=saveBase(),g=new Adventure(s);g.changeJob(job);s.chosen=true;g.auto=1
const marks=[1/6,.5,1,2,3,4,6,8,10,12,16,20,30,50,75,100].filter(h=>h<=hours+1e-9)
let w,first={}
const reset=()=>w={t:s.seconds,k:0,one:0,norm:0,eN:0,eT:0,bN:0,bT:0,minHp:1,taken:0,grade:[0,0,0,0,0,0],drops:0,gold:0,jade:0,deaths:0,wear:0}
reset()
let clears=0,totalGrade=[0,0,0,0,0,0],deaths=0,goldAll=0,jadeAll=0,dmgMax=0
const hit=g.hit.bind(g)
g.hit=(m,d,...a)=>{
 const alive=!m.dead,full=m.life>=m.max
 if(alive&&m._t===undefined||full){m._t=g.clock;m._n=0}
 if(alive){m._n=(m._n||0)+1;if(Number.isFinite(d))dmgMax=Math.max(dmgMax,d)}
 const r=hit(m,d,...a)
 return r
}
const kill=g.kill.bind(g)
g.kill=m=>{
 w.k++
 const t=g.clock-(m._t??g.clock)
 if(m.boss){w.bN++;w.bT+=t}else if(m.elite){w.eN++;w.eT+=t}else{w.norm++;if(m._n<=1)w.one++}
 kill(m)
}
const collect=g.collect.bind(g)
g.collect=o=>{
 if(!o.claimed){w.gold+=o.gold;w.jade+=o.jade;goldAll+=o.gold;jadeAll+=o.jade
  if(o.g){w.drops++;w.grade[o.g.grade]++;totalGrade[o.g.grade]++}}
 collect(o)
}
g.emit=(k,z)=>{
 if(k==='hurt'){w.taken+=z/g.max;w.minHp=Math.min(w.minHp,g.hp/g.max)}
 if(k==='revive'){w.deaths++;deaths++}
 if(k==='clear'){clears++;goldAll+=5000+100*g.tier}
 if(k==='loot'&&z.wear)w.wear++
 const all4=s.equipped.every(o=>o&&o.grade>=4),all5=s.equipped.every(o=>o&&o.grade>=5)
 if(all4)first.god??=s.seconds
 if(all5)first.supreme??=s.seconds
 first['form'+g.form]??=s.seconds
}
const rows=[]
let i=0
const start=Date.now()
while(i<marks.length){
 g.update(.1)
 if(s.seconds>=marks[i]*3600){
  const min=(s.seconds-w.t)/60
  rows.push({h:+marks[i].toFixed(2),lv:s.level,stage:(s.hard?'噩':s.raid?'副':'野')+s.n+'.'+g.q.step,tier:g.tier,clears,power:g.kit.base,resolve:g.resolve,form:Regalia[g.form].name,turns:g.growth.turns,atk:+g.atk.toFixed(2),hp:g.max,
   kpm:+(w.k/min).toFixed(1),one:Math.round(100*w.one/Math.max(1,w.norm))+'%',elite:+(w.eT/Math.max(1,w.eN)).toFixed(1),boss:+(w.bT/Math.max(1,w.bN)).toFixed(1),minHp:Math.round(100*w.minHp)+'%',deaths:w.deaths,
   dropsPerH:Math.round(w.drops/min*60),god:Math.round((w.grade[4]+w.grade[5])/min*60),sup:Math.round(w.grade[5]/min*60),goldPerH:Math.round(w.gold/min*60),jadePerH:Math.round(w.jade/min*60),forge:s.forge.reduce((a,b)=>a+b,0),study:spentPoints(s.studies[job]),gold:s.gold,jade:s.jade,wear:w.wear})
  reset();i++
 }
}
const minutes=Object.fromEntries(Object.entries(first).map(([k,v])=>[k,+(v/60).toFixed(1)]))
console.log('職業',job,'死亡',deaths,'通關',clears,'擊殺',s.k,'裝備',s.drops,'品階（精良→至尊）',totalGrade.join('/'),'\n首次達成（分鐘）',JSON.stringify(minutes),'\n待打尾王',waitingKings(s).map(o=>o.n+'/'+o.rank).join(',')||'無','存檔',JSON.stringify(s).length,'字節')
console.table(rows.map(r=>({時數:r.h,等級:r.lv,地圖:r.stage,通關:r.clears,裝力:r.power,神裝值:r.resolve,外觀:r.form,攻擊:r.atk,'擊殺/分':r.kpm,一刀率:r.one,最低氣血:r.minHp,死亡:r.deaths,'裝備/時':r.dropsPerH,'神裝以上/時':r.god,'至尊/時':r.sup,'金幣/時':r.goldPerH,換裝次數:r.wear})))
