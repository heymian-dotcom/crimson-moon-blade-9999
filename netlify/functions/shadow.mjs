import {getStore} from '@netlify/blobs'
import {randomUUID} from 'node:crypto'
const allowed=new Set(['https://crimson-moon-blade-9999.netlify.app','https://heymian-dotcom.github.io'])
export const config={path:'/api/shadow',rateLimit:{windowLimit:12,windowSize:60,aggregateBy:['ip']}}
const integer=(n,limit)=>Number.isSafeInteger(n)&&n>=0&&n<=limit
const vector=(a,len,limit)=>Array.isArray(a)&&a.length===len&&a.every(n=>integer(n,limit))
export function profile(p){
 if(typeof p?.name!=='string'||!/^([一-龥A-Za-z0-9]){2,10}$/.test(p.name)||/官方|管理員|客服|賭|加微|admin|操你|屌/i.test(p.name))return null
 if(!integer(p.job,2)||!integer(p.look,60)||!integer(p.tier,100)||!vector(p.gear,6,100000)||!vector(p.practice,5,10000000)||!vector(p.style,12,100))return null
 const {name,job,look,tier,gear,practice,style}=p
 return {name,job,look,tier,gear,practice,style}
}
export default async function shadow(req){
 const origin=req.headers.get('origin')
 if(!allowed.has(origin))return new Response(null,{status:403})
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin','Cache-Control':'no-store'}
 const reply=(status,data={})=>Response.json(data,{headers,status})
 // The single-player release never opens a public matching pool.
 if(process.env.ENABLE_SHADOW_MATCHING!=='true')return reply(503)
 if(req.method==='OPTIONS')return new Response(null,{headers,status:204})
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply(405)
 if(+req.headers.get('content-length')>4096)return reply(413)
 const raw=await req.text()
 if(raw.length>4096)return reply(413)
 let p
 try{p=JSON.parse(raw)}catch{return reply(400)}
 const db=getStore('shadows')
 if(typeof p?.report==='string'&&/^[a-f0-9-]{36}$/.test(p.report)){
  await db.setJSON('report/'+p.report,{date:Date.now()})
  return reply(200)
 }
 const hero=profile(p)
 if(!hero)return reply(400)
 const bucket='pool/'+Math.floor(hero.tier/6)
 const recent=(await db.get(bucket,{type:'json'})||[]).filter(h=>profile(h)&&Date.now()-h.created<14*86400000)
 await db.setJSON(bucket,[{...hero,created:Date.now(),id:randomUUID()},...recent.slice(0,47)])
 return reply(200,recent.slice(0,24))
}
