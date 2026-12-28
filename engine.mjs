// @ts-check
/** @typedef {{kind:'move',x:number,y:number}|{kind:'skill',slot:number,at?:{x:number,y:number}}|{kind:'stop'}} Command */
/** @typedef {{joy:{x:number,y:number},manualSkill:(n:number,at?:{x:number,y:number})=>void,cancel:()=>void}} Driver */
export class LocalTransport {
 /** @param {Driver} driver */
 constructor(driver){this.driver=driver}
 /** @param {Command} command */
 send(command){
  const g=this.driver
  switch(command.kind){
   case 'skill': if(Number.isInteger(command.slot)&&command.slot>=0&&command.slot<5)g.manualSkill(command.slot,command.at);break
   case 'move': {
    const n=Math.max(1,Math.hypot(command.x,command.y))
    if(Number.isFinite(n))g.joy={x:command.x/n,y:command.y/n}
    break
   }
   case 'stop': g.cancel();break
  }
 }
}
/** @param {number} fraction @param {number[]} thresholds */
export const phase=(fraction,thresholds)=>thresholds.reduce((stage,t)=>stage+Number(fraction<=t),0)
