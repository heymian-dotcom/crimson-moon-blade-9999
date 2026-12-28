// Read-only static server for the repository.
const http=require('http'),fs=require('fs'),path=require('path'),root=require('path').join(__dirname,'../../../..')
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4','.webmanifest':'application/manifest+json'}
http.createServer((q,r)=>{
 let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html'
 const f=path.join(root,path.normalize(p));if(!f.startsWith(root+'/')||f.includes('/.git')){r.writeHead(403);r.end();return}
 fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)})
}).listen(process.env.PORT||8123,'127.0.0.1',()=>console.log('up'))
