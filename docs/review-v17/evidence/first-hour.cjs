// Distribution over seeds: time to milestones in the first 90 minutes, auto only.
const job=Number(process.argv[2]),N=Number(process.argv[3])
const q=(a,p)=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(p*a.length))]:null}
const out={god:[],form4:[],form8:[],firstGod:[],firstSup:[],lv60:[],sup1h:[],god1h:[],drops1h:[],wear1h:[],wearLast30:[],minHp:[],deaths:[]}
for(let i=0;i<N;i++){
 const E=require('./engine.cjs')(9001+i*37+job*1000,['lands','clans','field'])
 const s=E.saveBase(),g=new E.Adventure(s);g.changeJob(job);s.chosen=true;g.auto=1
 const f={};let grade=[0,0,0,0,0,0],minHp=1,deaths=0,wear=0,late=0
 const c=g.collect.bind(g);g.collect=o=>{if(!o.claimed&&o.g){grade[o.g.grade]++;if(o.g.grade>=4)f.firstGod??=s.seconds;if(o.g.grade===5)f.firstSup??=s.seconds}c(o)}
 g.emit=(k,z)=>{if(k==='hurt')minHp=Math.min(minHp,g.hp/g.max);if(k==='revive')deaths++
  if(k==='loot'&&z.wear&&s.seconds<=3600){wear++;if(s.seconds>1800)late++}}
 let g1
 while(s.seconds<5400&&f.form8===undefined){
  g.update(.1)
  if(f.god===undefined&&s.equipped.every(o=>o&&o.grade>=4))f.god=s.seconds
  if(g.form>=4)f.form4??=s.seconds
  if(g.form>=8)f.form8??=s.seconds
  if(s.level>=60)f.lv60??=s.seconds
  if(!g1&&s.seconds>=3600)g1=grade.slice()
 }
 for(const k of ['god','form4','form8','firstGod','firstSup','lv60'])out[k].push(f[k]==null?null:f[k]/60)
 if(g1){out.sup1h.push(g1[5]);out.god1h.push(g1[4]+g1[5]);out.drops1h.push(g1.reduce((a,b)=>a+b))}
 out.wear1h.push(wear);out.wearLast30.push(late);out.minHp.push(minHp);out.deaths.push(deaths)
}
console.log('job',job,'n',N,Object.entries(out).map(([k,a])=>k+': p10 '+(+q(a,.1)?.toFixed(2))+' / p50 '+(+q(a,.5)?.toFixed(2))+' / p90 '+(+q(a,.9)?.toFixed(2))).join('\n   '))
