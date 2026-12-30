// 三職業各錄野外、爭王、縮短特寫。只供覆核，敵人預先破防及扣血。
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require('playwright')
const {serve,character}=require('../browser/web.cjs')
const folder=process.env.MOON_OUT||path.resolve('moon-qa')
const rows=[]
async function record(){
 fs.mkdirSync(folder,{recursive:true})
 const app=await serve()
 let b
 try{
  b=await chromium.launch()
  for(const job of [0,1,2]){
   const writer=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-',
    '-an','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p','-c:v','libx264','-threads','1','-crf','18','-preset','fast',
    '-movflags','+faststart',path.join(folder,'finish-'+job+'.mp4')],{stdio:['pipe','ignore','inherit']})
   const closed=once(writer,'close')
   try{
    for(const mode of ['field','hunt','short']){
     const state=character({job,level:60,n:0,power:430,rank:48,grade:4},s=>{
      s.hasSeenForms=true;s.seenFinish=false;s.noCinema=mode==='short';s.muted=true
     })
     const p=await b.newPage({viewport:{width:393,height:659},isMobile:true,hasTouch:true,deviceScaleFactor:1})
     const errors=[]
     p.on('pageerror',e=>errors.push(e.message))
     await p.addInitScript(s=>{
      localStorage.setItem('crimson-six-v2',JSON.stringify(s))
      const raf=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f)
     },state)
     await p.goto(app.url)
     await p.waitForFunction(()=>typeof ready!=='undefined'&&ready)
     await p.evaluate(async mode=>{
      if(menu)close()
      G.cancel()
      if(mode==='hunt'&&!FieldHunt.start(G,true))throw Error('hunt not ready')
      const m=G.contest?.boss||G.spawn({...G.hero},1)
      G.mobs=[m];m.x=G.hero.x+1;m.y=G.hero.y;m.life=m.max*.1;m.broken=G.clock+1
      G.target=m;G.invul=0;G.hp=G.max/2;G.rage=100;G.land.clear=()=>true
      await preload()
      await Promise.all(['stride','sprint','swing',...(G.contest?['b'+m.id,...huntAssets(m)]:[])].map(loadAsset))
      const pass=G.emit
      G.emit=(k,z)=>{
       if(k==='finishMove')window.evidence={mode,job:z.job,fx:z.seconds,slow:G.slowUntil-G.clock,hp:G.hp/G.max,rage:G.rage,invul:G.invul}
       pass(k,z)
      }
      P.draw(0);last=performance.now()
     },mode)
     for(let i=0;i<42;i++){
      const jpeg=await p.evaluate(i=>{
       if(i===5)G.manualSkill(3)
       if(i>=5)step(last+1000/30)
       return $('game').toDataURL('image/jpeg',.93).split(',')[1]
      },i)
      if(!writer.stdin.write(Buffer.from(jpeg,'base64')))await once(writer.stdin,'drain')
     }
     const ev=await p.evaluate(()=>window.evidence)
     assert.deepEqual(errors,[])
     assert.equal(ev?.job,job)
     assert.equal(ev.mode,mode)
     assert.equal(ev.fx,mode==='short'?.18:.6)
     assert.equal(ev.slow,.25)
     assert.ok(Math.abs(ev.hp-.62)<1e-6&&ev.invul>=.6)
     rows.push(ev);console.log(JSON.stringify(ev))
     await p.close()
    }
   }finally{writer.stdin.end()}
   assert.equal((await closed)[0],0)
  }
  fs.writeFileSync(path.join(folder,'finish.json'),JSON.stringify(rows,null,1)+'\n')
 }finally{if(b)await b.close();app.close()}
}
record().catch(err=>{console.error(err);process.exitCode=1})
