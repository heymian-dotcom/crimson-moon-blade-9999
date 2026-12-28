// Random but reproducible UI abuse: every visible button, skills, stick, taps on the ground, class changes mid-fight.
const {open}=require('./lib.cjs')
const seed=Number(process.argv[2]),secs=Number(process.argv[3])
;(async()=>{
 const t=await open({size:seed%2?'i15':'i15_land',job:seed%3,reduced:true}),{page}=t
 const r=await page.evaluate(async([seed,secs])=>{
  let s=seed*7919;const R=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),pick=a=>a[Math.floor(R()*a.length)]
  for(let n=0;n<36;n++)for(const p of 'fd')S.quests[p+n]={...newQuest(),wins:1,done:true,step:p==='f'?6:8,count:1}
  S.gold=5e5;S.jade=5e3
  const log=[],errs=[],seen=new Set(),bad=[]
  window.addEventListener('error',e=>errs.push(String(e.message)+' @'+(e.filename||'').split('/').pop()+':'+e.lineno+' after '+log.slice(-6).join(' > ')))
  window.addEventListener('unhandledrejection',e=>errs.push('promise '+String(e.reason).slice(0,120)+' after '+log.slice(-6).join(' > ')))
  const skip=/^(vault|settle|sound|kingLeave)/
  const end=performance.now()+secs*1000;let steps=0
  while(performance.now()<end&&errs.length<4){
   steps++
   const roll=R()
   try{
    if(roll<.5){
     const list=[...document.querySelectorAll('#play [data-op]')].filter(b=>b.offsetParent&&!b.disabled&&!skip.test(b.dataset.op))
     if(list.length){const op=pick(list).dataset.op;log.push(op);seen.add(op.split(':')[0]);action(op)}
    }else if(roll<.72&&!menu){const i=Math.floor(R()*5);log.push('skill'+i);controlled().rage=R()<.4?100:controlled().rage;castInput(i)}
    else if(roll<.76&&!menu){log.push('divine');castDivine()}
    else if(roll<.86&&!menu){const a=R()*6.28;controlled().auto=0;controlled().cancelNav();controlled().joy=point(Math.cos(a),Math.sin(a))}
    else if(!menu){log.push('tap');controlled().joy=point(0,0);if(crownFight)crownFight.tap(crownPainter.world(R()*innerWidth,R()*innerHeight));else{const p=P.world(R()*innerWidth,R()*innerHeight);if(!fieldTap(p,()=>R()<.1))G.tap(G.land.closest(p))}}
    if(!menu&&!crownFight)for(let i=0;i<12;i++)G.update(.05)
    if(crownFight&&!menu)for(let i=0;i<12;i++)if(crownFight)crownFight.tick(.05)
   }catch(e){errs.push(String(e.stack||e).split('\n').slice(0,3).join(' | ')+' after '+log.slice(-6).join(' > '))}
   const g=G;for(const [k,v] of Object.entries({hp:g.hp,max:g.max,gold:S.gold,jade:S.jade,x:g.hero.x,rage:g.rage,xp:S.xp}))if(!Number.isFinite(v)||v<0&&k!=='x')bad.push(k+'='+v+' after '+log.slice(-5).join(' > '))
   if(bad.length>3)break
   if(steps%6===0)await new Promise(r=>setTimeout(r,0))
  }
  let valid='ok';try{HeroArchive.validate(snapshot())}catch(e){valid=String(e)}
  // From V18.0 the frame loop catches its own exceptions, so read them back here.
  const caught=typeof Rescue==='undefined'?[]:Rescue.log.map(v=>v.text.slice(0,160))
  return {steps,ops:seen.size,errs,caught,bad:bad.slice(0,3),valid,save:snapshot().length,where:G.title,lv:S.level}
 },[seed,secs])
 console.log('seed',seed,JSON.stringify(r),'pageerrors',t.errors.slice(0,2));await t.browser.close()
})().catch(e=>{console.error('monkey',seed,String(e).slice(0,300));process.exit(1)})
