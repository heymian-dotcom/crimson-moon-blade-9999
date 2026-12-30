'use strict'
importScripts('lands.js?v=24.2.1','clans.js?v=24.2.1','relics.js?v=24.2.1','realm.js?v=24.2.1','field.js?v=24.2.1','street.js?v=24.2.1','roads.js?v=24.2.1')
self.onmessage=event=>{
 const {state,seconds,mode}=event.data
 if(state.roads?.red||state.roads?.city?.front||state.roads?.state?.outland||state.roads?.stars||state.roads?.war||state.roads?.cuffs||state.roads?.rising){self.postMessage({state,elapsed:0,percent:100,done:true});return}
 const game=new Adventure(state)
 game.auto=mode
 let count=seconds*20
 for(let i=1;i<=count;i++){
 game.update(.05)
 if(i===count)game.improve()
 if(i===count||i%4000===0){
 state.pendingDrops=game.pickups.map(o=>({...o}))
 state.pos={seed:game.land.seed,x:game.hero.x,y:game.hero.y}
 self.postMessage({state,elapsed:i/20,percent:Math.floor(100*i/count),done:i===count})
 }
 }
}
