'use strict'
// A second local input replay can render just the game's sound effects on
// the captured frame clock. No media player, music, game commands or edits
// to the simulation. Compare log.json and events.json with the video run
// before muxing. Output is mono f32le at 48 kHz, one sample per 1/48000 s.
const assert=require('node:assert/strict'),fs=require('node:fs')
const sampleRate=48000
async function install(page,rate,url){
 assert(['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname))
 await page.route('**/battle.mp3*',r=>r.abort())
 await page.addInitScript(({rate,hz,seconds})=>{
  // HTML audio is separate from the Web Audio graph and is never captured.
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(...args){
   if(this.id==='music')return Promise.resolve()
   return play.apply(this,args)
  }
  window.AudioContext=class {
   constructor(){
    const target=new OfflineAudioContext(1,Math.ceil(seconds*hz),hz)
    window.renderEffects=async frames=>{
     const audio=await target.startRendering()
     const n=Math.round(frames*hz/rate)
     const samples=audio.getChannelData(0).subarray(0,n)
     let peak=0,square=0
     for(const v of samples){peak=Math.max(peak,Math.abs(v));square+=v*v}
     window.effectsBytes=new Uint8Array(samples.buffer,0,samples.byteLength)
     return {frames,hz,samples:samples.length,peak,rms:Math.sqrt(square/n)}
    }
    // Sources, envelopes, filters and output all remain real Web Audio
    // nodes. The render cursor is placed at the current simulation frame.
    return new Proxy(target,{get(t,key){
     if(key==='currentTime')return Math.max(0,performance.now()/1000-1/rate)
     if(key==='state')return 'running'
     const value=Reflect.get(t,key,t)
     return typeof value==='function'?value.bind(t):value
    }})
   }
  }
 },{rate,hz:sampleRate,seconds:process.env.CROWN_ALL==='1'?420:111})
}
async function write(page,frames,dest,rate){
 const stats=await page.evaluate(n=>{
  if(!window.renderEffects||!hitReel)throw Error('Missing effect sources')
  return window.renderEffects(n)
 },frames)
 assert.equal(stats.samples,Math.round(frames*sampleRate/rate))
 assert.ok(stats.peak>0&&stats.rms>0)
 const fd=fs.openSync(dest,'w'),length=stats.samples*4,step=512*1024
 try{
  for(let i=0;i<length;i+=step){
   const part=await page.evaluate(([i,n])=>{
    const s=window.effectsBytes.subarray(i,i+n)
    let raw=''
    for(let k=0;k<s.length;k+=16384)raw+=String.fromCharCode(...s.subarray(k,k+16384))
    return btoa(raw)
   },[i,step])
   fs.writeFileSync(fd,Buffer.from(part,'base64'))
  }
 }finally{fs.closeSync(fd)}
 assert.equal(fs.statSync(dest).size,length)
 fs.writeFileSync(dest+'.json',JSON.stringify(stats)+'\n')
}
module.exports={install,write}
