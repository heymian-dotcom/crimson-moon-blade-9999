'use strict'
// The downloadable build is self-contained. Only serve the bundled game on loopback.
const http=require('node:http'),path=require('node:path'),fs=require('node:fs')
const host='127.0.0.1',port=24202
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',json:'application/json',css:'text/css',webmanifest:'application/manifest+json',webp:'image/webp',mp3:'audio/mpeg',mp4:'video/mp4',png:'image/png',svg:'image/svg+xml'}
http.createServer((req,res)=>{
 const error=n=>{res.writeHead(n);res.end()}
 if(req.headers.host!==host+':'+port||!['GET','HEAD'].includes(req.method))return error(403)
 let file
 try{file=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1))||'index.html'}catch{return error(400)}
 if(!/^(?:(?:a|small|vendor|saves)\/)?[\w.-]+$/.test(file))return error(404)
 const ext=path.extname(file).slice(1),type=types[ext]
 if(!type||typeof type!=='string')return error(404)
 const p=path.join(__dirname,file)
 fs.stat(p,(e,s)=>{
  if(e||!s.isFile())return error(404)
  const headers={'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self' blob: data:; connect-src 'self' blob: data:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'"}
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  const start=range?+range[1]:0,end=range&&range[2]?Math.min(s.size-1,+range[2]):s.size-1
  if(start>end)return error(416)
  if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+s.size
  headers['Content-Length']=end-start+1
  res.writeHead(range?206:200,headers)
  if(req.method==='HEAD')return res.end()
  fs.createReadStream(p,{start,end}).on('error',()=>res.destroy()).pipe(res)
 })
}).listen(port,host,()=>console.log('赤月斬魂 V24.3.0 本機版  http://'+host+':'+port+'/   匯入角色  http://'+host+':'+port+'/#save   Ctrl+C 關閉'))
