'use strict'
// Set a four-digit score to test collisions with the commander's warning.
const {pathToFileURL}=require('node:url'),path=require('node:path')
const pw=require('playwright'),wk=process.env.WEBKIT==='1'
;(async()=>{
 const b=await (wk?pw.webkit:pw.chromium).launch()
 const errors=[]
 try{
  const p=await b.newPage({viewport:{width:393,height:659},hasTouch:true,isMobile:true,deviceScaleFactor:1,offline:true})
  p.on('pageerror',e=>errors.push(String(e).slice(0,140)))
  p.setDefaultTimeout(15000)
  await p.goto(pathToFileURL(path.resolve(process.argv[2])).href)
  await p.waitForFunction(()=>typeof tideGame!=='undefined'&&tideGame.phase==='ready')
  for(const size of [[320,568],[360,640],[375,667],[393,659],[430,739],[448,800],[430,915],[375,530],[568,320],[667,375],[852,393],[932,430],[1280,720],[1024,768],[600,600],[800,1200],[320,495],[375,447],[390,435]]){
   const [width,height]=size
   await p.setViewportSize({width,height});await p.waitForFunction(([w,h])=>tideGame.painter.width===w&&tideGame.painter.height===h,size)
   const result=await p.evaluate(()=>{
    const a=tideGame
    a.restart(0)
    const btn=[...document.querySelectorAll('[data-fire],.tdPad,.tide button')]
    const box=e=>{const {x,y,width,height,right,bottom}=e.getBoundingClientRect();return {label:e.dataset.td||e.dataset.fire||e.className,x,y,w:width,h:height,right,bottom}}
    const all=[...new Set(btn)].map(box).filter(o=>o.w>0),hint=box(a.ui.Hint),issues=[]
    const overlap=(p,q)=>Math.min(p.right,q.right)-Math.max(p.x,q.x)>1&&Math.min(p.bottom,q.bottom)-Math.max(p.y,q.y)>1
    for(let i=0;i<all.length;i++){
     const p=all[i]
     if(Math.min(p.w,p.h)<43.98||p.x<0||p.y<0||p.right>innerWidth+.1||p.bottom>innerHeight+.1)issues.push(['bounds',p.label,Math.min(p.w,p.h)])
     if(p.label==='tdPad'&&p.x<32)issues.push(['left',p.x])
     for(let j=i+1;j<all.length;j++)if(overlap(p,all[j]))issues.push(['buttons',p.label,all[j].label])
     if(overlap(p,hint))issues.push(['hint',p.label])
    }
    a.ui.Hint.hidden=true
    a.g.kills=a.g.combo=2499;a.g.threat={source:a.g.enemies.at(-1),x:0,y:0,duration:1.2,left:1,radius:1.4};a.hud()
    const danger=box(a.ui.Danger),chain=box(a.ui.chain),score=box(a.ui.Score)
    if(overlap(danger,chain))issues.push(['danger chain'])
    if(overlap(danger,score))issues.push(['danger score'])
    a.pause()
    const r=a.query('.tdReport')
    if(r.scrollHeight>r.clientHeight+1)issues.push(['scroll',r.scrollHeight-r.clientHeight])
    return {issues,btn:all.length,minSize:Math.floor(Math.min(...all.map(x=>Math.min(x.w,x.h))))}
   })
   console.log(JSON.stringify({w:width,h:height,...result}))
   if(result.issues.length||result.btn!==9)process.exitCode=1
  }
 }finally{if(errors.length){console.error(errors);process.exitCode=1}await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
