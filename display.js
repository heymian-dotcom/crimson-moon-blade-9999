'use strict'
// Only the backing store changes. Gameplay, the camera and input all use CSS
// coordinates. Keep the override in this tab, outside the hero and its backups.
const BattleDisplay={
 fast:false,
 mobile:navigator.maxTouchPoints>0||/AppleWebKit/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent),
 label(){return '畫面 · '+(this.fast?'極速':'自動')}
}
class FrameBudget{
 constructor(crowd=false,preferNative=false){
  // Scaling every sprite on a software canvas can cost more than the
  // smaller framebuffer saves. Keep 1:1 blits through moderate dips.
  this.preferNative=preferNative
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
  const fps=this.frames/this.time,native=this.level===1&&this.preferNative
  const slow=fps<(native?21:this.level?27:36)
  this.frames=this.time=0
  // The one-way fallback should outlast a single expensive wave. A
  // sustained rate below 16 fps earns the downshift in half the time.
  const weight=native&&fps<16?2:1
  this.slowSamples=slow?this.slowSamples+weight:0
  if(this.slowSamples<(native?6:this.level?2:1))return false
  this.slowSamples=0
  this.level++
  return true
 }
}

// The phone always opens at 1x. Only peaceful travel can earn a single
// higher-resolution pass, and only after a sustained fast sample. Leave
// room for combat. A large delay cannot cause a down/up allocation loop.
class TravelBudget extends FrameBudget{
 constructor(){
  super(false)
  this.detail=1;this.open=true;this.restart()
 }
 restart(){this.testFrames=this.late=this.span=0}
 scale(w,h,limit){
  if(this.detail===1)return super.scale(w,h,limit)
  return Math.max(super.scale(w,h,limit),Math.min(devicePixelRatio,this.detail,Math.sqrt(800000/(w*h))))
 }
 sample(dt){
  if(!this.open||this.level!==1||dt<=0||devicePixelRatio<1.25)return super.sample(dt)
  if(this.detail===1&&super.sample(dt)){this.open=false;return true}
  this.testFrames++;this.span+=Math.min(.12,dt)
  if(dt>.025)this.late++
  if(this.span<(this.detail===1?3:.9))return false
  const rate=this.testFrames/this.span,slow=this.late/this.testFrames
  this.restart()
  if(this.detail===1){
   if(rate<56||slow>.035)return false
   this.detail=1.5
  }else{
   if(rate>=50&&slow<.16)return false
   this.open=false;this.detail=1
  }
  this.frames=this.time=this.slowSamples=0
  return true
 }
}

// Optional live measurements for the player's own device. A menu, loss of
// focus or a suspended tab ends the sample. No timers or network reporting.
const FrameMeter={
 active:false,last:null,
 reset(){this.last=null;this.span=0;this.gaps=[]},
 label(){return '實時幀率 · '+(this.active?'開':'關')},
 toggle(output){
  this.active=!this.active;this.reset()
  output.hidden=!this.active
  output.textContent=this.active?'FPS …':''
 },
 mark(now,output){
  if(this.last===null){this.last=now;return}
  const dt=now-this.last;this.last=now
  if(dt<=0)return
  this.span+=dt;this.gaps.push(dt)
  if(this.span<1000)return
  const n=this.gaps.length
  this.gaps.sort((a,b)=>a-b)
  const p95=Math.round(this.gaps[Math.ceil(n*.95)-1])
  output.textContent=Math.round(1000*n/this.span)+' FPS · P95 '+p95+' ms'
  this.span=0;this.gaps.length=0
 }
}
