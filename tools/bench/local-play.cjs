'use strict'
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const dir=path.resolve(process.argv[2])
;(async()=>{
 const b=await (process.env.WEBKIT?webkit:chromium).launch()
 try{
  for(const file of process.env.WEBKIT?[false]:[true,false]){
   const ctx=await b.newContext({viewport:{width:480,height:800}})
   const p=await ctx.newPage(),errors=[],external=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(!/^(?:https?:\/\/127\.0\.0\.1:24202\/|file:|blob:|data:)/.test(r.url()))external.push(r.url())})
   const url=file?pathToFileURL(path.join(dir,'Import.html')).href:'http://127.0.0.1:24202/#save'
   try{
    await p.goto(url)
    await p.waitForSelector('[data-op=vaultImport]',{timeout:20000})
    await p.locator('#saveFile').setInputFiles(path.join(dir,'saves','Lv790-synthetic-Warrior.json'))
    await Promise.all([p.waitForEvent('load'),p.locator('[data-op=vaultApply]').click()])
    await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!menu&&S.level===790)
    assert.equal(await p.evaluate(()=>!!window.transportFor),true)
    const prior=await p.evaluate(()=>S.equipped.map(v=>v.uid))
    await p.keyboard.down('a')
    await p.waitForFunction(()=>G.hero.x<=-14.7)
    await p.keyboard.up('a')
    await p.keyboard.press('z')
    await p.keyboard.down('Space')
    await p.waitForFunction(()=>G.roads.d.stars>=1&&G.roads.d.total>=1)
    await p.keyboard.up('Space')
    await ctx.setOffline(true)
    const snap=await p.evaluate(async()=>{
     save(true)
     const raw=localStorage.getItem(key),s=JSON.parse(raw)
     const archive=await HeroArchive.pack(raw)
     const restored=JSON.parse(await HeroArchive.unpack(archive))
     return {gear:s.equipped.map(v=>v?.uid),stars:s.roads.stars,k:s.roads.total,x:s.pos.x,hp:s.roads.state.hp,away:s.away.mode,valid:s.roads.id===restored.roads.id}
    })
    assert.ok(snap.valid&&snap.stars>=1&&snap.x<0&&!snap.away)
    assert.deepEqual(prior,snap.gear)
    await ctx.setOffline(false)
    const q=await ctx.newPage()
    await q.goto(file?pathToFileURL(path.join(dir,'Play.html')).href:'http://127.0.0.1:24202/')
    await q.waitForFunction(()=>typeof ready!=='undefined'&&ready&&G.roads.d.stars>=1&&G.hero.x<0&&S.level===790)
    await p.waitForFunction(()=>SaveDesk.locked)
    const locked=await p.evaluate(()=>SaveDesk.locked)
    const state=await q.evaluate(()=>({hp:G.hp,stars:G.roads.d.stars,x:G.hero.x,mode:S.away.mode,auto:G.auto,trained:!!tideGame}))
    assert.ok(locked&&!state.auto&&!state.mode&&!state.trained&&state.hp<=snap.hp)
    assert.deepEqual(errors,[]);assert.deepEqual(external,[])
    console.log(JSON.stringify({url,engine:b.browserType().name(),locked,snap,state,errors,external}))
   }catch(e){console.error(errors,external,await p.evaluate(()=>[location.href,document.body.innerText.slice(-240)]).catch(()=>''));throw e}
   finally{await ctx.close()}
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
