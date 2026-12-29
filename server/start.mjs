import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {mkdirSync,existsSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {homedir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {WebSocketServer} from 'ws'
import {Operations as Store,LiveWorld as World,snapshot,backups} from './ops.mjs'
export const home=process.env.WORLD_HOME||homedir()+'/.moon-world'
export function host({file=':memory:',code=randomUUID(),port=0,live=true}={}){
 const db=new Store(file),world=new World(db)
 const types={html:'text/html; charset=utf-8',css:'text/css',mjs:'text/javascript',webp:'image/webp'}
 let origin
 const server=createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  const file=path==='/'?'/net/index.html':path
  if(!/^\/(net\/(index\.html|client\.mjs|world\.css)|(?:hero|crest|b|a\/[amntg])\d+\.webp|bg\.webp)$/.test(file)||'http://'+req.headers.host!==origin){
   res.writeHead(404);res.end();return
  }
  try{
   const content=await readFile(new URL('..'+file,import.meta.url))
   res.writeHead(200,{'Content-Type':types[file.split('.').pop()],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; connect-src 'self' "+origin.replace('http:','ws:')+"; frame-ancestors 'none'"})
   res.end(content)
  }catch{res.writeHead(404);res.end()}
 })
 const wss=new WebSocketServer({server,path:'/world',maxPayload:4096,verifyClient:({origin:o})=>o===origin})
 wss.on('connection',socket=>{
  let p,last=Date.now(),count=0
  const send=data=>{
   if(socket.readyState===1&&socket.bufferedAmount<262144)socket.send(typeof data==='string'?data:JSON.stringify(data))
  }
  const timer=setTimeout(()=>{if(!p)socket.close()},12000)
  socket.on('error',()=>socket.terminate())
  socket.on('close',()=>{clearTimeout(timer);world.leave(p)})
  socket.on('message',buffer=>{
   if(Date.now()-last>1000){last=Date.now();count=0}
   if(++count>90)return
   try{
    const a=JSON.parse(buffer.toString())
    if(!p){
     if(a?.kind==='login'&&a.code===code)p=world.login(a,send,()=>socket.close(4001))
     if(!p){send({kind:'denied'});socket.close(4003)}
    }else world.command(p,a)
   }catch{socket.close(4000)}
  })
 })
 let timer
 const ready=new Promise((resolve,reject)=>{
  server.on('error',reject)
  server.listen(port,'127.0.0.1',()=>{
   origin='http://127.0.0.1:'+server.address().port
   if(live)timer=setInterval(()=>{try{world.tick(Date.now())}catch(e){console.error('主迴圈出錯',e)}},50)
   resolve(origin)
  })
 })
 return {world,db,ready,async stop(){
  clearInterval(timer)
  for(const p of world.users.values())world.leave(p)
  for(const s of wss.clients)s.terminate()
  wss.close();await new Promise(r=>server.close(r));db.db.close()
 }}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 mkdirSync(home,{recursive:true,mode:0o700})
 if(existsSync(home+'/world.db'))await snapshot(home+'/world.db',home+'/snapshots/'+Date.now()+'.db')
 const stopBackups=backups(home+'/world.db',home+'/snapshots',{every:Number(process.env.WORLD_BACKUP_MS)||3600000,keep:48})
 const code=process.env.WORLD_CODE||randomUUID().slice(0,8)
 const app=host({code,file:home+'/world.db',port:Number(process.env.PORT||8310)})
 console.log('本機測試　'+await app.ready+'　測試碼 '+code)
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{stopBackups();await app.stop();process.exit(0)})
}
