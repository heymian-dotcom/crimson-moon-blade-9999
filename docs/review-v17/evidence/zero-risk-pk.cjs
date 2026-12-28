// Can a freshly switched, unarmed class farm PK with nothing at risk?
const E=require('./engine.cjs')(2024)
const s={...E.saveBase(),chosen:true,job:0,level:411}
s.equipped=Array.from({length:6},(_,slot)=>({job:0,slot,set:3,grade:5,rank:80,power:900,mod:4}))
s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0}
for(let n=0;n<36;n++)s.quests['f'+n]={...E.newQuest(),wins:1,done:true,step:6,count:1}
s.n=35;const g=new E.Adventure(s);g.changeJob(2);g.social.join(1)
console.log('轉職後穿戴',s.equipped.filter(Boolean).length,'件，攻擊倍率',g.atk.toFixed(2),'，圖階',g.tier)
s.wear=false
const r=g.social.street,v=g.social.list.find(v=>r.hostile(v)&&v.id%4===3);r.arm();r.engage(v)
const base=7160*g.atk;console.log('對手血量',v.max,'= 靈符',(v.max/base).toFixed(1),'下')
g.hit(v,v.max*2,true);const it=g.pickups.at(-1).g
console.log('掉落',it.grade===5?'至尊':'神裝','階',it.rank,'戰力',it.power)
g.invul=g.guard=0;const w=g.social.list.find(v=>r.hostile(v)&&!v.dead&&v!==r.battle.target);r.red=true
if(!r.battle)r.engage(w);const lost=g.social.loseTo(w);console.log('輸咗會跌',lost?'裝備 '+lost.power:'冇嘢可以跌（零風險）')
console.log('贖金 500 金 =',(500/478713*3600).toFixed(1),'秒掛機收入（8 小時階段每小時 478,713 金）')
