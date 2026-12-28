const {chromium}=require('playwright')
const URL='http://127.0.0.1:'+(process.env.PORT||8123)+'/'
const sizes={se:[375,667],i15:[393,659],pro_max:[430,739],se_land:[667,375],i15_land:[852,393],max_land:[932,430]}
async function open({size='i15',save=null,hash='',query='',dsf=2,throttle=0,job=0,choose=true,reduced=false}={}){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--autoplay-policy=no-user-gesture-required']})
 const [width,height]=sizes[size]||size
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dsf,isMobile:true,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference',
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'})
 if(save)await ctx.addInitScript(s=>{if(!localStorage.getItem('crimson-six-v2'))localStorage.setItem('crimson-six-v2',s)},typeof save==='string'?save:JSON.stringify(save))
 const page=await ctx.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(String(e.stack||e).slice(0,400)))
 page.on('requestfailed',r=>{if(!r.url().includes('.mp3'))errors.push('requestfailed '+r.url())})
 const cdp=await ctx.newCDPSession(page)
 await page.goto(URL+query+hash,{waitUntil:'load'})
 await page.waitForFunction(()=>{try{return ready===true}catch{return false}},null,{timeout:20000})
 if(!save&&choose&&!query.includes('drill')){
  await page.evaluate(j=>{action('select:'+j);action('enterRole')},job)
 }
 if(throttle)await cdp.send('Emulation.setCPUThrottlingRate',{rate:throttle})
 return {browser,ctx,page,cdp,errors,width,height}
}
module.exports={open,sizes,URL,shots:require('os').tmpdir()+'/'}
