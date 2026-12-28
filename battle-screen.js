'use strict'
// Loaded after the stage in both game modes. Keep the game's pointer events
// (including concurrent fingers) independent of Safari's page gestures.
const BattleScreen=(()=>{
 const stage=document.querySelector('main')
 const listen={capture:true,passive:false}
 const direct='canvas#game,#joystick,.skill'
 const editable='input,textarea,select,[contenteditable],#privateCode'
 function stop(e){if(e.cancelable)e.preventDefault()}
 for(const name of ['gesturestart','gesturechange','gestureend','dblclick']){
  stage.addEventListener(name,e=>{
   if(!e.target.closest(editable))stop(e)
  },listen)
 }
 // The stick, world and skills are already driven by pointerdown/up. Block
 // native double-tap recognition here, never debounce or replay a skill.
 // Menu buttons, form controls and the rest of the HUD still need clicks.
 stage.addEventListener('touchend',e=>{
  if(e.target.closest(direct))stop(e)
 },listen)
 // Suppress the second tap at touchstart as well. WebKit may decide to
 // smart-zoom before the matching touchend. Pointer events still fire.
 let lastTouch=-Infinity
 stage.addEventListener('touchstart',e=>{
  if(!e.target.closest(direct))return
  if(e.touches.length>1||e.timeStamp-lastTouch<400)stop(e)
  lastTouch=e.timeStamp
 },listen)
 stage.addEventListener('touchmove',e=>{
  if(e.touches.length>1&&!e.target.closest(editable))stop(e)
 },listen)

 // iOS can ignore maximum-scale or restore a tab at a previous zoom.
 // Fit the complete logical stage inside the visible viewport without
 // resizing its canvas, reloading the page or changing the camera.
 const view=window.visualViewport
 function sync(){
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h||!view.width||!view.height)return
  let transform=''
  if(view.scale>1.001){
   const k=Math.min(1/view.scale,view.width/w,view.height/h)
   const x=(view.pageLeft??view.offsetLeft??0)+(view.width-w*k)/2
   const y=(view.pageTop??view.offsetTop??0)+(view.height-h*k)/2
   transform='translate('+x+'px,'+y+'px) scale('+k+')'
  }
  if(stage.style.transform!==transform)stage.style.transform=transform
 }
 if(view&&(navigator.maxTouchPoints>0||'ontouchstart' in window||matchMedia('(pointer:coarse)').matches)){
  let pending=false
  function schedule(){
   if(pending)return
   pending=true
   requestAnimationFrame(()=>{pending=false;sync()})
  }
  for(const name of ['resize','scroll','scrollend'])view.addEventListener(name,schedule,{passive:true})
  for(const name of ['resize','pageshow','orientationchange'])window.addEventListener(name,schedule)
  document.addEventListener('visibilitychange',schedule)
  // Some Safari versions miss resize at the end of the zoom animation.
  // No reload and no reset of a finger still holding the stick.
  let timer
  function settle(){
   schedule()
   clearTimeout(timer);timer=setTimeout(schedule,360)
  }
  window.addEventListener('gestureend',settle)
  window.addEventListener('touchend',settle,{passive:true})
  window.addEventListener('focus',schedule)
  sync()
 }
 // Convert both pointers and HUD bounds through the same stage rectangle.
 function point(e){
  const b=stage.getBoundingClientRect()
  return {x:(e.clientX-b.left)*stage.clientWidth/b.width,y:(e.clientY-b.top)*stage.clientHeight/b.height}
 }
 function rect(el){
  const b=stage.getBoundingClientRect(),r=el.getBoundingClientRect()
  const sx=stage.clientWidth/b.width,sy=stage.clientHeight/b.height
  return {left:(r.left-b.left)*sx,top:(r.top-b.top)*sy,right:(r.right-b.left)*sx,bottom:(r.bottom-b.top)*sy,
   width:r.width*sx,height:r.height*sy}
 }
 return {point,rect}
})()
