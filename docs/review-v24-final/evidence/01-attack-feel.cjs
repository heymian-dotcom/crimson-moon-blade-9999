'use strict'
// 手動與自動的普攻速度、擊殺效率，比較 V18.0、正式分支 V18.1 及 V24。
// 舊版每格直接 update(1/fps)；V24 及 V18.1 用 frameStep(1/fps)，與 play.js 的呼叫一致。
const {load,hero,save,avg}=require('./lib.cjs')
const versions=[['V18.0','e830d08'],['V18.1 正式分支','1f9cb84'],['V24',null]]
const rows=[]
for(const [name,commit] of versions)for(const job of [0,1,2])for(const mode of ['長按手動','自動掛機']){
 const out={}
 for(const fps of [30,60,120]){
  const E=load({commit:commit||undefined,seed:77}),g=hero(E,{job,journey:name==='V24'})
  // 單一打不死的木樁，只量度普攻間隔
  g.mobs=[];const m=g.spawn({x:g.hero.x+1,y:g.hero.y},1);m.life=m.max=1e12;m.alert=9
  g.monster=()=>{};g.s.autoSkills=[true,false,false,false,false];g.s.autoArt=false
  let hits=0;const times=[];g.emit=(k)=>{if(['cut','fireball','charm'].includes(k)&&g.clock-(times.at(-1)??-1)>.1){hits++;times.push(g.clock)}}
  if(mode==='長按手動'){g.press=true;g.target=m}else g.auto=2
  const step=dt=>g.frameStep?g.frameStep(dt):g.update(dt)
  for(let i=0;i<fps*60;i++){m.life=1e12;m.x=g.hero.x+1;m.y=g.hero.y;step(1/fps)}
  out[fps]=hits
 }
 rows.push({版本:name,職業:['戰士','法師','道士'][job],操作:mode,'30fps 次/分':out[30],'60fps 次/分':out[60],'120fps 次/分':out[120]})
}
console.table(rows);save('01-attack-feel.json',rows)
