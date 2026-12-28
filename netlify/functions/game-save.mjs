import {getStore} from '@netlify/blobs'
import {createHash,randomUUID} from 'node:crypto'

// The user's code and the decryption key never leave the browser. This
// endpoint only receives a separate random capability and sealed data.
const origins=new Set(['https://crimson-moon-blade-9999.netlify.app','https://heymian-dotcom.github.io'])
const maxBody=384*1024
export const config={
 path:'/api/game-save',
 rateLimit:{windowLimit:45,windowSize:60,aggregateBy:['ip']}
}

// Mobile networks put many players behind one address, so keep this generous.
const newSlotsPerDay=60
// One phone or household holds a whole IPv6 /64, so count that as one address.
function network(ip){
 if(ip.includes('.'))return ip.slice(ip.lastIndexOf(':')+1)
 if(!ip.includes(':'))return ip
 const [a,b='']=ip.split('::'),head=a.split(':').filter(Boolean),tail=b.split(':').filter(Boolean)
 return [...head,...Array(Math.max(0,8-head.length-tail.length)).fill('0'),...tail].slice(0,4).map(v=>parseInt(v,16).toString(16)).join(':')
}
// Count new slots per network and day. Only a hash that changes daily is kept.
async function allowNew(db,ip){
 const day=new Date().toISOString().slice(0,10),key='quota-'+day+'-'+createHash('sha256').update(day+network(ip)).digest('hex')
 for(let i=0;i<12;i++){
  const old=await db.getWithMetadata(key,{type:'json'}),n=old?.data.n||0
  if(n>=newSlotsPerDay)return false
  if((await db.setJSON(key,{n:n+1},old?{onlyIfMatch:old.etag}:{onlyIfNew:true})).modified)return true
 }
 return false
}

export async function handleSave(request,openStore,ip=''){
 const origin=request.headers.get('origin')
 if(!origins.has(origin))return new Response(null,{status:403})
 const headers={
  'Access-Control-Allow-Origin':origin,
  'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Access-Control-Allow-Headers':'content-type',
  'Access-Control-Max-Age':'600',
  'Cache-Control':'no-store, private',
  'X-Content-Type-Options':'nosniff',
  'Vary':'Origin'
 }
 const reply=(obj,status=200)=>Response.json(obj,{status,headers})
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(request.method!=='POST')return reply({error:'method'},405)
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'format'},415)
 if(Number(request.headers.get('content-length'))>maxBody)return reply({error:'size'},413)
 let input
 try{
  const text=await request.text()
  if(text.length>maxBody)return reply({error:'size'},413)
  input=JSON.parse(text)
 }catch{return reply({error:'json'},400)}
 const {access,op,revision,box}=input||{}
 if(typeof access!=='string'||!/^[a-f0-9]{64}$/.test(access)||!['read','write'].includes(op))
  return reply({error:'input'},400)
 if(op==='write'&&(
  (revision!==null&&(typeof revision!=='string'||!/^([a-f0-9-]{36})$/.test(revision)))||
  typeof box!=='string'||box.length<128||box.length>maxBody-512||!/^v1\.[A-Za-z0-9+/]{16}\.[A-Za-z0-9+/]+={0,2}$/.test(box)
 ))return reply({error:'input'},400)
 try{
  const slot=createHash('sha256').update(access).digest('hex')
  const db=openStore()
  const old=await db.getWithMetadata(slot,{type:'json'})
  if(op==='read'){
   if(!old)return reply({status:'missing'})
   if(revision===old.data.revision)return reply({status:'same'})
   return reply({status:'ok',...old.data})
  }
  // Both a client revision and an atomic store precondition are needed.
  // Two tabs may have read the same revision before either one writes.
  if((old?.data.revision??null)!==revision)return reply({status:'conflict'})
  if(old&&!old.etag)return reply({error:'storage'},503)
  if(!old&&ip&&!await allowNew(db,ip))return reply({error:'quota'},429)
  const next={revision:randomUUID(),when:Date.now()}
  const result=await db.setJSON(slot,{...next,box},old?{onlyIfMatch:old.etag}:{onlyIfNew:true})
  return reply(result.modified?{status:'ok',...next}:{status:'conflict'})
 }catch{return reply({error:'storage'},503)}
}

export default (request,context)=>handleSave(request,()=>getStore({name:'hero-saves',consistency:'strong'}),context.ip)
