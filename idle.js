'use strict'
importScripts('lands.js?v=13','clans.js?v=13','field.js?v=13')
self.onmessage=event=>{
 const {state,seconds,mode}=event.data
 const game=new Adventure(state)
 game.auto=mode
 let count=seconds*10
 for(let i=1;i<=count;i++){
 game.update(.1)
 if(i===count)game.improve()
 if(i===count||i%4000===0){
 state.pendingDrops=game.pickups.map(o=>({...o}))
 state.pos={seed:game.land.seed,x:game.hero.x,y:game.hero.y}
 self.postMessage({state,percent:Math.floor(100*i/count),done:i===count})
 }
 }
}
