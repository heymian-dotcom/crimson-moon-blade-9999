const $=id=>document.getElementById(id),canvas=$('field'),ctx=canvas.getContext('2d'),pad=$('pad'),stick=pad.getContext('2d')
const storage='moon-guest-v1'
let token=localStorage[storage],socket,id,job=0,seq=0,dx=0,dy=0,held=false,paused=false
let frame,bag={},maps=[],me,selected=0,stamp=0,w,h,u,last=0,controls=[],effects=[],chat=[],noteTimer
const send=(kind,body={})=>{if(socket?.readyState===1)socket.send(JSON.stringify({kind,...body}))}
function note(text){$('note').textContent=text;clearTimeout(noteTimer);noteTimer=setTimeout(()=>$('note').textContent='',2600)}
function connect(){
 const ws=socket=new WebSocket('ws://'+location.host+'/world')
 ws.onopen=()=>send('login',{code:$('code').value,token,name:$('name').value,job})
 ws.onmessage=({data})=>{
  const a=JSON.parse(data)
  if(a.kind==='welcome'){
   id=a.id;token=localStorage[storage]=a.token;maps=a.maps
   $('gate').hidden=true;$('stage').hidden=false
   note(a.away?'離線收益　+'+a.away+' 金':'已連線 · 點選玩家或推動搖桿')
  }
  if(a.kind==='frame'){
   const old=me
   frame=a;me=a.players.find(p=>p.id===id);stamp=performance.now()
   if(!me)return
   if(old&&Math.hypot(old.px-me.x,old.py-me.y)<1){
    me.px=old.px;me.py=old.py
   }else{me.px=me.x;me.py=me.y}
   $('area').textContent=maps[a.map]+' · '+a.players.length+' 人'
   $('skill').textContent=me.cd?(me.cd/20).toFixed(1):['烈火','炎爆','召靈'][me.job]
   $('status').textContent='氣血 '+me.hp+'　金 '+(bag.coins||0)+'　斬 '+(bag.kills||0)
  }else if(a.kind==='bag')bag=a
  else if(a.kind==='note')note(a.text)
  else if(a.kind==='chat'){chat.push(a.name+'　'+a.text);$('feed').textContent=chat.slice(-3).join('\n')}
  else if(a.kind==='fx')effects.push({...a,born:performance.now()})
  else if(a.kind==='deleted'){delete localStorage[storage];location.reload()}
  else if(a.kind==='denied'){
   $('hint').textContent='測試碼、名號或訪客記錄有誤'
   $('gate').hidden=false
  }
 }
 ws.onclose=e=>{
  if(socket!==ws)return
  $('join').disabled=false
  if(e.code===4003)return
  if(e.code===4001){$('gate').hidden=false;$('hint').textContent='角色已在另一頁登入';return}
  note('連線中斷 · 正在重連');reset()
  setTimeout(()=>{if(socket===ws)connect()},1500)
 }
}
$('creation').hidden=!!token
if(token)$('join').textContent='繼續旅程'
for(const b of document.querySelectorAll('[data-job]'))b.onclick=()=>{
 job=+b.dataset.job
 document.querySelector('.selected')?.classList.remove('selected');b.classList.add('selected')
}
if(['127.0.0.1','localhost','[::1]'].includes(location.hostname)){$('login').hidden=false;$('localOnly').hidden=true}
$('login').onsubmit=e=>{e.preventDefault();if($('login').hidden)return;$('join').disabled=true;connect()}
function move(){send('move',{x:dx,y:dy,seq:++seq})}
function reset(){dx=dy=0;held=false;move()}
let pointer
function steer(e){
 const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,n=Math.max(25,Math.hypot(x,y))
 dx=x/n;dy=y/n;move()
}
pad.onpointerdown=e=>{pointer=e.pointerId;pad.setPointerCapture(pointer);steer(e)}
pad.onpointermove=e=>{if(e.pointerId===pointer)steer(e)}
pad.onlostpointercapture=()=>{pointer=null;dx=dy=0;move()}
const attack=skill=>send('attack',{skill,id:selected})
$('attack').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);held=true;attack(false)}
$('attack').onlostpointercapture=()=>held=false
$('guard').onpointerdown=()=>send('guard')
$('skill').onpointerdown=()=>attack(true)
document.addEventListener('gesturestart',e=>{if($('gate').hidden)e.preventDefault()},{passive:false})
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
setInterval(()=>{if(dx||dy)move();if(held)attack(false)},100)
function dialog(name){
 reset();$('title').textContent=name;$('body').replaceChildren()
 if(!$('modal').open)$('modal').showModal()
}
function line(text,tag='p'){
 const el=document.createElement(tag);el.textContent=text;$('body').append(el);return el
}
function button(text,fn){const b=line(text,'button');b.onclick=fn;return b}
function action(text,kind,args={}){button(text,()=>{send(kind,args);$('modal').close()})}
$('back').onclick=()=>$('modal').close()
$('talk').onclick=()=>{
 dialog('同圖傳音')
 const a=line('','input');a.placeholder='輸入訊息';a.maxLength=60
 const go=()=>{send('chat',{text:a.value});$('modal').close()}
 button('傳送',go);a.onkeydown=e=>{if(e.key==='Enter')go()};a.focus()
}
function panel(){
 dialog(me.name+' · '+maps[frame.map])
 line('金幣 '+bag.coins+'　斬妖 '+bag.kills+'　氣血 '+me.hp)
 for(const fn of controls)fn()
 for(const p of frame.players)if(p.id!==id){
  line(p.name+'　'+p.hp+' 氣血').className='group'
  if(bag.friends?.includes(p.id))line('已關注','small')
  else action('關注','friend',{id:p.id})
  action('邀請','invite',{id:p.id});action('接受組隊','accept',{id:p.id})
  button('選取',()=>{selected=p.id;$('modal').close();note('目標 · '+p.name)})
  action('封鎖','block',{id:p.id});action('舉報','report',{id:p.id})
 }
 button('刪除訪客帳號',()=>{
  dialog('永久刪除？');line('本機多人角色及裝備將被刪除，單機存檔不受影響。')
  action('確認刪除 '+me.name,'delete',{confirm:me.name})
 })
}
$('panel').onclick=panel
const images=new Map()
function asset(file){
 if(!images.has(file)){const img=new Image();img.src='/'+file+'.webp';images.set(file,img)}
 const img=images.get(file)
 return img.naturalWidth?img:null
}
let camX=0,camY=0
const X=x=>w/2+(x-camX)*u,Y=y=>h/2+(y-camY)*u*.76
function ring(c,x,y,r,color,line=2){
 c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.lineWidth=line;c.strokeStyle=color;c.stroke()
}
function label(text,x,y,color='#fff2cd'){
 ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#180d09';ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y)
}
function sprite(file,x,y,size){
 const a=asset(file)
 if(a)ctx.drawImage(a,x-size/2,y-size*.83,size,size*a.height/a.width)
}
function scenery(now){
 const theme=frame.map%6
 const tree=[4,18,9,22,24,5][theme],shrine=[0,19,14,21,8,17][theme]
 const tile=asset('a/t'+[1,0,3,6,2,4][theme]),stones=asset('a/t0')
 if(tile)for(let x=-4;x<=32;x+=4)for(let y=-4;y<=22;y+=4){
  if(X(x)>w||Y(y)>h||X(x+4)<0||Y(y+4)<0)continue
  ctx.drawImage(tile,X(x),Y(y),u*4+1,u*3.04+1)
 }
 const path=new Path2D()
 path.moveTo(X(2),Y(3));path.bezierCurveTo(X(10),Y(10),X(18),Y(3),X(23),Y(12))
 path.lineTo(X(23),Y(15));path.bezierCurveTo(X(17),Y(5),X(10),Y(13),X(1),Y(5))
 ctx.save();ctx.clip(path);ctx.globalAlpha=.46
 if(stones)for(let i=0;i<=24;i+=4)for(let j=0;j<=15;j+=4)ctx.drawImage(stones,X(i),Y(j),u*4+1,u*3.04+1)
 ctx.restore()
 const shade=ctx.createRadialGradient(w*.45,h*.46,30,w*.5,h*.5,Math.max(w,h)*.66)
 shade.addColorStop(0,'#00293212');shade.addColorStop(1,'#081117b0');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
 function prop(n,x,y,size){
  const px=X(x),py=Y(y)
  if(px<-size*u||px>w+size*u||py<0||py>h+size*u)return
  ctx.globalAlpha=Math.hypot(x-me.x,y-me.y)<1.7?.35:1
  sprite('a/a'+n,px,py,u*size);ctx.globalAlpha=1
 }
 for(let x=0;x<34;x+=2.25){prop(tree,x,1.4,3.4);prop(tree,x,23,3.4)}
 for(let y=2;y<23;y+=2){prop(tree,.25,y,3.4);prop(tree,31.8,y,3.4)}
 prop(shrine,4,4,4.4);prop(23,2.8,5.1,1.2);prop(23,5.3,5.1,1.2)
 prop(tree,2,9,3.6);prop(tree,11,4,4.6);prop(7,9.5,10.8,2.1);prop(6,20,9,2.5)
 prop(15,16,10,3.4);prop(25,28,17,2.8);prop(tree,14,18,4.3);prop(10,23,5,1.9)
 if(frame.map===maps.length-1){ring(ctx,X(16),Y(11),u*3,'#ffb439b0',3);label('赤月王座',X(16),Y(11),'#ffdf89')}
 ctx.fillStyle=['#ffd07199','#e9fbffab','#bb77f4ab','#ff865a99','#ffe6feaa','#7fe0ffa6'][theme]
 for(let i=0;i<30;i++)ctx.fillRect((i*197+now*.012)%w,(h+i*371+now*.017)%h,2,2)
}
function render(now){
 requestAnimationFrame(render)
 if(!me||!frame)return
 const dt=Math.min(.05,(now-last)/1000);last=now
 w=innerWidth;h=innerHeight;u=Math.max(36,Math.min(64,Math.min(w,h)/9))
 const px=Math.min(2,devicePixelRatio)
 if(canvas.width!==Math.round(w*px)||canvas.height!==Math.round(h*px)){canvas.width=Math.round(w*px);canvas.height=Math.round(h*px)}
 ctx.setTransform(px,0,0,px,0,0)
 const t=Math.min(.2,Math.max(0,(now-stamp)/1000))
 me.px+=dx*dt*4.6+(me.x+t*dx*4.6-me.px)*.18
 me.py+=dy*dt*4.6+(me.y+t*dy*4.6-me.py)*.18
 ctx.fillStyle='#171917';ctx.fillRect(0,0,w,h)
 const marginX=Math.min(16,w/2/u),marginY=Math.min(11,h/2/u/.76)
 camX=Math.max(marginX,Math.min(32-marginX,me.px))
 camY=Math.max(marginY,Math.min(22-marginY,me.py))
 scenery(now)
 for(const o of frame.loot){ring(ctx,X(o.x),Y(o.y),8,'#f8bc3e',5);label('金',X(o.x),Y(o.y)+4)}
 for(const m of frame.mobs)if(m.wind){
  const x=X(m.target.x),y=Y(m.target.y),r=(m.boss?3.3:1.6)*u
  ctx.fillStyle='#e8473844';ctx.beginPath();ctx.ellipse(x,y,r,.76*r,0,0,7);ctx.fill()
  ctx.strokeStyle='#ff7651';ctx.lineWidth=2;ctx.stroke()
  label('避開',x,y)
 }
 for(const a of [...frame.mobs,...frame.players].sort((a,b)=>a.y-b.y)){
  const player=a.job!=null,x=X(a.px??a.x),y=Y(a.py??a.y),size=u*(player?1.64:a.boss?2.65:1.1)
  if(x<-size||x>w+size||y<-size||y>h+size)continue
  ctx.fillStyle='#0007';ctx.beginPath();ctx.ellipse(x,y,size*.34,size*.105,0,0,7);ctx.fill()
  if(a.guard||a===me||player&&a.id===selected)ring(ctx,x,y-size*.28,size*.5,a.guard?'#98efff':a===me?'#ffe68799':'#ff5441')
  sprite(player?'hero'+(a.job*3+Math.min(2,a.rank||0)):a.boss?'b'+frame.map:'a/m'+((a.id%3+frame.map*3)%36),x,y+Math.sin(now*.006+a.id)*1.6,size)
  if(player||a.boss)label((a.heritage!=null?'元老 · ':'')+(a.name||'赤月領主'),x,y-size*.9-8,a.red?'#ff6f55':a===me?'#ffdc7c':'#d3edff')
  ctx.fillStyle='#291514';ctx.fillRect(x-22,y-size*.9,44,4);ctx.fillStyle=player?'#60e9b9':'#f54936';ctx.fillRect(x-22,y-size*.9,44*a.hp/(a.max||500),4)
 }
 effects=effects.filter(a=>now-a.born<480)
 for(const a of effects){
  const x=X(a.x),y=Y(a.y),q=Math.max(0,(now-a.born)/480)
  ctx.globalAlpha=1-q;ctx.lineWidth=6;ctx.beginPath()
  ctx.arc(x,y-u*.45,u*(.35+q)*(a.fx==='skill'?2:1),q*4,q*4+(a.fx==='hit'?2.9:6.28))
  if(a.fx==='skill'||a.fx==='impact'){
   const size=u*(a.fx==='skill'?2.7:1.9)*(1-q*.45)
   const source=frame.players.find(v=>v.id===a.id)
   const from=source?X(source.x):x-size*.6
   const fromY=source?Y(source.y):y-size*1.7
   ctx.save();ctx.globalCompositeOperation='lighter'
   ctx.fillStyle=a.fx==='skill'?'#ffa534':'#ef462d'
   for(let i=0;i<12;i++){
    const angle=i*2.3999
    ctx.fillRect(x+Math.cos(angle)*q*size,y-u*.35+Math.sin(angle)*q*size*.75,5*(1-q),8)
   }
   ctx.beginPath();ctx.moveTo(from,fromY-u*.55);ctx.quadraticCurveTo(x+size*.3,y-size*.9,x,y-u*.45)
   ctx.strokeStyle='#ffc558';ctx.lineWidth=13*(1-q);ctx.stroke();ctx.lineWidth=4;ctx.strokeStyle='#ffffdc';ctx.stroke();ctx.restore()
   ctx.beginPath();ctx.arc(x,y-u*.4,size*q,0,Math.PI*2)
  }
  ctx.strokeStyle=a.fx==='impact'?'#f64523':a.fx==='guard'?'#80e8ff':'#ffca62';ctx.stroke()
  if(a.d)label('-'+a.d,x,y-u*(1+q),'#ffdc6f')
 }
 ctx.globalAlpha=1
 stick.clearRect(0,0,280,280)
 for(const r of [132,116])ring(stick,140,140,r,'#ffe8ab88',3)
 stick.beginPath();stick.arc(140+dx*62,140+dy*62,53,0,7);stick.fillStyle='#1b1414c9';stick.fill();stick.stroke()
}
canvas.onpointerdown=e=>{
 if(!me)return
 const t=frame.players.find(p=>p!==me&&Math.hypot(X(p.x)-e.clientX,Y(p.y)-e.clientY-u*.5)<u)
 selected=t?.id||0
 if(t)note('目標 · '+t.name)
}
requestAnimationFrame(render)
controls.push(()=>{
 line('熱度 '+bag.heat+'　斬將 '+bag.slain+'　'+(me.party?'隊伍 #'+me.party:'獨行'))
 action(me.red?'收刀':'開紅','red');if(me.party)action('離隊','leave')
 button('傳送',()=>{
  dialog('選擇野外地圖')
  line('第一張為庇護區。每圖東方有一隻世界首領，擊殺後 60 秒重生。')
  maps.forEach((name,map)=>action(name,'travel',{map}))
 })
 button('行囊',()=>{
  dialog('裝備帳本')
  line('自動穿上未寄賣的最強一件，列出首 24 件。每三隻怪掉靈兵，首領掉神兵。')
  for(const v of bag.items)line('#'+v.id+'　'+(v.rank>1?'神兵':'靈兵')+' · 攻擊 +'+v.power+(v.listed?' · 寄賣中':''))
 })
})
controls.push(()=>{
 button('行會攻城',()=>{
  dialog('赤月峰 · 城主爭奪')
  if(!bag.clan){
   const a=line('','input');a.maxLength=8;a.placeholder='新行會名（2 至 8 字）'
   button('創立行會',()=>{send('guild',{name:a.value});$('modal').close()})
   for(const g of bag.guilds)action('加入 '+g.name,'guild',{guild:g.id})
   button('更新名單',()=>{send('refresh');$('modal').close()})
  }else{
   line('行會 #'+bag.clan+'　入場即開紅。先擊殺五隻怪物，然後守住赤月峰中心王座 30 秒。每場最長 25 分鐘。')
   action('參戰','siege')
  }
  line('本季英傑').className='group'
  for(const r of bag.top)line(r.name+'　'+r.score+' 分')
 })
 button('交易',()=>{
  dialog('交易行 · '+bag.silver+' 銀票')
  line('稅率 8%　新帳號首七日不可交易。面交請先選取附近玩家。')
  if(!bag.market)line('市場封存 · 尚待連續十四日對帳及覆核')
  if(bag.trade||bag.market){
   const price=line('','input');price.type='number';price.value='100'
   for(const v of bag.items)if(!v.listed){
    const create=id=>{send('offer',{item:v.id,price:Number(price.value),id});$('modal').close()}
    if(bag.market)button('寄賣 #'+v.id,()=>create(0))
    if(bag.trade&&selected)button('面交 #'+v.id,()=>create(selected))
   }
  }
  for(const o of bag.offers){
   const own=o.seller===id
   action((own?'撤單':'買入')+' #'+o.item+' · '+o.price,own?'withdraw':'buy',{order:o.id})
  }
  button('更新掛單',()=>{send('refresh');$('modal').close()})
 })
})
controls.push(()=>{
 button('公告與郵件',()=>{
  dialog('江湖驛站')
  for(const e of bag.events)line(e.title+(e.kind==='festival'?' · 斬妖加送銀票':''))
  if(!bag.events.length)line('暫無活動')
  line('信箱 · 最近 20 封').className='group'
  for(const m of bag.letters)line(new Date(m.sent).toLocaleDateString()+'　'+m.text)
  if(!bag.letters.length)line('未收到新信')
  button('更新',()=>{send('refresh');$('modal').close()})
  if(!bag.cosmetic){
   line('開服六十日內，可輸入單機江湖誌提供的紀念碼。只領名銜，不移轉戰力。').className='group'
   const r=line('','input');r.placeholder='單機紀念碼'
   button('傳承一次',()=>{send('inherit',{receipt:r.value.trim()});$('modal').close()})
  }else line('已領元老名銜')
 })
})
