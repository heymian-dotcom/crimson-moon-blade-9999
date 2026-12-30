// Run from the repository root. Only reads the manifest and public game files.
// Use NODE_USE_ENV_PROXY=1 on recent Node releases behind a system proxy.
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
const sites={
 local:null,
 pages:'https://heymian-dotcom.github.io/crimson-moon-blade-9999/',
 netlify:'https://crimson-moon-blade-9999.netlify.app/'
}
const site=process.argv[2]||'local'
assert.ok(Object.hasOwn(sites,site),'Expected local, pages or netlify')
// The default still checks the original V24.1 deployment.
const version=process.argv.find(v=>v.startsWith('--release='))?.slice(10)??'24.1'
assert.match(version,/^\d+(?:\.\d+){0,2}$/)
const {release,sha256}=JSON.parse(await readFile('releases/v'+version+'.json','utf8'))
assert.equal(release,'V'+version)
const hash=data=>createHash('sha256').update(data).digest('hex')
const first=['index.html','app.webmanifest','play.js','field.js','idle.js','style.css']
const remaining=Object.keys(sha256).filter(file=>!first.includes(file))
const results=[]
async function check(file){
 const key=file||'index.html'
 let data
 if(site==='local')data=await readFile(key)
 else{
  const url=new URL(file,sites[site])
  assert.ok(url.href.startsWith(sites[site]))
  if(!process.argv.includes('--plain'))url.searchParams.set('v',release.slice(1))
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(45000)})
  assert.equal(response.status,200,file+' HTTP '+response.status)
  data=Buffer.from(await response.arrayBuffer())
 }
 const raw=hash(data)
 // Netlify may insert a single hosting attribution after <meta charset>.
 // Never strip arbitrary HTML comments or rewrite scripts.
 if(site==='netlify'&&key.endsWith('.html')&&raw!==sha256[key]){
  data=Buffer.from(data.toString('utf8').replace(/<!-- This site is hosted on Netlify\.[^<>]+?Netlify hosting facts for this site: [^<>]+? -->\n/,''))
 }
 const checked=hash(data)
 const row={file:file||'/',ok:checked===sha256[key],sha256:checked}
 if(raw!==checked)row.beforeHostingCommentRemoval=raw
 if(key==='index.html')row.title=data.toString('utf8').match(/<title>([^<>]+)<\/title>/)?.[1]
 return row
}
async function group(files){
 for(let i=0;i<files.length;i+=5){
  const batch=files.slice(i,i+5)
  results.push(...await Promise.all(batch.map(file=>check(file).catch(err=>({file:file||'/',ok:false,error:err.message})))))
 }
}
await group(site==='local'?first:['',...first])
if(results.every(r=>r.ok)&&!process.argv.includes('--fast'))await group(remaining)
const failed=results.filter(r=>!r.ok).map(r=>r.file)
console.log(JSON.stringify({site,release,title:results[0].title,matched:results.length-failed.length,checked:results.length,failed,results},null,2))
if(failed.length)process.exitCode=1
