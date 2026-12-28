// Proposed PK scaling: opponents are priced by the map tier, not by the player's own attack. Repository untouched.
const fs=require('fs'),R=require('path').join(__dirname,'../../../')
const [,,modeArg,dmgArg]=process.argv
const files=['lands','clans','field','challenge','world-kings','guild-rally','field-kings','king-skills','outlands','archive','street']
let src=files.map(n=>fs.readFileSync(R+n+'.js','utf8')).join('\n')
const rep=(a,b)=>{if(!src.includes(a))throw Error('miss '+a.slice(0,50));src=src.replace(a,b)}
const K=Number(dmgArg||1),KT=Number(process.argv[4]||1),CD=Number(process.argv[5]||5.8),P=Number(process.argv[6]||1)
if(modeArg==='new'){
 rep("v.max=v.life=Math.round(g.atk*(side>0?148000:role==='首領'?329000:148000+12500*(v.id%6)))",
  "const A=1+.17*g.tier;v.max=v.life=Math.round(A*(side>0?148000:role==='首領'?329000:148000+12500*(v.id%6)))")
 rep("if(target===g.hero){g.harm(g.max*(v.job===2?.046:.069)*mult,v);return}",
  "if(target===g.hero){g.harm(13750*(1+.17*g.tier)*"+K+"*(v.job===2?.046:.069)*mult,v);return}")
 rep("const d=Math.round(g.atk*mult*(v.side>0?8900*this.F.bonus:14000))","const d=Math.round((1+.17*g.tier)*mult*(v.side>0?8900*this.F.bonus:14000))")
}
if(modeArg==='new'){
 rep("&&(captain||v.street.role==='仇'||v.job===1)&&!this.enemies","&&!this.enemies");rep('this.deal(v,foe,captain?2.9:2.05)','this.deal(v,foe,(captain?2.9:2.05)*'+KT+')');rep('v.cast=captain?3.8:5.8','v.cast=captain?'+(CD*.7)+':'+CD);
}
// optional: no automatic healing during open PK, a few potions instead, e.g. potion:2:0.25
const [PO,PN,PV]=(process.argv[9]||'').split(':'),POTION=PO==='potion'
if(POTION){
 rep("else if(this.hp<this.max*.42&&this.healCd<=0){","else if(this.hp<this.max*.42&&this.healCd<=0&&!this.social.street?.battle){")
 rep("if(!this.rest&&!this.social.duel?.round)this.hp","if(!this.rest&&!this.social.duel?.round&&!this.social.street?.battle)this.hp")
}
const run=(rho,skilled,seed)=>{
 const math=Object.create(Math);let sd=seed>>>0;math.random=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296)
 const E=new Function('Math',src+'\nreturn {Adventure,saveBase,newQuest,dist,pathDistance}')(math)
 const s={...E.saveBase(),chosen:true,job:0,level:60};for(let n=0;n<36;n++)s.quests['f'+n]={...E.newQuest(),wins:1,done:true,step:6,count:1}
 s.n=16;s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0};s.wear=false
 s.equipped=Array.from({length:6},(_,slot)=>({job:0,slot,set:slot%3,grade:4,rank:40,power:400,mod:slot}))
 const g=new E.Adventure(s),A=1+.17*g.tier
 // scale the hero to the requested ratio of the map's expected attack and health
 const c=g.compute.bind(g);g.compute=()=>{c();g.atk=A*rho;g.max=Math.round(13750*A*rho)};g.compute();g.hp=g.max
 g.social.join(0);const r=g.social.street,v=g.social.list.find(v=>r.hostile(v)&&v.id%6===1)
 Object.assign(v,g.land.closest({x:g.hero.x+3,y:g.hero.y}));r.arm();r.engage(v)
 let end=null;g.emit=(k,z)=>{if(k==='streetEnd')end=z.reason}
 const t0=g.clock;let potions=POTION?Number(PN||3):0,sip=0
 while(!end&&g.clock-t0<80){
  const f=r.focus();if(f&&g.chasing!==f)g.tap(f,f)
  const tell=r.enemies.map(e=>e.street.tell).find(t=>t&&t.lanes.some(l=>E.pathDistance(g.hero,l.a,l.b)<=l.r+.2))
  if(skilled&&tell&&tell.left<.26){if(!g.cds[1])g.manualSkill(1);else if(!g.cds[4])g.manualSkill(4)}
  if(skilled&&g.hp<g.max*.45&&!r.battle?.called)r.rally()
  if(f&&E.dist(f,g.hero)<2.25)for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100)&&(!skilled||i!==3||g.counterUntil>g.clock||f.street?.role==='首領'))g.manualSkill(i)
  if(!skilled&&g.hp<g.max*.5&&!g.cds[1])g.manualSkill(1)
  if(potions&&!g.stun&&g.hp<g.max*.45&&g.clock>sip){potions--;sip=g.clock+4;g.hp=Math.min(g.max,g.hp+g.max*Number(PV||.3))}
  g.update(1/30)
 }
 return {end:end||'逾時',t:g.clock-t0,hp:g.hp/g.max}
}
const N=Number(process.argv[7]||14),rhos=(process.argv[8]||'.6,.8,1,1.4,2').split(',').map(Number),rows=[]
for(const skilled of [false,true])for(const rho of rhos){
 let win=0,t=0,hp=0;for(let i=0;i<N;i++){const x=run(modeArg==='new'?rho**P:rho,skilled,100+i*31);if(x.end==='清場'){win++;hp+=x.hp}t+=x.t}
 rows.push({打法:skilled?'識格擋閃避':'亂撳',戰力比:rho,勝率:Math.round(100*win/N)+'%',平均秒:Math.round(t/N),贏時剩血:win?Math.round(100*hp/win)+'%':'-'})
}
console.log('普攻系數',K,'殺招系數',KT,'殺招間隔',CD,'裝備影響指數',P);console.table(rows)
