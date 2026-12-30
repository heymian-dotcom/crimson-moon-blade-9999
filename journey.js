'use strict'
const journeyButton=()=>main('journey','江湖誌 · 今日一刀')
const journeyTabs=[]
const dayNumber=()=>Math.floor((Date.now()+28800000)/86400000)
let wakeHandle=null
async function wakeGame(){
 try{
  if(wakeHandle)await wakeHandle.release()
  else{
   wakeHandle=await navigator.wakeLock.request('screen')
   wakeHandle.onrelease=()=>{wakeHandle=null}
  }
  if(menu==='journey')journey()
 }catch{toast('裝置暫時唔支援保持亮屏')}
}
function journey(){
 const j=startJourney(S),c=j.chapter
 const condition=['',' · 破防處決一次','',' · 持有神器','',' · 三覺神器'][c]||''
 open('江湖誌','<small>'+(j.legend?'開荒元老　':'')+'赤魂 '+fmt(j.dust)+'　神鑄石 '+j.stones+'</small>'+
 '<h2>'+(c===6?'超凡 '+Math.max(0,S.level-180):'第 '+(c+1)+' 章'+(Number.isFinite(G.levelCap)?' · 上限 Lv.'+G.levelCap:''))+'</h2>'+
 (c<6?'<p>手動擊敗第 '+(6+c*6)+' 關尾王'+condition+(j.seals[c]?'（已斬王）':'')+(Number.isFinite(G.levelCap)?'<br>經驗 '+fmt(S.xp)+' · 突破後自動釋放':'')+'</p>':'')+
 levelHint()+
 (j.voucher?'<p>元老禮盒已到帳 · 赤魂 500、神器券一張。新神裝更罕有，舊裝照留。</p>':'')+
 main('blade','今日一刀 · '+(j.blade?.day===dayNumber()?3-j.blade.tries:3)+' 次機會')+
 journeyTabs.map(t=>button(t.key,t.name)).join('')+button('wake','保持亮屏 · '+(wakeHandle?'開':'關'))+
 button('diagnose','本機錯誤及玩法統計 · '+(j.diag?'開':'關'))+
 '<small>預設關閉。開啟後只在本機記錄錯誤次數、遊玩時間及擊殺增量，不上傳。關閉即清除。</small>'+
 (j.diag?'<p>'+j.diag.errors+' 次錯誤 · '+Math.floor(S.seconds-j.diag.start)+' 秒 · '+(S.k-j.diag.k)+' 擊殺</p>':''),'journey')
}
window.addEventListener('error',()=>{if(typeof S!=='undefined'&&S?.journey?.diag)S.journey.diag.errors++})
function journeyAction(k,i,z){
 if(k==='journey')journey()
 else if(k==='wake')wakeGame()
 else if(k==='diagnose'){
  const j=S.journey;j.diag=j.diag?null:{errors:0,start:S.seconds,k:S.k};journey()
 }else if(k==='blade')oneBlade()
 else if(k==='bladeShare')navigator.clipboard?.writeText(S.journey.blade.result).then(()=>toast('已複製')).catch(()=>toast('請手動複製戰績'))
 else return journeyTabs.some(t=>t.action(k,i,z))
 return true
}
function oneBlade(){
 const j=S.journey,day=dayNumber()
 if(j.blade?.day!==day)j.blade={day,tries:0,best:-1}
 const b=j.blade
 if(b.tries>=3){open('今日一刀','<p>'+b.result+'</p>'+button('bladeShare','複製戰績')+button('journey','江湖誌'));return}
 open('今日一刀','<small>點地移動 · 20 秒內按住拖向目標，放手出刀。連撞越多，分數越高。</small><canvas id="bladeBoard" width="640" height="470" style="width:100%;touch-action:none;border:1px solid #ba8d45"></canvas><p id="bladeTime"></p>','blade')
 const board=$('bladeBoard'),ctx=board.getContext('2d'),random=rng(day),hero={x:320,y:235}
 const points=[]
 while(points.length<50){
  const p={x:28+random()*584,y:28+random()*414}
  if(dist(hero,p)>55&&points.every(t=>dist(t,p)>31))points.push(p)
 }
 const walls=points.slice(0,10),mobs=points.slice(10),start=performance.now()
 const xy=e=>{const r=board.getBoundingClientRect();return {x:(e.clientX-r.left)*640/r.width,y:(e.clientY-r.top)*470/r.height}}
 let press,aim,ended=false
 board.onpointerdown=e=>{if(!press){board.setPointerCapture(e.pointerId);press={id:e.pointerId,t:performance.now()};aim=xy(e)}}
 board.onpointermove=e=>{if(e.pointerId===press?.id)aim=xy(e)}
 board.onpointercancel=()=>{press=aim=null}
 board.onpointerup=e=>{
  if(e.pointerId!==press?.id||ended)return
  aim=xy(e)
  const charge=clamp((performance.now()-press.t)/800,0,1)
  press=null
  if(charge<.25){if(walls.every(t=>dist(t,aim)>26))Object.assign(hero,aim);aim=null;return}
  ended=true;b.tries++
  const angle=Math.atan2(aim.y-hero.y,aim.x-hero.x)
  let chain=0,hits=0,wall=0
  const queue=[{...hero,depth:0}]
  for(const p of queue){
   for(let d=8;d<(p.depth?86:420*charge);d+=8){
    const at={x:p.x+d*Math.cos(angle),y:p.y+d*Math.sin(angle)}
    if(at.x<0||at.x>640||at.y<0||at.y>470||walls.some(w=>dist(w,at)<20)){if(p.depth)wall++;break}
    for(const m of mobs)if(!m.hit&&dist(m,at)<(p.depth?42:30+charge*35)){
     m.hit=true;hits++;chain=Math.max(chain,p.depth+1);queue.push({...m,depth:p.depth+1})
    }
   }
  }
  const score=100*hits+50*chain+20*wall
  if(score>b.best){b.best=score;b.result='赤月斬魂 今日一刀 #'+day+'　'+score+' 分 · '+hits+' 斬 · '+chain+' 連撞 · 撞牆 '+wall}
  j.shards=(j.shards||0)+hits;save(true)
  $('bladeTime').innerText=score+' 分 · '+hits+' 斬 · '+chain+' 連撞 · 撞牆 '+wall
  $('bladeTime').insertAdjacentHTML('afterend','<p>最佳　'+b.result+'</p>'+button('bladeShare','複製戰績')+button('journey','返回江湖誌'))
  draw()
 }
 function draw(){
  if(!board.isConnected)return
  ctx.fillStyle='#132326';ctx.fillRect(0,0,640,470)
  function dot(p,c,r){ctx.fillStyle=c;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill()}
  walls.forEach(w=>{ctx.fillStyle='#79644e';ctx.fillRect(w.x-15,w.y-15,30,30)})
  mobs.forEach(m=>dot(m,m.hit?'#fddd97':'#e46346',10));dot(hero,'#95ffdf',15)
  if(aim){ctx.strokeStyle='#ffdd7c';ctx.lineWidth=ended?14:4;ctx.beginPath();ctx.moveTo(hero.x,hero.y);ctx.lineTo(aim.x,aim.y);ctx.stroke()}
  if(ended)return
  const left=20-Math.floor((performance.now()-start)/1000)
  if(left<=0){journey();return}
  $('bladeTime').textContent=left+' 秒 · 蓄力 '+(press?Math.min(100,Math.floor((performance.now()-press.t)/8)):0)+'%'
  requestAnimationFrame(draw)
 }
 draw()
}
journeyTabs.push({key:'inheritance',name:'開荒紀念 · 單機傳承',action(k){
 if(k!=='inheritance')return false
 const receipt='MOON24-'+S.job+'-'+Math.min(8,G.form)
 open('開荒紀念','<p>傳承只提供本機測試世界的元老名銜。紀念碼只記錄職業及外觀階段，唔包含角色名、金幣、裝備或存檔密碼。</p><h2>'+receipt+'</h2>'+
 '<small>由你決定是否在本機測試版的「江湖 → 公告與郵件」輸入。原角色會留在此處。</small>'+
 (location.hostname==='127.0.0.1'?'<a class="wide" href="http://127.0.0.1:8310/" target="_blank" rel="noopener">本機測試世界</a>':'')+button('journey','返回江湖誌'))
 return true
}})
