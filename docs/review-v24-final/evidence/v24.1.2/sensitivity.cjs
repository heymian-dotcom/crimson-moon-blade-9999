'use strict'
// Disable one rule at a time in a disposable copy. An assertion must fail in
// the targeted test, not during setup. No changes are made to the checkout.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync}=require('node:child_process'),assert=require('node:assert/strict')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tide-verify-'))
const root=path.resolve(__dirname,'../../../..'),test='tests/accept/v24.1.2.cjs'
const source=fs.readFileSync(path.join(root,'tide.js'),'utf8')
const rules=[
 ['在場人數','the arena starts full','i<152;i++','i<151;i++'],
 ['補位','a held attack','this.reinforce(i,e.rank)',''],
 ['第三擊橫掃','a held attack','++this.attacks%3','++this.attacks%4'],
 ['衝刺攻擊','dash cuts','this.cleave(\'rush\',a,1.33,3,end)',''],
 ['主將重擊','a timed parry','this.commander(dt)',''],
 ['反殺滿怒','a timed parry','this.counters++;this.rage=100','this.counters++'],
 ['無雙範圍','a held attack','this.direction,6.38,9','this.direction,.1,9'],
 ['再起庇護','the first lethal blow','this.cover=3','this.cover=0'],
 ['斷連斬','a long break','if(!this.chainTime)this.combo=0','']
]
function run(code,pattern){
 fs.writeFileSync(path.join(dir,'tide.js'),code)
 const out=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-name-pattern=^'+pattern,test],{cwd:dir,encoding:'utf8'})
 assert.equal(out.signal,null)
 assert(!out.error)
 assert.match(out.stdout,/^# tests 1$/m)
 return out
}
try{
 fs.mkdirSync(path.dirname(path.join(dir,test)),{recursive:true})
 fs.copyFileSync(path.join(root,test),path.join(dir,test))
 const checks=rules.map(([rule,pattern,phrase,replacement])=>{
  assert.equal(source.split(phrase).length,2,rule)
  const normal=run(source,pattern)
  assert.equal(normal.status,0,normal.stdout)
  const disabled=run(source.replace(phrase,replacement),pattern)
  assert.equal(disabled.status,1,disabled.stdout)
  assert.match(disabled.stdout,/ERR_ASSERTION/)
  return {rule,test:normal.stdout.match(/^# Subtest: (.*)$/m)[1],originalExit:normal.status,disabledExit:disabled.status}
 })
 console.log(JSON.stringify(checks,null,1))
}finally{fs.rmSync(dir,{recursive:true,force:true})}
