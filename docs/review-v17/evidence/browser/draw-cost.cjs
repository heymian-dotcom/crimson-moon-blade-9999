// Device-independent draw load: canvas operations and overdraw per frame, plus an ablation of the suspected hot spots.
const {open}=require('./lib.cjs')
const scene=process.argv[2],variants=process.argv[3].split(',')
const rich={v:2,n:0,raid:false,hard:false,level:200,xp:0,gold:5000,jade:50,k:9000,boss:9,seconds:9000,job:0,chosen:true,hasSeenForms:true,equipped:Array.from({length:6},(_,slot)=>({job:0,slot,set:5,grade:5,rank:80,power:900,mod:slot%6})),forge:[60,60,60,60,60,60],pet:8,skin:-1,muted:true,library:{},quests:{},drops:900,first:false,mode:0,cast:0,stats:{},pity:0,legacy:0,seen:{},wear:true,bag:[],returnTo:0,rank:0,practice:[1300,1300,1300,1300,1300],autoSkills:[true,true,true,true,true],growth:{0:{soul:Array(6).fill(12000),highest:8,look:-1}}}
;(async()=>{
 for(const v of variants){
  const t=await open({size:'i15',save:rich,dsf:v==='dpr1.5'?1.5:v==='dpr1'?1:2}),{page}=t
  await page.evaluate(()=>{let s=77;Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);G.invul=1e9})
  if(scene==='war')await page.evaluate(()=>{G.social.join(0);G.social.fill();G.social.siege(2,false)})
  if(scene==='lord'){await page.evaluate(()=>{G.social.join(0);G.social.fill();enterField(0)});await page.waitForFunction(()=>!!G.contest&&!menu,null,{timeout:9000})}
  if(scene==='field')await page.evaluate(()=>toggleAuto(1))
  await page.waitForTimeout(400)
  const r=await page.evaluate(async([v,secs])=>{
   const C2=CanvasRenderingContext2D.prototype,n={},area={drawImage:0,fillRect:0};let frames=0
   const inc=(k,d=1)=>n[k]=(n[k]||0)+d
   for(const k of ['drawImage','fill','stroke','fillRect','fillText','strokeText','createRadialGradient','createLinearGradient','save','clip','measureText']){
    const o=C2[k];C2[k]=function(...a){inc(k);if(this.shadowBlur>0&&['fill','stroke','fillText','strokeText','drawImage','fillRect'].includes(k))inc('有shadowBlur')
     if(this.globalCompositeOperation==='lighter'&&['fill','stroke','drawImage','fillRect'].includes(k))inc('lighter疊加')
     if(k==='drawImage'||k==='fillRect'){const m=this.getTransform(),d=Math.abs(m.a*m.d-m.b*m.c);const [w,h]=k==='fillRect'?[a[2],a[3]]:a.length>=9?[a[7],a[8]]:a.length>=5?[a[3],a[4]]:[a[0].width,a[0].height];area[k]+=Math.abs(w*h)*d}
     return o.apply(this,a)}}
   if(v==='noblur'){const d=Object.getOwnPropertyDescriptor(C2,'shadowBlur');Object.defineProperty(C2,'shadowBlur',{get(){return 0},set(){}})}
   if(v==='nolight')P.light=()=>{}
   if(v==='noshadow')P.shadow=()=>{}
   if(v==='noseal')P.seal=()=>{}
   let last=0,fr=[],run=true,c=0
   const tick=t=>{if(last)fr.push(t-last);last=t;frames++;run&&requestAnimationFrame(tick)};requestAnimationFrame(tick)
   const iv=setInterval(()=>{G.rage=100;G.cds.fill(0);G.invul=9;G.hp=G.max;if(!G.auto||G.contest)G.manualSkill(c%4===0?3:c%4===1?2:0);c++},260)
   await new Promise(r=>setTimeout(r,secs*1000));run=false;clearInterval(iv)
   const px=$('game').width*$('game').height
   fr.sort((a,b)=>a-b)
   return {frames,fps:+(1000*fr.length/fr.reduce((a,b)=>a+b,0)).toFixed(1),p95:Math.round(fr[Math.floor(fr.length*.95)]),per:Object.fromEntries(Object.entries(n).map(([k,x])=>[k,Math.round(x/frames)])),overdraw:+((area.drawImage+area.fillRect)/frames/px).toFixed(1),canvas:$('game').width+'x'+$('game').height}
  },[v,4])
  console.log(scene,v.padEnd(8),'fps',r.fps,'p95',r.p95+'ms','overdraw×'+r.overdraw,r.canvas,v==='base'?JSON.stringify(r.per):'')
  await t.browser.close()
 }
})().catch(e=>{console.log(scene,'FAIL',String(e).slice(0,300));process.exit(1)})
