'use strict'
// Only the random access capability and an authenticated encrypted box go
// to the server. The reader code, local pairing and backups stay separate.
const HeroArchive=(()=>{
 const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ'
 const utf8=new TextEncoder()
 const api='https://crimson-moon-blade-9999.netlify.app/api/game-save'
 const format=s=>s.match(/.{1,4}/g).join('-')
 const newCode=()=>format(Array.from(crypto.getRandomValues(new Uint8Array(28)),n=>alphabet[n&31]).join(''))
 function parseCode(input){
  const text=input.trim().split('#save=').pop().replace(/[\s-]/g,'').toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1')
  if(text.length!==28||Array.from(text).some(c=>!alphabet.includes(c)))throw Error('code')
  return format(text)
 }
 const to64=bytes=>{
  let text=''
  for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(text)
 }
 const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
 async function derive(code){
  if(!globalThis.crypto?.subtle)throw Error('crypto')
  const k=await crypto.subtle.importKey('raw',utf8.encode(parseCode(code)),'HKDF',false,['deriveBits','deriveKey'])
  const settings=label=>({name:'HKDF',hash:'SHA-256',salt:utf8.encode('crimson-moon-save-v1'),info:utf8.encode(label)})
  return {
   access:hex(await crypto.subtle.deriveBits(settings('slot'),k,256)),
   cipher:await crypto.subtle.deriveKey(settings('payload'),k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  }
 }
 async function seal(cipher,raw){
  let bytes=utf8.encode(raw)
  // Retain the existing wire envelope and plain save files. Compress only oversized
  // snapshots on devices that also support reading them, before encryption.
  if(bytes.length>280000&&typeof CompressionStream!=='undefined'&&typeof DecompressionStream!=='undefined'){
   const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))
   bytes=new Uint8Array(await new Response(stream).arrayBuffer())
  }
  if(bytes.length>280000)throw Error('size')
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},cipher,bytes)
  return 'v1.'+to64(iv)+'.'+to64(new Uint8Array(data))
 }
 async function unseal(cipher,box){
  try{
   const [v,iv,data]=box.split('.')
   if(v!=='v1')throw Error('version')
   const bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(iv)},cipher,from64(data)))
   if(bytes[0]===31&&bytes[1]===139){
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
    const chunks=[]
    let n=0
    while(true){
     const part=await stream.read()
     if(part.done)break
     n+=part.value.length
     if(n>6000000){await stream.cancel();throw Error('size')}
     chunks.push(part.value)
    }
    return new Blob(chunks).text()
   }
   return new TextDecoder().decode(bytes)
  }catch{throw Error('invalid')}
 }
 async function call(payload,urgent=false){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),18000)
  try{
   const body=JSON.stringify(payload)
   const response=await fetch(api,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json'},body,signal:abort.signal,keepalive:urgent&&body.length<=60000})
   if(response.status===413)throw Error('size')
   if(response.status===429)throw Error((await response.json().catch(()=>null))?.error==='quota'?'quota':'rate')
   if(!response.ok)throw Error('offline')
   const r=await response.json()
   if(r.status==='same'&&payload.op==='read'&&payload.revision)return null
   if(r.status==='conflict'||r.status==='missing')throw Error(r.status)
   if(r.status!=='ok'||typeof r.revision!=='string'||!Number.isFinite(r.when))throw Error('offline')
   return r
  }finally{clearTimeout(timer)}
 }
 async function upload(code,revision,raw,urgent=false){
  const {access,cipher}=await derive(code)
  const r=await call({access,op:'write',revision,box:await seal(cipher,raw)},urgent)
  return {code,revision:r.revision,when:r.when}
 }
 async function download(code,revision=null){
  const {access,cipher}=await derive(code)
  const r=await call({access,op:'read',revision})
  if(!r)return null
  const raw=await unseal(cipher,r.box)
  return {raw,pair:{code,revision:r.revision,when:r.when}}
 }
 // Reject malformed saves before they can touch localStorage, the HUD or
 // the active character. A test load runs only on a throwaway copy.
 function validate(raw){
  function need(ok){if(!ok)throw Error('invalid')}
  const record=o=>o&&typeof o==='object'&&!Array.isArray(o)
  const int=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max
  const mapOf=(o,check)=>record(o)&&Object.values(o).every(v=>check(v))
  const list=(a,n,check)=>Array.isArray(a)&&a.length===n&&a.every(v=>check(v))
  function inspect(item,depth=0){
   need(depth<=22)
   if(item===null||typeof item==='boolean')return
   if(typeof item==='string'){need(item.length<3000&&!/[<>"'\x00]/.test(item));return}
   if(typeof item==='number'){need(Number.isFinite(item)&&Math.abs(item)<=Number.MAX_SAFE_INTEGER);return}
   for(const [k,v] of Object.entries(item)){
    need(!['__proto__','constructor','prototype'].includes(k)&&!/["'<>&]/.test(k))
    inspect(v,depth+1)
   }
  }
  function gear(g){
   return record(g)&&int(g.slot,5)&&int(g.set,setCount-1)&&int(g.grade,5)&&int(g.job??0,2)&&int(g.mod,5)&&int(g.power)&&int(g.rank)&&(g.sigil===undefined||int(g.sigil,5))&&
    (g.lock===undefined||typeof g.lock==='boolean')&&(g.kept===undefined||typeof g.kept==='boolean'&&g.grade>=4)
  }
  function kit(v,job){
   need(record(v)&&list(v.equipped,6,g=>g===null||gear(g))&&list(v.forge,6,int)&&list(v.practice,5,int))
   need(Array.isArray(v.bag)&&v.bag.every(gear)&&mapOf(v.library,gear))
   if(v.vaultGear!==undefined){
    need(Array.isArray(v.vaultGear)&&v.vaultGear.every(g=>gear(g)&&g.grade>=4&&g.job===job&&int(g.uid)&&g.uid>0))
    const ids=new Set([...v.equipped,...v.bag,...Object.values(v.library)].map(g=>g?.uid))
    for(const g of v.vaultGear){need(!ids.has(g.uid));ids.add(g.uid)}
   }
   if(v.recycled!==undefined){
    const r=v.recycled
    need(record(r)&&r.job===job&&int(r.time)&&int(r.gold)&&Array.isArray(r.items)&&r.items.every(gear))
    need(r.gold===r.items.reduce((total,g)=>total+g.power,0))
   }
   need(list(v.autoSkills,5,n=>typeof n==='boolean'))
  }
  try{
   need(typeof raw==='string'&&raw.length<=1500000)
   const s=JSON.parse(raw)
   need(record(s)&&s.v===2&&s.chosen===true&&int(s.job,2)&&int(s.n,35)&&int(s.level)&&s.level>0)
   need(typeof s.raid==='boolean'&&typeof s.hard==='boolean'&&Number.isFinite(s.seconds))
   need(['gold','jade','k','boss','drops','xp'].every(k=>int(s[k]))&&(!s.hard||s.raid))
   inspect(s)
   discardMismatchedUndo(s)
   // 未來版本的裝備先轉為封存再檢查，與本機載入同一規則；寫入的仍是原文 raw。
   if(s.schema){need(int(s.schema));upgradeSave(s)}
   kit(s,s.job)
   if(s.artFocus!==undefined)need(mapOf(s.artFocus,i=>i===-1||int(i,5)))
   if(s.autoArt!==undefined)need(typeof s.autoArt==='boolean')
   need(record(s.loadouts)&&record(s.quests))
   for(const k of Object.keys(s.loadouts)){need(/^[012]$/.test(k));kit(s.loadouts[k],Number(k))}
   for(const [k,q] of Object.entries(s.quests)){
    // A guard wave is spawned during load. Bound it before constructing the world.
    need(/^[fdh]\d{1,2}$/.test(k)&&Number(k.slice(1))<36&&int(q.step,k[0]==='f'?6:8)&&
     int(q.count)&&int(q.sub,128)&&list(q.bless,3,int)&&int(q.wins)&&Array.isArray(q.found))
   }
   if(s.studies)need(mapOf(s.studies,p=>list(p,5,int)))
   if(s.growth)need(mapOf(s.growth,p=>list(p.soul,6,int)&&
    ['bladeKills','divine','supreme','idleDivine','idleSupreme','idleDry'].every(k=>p[k]===undefined||int(p[k]))&&
    (p.temper===undefined||int(p.temper,TemperKills.length))&&(p.idleStreak===undefined||int(p.idleStreak,4))&&
    (p.huntSlot===undefined||p.huntSlot===-1||int(p.huntSlot,5))&&
    (p.found===undefined||Array.isArray(p.found)&&p.found.length<=12&&p.found.every(v=>int(v.uid)&&typeof v.idle==='boolean'))))
   if(s.autoGrow)need(['reserve','spent','jade','forged','trained'].every(k=>int(s.autoGrow[k]))&&
    ['forge','study'].every(k=>typeof s.autoGrow[k]==='boolean'))
   if(s.codex)need(list(s.codex,3,c=>mapOf(c,v=>int(v.power)&&int(v.grade,5)&&int(v.rank))))
   if(s.bestiary)need(mapOf(s.bestiary,v=>int(v.kills)))
   if(s.company){
    const d=s.company
    if(d.street!==undefined)need(record(d.street)&&['kills','best','clears'].every(k=>int(d.street[k]))&&
     (d.street.breakouts===undefined||int(d.street.breakouts)))
    need(Array.isArray(d.team)&&d.team.every(i=>int(i,WarriorNames.length-1))&&list(d.marks,4,int)&&
     Array.isArray(d.log)&&Array.isArray(d.loot)&&d.loot.every(v=>gear(v.gear))&&list(d.roster,WarriorNames.length,v=>record(v)&&(v.defeats===undefined||int(v.defeats)))&&
     typeof d.custom==='string'&&/^[\u3400-\u9fffA-Za-z0-9]{0,8}$/.test(d.custom))
   }
   if(s.worldKings)need(Number.isFinite(s.worldKings.epoch)&&record(s.worldKings.maps))
   if(s.hunts)need(mapOf(s.hunts,v=>record(v.depth)&&record(v.wins)&&mapOf(v.days,Array.isArray)&&int(v.orders)))
   if(s.pendingDrops)need(Array.isArray(s.pendingDrops)&&s.pendingDrops.every(o=>record(o)&&(!o.g||gear(o.g))&&
    (o.claimed||['gold','jade','xp'].every(k=>int(o[k])))))
   if(s.roads){
    const d=s.roads,p=d.state
    need(record(d)&&d.version===1&&int(d.stars,7)&&int(d.id)&&int(d.total)&&int(d.best)&&record(d.city)&&record(d.broken))
    if(s.roadOwner!==undefined)need(typeof s.roadOwner==='string'&&/^[0-9-]{1,100}$/.test(s.roadOwner))
    const roll=d.city.roll
    if(roll!==undefined){
     need(record(roll)&&int(roll.stage,7)&&int(roll.posted)&&int(roll.lost,roll.posted)&&int(roll.banners,255)&&
      record(roll.fallen)&&record(roll.escorts)&&Array.isArray(roll.rest)&&roll.rest.length<=1000&&
      [roll.guard,roll.invaders].every(a=>Array.isArray(a)&&a.length<=24&&a.every(m=>m===null||record(m)&&int(m.uid,d.id))))
    }
    if(d.city.fronts)need(mapOf(d.city.fronts,f=>record(f)&&int(f.region,5)&&int(f.n,35)&&Math.floor(f.n/6)===f.region&&int(f.remaining,16)&&Array.isArray(f.column)&&f.column.length<=16))
    if(d.revision===2)need(record(d.issued)&&record(d.paid)&&Array.isArray(d.city.provinces)&&d.city.provinces.length===6)
    if(p){
     need(record(p)&&Number.isFinite(p.hp)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
      list(p.cds,5,Number.isFinite)&&Array.isArray(p.army)&&p.army.length<=1000&&
      Array.isArray(p.civilians)&&p.civilians.some(v=>v.role==='emperor')&&Array.isArray(p.drops)&&
      p.drops.every(v=>record(v)&&(!v.g||gear(v.g))))
    }
    if(p||roll){
     const ids=new Set()
     for(const row of [...(p?.army||[]),...(roll?.rest||[])]){
      need(Array.isArray(row)&&row.length>=12&&row.length<=24&&int(row[0],d.id)&&!ids.has(row[0])&&
       row.every((x,i)=>i===1?typeof x==='string':Number.isFinite(x)))
      ids.add(row[0])
     }
    }
   }
   if(s.away)need(int(s.away.mode,2)&&int(s.away.time))
   const g=new Adventure(JSON.parse(raw))
   need(g.land&&(g.s.n===s.n||g.expedition?.walked&&g.expedition.home.n===s.n)&&Number.isFinite(g.rating)&&Number.isFinite(g.resolve)&&g.job)
   return s
  }catch{throw Error('invalid')}
 }
 const digest=async raw=>hex(await crypto.subtle.digest('SHA-256',utf8.encode(raw)))
 async function pack(raw){
  validate(raw)
  return JSON.stringify({format:'crimson-save-1',state:raw,checksum:await digest(raw)})
 }
 async function unpack(file){
  try{
   const data=JSON.parse(file)
   if(data.format!=='crimson-save-1'||typeof data.state!=='string'||await digest(data.state)!==data.checksum)throw Error()
   validate(data.state)
   return data.state
  }catch{throw Error('invalid')}
 }
 return {newCode,parseCode,upload,download,validate,pack,unpack}
})()
