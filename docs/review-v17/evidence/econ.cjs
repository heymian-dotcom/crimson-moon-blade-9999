// Proposed V18/V19 economy, applied as text patches to an in-memory copy of the engine (repository untouched).
const fs=require('fs'),R=require('path').join(__dirname,'../../../')
const hours=Number(process.argv[2]),job=Number(process.argv[3]||0),manual=process.argv[4]==='manual'
let src=['lands','clans','field'].map(n=>fs.readFileSync(R+n+'.js','utf8')).join('\n')
const rep=(a,b)=>{if(!src.includes(a))throw Error('patch miss '+a);src=src.replace(a,b)}
// 1. level curve: same as today early on, then a steep polynomial aimed at the existing effective cap of 180
rep('const cost=l=>80+l*16','const cost=l=>Math.round(80+l*16+.009*l**3.5)')
// 2. drops: fewer, clearer; idle can never roll a Supreme
rep("if(rarity||chance<.50||s.jobKills===1){","const idle=!!this.auto;if(rarity||chance<(idle?.09:.14)||s.jobKills===1){")
rep("let roll=rnd(),grade=roll<.02?5:roll<.17?4:roll<.35?3:roll<.60?2:roll<.85?1:0","let roll=rnd(),grade=idle?(roll<.003?4:roll<.06?3:roll<.29?2:roll<.64?1:0):(roll<.004?5:roll<.034?4:roll<.14?3:roll<.38?2:roll<.70?1:0)")
rep("if(rarity===2||s.jobKills===1)grade=Math.max(4,grade)","if(s.jobKills===1)grade=4;else if(rarity===2)grade=Math.max(rnd()<(idle?.03:.30)?4:3,grade)")
rep("else if(rarity===1)grade=Math.max(3,grade)","else if(rarity===1)grade=Math.max(rnd()<(idle?.008:.10)?4:2,grade)")
rep("if(++s.pity>=8)grade=Math.max(4,grade)","if(++s.pity>=(idle?150:60))grade=Math.max(4,grade)")
// 3. souls are kept, but salvage of commons gives less; gold and jade that used to ride on the removed drops stay
rep("soul[g.slot]+=g.grade+1","soul[g.slot]+=[1,1,2,4,9,20][g.grade]")
// 4. forms re-spaced (players keep whatever they already unlocked)
const need=[0,1200,4000,8000,12000,20000,30000,45000,65000]
;[240,540,1060,1820,3000,5000,8200,12900].forEach((n,i)=>rep("need:"+n+",","need:"+need[i+1]+","))
const math=Object.create(Math);let sd=(777+job)>>>0;math.random=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296)
const E=new Function('Math',src+'\nreturn {Adventure,saveBase,Regalia,spentPoints,waitingKings}')(math)
const s=E.saveBase(),g=new E.Adventure(s);g.changeJob(job);s.chosen=true;g.auto=1
const marks=[1/6,.5,1,2,4,6,8,10,15,20,30,50,75,100].filter(h=>h<=hours+1e-9)
let w,clears=0,deaths=0,first={};const reset=()=>w={t:s.seconds,k:0,g:[0,0,0,0,0,0],gold:0,jade:0,wear:0,min:1}
reset();const c=g.collect.bind(g);g.collect=o=>{if(!o.claimed){w.gold+=o.gold;w.jade+=o.jade;if(o.g)w.g[o.g.grade]++}c(o)}
g.emit=(k,z)=>{if(k==='clear')clears++;if(k==='revive')deaths++;if(k==='loot'&&z.wear)w.wear++;if(k==='hurt')w.min=Math.min(w.min,g.hp/g.max);if(s.equipped.every(o=>o&&o.grade>=4))first['全神裝']??=s.seconds;first[E.Regalia[g.form].name]??=s.seconds}
const k0=g.kill.bind(g);g.kill=m=>{w.k++;k0(m)}
const rows=[];let i=0
while(i<marks.length){g.update(.1);if(s.seconds>=marks[i]*3600){const h=(s.seconds-w.t)/3600;rows.push({時數:+marks[i].toFixed(2),等級:s.level,地圖:(s.hard?'噩':s.raid?'副':'野')+s.n,通關:clears,裝力:g.kit.base,神裝值:g.resolve,外觀:E.Regalia[g.form].name,攻擊:+g.atk.toFixed(1),'擊殺/分':+(w.k/h/60).toFixed(0),'裝備/時':Math.round(w.g.reduce((a,b)=>a+b)/h),'傳說/時':+(w.g[3]/h).toFixed(1),'神裝/時':+(w.g[4]/h).toFixed(1),'至尊/時':+(w.g[5]/h).toFixed(1),'換裝/時':+(w.wear/h).toFixed(1),'金幣/時':Math.round(w.gold/h),'靈玉/時':Math.round(w.jade/h),鍛造:s.forge.reduce((a,b)=>a+b),最低血:Math.round(w.min*100)+'%'});reset();i++}}
console.log('職業',job,'死亡',deaths,'首次(分鐘)',JSON.stringify(Object.fromEntries(Object.entries(first).map(([k,v])=>[k,Math.round(v/60)]))))
console.table(rows)
