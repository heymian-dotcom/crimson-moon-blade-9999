// Preload: gives `new Function(src)` bundles a sourceURL and records precise V8 coverage.
const fs=require('fs'),path=require('path'),{Session}=require('inspector')
const bodies=new Map();let n=0
let s;try{s=new Session();s.connect()}catch{module.exports={};return}
s.post('Profiler.enable');s.post('Profiler.startPreciseCoverage',{callCount:true,detailed:true})
const Orig=Function
globalThis.Function=new Proxy(Orig,{construct(t,args){
 const a=[...args],i=a.length-1,url='bundle-'+process.pid+'-'+(n++)+'.js'
 bodies.set(url,{args:a.slice(0,i).join(','),body:String(a[i])})
 a[i]=a[i]+'\n//# sourceURL='+url
 return Reflect.construct(t,a)
}})
process.on('exit',()=>{
 if(!bodies.size)return
 s.post('Profiler.takePreciseCoverage',(e,r)=>{
  const out=[]
  for(const x of r.result){const b=bodies.get(x.url);if(b)out.push({...b,functions:x.functions})}
  fs.writeFileSync(path.join(process.env.COVOUT,process.pid+'.json'),JSON.stringify(out))
 })
})
