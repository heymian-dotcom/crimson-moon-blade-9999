// Shared by the updater and release acceptance. Read whole version tokens.
const fs=require('node:fs'),path=require('node:path')
const files=['index.html','arena.html','play.js','drill.js','idle.js','save-desk.js','app.webmanifest','README.md']
const titles=['index.html','app.webmanifest','README.md']
const url=/([?&]v=)(\d+(?:\.\d+)*)/g,title=/(赤月斬魂 · V)(\d+(?:\.\d+)*)/
function versions(root){
 const found=new Set()
 for(const name of files){
  const text=fs.readFileSync(path.join(root,name),'utf8')
  if(name!=='app.webmanifest'){
   const matches=[...text.matchAll(url)]
   if(!matches.length)throw Error('Missing versioned URL in '+name)
   for(const m of matches)found.add(m[2])
  }
  if(titles.includes(name)){
   const m=text.match(title)
   if(!m)throw Error('Missing title in '+name)
   found.add(m[2])
  }
 }
 return found
}
module.exports={versions}
if(require.main===module){
 const version=process.argv[2]
 if(process.argv.length!==3||!/^[1-9]\d*(?:\.(?:0|[1-9]\d*)){0,2}$/.test(version)||!version.split('.').every(v=>Number.isSafeInteger(+v))){
  console.error('Usage: node tools/version.cjs 18.1')
  process.exit(1)
 }
 const root=path.join(__dirname,'..')
 versions(root)
 for(const name of files){
  const file=path.join(root,name),source=fs.readFileSync(file,'utf8')
  let text=source.replace(url,(_,prefix)=>prefix+version)
  if(titles.includes(name))text=text.replace(title,(_,prefix)=>prefix+version)
  if(text!==source)fs.writeFileSync(file,text)
 }
 console.log('赤月斬魂 · V'+version)
}
