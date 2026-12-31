'use strict'
// Shared by the in-game challenge and the standalone, storage-free trial.
class TideArena{
 static assets=['stride','sprint','swing','t3','form12','castle',...Array.from({length:9},(_,i)=>'hero'+i)]
 static skills=[[0,1,3,12],[4,5,7,13],[8,9,11,14]]
 static portraits=[8,13,5]
 static files(job){
  const jobs=job==null?[0,1,2]:[job]
  return [...this.assets,...jobs.flatMap(j=>['class'+j,'form'+this.portraits[j],...this.skills[j].map(i=>'sk'+i)])]
 }
 static jobs=['戰士','法師','道士']
 constructor(host,options){
  this.host=host;this.opts=options;this.disposed=false
  this.job=options.job;this.keys=new Set();this.held=new Set()
  this.muted=!!options.muted;this.clock=0;this.debt=0;this.phase='loading'
  this.budget=new FrameBudget(true)
  this.controller=new AbortController()
  this.previous=document.activeElement
  this.node=document.createElement('div')
  this.node.className='tide tdLite';this.node.setAttribute('role','dialog');this.node.setAttribute('aria-label','百人圍城')
  this.node.setAttribute('aria-modal','true')
  this.node.tabIndex=-1
  this.node.innerHTML='<div class="tdLoad"><b>百人圍城</b><span>集結敵軍…</span><button data-td="exit">返回</button></div>'
  host.appendChild(this.node)
  host.classList.add('tideActive')
  this.node.focus({preventScroll:true})
  this.images={}
  this.listen(this.node,'click',e=>{
   const a=e.target.closest('[data-td]')
   if(a){
    this.select(a.dataset.td)
    if(e.detail&&['auto','audio'].includes(a.dataset.td))this.node.focus({preventScroll:true})
   }
   const f=e.target.closest('[data-fire]')
   if(!e.detail&&f)this.press(f.dataset.fire)
  })
  this.listen(window,'keydown',e=>this.key(e,true),true)
  this.listen(window,'keyup',e=>this.key(e,false),true)
  this.listen(window,'blur',()=>this.pause())
  this.listen(document,'visibilitychange',()=>{if(document.hidden)this.pause()})
  this.listen(window,'resize',()=>this.fit())
  this.listen(this.node,'contextmenu',e=>e.preventDefault())
  this.listen(this.node,'pointerdown',e=>this.down(e))
  this.listen(this.node,'pointermove',e=>this.drag(e))
  for(const name of ['pointerup','pointercancel','lostpointercapture'])this.listen(window,name,e=>this.release(e),true)
  this.load()
 }
 listen(target,event,fn,capture=false){
  target.addEventListener(event,fn,{signal:this.controller.signal,capture})
 }
 query(key){return this.node.querySelector(key)}
 async load(){
  try{
   await Promise.all(TideArena.files(this.opts.pick?null:this.job).map(async name=>{
    const img=await this.opts.image(name)
    if(!img?.naturalWidth)throw Error('Missing '+name)
    this.images[name]=img
   }))
   if(this.disposed)return
   this.setup()
  }catch(error){
   if(this.disposed)return
   this.phase='failed'
   this.node.innerHTML='<div class="tdLoad"><b>戰場未能載入</b><span>請重新載入素材</span><button data-td="retry">再試</button><button data-td="exit">返回</button></div>'
   this.opts.error?.(error)
  }
 }
 setup(){
  this.node.innerHTML='<canvas class="tdBattle" aria-label="百人圍城，按住畫面或普攻連砍"></canvas>'+
   '<div class="tdShade"></div>'+
   '<div class="tdHeader">'+
    '<button class="tdProfile" data-td="profile"><img alt=""><span><b></b><i class="tdBar"><i></i></i><small></small></span></button>'+
    '<div class="tdScore"><em>百人圍城</em><div><b>0</b> 斬</div><small></small></div>'+
    '<div class="tdTools"><button data-td="audio" aria-label="音效"></button><button data-td="pause" aria-label="暫停"><i></i><i></i></button></div>'+
   '</div>'+
   '<div class="tdChain" hidden><b></b> 連斬<div><i></i></div></div>'+
   '<div class="tdBanner" hidden></div><div class="tdDanger" hidden></div>'+
   '<div class="tdHint"><b>按住「斬」開戰</b><span>一人迎戰 160 敵軍　·　倒地可再起一次</span></div>'+
   '<div class="tdBottom">'+
    '<div class="tdPad" aria-label="移動搖桿"><i></i></div>'+
    '<button class="tdAuto" data-td="auto" aria-pressed="false"><i aria-hidden="true">▶</i> 連砍</button>'+
    ['hit','guard','burst','rush'].map((id,i)=>'<button class="tdSkill" data-fire="'+id+'" aria-label="'+['按住連斬','格擋','滿怒無雙','衝刺'][i]+'"><img alt=""><i></i><b>'+['斬','擋','無雙','突'][i]+'</b><span></span></button>').join('')+
   '</div><div class="tdDialog" hidden></div>'
  this.ui={}
  for(const name of ['Battle','Dialog','Profile','Score','Chain','Banner','Danger','Hint','Pad','Auto'])this.ui[name]=this.query('.td'+name)
  this.ui.skills=Array.from(this.node.querySelectorAll('[data-fire]'))
  this.ui.audio=this.query('[data-td="audio"]')
  this.ui.bar=this.query('.tdBar i')
  this.ui.count=this.query('.tdScore b');this.ui.wave=this.query('.tdScore small')
  this.ui.life=this.query('.tdProfile small')
  this.ui.chain=this.query('.tdChain b');this.ui.time=this.query('.tdChain i')
  this.painter=new TidePainter(this.ui.Battle,this.images,!!this.opts.calm)
  this.restart(this.job)
 }
 restart(job){
  this.job=job;this.reset();this.auto=false;this.phase='ready';this.debt=0
  const {ui,images}=this,d=this.opts
  this.hideDialog();ui.Hint.hidden=false
  const {clientWidth:w,clientHeight:h}=this.node
  this.g=new TideBattle({job,width:w,height:h,seed:d.seed??(Math.random()*4294967296>>>0)})
  this.g.sound=key=>{if(!this.muted)d.sound?.(key)}
  this.ui.Profile.querySelector('img').src=images['class'+job].src
  this.ui.Profile.querySelector('b').textContent=TideArena.jobs[job]+(d.pick?' ▾':'')+'  Lv.'+d.level
  this.ui.Profile.setAttribute('aria-label',d.pick?'切換職業':'查看戰況')
  const icons=TideArena.skills[job]
  this.ui.skills.forEach((b,i)=>{b.querySelector('img').src=images['sk'+icons[i]].src})
  this.node.dataset.job=job
  this.fit()
  this.hud()
 }
 fit(){
  if(!this.painter||!this.g||this.disposed)return
  const w=this.node.clientWidth,h=this.node.clientHeight
  if(w<1||h<1)return
  const k=Math.max(.81,Math.min(1.42,Math.min(w,h)/393,Math.max(w,h)/615))
  this.node.style.fontSize=16*k+'px'
  if(w!==this.painter.width||h!==this.painter.height)this.g.resize(w,h)
  this.scaleBoard(w,h)
  this.painter.draw(this.g,this.clock)
 }
 scaleBoard(w,h){
  if(w&&h)this.painter.resize(w,h,this.g,this.budget.scale(w,h,1450000),this.budget.level===2)
 }
 reset(){
  this.held.clear();this.keys.clear();this.stick=null
  if(this.g){this.g.move(0,0);this.g.held=false}
  if(this.ui){
   this.ui.Pad.firstElementChild.style.transform=''
   for(const b of this.ui.skills)b.classList.remove('down')
  }
 }
 play(){
  if(this.phase!=='ready'&&this.phase!=='running')return false
  if(this.phase==='ready'){
   this.phase='running';this.ui.Hint.hidden=true
   this.opts.unlock?.()
  }
  return true
 }
 press(k){
  if(!this.play())return
  this.g.command(k)
  this.hud()
 }
 motion(){
  const has=(a,b)=>+(this.keys.has(a)||this.keys.has(b))
  this.g.move(has('d','arrowright')-has('a','arrowleft'),has('s','arrowdown')-has('w','arrowup'))
 }
 key(e,down){
  if(this.disposed||this.opts.locked?.())return
  if(down&&(e.ctrlKey||e.metaKey||e.altKey))return
  const k=e.key.toLowerCase(),mov=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']
  const fire=({' ':'hit',j:'hit',q:'guard',r:'burst',shift:'rush',k:'rush'})[k]
  if(down&&(k===' '||k==='shift')&&e.target.matches?.('button:focus-visible'))return
  if(k==='tab'&&down){
   const root=this.ui&&!this.ui.Dialog.hidden?this.ui.Dialog:this.node
   const buttons=Array.from(root.querySelectorAll('button')).filter(b=>b.getClientRects().length)
   if(!buttons.length)return
   const i=buttons.indexOf(document.activeElement)
   if(i<0||i===(e.shiftKey?0:buttons.length-1)){
    e.preventDefault()
    buttons[e.shiftKey?buttons.length-1:0].focus()
   }
   return
  }
  if(k!=='escape'&&k!=='f'&&!fire&&!mov.includes(k))return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(!down){
   this.keys.delete(k)
   if(this.g&&!this.stick)this.motion()
   return
  }
  if(k==='escape'){
   if(this.phase==='paused')this.select('resume')
   else if(['loading','over','failed'].includes(this.phase))this.select('exit')
   else this.pause()
   return
  }
  if(!this.g||this.ui.Dialog.hidden===false)return
  if(k==='f'){this.select('auto');return}
  this.keys.add(k)
  if(fire)this.press(fire)
  else if(this.play())this.motion()
 }
 down(e){
  if(this.disposed||this.opts.locked?.()||!this.g||!this.ui.Dialog.hidden||e.button!==0)return
  const target=e.target.closest('.tdPad,[data-fire],.tdBattle')
  if(!target)return
  e.preventDefault()
  try{target.setPointerCapture(e.pointerId)}catch{}
  if(target===this.ui.Pad){
   if(this.stick!=null||!this.play())return
   this.stick=e.pointerId;this.drag(e)
  }else{
   const k=target.dataset.fire||'hit'
   if(k==='hit')this.held.add(e.pointerId)
   target.classList.add('down');this.press(k)
  }
 }
 drag(e){
  if(e.pointerId!==this.stick)return
  const rect=this.ui.Pad.getBoundingClientRect(),x=e.clientX-rect.left-rect.width*.5,y=e.clientY-rect.top-rect.height*.5
  const d=Math.hypot(x,y),ratio=Math.min(1,rect.width*.36/(d||1))
  this.ui.Pad.firstElementChild.style.transform='translate('+x*ratio+'px,'+y*ratio+'px)'
  if(d>rect.width*.09)this.g.move(x,y)
  else this.g.move(0,0)
 }
 release(e){
  this.held.delete(e.pointerId)
  e.target.closest?.('.tdSkill,.tdBattle')?.classList.remove('down')
  if(this.stick===e.pointerId){this.stick=null;this.ui.Pad.firstElementChild.style.transform='';this.motion()}
 }
 pause(){
  if(!this.g||this.disposed||!['running','ready'].includes(this.phase))return
  this.pausedFrom=this.phase;this.phase='paused';this.reset();this.dialog()
 }
 hideDialog(){
  this.ui.Dialog.hidden=true
  this.node.focus({preventScroll:true})
 }
 dialog(){
  const g=this.g,over=g.over,d=this.ui.Dialog
  const btn=(k,t)=>'<button data-td="'+k+'">'+t+'</button>'
  const pick=this.opts.pick?'<div class="tdPick">'+TideArena.jobs.map((job,i)=>btn('job'+i,(this.job===i?'◆ ':'')+job)).join('')+'</div>':''
  d.innerHTML='<div class="tdReport"><div class="tdPoster"><small>百 人 圍 城</small><strong>'+(over?'力戰至終':'暫停迎敵')+'</strong></div>'+
   '<div class="tdResult">'+[[g.kills,'總斬殺'],[g.best,'最高連斬'],[g.generals,'斬將'],[g.counters,'反制']].map(([n,t])=>'<div><b>'+n+'</b><small>'+t+'</small></div>').join('')+'</div>'+
   (over?'':'<p>按住「斬」連擊，第三刀橫掃。見到綠圈撳「擋」反殺，滿怒放「無雙」。</p><small>移動 WASD　連擊 空白鍵　格擋 Q<br>　衝刺 Shift　無雙 R　連砍 F</small>')+
   '<div class="tdMain">'+btn(over?'restart':'resume',over?'再戰一場':'繼續迎戰')+btn('display',BattleDisplay.label())+'</div>'+
   (pick?'<small>轉職會重新開戰</small>'+pick:'')+
   (this.opts.leave?btn('exit','返回開紅大廳'):'')+'</div>'
  d.querySelector('.tdPoster').style.backgroundImage='linear-gradient(#10081155,#1d0e0ecc),url("'+this.images.castle.src+'")'
  d.hidden=false
  d.querySelector('.tdMain button').focus({preventScroll:true})
 }
 select(k){
  if(this.disposed||this.opts.locked?.())return
  if(k==='retry'&&this.phase==='failed'){this.phase='loading';this.load();return}
  if(k==='exit'){
   if(this.opts.leave){this.destroy();this.opts.leave()}
   else if(this.g)this.restart(this.job)
   else location.reload()
   return
  }
  if(!this.g)return
  if(k==='pause'||k==='profile')this.pause()
  else if(k==='display'&&(this.phase==='paused'||this.phase==='over')){
   BattleDisplay.fast=!BattleDisplay.fast
   this.budget=new FrameBudget(true)
   this.ui.Dialog.querySelector('[data-td="display"]').textContent=BattleDisplay.label()
   this.fit()
  }
  else if(k==='resume'&&this.phase==='paused'){
   this.phase=this.pausedFrom;this.hideDialog();this.opts.unlock?.()
  }else if(k==='restart'||(this.opts.pick&&/^job[012]$/.test(k))){
   this.restart(k==='restart'?this.job:+k.slice(-1))
  }else if(k==='auto'&&this.play()){
   this.auto=!this.auto
   if(this.auto)this.g.command('hit')
   this.hud()
  }else if(k==='audio'){
   this.muted=!this.muted
   this.opts.mute?.(this.muted)
   if(!this.muted){this.opts.unlock?.();this.g.cue('guard')}
   this.hud()
  }
 }
 hud(){
  const {g,ui}=this
  function set(o,s){s=String(s);if(o.textContent!==s)o.textContent=s}
  set(ui.count,g.kills)
  set(ui.wave,'第 '+g.wave+' 陣 · '+g.enemies.length+' 敵')
  ui.bar.style.transform='scaleX('+g.hp/100+')'
  set(ui.life,Math.ceil(g.hp)+'%　'+(g.risen?'已再起':'再起 ×1'))
  if(ui.Auto.getAttribute('aria-pressed')!==String(this.auto)){
   ui.Auto.setAttribute('aria-pressed',String(this.auto))
   ui.Auto.firstElementChild.textContent=this.auto?'':'▶'
  }
  if(ui.audio.dataset.off!==String(this.muted)){
   ui.audio.dataset.off=String(this.muted)
   ui.audio.setAttribute('aria-label',this.muted?'開啟音效':'關閉音效')
   ui.audio.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d="'+(this.muted?'M16 9L22 15M16 15L22 9':'M16 9Q19 12 16 15M19 6Q24 12 19 18')+'"/></svg>'
  }
  ui.Chain.hidden=g.combo<2
  set(ui.chain,g.combo);ui.time.style.transform='scaleX('+g.chainTime/3+')'
  const active=g.threat,can=active&&active.left<=.36
  ui.Danger.classList.toggle('now',!!can)
  ui.Danger.hidden=!active
  if(active)set(ui.Danger,can?'即刻擋！':'主將重擊　'+active.left.toFixed(1))
  const flash=g.fx.find(f=>f.kind==='perfect')||g.fx.find(f=>f.kind==='banner')
  const title=g.rising?'再起 · 滿怒':flash?.kind==='perfect'?'完美反殺':flash?flash.n+' 人斬':''
  set(ui.Banner,title);ui.Banner.hidden=!title
  ;[0,g.guardCd,g.burstCd,g.rushCd].forEach((cd,i)=>{
   const b=ui.skills[i],wait=i===2&&g.rage<100
   const shade=wait?1-g.rage/100:cd/[1,2.2,4.6,1.8][i]
   b.querySelector('i').style.transform='scaleY('+shade.toFixed(3)+')'
   set(b.querySelector('span'),cd>0?cd.toFixed(1):wait?Math.floor(g.rage)+'%':'')
   b.classList.toggle('charged',i===2&&!cd&&!wait||i===1&&!!can&&!cd)
  })
 }
 frame(dt){
  if(!this.g||this.disposed||document.hidden||this.opts.locked?.())return
  if(this.phase!=='ready'&&this.phase!=='running')return
  const g=this.g
  this.clock+=dt
  if(this.budget.sample(dt))this.scaleBoard(this.painter.width,this.painter.height)
  if(this.phase==='running'){
   this.debt+=Math.min(.18,dt)
   g.held=this.auto||!!this.held.size||this.keys.has(' ')||this.keys.has('j')
   while(this.debt>=1/30&&!g.over){g.step(1/30);this.debt-=1/30}
   // Cooldown text shows tenths. Keep the guard signal and charge immediate.
   const cue=g.threat?(g.threat.left<=.36?2:1):0
   const charged=g.rage>=100&&!g.burstCd
   if(!this.lastUI||this.clock-this.lastUI>=.095||g.over||cue!==this.cue||charged!==this.charged){
    this.hud();this.lastUI=this.clock;this.cue=cue;this.charged=charged
   }
  }
  if(this.clock-this.lastDraw<.014&&!g.over)return
  this.lastDraw=this.clock
  this.painter.draw(g,this.clock)
  if(g.over){this.phase='over';this.reset();this.dialog()}
 }
 destroy(){
  if(this.disposed)return
  this.disposed=true;this.controller.abort();this.node.remove();this.host.classList.remove('tideActive');this.reset()
  this.previous?.focus?.({preventScroll:true})
 }
}
