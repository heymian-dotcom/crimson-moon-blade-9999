'use strict'
importScripts('lands.js?v=24.3.0','clans.js?v=24.3.0','relics.js?v=24.3.0','realm.js?v=24.3.0','field.js?v=24.3.0','street.js?v=24.3.0','roads.js?v=24.3.0')
self.onmessage=event=>{
 const {state,seconds,mode}=event.data
 if(state.roads?.red||state.roads?.city?.front||state.roads?.state?.outland||state.roads?.stars||state.roads?.war||state.roads?.cuffs||state.roads?.rising){self.postMessage({state,elapsed:0,percent:100,done:true});return}
 const game=new Adventure(state)
 game.auto=mode
 let count=seconds*20
 if(game.pauseIfFull()||!count){self.postMessage({state:game.checkpoint(),elapsed:0,percent:100,done:true});return}
 for(let i=1;i<=count;i++){
 game.update(.05)
 if(!game.auto&&game.vaultFull)count=i
 if(i===count)game.improve()
 if(i===count||i%4000===0){
 game.checkpoint()
 self.postMessage({state,elapsed:i/20,percent:Math.floor(100*i/count),done:i===count})
 }
 }
}
