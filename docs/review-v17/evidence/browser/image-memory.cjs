const {open}=require('./lib.cjs'),fs=require('fs')
;(async()=>{
 const t=await open({size:'i15'}),{page,cdp}=t
 const size=()=>page.evaluate(()=>{let b=0,n=0;for(const k in art){const a=art[k];if(a?.naturalWidth){b+=a.naturalWidth*a.naturalHeight*4;n++}}return {n,mb:Math.round(b/1048576)}})
 console.log('開局已載入',JSON.stringify(await size()))
 // unlock every field, then tour them the way a long session would
 await page.evaluate(()=>{for(let n=0;n<36;n++)for(const p of 'fd')S.quests[p+n]={...newQuest(),wins:1,done:true,step:p==='f'?6:8,count:1}})
 for(const n of [6,12,18,24,30]){await page.evaluate(async n=>{G.enter(n);await preload()},n)}
 console.log('行晒六境之後',JSON.stringify(await size()))
 await page.evaluate(async()=>{for(const j of [1,2]){G.changeJob(j);await preload();for(let i=0;i<14;i++)await loadAsset('form'+i)}})
 console.log('加三職業同全部造型',JSON.stringify(await size()))
 await page.evaluate(async()=>{for(let i=0;i<18;i++){await loadAsset('strike'+i);await loadAsset('b'+(9+i))}for(let i=1;i<4;i++)await loadAsset('hunt'+i)})
 console.log('再加 18 隻異境王',JSON.stringify(await size()))
 const all=fs.readdirSync(require('path').join(__dirname,'../../../..')).filter(f=>f.endsWith('.webp')).concat(fs.readdirSync(require('path').join(__dirname,'../../../..')+'/a').filter(f=>f.endsWith('.webp')).map(f=>'a/'+f))
 const tot=await page.evaluate(async list=>{let b=0;const big=[];for(let i=0;i<list.length;i+=24){await Promise.all(list.slice(i,i+24).map(f=>new Promise(r=>{const a=new Image();a.onload=()=>{const s=a.naturalWidth*a.naturalHeight*4;b+=s;big.push([f,a.naturalWidth,a.naturalHeight,s]);r()};a.onerror=r;a.src=f})))}big.sort((x,y)=>y[3]-x[3]);return {mb:Math.round(b/1048576),big:big.slice(0,8).map(x=>x[0]+' '+x[1]+'×'+x[2]),n:big.length}},all)
 console.log('全部素材解碼後',JSON.stringify(tot))
 console.log('errors',t.errors.length,t.errors[0]||'');await t.browser.close()
})().catch(e=>{console.error('mem',e);process.exit(1)})
