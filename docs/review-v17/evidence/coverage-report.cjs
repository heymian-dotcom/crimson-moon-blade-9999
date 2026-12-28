const fs=require('fs'),path=require('path')
const root=process.argv[2],dir=process.argv[3]
const files=fs.readdirSync(root).filter(f=>f.endsWith('.js'))
const text=Object.fromEntries(files.map(f=>[f,fs.readFileSync(path.join(root,f),'utf8')]))
const cov={},fns={}
for(const j of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
 for(const b of JSON.parse(fs.readFileSync(path.join(dir,j)))){
  // V8 wraps: (function anonymous(ARGS\n) {\nBODY\n})
  const head=('(function anonymous('+b.args+'\n) {\n').length
  for(const f of files){
   const at=b.body.indexOf(text[f]);if(at<0)continue
   const base=head+at,len=text[f].length
   const c=new Uint8Array(len).fill(1)
   // apply ranges outer->inner so nested zero-count blocks override
   const ranges=[]
   for(const fn of b.functions)for(const r of fn.ranges)ranges.push(r)
   ranges.sort((p,q)=>p.startOffset-q.startOffset||q.endOffset-p.endOffset)
   for(const r of ranges){
    const a=Math.max(0,r.startOffset-base),z=Math.min(len,r.endOffset-base)
    if(z>a)c.fill(r.count?1:0,a,z)
   }
   const m=cov[f]??=new Uint8Array(len)
   for(let i=0;i<len;i++)m[i]|=c[i]
   for(const fn of b.functions){
    const a=fn.ranges[0].startOffset-base;if(a<0||a>=len)continue
    if(fn.functionName){const F=(fns[f]??={});F[fn.functionName+'@'+a]=(F[fn.functionName+'@'+a]||0)+fn.ranges[0].count}
   }
  }
 }
}
let tot=0,hit=0;const rows=[]
for(const f of files){
 const lines=text[f].split('\n');let o=0,L=0,H=0
 for(const l of lines){
  const t=l.trim()
  if(t&&!t.startsWith('//')&&!t.startsWith('*')&&!t.startsWith('/*')){
   L++
   if(cov[f]){let ok=0,n=0;for(let i=o;i<o+l.length;i++)if(l[i-o]!==' '){n++;ok+=cov[f][i]};if(ok/n>.5)H++}
  }
  o+=l.length+1
 }
 tot+=L;hit+=H
 const F=fns[f]||{},un=Object.entries(F).filter(([,v])=>!v).map(([k])=>k.split('@')[0])
 rows.push([f,L,H,cov[f]?(100*H/L).toFixed(1)+'%':'未載入',Object.keys(F).length,un.length,un.slice(0,14).join(' ')])
}
rows.sort((a,b)=>b[1]-a[1])
for(const r of rows)console.log(r.join('\t'))
console.log('TOTAL',tot,hit,(100*hit/tot).toFixed(1)+'%')
