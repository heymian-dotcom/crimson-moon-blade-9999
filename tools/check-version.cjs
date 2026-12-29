const fs=require('node:fs'),path=require('node:path')
module.exports=root=>{
 const versions=new Set()
 for(const name of ['index.html','arena.html','play.js','idle.js','drill.js','save-desk.js','README.md','app.webmanifest']){
  const src=fs.readFileSync(path.join(root,name),'utf8')
  if(name==='play.js'&&src.includes('const appBuild='))versions.add(src.match(/const appBuild='([0-9.]+)'/)?.[1])
  if(name!=='app.webmanifest'){
   const keys=[...src.matchAll(/[?&]v=([\d.]+)/g)]
   if(!keys.length)versions.add('missing')
   for(const [,k] of keys)versions.add(k)
  }
  if(['index.html','app.webmanifest','README.md'].includes(name))versions.add(src.match(/赤月斬魂 · V([\d.]+)/)?.[1])
 }
 return versions
}
