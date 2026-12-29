'use strict'
// Run the same five-minute gate and three ten-hour simulations as the release
// check. An acceptance run must not overwrite the full release evidence.
const {execFileSync}=require('node:child_process')
const {mkdtempSync,rmSync}=require('node:fs')
const {tmpdir}=require('node:os')
const {join,resolve}=require('node:path')
const root=resolve(__dirname,'../..')
const dir=mkdtempSync(join(tmpdir(),'moon-afk-'))
try{
 const verify=join(root,'docs/review-v24-final/evidence/verify-24.1.mjs')
 execFileSync(process.execPath,[verify,'--only=1'],{
  cwd:root,stdio:'inherit',env:{...process.env,MOON_ROOT:root,MOON_OUT:dir}
 })
}finally{
 rmSync(dir,{recursive:true,force:true})
}
