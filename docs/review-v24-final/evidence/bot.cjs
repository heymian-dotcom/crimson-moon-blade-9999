'use strict'
// 模擬一個會操作的手機玩家：長按普攻、技能好了就用、怒氣滿放怒技、見到腳下有圈就位移或護體。
// 全部經由遊戲自己的手動入口（press、manualSkill），不直接改傷害或冷卻。
function manual(g,t,{dodge=true,skills=true,dash=0}={}){
 if(g.stun||g.wait)return
 g.auto=0;g.press=true;g.manualUntil=g.clock+4.5
 if(!skills)return
 const h=g.hero,near=g.mobs.some(m=>!m.dead&&Math.hypot(m.x-h.x,m.y-h.y)<g.job.range)
 if(near&&!g.cds[2]&&!(g.beast&&g.s.job===2&&g.beast.fury>0))g.manualSkill(2)
 if(near&&g.rage>=100&&!g.cds[3])g.manualSkill(3)
 if(near&&g.divine?.active&&!g.divine.left)g.divine.cast()
 if(!dodge)return
 const z=g.zones.find(z=>z.left<.22&&Math.hypot(z.x-h.x,z.y-h.y)<z.radius+.4)
 if(z||g.legendDanger){
  if(!g.cds[1])g.manualSkill(1)
  else if(!g.cds[4])g.manualSkill(4)
 }
 if(dash&&t%dash===0&&!g.cds[4])g.manualSkill(4)
}
module.exports={manual}
