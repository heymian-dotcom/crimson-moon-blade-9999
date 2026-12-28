// BUG-04: ten minutes of open PK. How much loot carries an art, how big do the bag and the save get,
// and does a locked piece survive? Usage: node pk-bag.cjs [minutes]. Runs on V17 and on later sources.
const mins=Number(process.argv[2]||10),E=require('./engine.cjs')(4321)
const s={...E.saveBase(),chosen:true,job:0,level:411,n:34}
s.equipped=Array.from({length:6},(_,slot)=>({job:0,slot,set:slot<4?5:4,grade:slot%2?5:4,rank:56,power:640,mod:slot}))
s.forge=Array(6).fill(70);s.growth={0:{soul:Array(6).fill(9600),highest:8,look:-1}};s.practice=Array(5).fill(1300)
s.studies={0:Array(5).fill(82)};s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0}
for(let n=0;n<36;n++)for(const p of 'fdh')s.quests[p+n]={...E.newQuest(),wins:1,done:true,step:p==='f'?6:8,count:1}
const mine={job:0,set:2,slot:3,grade:3,rank:20,mod:1,power:301,sigil:2,lock:true};s.bag=[mine]
const g=new E.Adventure(s),{collect}=E.Adventure.prototype,start=Buffer.byteLength(JSON.stringify(s));let got=0,art=0
g.collect=function(p){if(!p.claimed&&p.g){got++;if(p.g.sigil!=null)art++}return collect.call(this,p)}
g.social.join(0);g.social.fill();const r=g.social.street,t=g.clock
while(g.clock-t<mins*60){
 if(!r.red)r.arm()
 if(!r.battle){const v=g.nearest(g.social.list,g.hero,v=>r.hostile(v));if(v&&E.dist(v,g.hero)<12)r.engage(v);else if(v)g.tap(v)}
 else{
  r.rally();const f=r.focus();if(f&&g.chasing!==f)g.tap(f,f)
  if(f&&E.dist(f,g.hero)<2.2){for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100))g.manualSkill(i);if(g.hp<g.max*.6)g.manualSkill(1)}
 }
 g.update(.05)
}
console.log('開紅',mins,'分鐘｜拾取',got,'件，帶戰技',art,'件｜背包',s.bag.length,'件｜存檔',start,'→',Buffer.byteLength(JSON.stringify(s)),'bytes｜上鎖的一件',s.bag.some(v=>E.sameEquipment(v,mine))?'仍在':'被擠走')
