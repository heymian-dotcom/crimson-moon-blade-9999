const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
require('node:test')('multi-segment bump and a stale worker',()=>{
 const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'version-'))
 try{
  fs.mkdirSync(dir+'/tools')
  for(const f of ['tools/version.cjs','index.html','arena.html','play.js','idle.js','drill.js','save-desk.js','README.md','app.webmanifest'])fs.copyFileSync(f,dir+'/'+f)
  const read=()=>[...require('../tools/check-version.cjs')(dir)]
  for(const v of ['18.1','18.1.1','18.2']){
   require('child_process').execFileSync(process.execPath,[dir+'/tools/version.cjs',v]);assert.deepEqual(read(),[v])
  }
  fs.writeFileSync(dir+'/idle.js','?v=18.1.1')
  assert.equal(read().length,2)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
