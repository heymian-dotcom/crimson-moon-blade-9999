'use strict'
// Generate an offline, single-file training match from the same arena as the
// main game. No progress, accounts, networking, cloud code or music are included.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const file=(...parts)=>path.join(root,...parts)
const read=f=>fs.readFileSync(file(f),'utf8')
const target=process.argv[2]
if(!target||!target.endsWith('.html'))throw Error('Usage: node tools/pack-tide.cjs <output.html>')
const build=read('play.js').match(/const appBuild='([\d.]+)'/)[1]
const paint=read('paint.js')
const poses=paint.match(/const allyPoses=\{[\s\S]*?\n\}/)[0]+'\n'+paint.match(/const ArmorRects=\[.*\]/)[0]
const arena=read('tide-arena.js')
const assets=new Function(arena+'\nreturn TideArena.files()')()
const images={}
for(const name of assets){
 const bytes=fs.readFileSync(file((name==='t3'?'a/':'')+name+'.webp'))
 images[name]='data:image/webp;base64,'+bytes.toString('base64')
}
// Short, non-musical impacts synthesised locally on the first user gesture.
function impacts(){
 let ctx,noise,bus
 function unlock(){
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    bus=ctx.createGain();bus.gain.value=.83;bus.connect(ctx.destination)
    noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.9),ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{}
 }
 function hit(time,type,a,b,vol,len){
  const gain=ctx.createGain(),wind=type==='air'
  const src=wind?ctx.createBufferSource():ctx.createOscillator()
  let fx=src
  if(wind){
   src.buffer=noise
   fx=ctx.createBiquadFilter();fx.type='bandpass';fx.Q.value=1
   src.connect(fx)
  }else src.type=type
  fx.frequency.setValueAtTime(a,time)
  fx.frequency.exponentialRampToValueAtTime(b,time+len)
  gain.gain.setValueAtTime(.0001,time)
  gain.gain.linearRampToValueAtTime(vol,time+Math.min(.013,len*.12))
  gain.gain.exponentialRampToValueAtTime(.0001,time+len)
  fx.connect(gain);gain.connect(bus)
  src.start(time);src.stop(time+len+.01)
 }
 function sound(key){
  if(!bus||document.hidden)return
  const t=ctx.currentTime
  if(key==='hit'||key==='spin'||key==='rush'){
   const j=key==='hit'?1:1.45
   hit(t,'air',4000+Math.random()*1200,420,.32,.187*j)
   hit(t+.04,'triangle',184,49,.16*j,.164*j)
   if(j>1)hit(t+.054,'air',950,4400,.24,.2)
  }else if(key==='guard'||key==='counter'){
   hit(t,'air',6800,3700,.22,.108)
   hit(t,'sine',1820,940,.08,.3)
   hit(t+.018,'sine',2549,1718,.042,.24)
   if(key==='counter')hit(t+.051,'sine',149,35,.48,.48)
  }else if(key==='warn'){
   hit(t,'air',174,420,.49,.59)
   hit(t,'triangle',88,34,.23,.42)
  }else{
   const hard=key==='burst'||key==='rise'
   hit(t,'sine',hard?168:114,30,.4,.53)
   hit(t,'air',hard?5040:2020,250,.55,.54)
   if(hard){
    hit(t+.076,'air',1432,53,.59,.74)
    hit(t+.11,'triangle',258,45,.2,.47)
   }
  }
 }
 return {unlock,sound,mute:off=>{if(bus)bus.gain.value=off?0:.83}}
}
function start(images){
 const cache=new Map()
 function image(name){
  if(!cache.has(name)){
   cache.set(name,new Promise((resolve,reject)=>{
    const img=new Image()
    img.onload=()=>resolve(img)
    img.onerror=()=>{cache.delete(name);reject(new Error(name))}
    img.src=images[name]
   }))
  }
  return cache.get(name)
 }
 const arena=new TideArena(document.getElementById('play'),{
  job:0,level:790,pick:true,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,image,...impacts()
 })
 let last=performance.now()
 function draw(t){
  arena.frame(Math.min(.12,Math.max(0,(t-last)/1000)))
  last=t
  requestAnimationFrame(draw)
 }
 requestAnimationFrame(draw)
 return arena
}
const css=read('tide.css').split('.tideInvite{')[0]
if(/url\(/.test(css))throw Error('The trial must be self-contained')
const js=[poses,read('display.js'),read('tide.js'),read('tide-paint.js'),arena,impacts,start,
 'const tideGame=start('+JSON.stringify(images)+')'].join('\n;\n')
new Function(js)
const html=['<!doctype html><html lang="zh-HK"><head><meta charset="utf-8">',
 '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
 '<meta name="theme-color" content="#12070b">',
 '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'none\'; form-action \'none\'; img-src data:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'">',
 '<title>赤月斬魂 · 百人圍城 · V'+build+'</title>',
 '<style>html,body,main{position:absolute;inset:0;margin:0;overflow:hidden;background:#12070b;-webkit-text-size-adjust:100%;text-size-adjust:100%}',css,'</style></head>',
 '<body><main id="play"><noscript>請用支援 JavaScript 嘅瀏覽器打開試玩檔。</noscript></main>',
 '<script>',js.replace(/<\/script/gi,'<\\/script'),'</script></body></html>'].join('\n')
fs.writeFileSync(target,html)
console.log('V'+build,assets.length,'images',Buffer.byteLength(html),'bytes',target)
