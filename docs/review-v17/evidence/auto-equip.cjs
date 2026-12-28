// Auto-wear only compares item power. How much attack / HP does that cost versus the best mix the player already owns?
const job=Number(process.argv[2])
const E=require('./engine.cjs')(500+job,['lands','clans','field'])
const s=E.saveBase(),g=new E.Adventure(s);g.changeJob(job);s.chosen=true;g.auto=1
const marks=[1,2,4,6,8,10];let i=0
const rows=[]
while(i<marks.length){
 g.update(.1)
 if(s.seconds<marks[i]*3600)continue
 const worn=s.equipped.slice(),base={atk:g.atk,hp:g.max,set:g.setBonus,power:g.power}
 const pool=[0,1,2,3,4,5].map(slot=>Object.values(s.library).filter(o=>o.slot===slot))
 let best={score:0}
 const pick=Array(6)
 const go=k=>{
  if(k===6){s.equipped=pick.slice();g.compute();const score=g.atk*Math.sqrt(g.max);if(score>best.score)best={score,atk:g.atk,hp:g.max,set:g.setBonus,power:g.power};return}
  // keep the three strongest per slot plus each set's piece
  for(const o of pool[k]){pick[k]=o;go(k+1)}
 }
 go(0)
 s.equipped=worn;g.rerate()
 rows.push({job,h:marks[i],'自動 攻擊':+base.atk.toFixed(2),'自動 氣血':base.hp,'自動 最高同套':base.set,'最佳配搭 攻擊':+best.atk.toFixed(2),'最佳 氣血':best.hp,'最佳 同套':best.set,'攻擊損失':((best.atk/base.atk-1)*100).toFixed(1)+'%','氣血損失':((best.hp/base.hp-1)*100).toFixed(1)+'%'})
 i++
}
console.table(rows)
