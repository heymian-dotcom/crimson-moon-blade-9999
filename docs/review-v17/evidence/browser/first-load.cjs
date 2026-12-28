const {chromium}=require('playwright'),zlib=require('zlib')
;(async()=>{
 const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:393,height:659},deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await ctx.newPage()
 const cdp=await ctx.newCDPSession(p)
 await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:9e6/8,uploadThroughput:3e6/8})
 let raw={},gz={},n=0
 p.on('response',async r=>{try{const u=new URL(r.url());const ext=u.pathname.split('.').pop();const body=await r.body();n++;raw[ext]=(raw[ext]||0)+body.length;gz[ext]=(gz[ext]||0)+(['js','css','html','/'].includes(ext)||!ext?zlib.brotliCompressSync(body,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:5}}).length:body.length)}catch{}})
 const t0=Date.now();await p.goto('http://127.0.0.1:'+(process.env.PORT||8123)+'/')
 await p.waitForFunction(()=>{try{return ready}catch{return false}},null,{timeout:40000});const t1=Date.now()-t0
 await p.waitForTimeout(500)
 const kb=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k.length>12?'html':k,Math.round(v/1024)]))
 console.log('9 Mbps / 60 ms：可以開始',(t1/1000).toFixed(1)+'s','請求',n,'解壓 KB',JSON.stringify(kb(raw)),'壓縮後 KB',JSON.stringify(kb(gz)),'合計壓縮',Math.round(Object.values(gz).reduce((a,b)=>a+b)/1024)+'KB')
 await p.evaluate(()=>{action('select:0');action('enterRole')});await p.waitForTimeout(9000)
 console.log('入場 9 秒後 累計請求',n,'合計壓縮',Math.round(Object.values(gz).reduce((a,b)=>a+b)/1024)+'KB')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
