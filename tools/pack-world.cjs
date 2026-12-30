'use strict'
// node tools/pack-world.cjs <empty directory>
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const {load,hero}=require('../docs/review-v24-final/evidence/lib.cjs')
const target=path.resolve(process.argv[2])
if(fs.existsSync(target)&&fs.readdirSync(target).length)throw Error('Use a new directory')
fs.mkdirSync(target,{recursive:true})
const read=n=>fs.readFileSync(n,'utf8')
const write=(n,bytes)=>{
 const f=path.join(target,n)
 fs.mkdirSync(path.dirname(f),{recursive:true})
 fs.writeFileSync(f,bytes)
}
const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(n=>/^(?:(?:vendor|small|a)\/)?[^/]+\.(?:js|mjs|html|css|webmanifest|png|webp|mp4|mp3|svg)$/.test(n)&&n!=='netlify-missing.html')
for(const file of files)write(file,fs.readFileSync(file))
write("vendor/qrcode-LICENSE.txt",read("vendor/qrcode-LICENSE.txt"))
write('local.cjs',read('tools/local/local.cjs'))
write('README.txt',read('tools/local/README.txt'))
const worker=read('idle.js').replace(/importScripts\(([^)]+)\)/,(_,args)=>Array.from(args.matchAll(/'([^'?]+)(?:\?[^']*)?'/g),m=>read(m[1])).join('\n'))
const inline=s=>s.replace(/<\/script/gi,'<\\/script')
const offline=read('index.html')
 .replace(/<link rel="manifest"[^>]+>/,'')
 .replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="connect-src 'self' blob: data:; worker-src blob:">`)
 .replace(/<script type="module">import .*\n/,()=>'<script type="module">\n'+inline(read('engine.mjs'))+'\n')
 .replace(/<script src="play\.js[^"]+"><\/script>/,()=>'<script>'+inline(read('play.js')
  .replace("fetch('strikes.mp3')","fetch('data:audio/mpeg;base64,"+fs.readFileSync('strikes.mp3').toString('base64')+"')")
  .replace(/new Worker\('idle\.js[^']*'\)/,()=>'new Worker(URL.createObjectURL(new Blob(['+JSON.stringify(worker)+'],{type:"text/javascript"})))'))+'</script>')
write('Play.html',offline)
write('Import.html','<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=Play.html#save"><a href="Play.html#save">匯入角色</a>')
;(async()=>{
 const E=load({seed:790})
 for(let j=0;j<3;j++){
  const s=require('../docs/review-v24-final/evidence/data/natural/'+j+'-2h.json')
  const v=hero(E,{job:j,n:35,level:790,power:810,grade:5,rank:64}).s
  for(const [name,source] of [['Lv60',s],['Lv790-synthetic',v]]){
   const raw=JSON.stringify({...source,hasSeenForms:true,away:undefined})
   const file=await E.HeroArchive.pack(raw)
   if(await E.HeroArchive.unpack(file)!==raw)throw Error('archive mismatch')
   write('saves/'+name+'-'+['Warrior','Mage','Taoist'][j]+'.json',file)
   console.log(name,j,source.level,source.n)
  }
 }
 console.log(files.length,'runtime files',target)
})().catch(e=>{console.error(e);process.exitCode=1})
