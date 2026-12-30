// Run with npm ci && node --test tests/saves.cjs. No production requests.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const source=['lands','clans','field','challenge','world-kings','guild-rally','field-kings','king-skills','outlands','archive']
 .map(name=>fs.readFileSync(__dirname+'/../'+name+'.js','utf8')).join('\n')
const origin='https://crimson-moon-blade-9999.netlify.app'
const pages='https://heymian-dotcom.github.io'
const url=origin+'/api/game-save'
const load=fetch=>new Function('fetch',source+
 '\nreturn {HeroArchive,Adventure,saveBase,makeRelic,bankRelic,huntLedger,stockRoamer}')(fetch)
const {HeroArchive,Adventure,saveBase,makeRelic,bankRelic,huntLedger,stockRoamer}=load()
function character(){
 const s=saveBase(),g=new Adventure(s)
 s.chosen=true
 s.company.custom='月下同盟'
 g.social.join(3)
 for(const job of [0,1,2]){
  g.changeJob(job)
  bankRelic(g,makeRelic(s,17,job,6))
  s.forge[job]=10+job
  s.studies[job][3]=1
  const book=huntLedger(s)
  book.depth[17]=6;book.wins[17]=4;book.days[123]=[17]
 }
 stockRoamer(g)
 s.away={mode:2,time:Date.now()-180000}
 s.pos={seed:g.land.seed,x:g.hero.x,y:g.hero.y}
 return s
}
test('file round trip keeps the three jobs, guild, collections, daily hunts and offline timestamp',async()=>{
 const s=character(),raw=JSON.stringify(s)
 const file=await HeroArchive.pack(raw)
 const result=await HeroArchive.unpack(file)
 assert.equal(result,raw)
 const g=new Adventure(JSON.parse(result))
 assert.equal(g.s.company.custom,'月下同盟')
 for(const j of [0,1,2]){
  g.changeJob(j)
  assert.equal(g.s.forge[j],10+j)
  assert.equal(g.s.equipped[j].set,23)
  assert.equal(g.s.codex[j][23*6+j].grade,5)
  assert.equal(huntLedger(g.s).wins[17],4)
 }
})
test('a legacy character without the new ledgers loads and pending loot is credited exactly once',()=>{
 const s=character()
 for(const k of ['bestiary','autoGrow','studies','hunts','codex'])delete s[k]
 s.pendingDrops=[{gold:15,xp:0,jade:1},{claimed:true,gold:12,xp:0,jade:1}]
 const raw=JSON.stringify(s)
 assert.equal(HeroArchive.validate(raw).gold,s.gold)
 const a=new Adventure(JSON.parse(raw)),b=new Adventure(JSON.parse(JSON.stringify(a.s)))
 assert.equal(b.s.gold,s.gold+15)
 assert(b.s.autoGrow.forge&&b.s.bestiary&&b.s.codex)
})
test('bad checksum, unknown versions and unusable game fields fail before restore',async()=>{
 const s=character(),raw=JSON.stringify(s)
 const file=JSON.parse(await HeroArchive.pack(raw))
 file.state=JSON.stringify({...s,level:99})
 await assert.rejects(HeroArchive.unpack(JSON.stringify(file)),/invalid/)
 for(const change of [
  s=>s.v=5,s=>s.n=36,s=>s.chosen=false,s=>s.quests.f0.sub=8000,
  s=>s.loadouts[0].equipped[0].slot=9,s=>s.studies[1]='bad',
  s=>s.company.custom='<tag>',s=>s.autoGrow.reserve=-1,s=>s.away.mode=4,
  s=>s.pendingDrops=[{}],s=>s.worldKings.maps=null,s=>s.codex=[{}]
 ]){
  const bad=JSON.parse(raw);change(bad)
  assert.throws(()=>HeroArchive.validate(JSON.stringify(bad)),/invalid/)
 }
})
test('code accepts grouping, lower case and the private camera link but rejects partial input',()=>{
 const code=HeroArchive.newCode()
 assert.match(code,/^[0-9A-Z]{4}(-[0-9A-Z]{4}){6}$/)
 for(const input of [code,code.toLowerCase().replaceAll('-',' '),origin+'/?v=14#save='+code])
  assert.equal(HeroArchive.parseCode(input),code)
 assert.throws(()=>HeroArchive.parseCode(code.slice(1)),/code/)
})
async function service(){
 const {handleSave}=await import('../netlify/functions/game-save.mjs')
 const db=new Map(),requests=[]
 let tag=0
 const store={
  async getWithMetadata(k){return db.get(k)||null},
  async setJSON(k,data,opts){
   const old=db.get(k)
   if(old?opts.onlyIfMatch!==old.etag:!opts.onlyIfNew)return {modified:false}
   db.set(k,{data,etag:String(++tag)})
   return {modified:true}
  }
 }
 const run=(r,ip)=>handleSave(r,()=>store,ip)
 const browser=from=>load(async(endpoint,opts)=>{
  assert.equal(endpoint,url)
  const r=new Request(endpoint,opts)
  r.headers.set('Origin',from)
  requests.push(opts.body)
  const response=await run(r)
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),from)
  assert.match(response.headers.get('Cache-Control'),/no-store/)
  return response
 }).HeroArchive
 return {db,requests,browser,run}
}
test('two origins share an encrypted slot without sending a code or plaintext hero',async()=>{
 const {db,requests,browser}=await service()
 const a=browser(origin),b=browser(pages),code=a.newCode(),raw=JSON.stringify(character())
 await assert.rejects(b.download(code),/missing/)
 const pair=await a.upload(code,null,raw)
 assert.deepEqual(await b.download(code),{raw,pair})
 assert.equal(await b.download(code,pair.revision),null)
 assert.equal(db.size,1)
 for(const payload of [...requests,JSON.stringify([...db])]){
  assert(!payload.includes(code))
  assert(!payload.includes('月下同盟'))
  assert(!payload.includes('equipped'))
 }
 const row=[...db.values()][0]
 row.data.box=row.data.box.slice(0,-10)
 await assert.rejects(a.download(code),/invalid/)
})
test('simultaneous creates and updates accept one revision and reject stale clients',async()=>{
 const {browser}=await service()
 const a=browser(origin),b=browser(pages),code=a.newCode(),s=character()
 let rev=null
 for(let i=0;i<2;i++){
  const raw=[0,1].map(j=>JSON.stringify({...s,gold:i*10+j}))
  const result=await Promise.allSettled([a.upload(code,rev,raw[0]),b.upload(code,rev,raw[1])])
  assert.equal(result.filter(v=>v.status==='fulfilled').length,1)
  const winner=result.findIndex(v=>v.status==='fulfilled')
  assert.equal(result[1-winner].reason.message,'conflict')
  rev=result[winner].value.revision
  assert.deepEqual(await a.download(code),{raw:raw[winner],pair:result[winner].value})
 }
 await assert.rejects(b.upload(code,null,JSON.stringify(s)),/conflict/)
})
test('the save service accepts preflight from the game and rejects unsupported requests',async()=>{
 const {run,db}=await service()
 const request=(method,site=pages,body)=>run(new Request(url,{method,body,headers:{Origin:site,'Content-Type':'application/json'}}))
 assert.equal((await request('OPTIONS')).status,204)
 assert.equal((await request('GET')).status,405)
 assert.equal((await request('POST','https://example.org','{}')).status,403)
 assert.equal((await request('POST',origin,'{}')).status,400)
 assert.equal((await request('POST',origin,' '.repeat(400000))).status,413)
 assert.equal(db.size,0)
})

