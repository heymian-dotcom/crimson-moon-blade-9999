// Update cache keys and the current title without changing release history.
const fs=require('node:fs')
const path=require('node:path')
const version=process.argv[2]
if(process.argv.length!==3||!/^[1-9]\d*(?:\.\d+){0,2}$/.test(version)||version.split('.').some(n=>!Number.isSafeInteger(+n))){
 console.error('Usage: node tools/version.cjs 18')
 process.exit(1)
}
const files=['index.html','arena.html','play.js','drill.js','idle.js','save-desk.js','app.webmanifest','README.md']
const changes=files.map(name=>{
 const file=path.join(__dirname,'..',name)
 const source=fs.readFileSync(file,'utf8')
 let text=source
 if(name==='play.js'){
  const build=/const appBuild='[0-9.]+'/
  if(!build.test(text))throw Error('Missing appBuild')
  text=text.replace(build,"const appBuild='"+version+"'")
 }
 if(name!=='app.webmanifest'){
  if(!/[?&]v=\d+/.test(text))throw Error('Missing versioned URL in '+name)
  text=text.replace(/([?&]v=)\d+(?:\.\d+)*/g,(_,prefix)=>prefix+version)
 }
 if(['index.html','app.webmanifest','README.md'].includes(name)){
  const title=/赤月斬魂 · V\d+(?:\.\d+)*/
  if(!title.test(text))throw Error('Missing title in '+name)
  text=text.replace(title,'赤月斬魂 · V'+version)
 }
 return {file,source,text}
})
for(const {file,source,text} of changes)if(text!==source)fs.writeFileSync(file,text)
console.log('赤月斬魂 · V'+version)
