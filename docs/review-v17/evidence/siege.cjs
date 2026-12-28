// Fully automatic siege at the hardest difficulty: win rate, duration and loot power.
const job=Number(process.argv[2]),N=Number(process.argv[3])
const kits={'Lv.1 空手':{lv:1,power:0,forge:0,soul:0,n:0,raid:false,hard:false},'12 小時裝 · 噩夢圖開戰':{lv:600,power:964,forge:88,soul:19000,rank:86,n:35,raid:true,hard:true}}
for(const [name,k] of Object.entries(kits))for(const diff of [0,2]){
 let win=0,time=0,pow=[],deaths=0,downs=0
 for(let i=0;i<N;i++){
  const E=require('./engine.cjs')(31+i*97+job*7)
  const s={...E.saveBase(),chosen:true,job,level:k.lv}
  if(k.power)s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:3,grade:5,rank:k.rank,power:k.power,mod:4}))
  s.forge=Array(6).fill(k.forge);s.growth={[job]:{soul:Array(6).fill(k.soul),highest:8,look:-1}}
  s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0}
  for(let n=0;n<36;n++)for(const p of 'fd')s.quests[p+n]={...E.newQuest(),wins:1,done:true,step:p==='f'?6:8,count:1}
  s.n=k.n;s.raid=k.raid;s.hard=k.hard
  const g=new E.Adventure(s);g.social.join(0);g.social.fill()
  let sum=null;g.emit=(e,z)=>{if(e==='siegeResult')sum=z;if(e==='revive')deaths++}
  g.social.siege(diff,false);g.auto=1
  for(let t=0;t<260&&!sum;t+=.1)g.update(.1)
  if(sum){if(sum.won)win++;time+=sum.time;pow.push(...sum.prizes.map(p=>p.power))}
 }
 pow.sort((a,b)=>a-b)
 console.log('job',job,name,'難度',diff,'自動勝率',win+'/'+N,'平均',(time/N).toFixed(0)+'s','倒地/場',(deaths/N).toFixed(1),'至尊戰力',pow.length?pow[0]+'–'+pow[pow.length>>1]+'–'+pow.at(-1):'-')
}
// theoretical ceilings by source
const cap=(rank,mult,add)=>Math.round((rank*8+add)*mult)
if(job===0)console.log('理論上限: 噩夢36階 至尊',cap(86+3+1,1.33,29),' 攻城霸業',Math.ceil(cap(90,1.33,29)*1.51),' 擂台六連',cap(86+6+2,1.54,30),' 開紅首領',cap(61,1.65,32))
