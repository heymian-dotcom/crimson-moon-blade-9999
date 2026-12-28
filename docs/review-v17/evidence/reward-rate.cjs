// Reward per minute: idle farming versus the manual activities, for a mid-game (8 h) hero on a nightmare map.
// Kill time for manual fights uses a simple scripted player that attacks on cooldown with rage skills.
const E=require('./engine.cjs')(4321)
const {Adventure,saveBase}=E
function hero(field){
 const s={...saveBase(),chosen:true,job:0,level:411}
 s.equipped=Array.from({length:6},(_,slot)=>({job:0,slot,set:slot<4?5:4,grade:slot%2?5:4,rank:56,power:640,mod:slot}))
 s.forge=Array(6).fill(70);s.growth={0:{soul:Array(6).fill(9600),highest:8,look:-1}};s.practice=Array(5).fill(1300)
 s.studies={0:Array(5).fill(82)};s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0}
 for(let n=0;n<36;n++)for(const p of 'fdh')s.quests[p+n]={...E.newQuest(),wins:1,done:true,step:p==='f'?6:8,count:1}
 s.n=field?34:20;s.raid=!field;s.hard=!field
 return new Adventure(s)
}
const val=(g,t0,s0)=>{const m=(g.clock-t0)/60,s=g.s;return {分鐘:+m.toFixed(1),'神裝以上/分':+((s0.god)/m).toFixed(1),'至尊/分':+(s0.sup/m).toFixed(1),'金幣/分':Math.round((s.gold-s0.gold)/m),'靈玉/分':Math.round((s.jade-s0.jade)/m)}}
const track=g=>{const o={god:0,sup:0,gold:g.s.gold,jade:g.s.jade};const c=g.collect.bind(g);g.collect=p=>{if(!p.claimed&&p.g){if(p.g.grade>=4)o.god++;if(p.g.grade===5)o.sup++}c(p)};return o}
const rows=[]
{const g=hero(false),o=track(g),t=g.clock;g.auto=2;for(let i=0;i<9000;i++)g.update(.1);rows.push({活動:'掛機刷怪（噩夢圖）',...val(g,t,o)})}
{ // open PK chain: engage, rally, clear, repeat
 const g=hero(true);g.social.join(0);g.social.fill();const o=track(g),t=g.clock;let fights=0,loss=0;const r=g.social.street
 g.emit=(k,z)=>{if(k==='streetEnd'){fights++;if(z.reason==='戰敗')loss++}}
 while(g.clock-t<600){if(!r.red)r.arm();if(!r.battle){const v=g.nearest(g.social.list,g.hero,v=>r.hostile(v));if(v&&E.dist(v,g.hero)<12)r.engage(v);else if(v)g.tap(v)}
  else{r.rally();const f=r.focus();if(f&&g.chasing!==f)g.tap(f,f);if(f&&E.dist(f,g.hero)<2.2){for(const i of [3,2,0])if(!g.cds[i]&&(i!==3||g.rage>=100))g.manualSkill(i);if(g.hp<g.max*.6)g.manualSkill(1)}}
  g.update(.05)}
 rows.push({活動:'野外開紅（'+fights+' 場，輸 '+loss+'）',...val(g,t,o)})}
{ // siege chain, full auto, hardest
 const g=hero(false);g.social.join(0);g.social.fill();const o=track(g);let t=0,n=0,done=false;g.emit=k=>{if(k==='siegeResult')done=true}
 const c0=g.clock;while(n<4){done=false;g.stun=g.wait=0;if(!g.social.siege(2,false)){g.update(.1);continue}while(!done)g.update(.1);n++}
 rows.push({活動:'攻城霸業（全自動 4 場）',...val(g,c0,o)})}
console.table(rows)
