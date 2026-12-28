// What happens after one unexpected exception inside a frame?
const {open}=require('./lib.cjs')
;(async()=>{
 const t=await open({size:'i15'})
 const {page}=t
 await page.evaluate(()=>{toggleAuto(1)});await page.waitForTimeout(1500)
 const a=await page.evaluate(()=>S.seconds)
 await page.evaluate(()=>{const o=P.draw.bind(P);let n=0;P.draw=dt=>{if(!n++)throw Error('injected once');return o(dt)}})
 await page.waitForTimeout(3000)
 const b=await page.evaluate(()=>S.seconds);await page.waitForTimeout(3000)
 const c=await page.evaluate(()=>({s:S.seconds,stored:JSON.parse(localStorage.getItem('crimson-six-v2')).seconds,visibleWarning:[...document.querySelectorAll('#toast,#tabLock,#shade')].map(e=>e.id+':'+(!e.hidden&&e.textContent.trim().slice(0,20)))}))
 console.log('seconds before',a.toFixed(1),'3s after exception',b.toFixed(1),'6s after',c.s.toFixed(1),'last stored',c.stored.toFixed(1),'UI',c.visibleWarning,'pageerrors',t.errors.length)
 await t.browser.close()
 // corrupt but parseable save: does the game recover?
 const {chromium}=require('playwright')
 const br=await chromium.launch(),ctx=await br.newContext({viewport:{width:393,height:659}})
 const bad={v:2,chosen:true,n:0,raid:false,hard:false,level:50,xp:0,gold:5,jade:5,k:10,boss:0,seconds:10,equipped:[{job:0,set:99,slot:0,grade:5,rank:1,power:5,mod:0},null,null,null,null,null],forge:[0,0,0,0,0,0],library:{},bag:[],quests:{},drops:0,wild:{},pet:6}
 await ctx.addInitScript(s=>localStorage.setItem('crimson-six-v2',s),JSON.stringify(bad))
 const p=await ctx.newPage(),er=[];p.on('pageerror',e=>er.push(String(e).slice(0,120)))
 await p.goto('http://127.0.0.1:'+(process.env.PORT||8123)+'/');await p.waitForTimeout(7000)
 console.log('bad save -> splash still visible:',await p.evaluate(()=>!document.getElementById('splash').hidden),'errors',er.slice(0,2))
 await br.close()
})().catch(e=>{console.error(e);process.exit(1)})
