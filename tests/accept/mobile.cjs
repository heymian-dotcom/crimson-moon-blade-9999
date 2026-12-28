const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{gzipSync}=require('node:zlib'),http=require('node:http')
const pw=require('playwright')[process.env.BROWSER||'chromium']
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'}
let base,browser
const root=process.cwd()
const server=http.createServer((q,r)=>{
 const name=new URL(q.url,'http://localhost').pathname
 const f=path.join(root,name==='/'?'index.html':name)
 if(!f.startsWith(root+path.sep)){r.writeHead(403);r.end();return}
 fs.readFile(f,(e,data)=>{
  const type=types[path.extname(f)]||'application/octet-stream'
  const gzip=!e&&type.startsWith('text/')
  r.writeHead(e?404:200,{'Content-Type':type,...gzip?{'Content-Encoding':'gzip'}:{}})
  r.end(e?'':gzip?gzipSync(data):data)
 })
})
test.before(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 base='http://127.0.0.1:'+server.address().port+'/'
 browser=await pw.launch({executablePath:pw.executablePath()})
})
test.after(async()=>{await browser?.close();server.close()})
const sizes=[[375,667],[667,375],[393,659],[852,393]]
async function open(width,height){
 const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
 p.errors=[]
 p.on('pageerror',e=>p.errors.push(e.message))
 await p.goto(base)
 await p.waitForFunction(()=>{try{return ready}catch{return false}})
 await p.waitForTimeout(600)
 return p
}
test('new player download before entering a role ≤3 MB',async()=>{
 const p=await open(393,659)
 const entries=await p.evaluate(()=>[...performance.getEntriesByType('resource'),...performance.getEntriesByType('navigation')].map(v=>[v.name,v.encodedBodySize]))
 const bytes=entries.reduce((n,[,b])=>n+b,0)
 console.log(bytes,'bytes',entries.length,'requests')
 assert(bytes>100000&&bytes<=3000000)
 assert(await p.evaluate(()=>{
  const nearest=G.mobs.filter(m=>!m.dead&&!m.boss).sort((a,b)=>dist(a,G.hero)-dist(b,G.hero)).slice(0,3)
  return nearest.length===3&&nearest.every(m=>art[m.sprite||'m'+m.id]?.width>0)
 }))
 assert(!entries.some(([url])=>/\/(swing|stride|sprint)\.webp/.test(url)))
 await p.close()
})
function hitboxes(){
 const nodes=[...document.querySelectorAll('#play button,#joystick')].filter(e=>{
  const r=e.getBoundingClientRect(),c=getComputedStyle(e)
  return !e.closest('#shade')&&r.width&&r.height&&e.offsetParent&&c.visibility==='visible'&&c.pointerEvents!=='none'&&c.opacity>.05
 })
 const issues=[]
 const name=e=>e.id||e.dataset.op
 for(const [i,e] of nodes.entries()){
  const a=e.getBoundingClientRect()
  if(Math.min(a.width,a.height)<43.99||a.x<-.01||a.y<-.01||a.bottom>innerHeight+.01||a.right>innerWidth+.01)issues.push([name(e),a.x,a.y,a.width,a.height].join(' '))
  for(const b of nodes.slice(i+1)){
   const r=b.getBoundingClientRect()
   if(Math.min(a.right,r.right)>Math.max(a.x,r.x)+.01&&Math.min(a.bottom,r.bottom)>Math.max(a.y,r.y)+.01)issues.push(name(e)+' × '+name(b))
  }
  if(!e.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))issues.push('covered '+name(e))
 }
 if(nodes.length<5)issues.push('missing HUD')
 return issues
}
const modes={
 field:()=>{},
 red:()=>{const r=G.social.street;r.arm();const v=G.nearest(G.social.list,G.hero,v=>r.hostile(v));Object.assign(v,G.land.closest({x:G.hero.x+2,y:G.hero.y}));r.engage(v)},
 contest:()=>enterField(0),
 siege:()=>{G.social.join(0);G.social.fill();G.social.siege(1,false);G.cancel()},
 duel:()=>G.social.ringStart(),
 trial:()=>startKing({region:0,rank:0,seal:0,mode:'single'})
}
for(const [mode,start] of Object.entries(modes))test(mode+' / 44px on four screens',async()=>{
 const p=await open(393,659),issues={}
 await p.evaluate(()=>{action('select:0');action('enterRole');G.invul=1e9;S.muted=true})
 await p.evaluate(start)
 if(mode==='trial')await p.waitForFunction(()=>!!crownFight&&!menu)
 if(mode==='contest')await p.waitForFunction(()=>!!G.contest&&!menu)
 await p.waitForTimeout(400)
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});await p.waitForTimeout(210)
  const list=await p.evaluate(hitboxes)
  if(list.length)issues[width]=list
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,mode+'-'+width+'.png')})
 }
 assert.deepEqual(await p.evaluate(()=>Rescue.log),[])
 assert.deepEqual(p.errors,[])
 await p.close()
 assert.deepEqual(issues,{})
})
test('real press starts guard, drag ≥18px enters charge, cancellation does not attack',async()=>{
 const p=await open(393,659)
 await p.evaluate(()=>{action('enterRole');S.muted=true})
 const result=await p.evaluate(()=>{
  const fire=(id,kind,x,y)=>$(id).dispatchEvent(new PointerEvent(kind,{pointerId:777,clientX:x,clientY:y,bubbles:true}))
  const before=G.clock
  fire('shield','pointerdown',230,300)
  const parry=G.parryUntil
  let fired=0
  G.charge=()=>fired++
  for(const end of ['pointercancel','pointerup']){
   fire('hit','pointerdown',250,500)
   fire('hit','pointermove',250,518)
   fire('hit',end,250,518)
  }
  return {span:parry-before,fired}
 })
 assert.equal(result.fired,1)
 assert(result.span>=.299&&result.span<.43)
 assert.deepEqual(await p.evaluate(()=>Rescue.log),[])
 assert.deepEqual(p.errors,[]);await p.close()
})

test('a buffered or held third hit preserves the pointer direction',async()=>{
 const p=await open(393,659)
 const result=await p.evaluate(()=>{
  action('enterRole');S.muted=true
  const fire=(kind,x)=>$('hit').dispatchEvent(new PointerEvent(kind,{pointerId:778,clientX:x,clientY:500,bubbles:true}))
  const m=G.mobs[0],h=G.hero
  Object.assign(m,{x:h.x+1,y:h.y,life:1e9,max:1e9,elite:1})
  G.mobs=[m];G.target=m
  const run=held=>{
   m.slide=null;G.chain=2;G.chainUntil=G.clock+1;G.cds[0]=held?.15:.1
   fire('pointerdown',280)
   if(held)step(last+110)
   fire('pointermove',230)
   if(!held)fire('pointerup',230)
   G.cds[0]=0;spendBuffer()
   if(held){G.navigate(.05);fire('pointerup',230)}
   return [m.slide?.angle,m.slide?.air]
  }
  return [run(false),run(true)]
 })
 assert.deepEqual(result,[[Math.PI,true],[Math.PI,true]])
 await p.close()
})
