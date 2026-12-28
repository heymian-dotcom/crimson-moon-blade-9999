'use strict'
importScripts('lands.js?v=18.1','clans.js?v=18.1','field.js?v=18.1')
self.onmessage=event=>{
 const {state,seconds,mode}=event.data
 const game=new Adventure(state)
 game.auto=mode
 const dt=BattleClock.step,count=Math.round(seconds/dt)
 for(let i=1;i<=count;i++){
 game.update(dt)
 if(i===count)game.improve()
 if(i===count||i%8000===0){
 state.pendingDrops=game.pickups.map(o=>({...o}))
 state.pos={seed:game.land.seed,x:game.hero.x,y:game.hero.y}
 self.postMessage({state,percent:Math.floor(100*i/count),done:i===count})
 }
 }
}
