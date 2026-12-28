const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process')
test('multi-part upgrades replace all segments, detection rejects one stale URL and title',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'blade-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 fs.mkdirSync(path.join(root,'tools'))
 for(const file of ['index.html','arena.html','play.js','drill.js','idle.js','save-desk.js','app.webmanifest','README.md','tools/version.cjs'])
  fs.copyFileSync(file,path.join(root,file))
 function bump(v){return spawnSync(process.execPath,['tools/version.cjs',v],{cwd:root,encoding:'utf8'}).status}
 for(const v of ['18','18.1','18.1.1','18.2']){
  assert.equal(bump(v),0,v)
  assert.deepEqual([...require('../tools/version.cjs').versions(root)],[v])
 }
 const file=path.join(root,'idle.js')
 fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('?v=18.2','?v=18.1.1'))
 assert.equal(require('../tools/version.cjs').versions(root).size,2)
 assert.equal(bump('18.2'),0)
 const title=path.join(root,'README.md')
 fs.writeFileSync(title,fs.readFileSync(title,'utf8').replace(' · V18.2',' · V18.1'))
 assert.equal(require('../tools/version.cjs').versions(root).size,2)
 for(const v of ['.18','18.','18.0.0.1','18.1dev','-2','0'])assert.notEqual(bump(v),0,v)
})
