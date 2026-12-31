'use strict'
// Only the backing store changes. Gameplay, the camera and input all use CSS
// coordinates. Keep the override in this tab, outside the hero and its backups.
const BattleDisplay={
 fast:false,
 mobile:navigator.maxTouchPoints>0||/AppleWebKit/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent),
 label(){return '畫面 · '+(this.fast?'極速':'自動')}
}
class FrameBudget{
 constructor(crowd=false){
  this.level=BattleDisplay.fast?2:BattleDisplay.mobile||crowd?1:0
  this.frames=this.time=this.slowSamples=0
 }
 scale(w,h,maxPixels){
  const cap=[maxPixels,1000000,480000][this.level]
  return Math.min(devicePixelRatio||1,[2,1,.8][this.level],Math.sqrt(cap/(w*h)))
 }
 // Downshift only, to avoid reallocating textures back and forth in a fight.
 // A single late frame (loading or resuming a tab) cannot trigger a switch.
 sample(dt){
  if(this.level===2||dt<=0)return false
  this.frames++
  this.time+=Math.min(.12,dt)
  if(this.time<.55)return false
  const slow=this.frames/this.time<(this.level?20:36)
  this.frames=this.time=0
  this.slowSamples=slow?this.slowSamples+1:0
  if(this.slowSamples<(this.level?2:1))return false
  this.slowSamples=0
  this.level++
  return true
 }
}