function slotRequest(run,ip,id,op='write',revision=null){
 const access=id.toString(16).padStart(64,'0')
 const box='v1.'+'a'.repeat(16)+'.'+'b'.repeat(128)
 return run(new Request(url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
  body:JSON.stringify({op,access,revision,box})}),ip)
}
async function expectQuota(response){
 assert.equal(response.status,429)
 assert.deepEqual(await response.json(),{error:'quota'})
}
test('daily quota applies only to new slots and stores a different digest on the next UTC day',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,11,28,12)})
 const {run,db}=await service(),ip='192.0.2.1',other='192.0.2.2'
 const create=async i=>{
  const r=await slotRequest(run,ip,i)
  assert.equal(r.status,200)
  const result=await r.json()
  assert.equal(result.status,'ok')
  return result.revision
 }
 const first=await create(1)
 for(let i=2;i<=60;i++)await create(i)
 await expectQuota(await slotRequest(run,ip,61))
 const update=await (await slotRequest(run,ip,1,'write',first)).json()
 assert.equal(update.status,'ok')
 assert.notEqual(update.revision,first)
 const read=await (await slotRequest(run,ip,1,'read')).json()
 assert.equal(read.status,'ok')
 assert.equal(read.revision,update.revision)
 assert.equal((await (await slotRequest(run,other,61)).json()).status,'ok')
 const keys=()=>[...db.keys()].filter(k=>k.startsWith('quota-'))
 assert.equal(keys().length,2)
 t.mock.timers.tick(12*3600000)
 await create(62)
 assert.equal(keys().length,3)
 assert.equal(new Set(keys().map(k=>k.split('-').at(-1))).size,3)
 for(const address of [ip,other])assert(!JSON.stringify([...db]).includes(address))
})
test('IPv6 quota combines equivalent spellings and devices on one /64 but separates adjacent networks',async()=>{
 const {run,db}=await service()
 const addresses=['2001:db8:1::1','2001:0DB8:0001:0000:0000:0000:0000:0002','2001:db8:1:0:abcd::3']
 for(let i=0;i<60;i++){
  const r=await slotRequest(run,addresses[i%addresses.length],i)
  assert.equal((await r.json()).status,'ok')
 }
 await expectQuota(await slotRequest(run,'2001:db8:1::abcd',60))
 assert.equal((await (await slotRequest(run,'2001:db8:1:1::1',60)).json()).status,'ok')
 assert.equal([...db.keys()].filter(k=>k.startsWith('quota-')).length,2)
 assert(!JSON.stringify([...db]).toLowerCase().includes('2001:'))
})
test('save client distinguishes the daily slot quota from a temporary rate limit',async()=>{
 for(const [body,message] of [['{"error":"quota"}','quota'],['','rate']]){
  const client=load(async()=>new Response(body,{status:429})).HeroArchive
  await assert.rejects(client.upload(client.newCode(),null,JSON.stringify(character())),{message})
 }
})
test('locked and recycled gear round trips with the right job and valid refund',async()=>{
 const s=character(),item={...s.equipped[2],lock:true}
 s.bag=[item]
 const old={...s.loadouts[0].equipped[0]}
 s.loadouts[0].recycled={time:Date.now(),job:0,items:[old],gold:old.power}
 const raw=JSON.stringify(s)
 assert.equal(await HeroArchive.unpack(await HeroArchive.pack(raw)),raw)
 for(const change of [
  v=>v.bag[0].lock='yes',v=>v.loadouts[0].recycled.gold++,
  v=>v.loadouts[0].recycled.items[0].slot=6
 ]){
  const bad=JSON.parse(raw);change(bad)
  assert.throws(()=>HeroArchive.validate(JSON.stringify(bad)),/invalid/)
 }
})
test('wrong-job undo records never block backups or follow the hero through another job change',async()=>{
 const s=character(),time=Date.now()
 const item=s.loadouts[0].equipped[0],undo={time,job:0,items:[item],gold:item.power}
 s.recycled=undo
 s.loadouts[0].recycled=undo
 s.loadouts[1].recycled=undo
 const raw=JSON.stringify(s),expected=JSON.parse(raw)
 delete expected.recycled
 delete expected.loadouts[1].recycled
 assert.deepEqual(HeroArchive.validate(raw),expected)
 const file=await HeroArchive.pack(raw)
 const g=new Adventure(JSON.parse(await HeroArchive.unpack(file)))
 assert.equal(g.s.recycled,undefined)
 assert.equal(g.s.loadouts[1].recycled,undefined)
 assert.deepEqual(g.s.loadouts[0].recycled,undo)
 assert.equal(g.s.gold,s.gold)
 const {browser}=await service(),client=browser(origin),code=client.newCode()
 const saved=JSON.stringify(g.s)
 client.validate(saved)
 await client.upload(code,null,saved)
 const restored=new Adventure(client.validate((await client.download(code)).raw))
 restored.changeJob(1)
 assert.equal(restored.s.recycled,undefined)
 restored.changeJob(0)
 assert.deepEqual(restored.s.recycled,undo)
})
test('large campaigns round trip through the existing local slot service with compression',async()=>{
 const {browser,requests}=await service()
 const s=character()
 s.historySamples=Array.from({length:12000},(_,i)=>[i,13.125,17.25,93000,11,7,0])
 const raw=JSON.stringify(s)
 assert(Buffer.byteLength(raw)>280000)
 const a=browser(origin),b=browser(pages),code=a.newCode()
 const pair=await a.upload(code,null,raw)
 assert.deepEqual(await b.download(code),{raw,pair})
 assert(requests[0].length<280000)
})
