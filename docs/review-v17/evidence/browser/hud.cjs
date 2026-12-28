const {open,shots,sizes}=require('./lib.cjs')
const states={
 '野外':async p=>{},
 '野外爭王':async p=>{await p.evaluate(()=>enterField(0));await p.waitForFunction(()=>!!G.contest&&!menu,null,{timeout:9000})},
 '開紅混戰':async p=>{await p.evaluate(()=>{const r=G.social.street;r.arm();const v=G.nearest(G.social.list,G.hero,v=>r.hostile(v));Object.assign(v,G.land.closest({x:G.hero.x+2,y:G.hero.y}));r.engage(v)})},
 '攻城戰':async p=>{await p.evaluate(()=>{G.social.join(0);G.social.fill();G.social.siege(1,false);G.cancel()})},
 '擂台':async p=>{await p.evaluate(()=>{G.social.ringStart()})},
 '六王試煉':async p=>{await p.evaluate(()=>startKing({region:0,rank:0,seal:0,mode:'single'}));await p.waitForFunction(()=>!!crownFight&&!menu,null,{timeout:15000})}
}
const only=process.argv[2].split(',')
;(async()=>{
 for(const size of only)for(const [name,go] of Object.entries(states)){
  const t=await open({size,job:0})
  try{
   await t.page.evaluate(()=>{G.invul=1e9})
   await go(t.page);await t.page.waitForTimeout(700)
   const r=await t.page.evaluate(()=>{
    const W=innerWidth,H=innerHeight
    const list=[...document.querySelectorAll('#play button,#joystick')].filter(e=>{
     if(e.closest('#shade'))return false
     const b=e.getBoundingClientRect(),c=getComputedStyle(e);return b.width>4&&b.height>4&&c.visibility!=='hidden'&&c.pointerEvents!=='none'&&c.opacity>.05&&e.offsetParent!==null})
    const label=e=>(e.id||e.dataset.op)+'「'+(e.innerText||e.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim().slice(0,8)+'」'
    const small=[],blocked=[],off=[]
    for(const e of list){
     const b=e.getBoundingClientRect(),cx=b.x+b.width/2,cy=b.y+b.height/2
     if(b.left<-1||b.top<-1||b.right>W+1||b.bottom>H+1)off.push(label(e)+' '+[b.left,b.top,b.right,b.bottom].map(Math.round))
     if(Math.min(b.width,b.height)<40)small.push(label(e)+' '+Math.round(b.width)+'×'+Math.round(b.height))
     let bad=0,who=new Set()
     for(const [dx,dy] of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]]){
      const top=document.elementFromPoint(cx+dx*b.width,cy+dy*b.height)
      if(top&&top!==e&&!e.contains(top)){const o=top.closest('button,#joystick,section,div');bad++;who.add(o?(o.id||o.className||o.dataset.op||o.tagName):top.tagName)}
     }
     if(bad)blocked.push(label(e)+' '+bad+'/5 被 '+[...who]+' 遮')
    }
    // grid coverage of any HUD hit area
    let n=0,hit=0
    for(let x=4;x<W;x+=8)for(let y=4;y<H;y+=8){n++;const o=document.elementFromPoint(x,y);if(o&&o.id!=='game'&&o.id!=='play')hit++}
    return {n:list.length,small,blocked,off,cover:Math.round(100*hit/n)}
   })
   console.log(size,sizes[size].join('×'),name,'按鈕',r.n,'佔畫面',r.cover+'%',r.small.length?'\n   細過40px: '+r.small.join('; '):'',r.blocked.length?'\n   遮擋: '+r.blocked.join('; '):'',r.off.length?'\n   出界: '+r.off.join('; '):'',t.errors.length?'\n   ERR '+t.errors[0]:'')
   await t.page.screenshot({path:shots+'hud-'+size+'-'+Object.keys(states).indexOf(name)+'.png'})
  }catch(e){console.log(size,name,'FAIL',String(e).slice(0,200))}
  await t.browser.close()
 }
})()
