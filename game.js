'use strict'
const $=id=>document.getElementById(id),el=(id,v)=>$(id).textContent=v,html=(id,v)=>$(id).innerHTML=v
const key='moonblade-1',base={wins:0,stage:0,cycle:0,gold:1280,jade:30,forge:0,items:{},gear:[null,null,null,null,null],choices:[],mute:false,record:0}
let S=base
try{S={...base,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
let noSave=false
function save(){try{localStorage.setItem(key,JSON.stringify(S))}catch{noSave=true}}
let B,hold=false,paused=false,modal='',msgTime=0,ac,noise,clock=0,W,H,D,anchor,foe
const c=$('fx').getContext('2d'),vfx=[],random=Math.random,music=$('music')
function audioStart(){
 if(S.mute||document.hidden)return
 try{
 if(!ac){
 ac=new (window.AudioContext||window.webkitAudioContext)()
 noise=ac.createBuffer(1,Math.floor(ac.sampleRate*.45),ac.sampleRate)
 let data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=random()*2-1
 }
 if(ac.state!=='running')ac.resume().catch(()=>{})
 if(music.paused){
 if(!music.linked&&ac.createMediaElementSource){
 const bgGain=ac.createGain();bgGain.gain.value=.23;ac.createMediaElementSource(music).connect(bgGain);bgGain.connect(ac.destination);music.linked=true
 }
 if(!music.linked)music.volume=.21
 music.play().catch(()=>{})
 }
 }catch{}
}
function sfx(kind){
 if(S.mute||!ac||!noise)return
 const t=ac.currentTime
 function play(f,end,d,g,type='sine',delay=0){
 const a=t+delay,o=type==='noise'?ac.createBufferSource():ac.createOscillator(),vol=ac.createGain()
 let src=o
 if(type==='noise'){o.buffer=noise;src=ac.createBiquadFilter();src.type='bandpass';o.connect(src)}
 else o.type=type
 src.frequency.setValueAtTime(f,a);src.frequency.exponentialRampToValueAtTime(end,a+d)
 vol.gain.setValueAtTime(.001,a);vol.gain.linearRampToValueAtTime(g,a+.012);vol.gain.exponentialRampToValueAtTime(.001,a+d)
 src.connect(vol);vol.connect(ac.destination);o.start(a);o.stop(a+d+.01)
 }
 if(kind==='gold'){[882,1323,1764,2646].forEach((x,i)=>play(x,x,.55,.06,'sine',i*.075));return}
 if(kind==='shield'){play(1400,1100,.46,.07);play(2100,1700,.55,.05);return}
 if(kind==='slash'){play(4200,430,.18,.32,'noise');play(180,55,.14,.25,'triangle',.03);play(1300+random()*700,880,.18,.045);return}
 play(140,32,.42,.48);play(3000,100,.42,.56,'noise')
}
function soundIcon(){html('sound','<svg viewBox="0 0 32 32"><path d="M4 12h5l7-6v20l-7-6H4z" fill="currentColor"/><path d="'+(S.mute?'M21 12l8 8m0-8-8 8':'M20 10q6 6 0 12M24 6q10 10 0 20')+'"/></svg>');$('sound').ariaLabel=S.mute?'開啟聲音':'靜音'}
$('sound').onclick=()=>{S.mute=!S.mute;save();if(S.mute)music.pause();else audioStart();soundIcon()}
function fit(){
 const r=$('game').getBoundingClientRect();W=r.width;H=r.height;D=Math.min(2,devicePixelRatio||1)
 $('fx').width=W*D;$('fx').height=H*D;c.setTransform(D,0,0,D,0,0)
 function point(id){let a=$(id),w=Math.min(a.offsetWidth,a.offsetHeight);return {x:a.offsetLeft+a.offsetWidth/2,y:a.offsetTop+a.offsetHeight-w*.46,w}}
 anchor=point('player');foe=point('enemy')
}
window.addEventListener('resize',fit)
const size=()=>Math.min(W,H*1.3),gradient=(...cs)=>{let g=c.createLinearGradient(0,-30,0,5);cs.forEach((v,i)=>g.addColorStop(i/(cs.length-1),v));return g}
function effect(k,d,x,y,z={}){vfx.push({k,d,x,y,t:0,...z})}
function sparks(x,y,n=12,color='#ffc357'){
 for(let i=0;i<n;i++){let a=random()*6.28,r=size()*(.05+random()*.24);effect('spark',.19+random()*.35,x,y,{dx:Math.cos(a)*r,dy:Math.sin(a)*r,color})}
}
function label(x,y,str,big=false,color='#ffbe42'){effect('text',big?1:.75,x,y,{str,big,color,dx:(random()-.5)*size()*.16})}
function slash(i=0){
 let x=foe.x-foe.w*.23,y=foe.y+(random()-.5)*foe.w*.33
 effect('arc',.26,x,y,{a:(i%2?1:-1)*(.5+random()*.36)})
 sparks(x,y)
}
function paint(dt){
 c.clearRect(0,0,W,H)
 const u=size()
 c.save();c.globalCompositeOperation='lighter'
 for(let i=0;i<52;i++){
 const q=clock*(.024+i%5*.013),x=((i*.618+Math.sin(q*8+i)*.046+1)%1)*W,y=(1-(i*.179+q)%1)*H
 c.globalAlpha=.55+.38*Math.cos(i+clock*2.2);c.fillStyle=i%2?'#ff6218':'#ffbd52';c.beginPath();c.ellipse(x,y,1+i%2,1+i%4,clock+i,0,6.29);c.fill()
 }
 c.restore()
 if(B.guard>0){
 c.save();c.globalAlpha=Math.min(1,B.guard*3);c.translate(anchor.x,anchor.y);c.scale(.85,1)
 let r=anchor.w*.57,g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#33ccff00');g.addColorStop(.8,'#4af2ff16');g.addColorStop(1,'#4acfffab')
 c.fillStyle=g;c.strokeStyle='#caffff';c.lineWidth=3;c.beginPath();c.arc(0,0,r,0,6.29);c.fill();c.stroke();c.restore()
 }
 for(let i=vfx.length-1;i>=0;i--){
 let f=vfx[i];f.t+=dt;let p=f.t/f.d
 if(p>=1){vfx.splice(i,1);continue}
 c.save();c.translate(f.x,f.y);c.globalAlpha=Math.min(1,(1-p)*2)
 if(f.k==='spark'){
 c.strokeStyle=f.color;c.lineWidth=u*.003;c.beginPath();c.moveTo(f.dx*p,f.dy*p+p*p*u*.13);c.lineTo(f.dx*(p+.08),f.dy*(p+.08)+p*p*u*.13);c.stroke()
 }else if(f.k==='text'){
 let sz=Math.max(20,u*(f.big?.089:.047)),scale=1+Math.sin(Math.min(1,p*4)*Math.PI)*.39
 c.translate(f.dx*p,-u*.16*p);c.rotate(-.11);c.scale(scale,scale)
 c.font='italic 1000 '+sz+'px Georgia, serif';c.textAlign='center';c.lineWidth=sz*.115;c.lineJoin='round';c.strokeStyle='#400807'
 c.shadowColor='#d02800';c.shadowBlur=sz*.16;c.strokeText(f.str,0,0);c.fillStyle=gradient('#ffffde',f.color,'#fb7216');c.fillText(f.str,0,0)
 }else if(f.k==='arc'){
 c.rotate(f.a);let r=u*(.13+.17*p)
 c.globalCompositeOperation='lighter';c.shadowColor='#ff4d00';c.shadowBlur=16
 for(let j=0;j<3;j++){c.scale(.93,.65);c.fillStyle=[['#fa4208','#ffac12','#fffdd8'],['#076bff','#00c7ff','#daffff'],['#8726fc','#ff4dfc','#fff2ff']][suit()][j];c.beginPath();c.moveTo(-r,-.25*r);c.quadraticCurveTo(r*.1,.23*r,r,-.3*r);c.quadraticCurveTo(0,(.46-.13*p)*r,-r,-.25*r);c.fill()}
 }else if(f.k==='bolt'){
 c.shadowColor='#995aff';c.shadowBlur=16;c.strokeStyle='#ede9ff';c.lineWidth=5;c.beginPath();c.moveTo(0,0);for(let j=1;j<=16;j++)c.lineTo((random()-.5)*u*.13,-j*f.y/15);c.stroke()
 }else if(f.k==='ring'){
 c.strokeStyle=f.color;c.lineWidth=u*.02*(1-p);c.beginPath();c.arc(0,0,p*u*.38,0,6.29);c.stroke()
 }else if(f.k==='flash'){c.globalAlpha=.28*(1-p);c.fillStyle=f.color;c.fillRect(0,0,W,H)}
 c.restore()
 }
}
const itemName=id=>chapters[Math.floor(id/5)][8]+ends[id%5]
function pic(id){let n=Math.floor(id/5);return pics[n%3][id%5]}
function icon(id){return '<img src="'+pic(id)+'.webp" alt="" style="filter:hue-rotate('+Math.floor(id/15)*34+'deg)">'}
function strength(id){return id==null?0:S.items[id]*4+4}
function stats(){
 let atk=100+4*S.wins+S.forge*6,hp=100+S.wins*5+S.forge*8
 S.gear.forEach((id,i)=>{const n=strength(id);atk+=n*([2,1,.5,1.5,1][i]);hp+=n*[.5,1.5,2,1,1][i]})
 let mercy=S.choices.filter(n=>n===0).length
 return {atk:Math.round(atk+5*(S.choices.length-mercy)),hp:Math.round((hp+mercy*8)*100)}
}
const styles=['赤金龍焰','冰魄寒鋒','紫晶魔刃']
function suit(){return S.look??(Math.floor(S.gear[0]/5)%3)}
function pose(frame){
 let src='p'+suit()+frame+'.webp'
 if(B.pose===src)return
 B.pose=src
 $('hero').src=src
}
function wardrobe(){
 let i=suit()
 openPanel('刀客幻化','<div class="look"><img src="p'+i+'0.webp"></div><h2>'+styles[i]+'</h2><small>造型可自由更換，保留神裝戰力。</small><div class="row">'+styles.map((v,j)=>btn('look'+j,v,j===i,'')).join('')+'</div>'+btn('auto','跟隨神兵變換造型',S.look==null)+btn('gear','返回神裝寶庫'),'look')
}
function dress(){
 pose(0)
 if(typeof Image!=='undefined')for(let i=1;i<4;i++){let im=new Image();im.src='p'+suit()+i+'.webp'}
 
 let id=S.gear[4],g=$('wings')
 g.style.display=id==null?'none':'block'
 if(id!=null){g.src='w'+pic(id)+'.webp';g.style.filter='hue-rotate('+Math.floor(id/15)*34+'deg)'}
 $('aura').style.display=S.gear[0]!=null?'block':'none'
 $('aura').style.setProperty('--glow',['#ffa818','#31dfff','#c461ff'][suit()])
}
function hud(){
 el('coins',fmt(S.gold));el('jade',fmt(S.jade));el('level','Lv.'+(1+S.wins))
 el('health',fmt(B.life)+' / '+fmt(B.max));el('power','戰力　'+fmt(B.atk*88+B.max*.52))
 el('enemyhp',fmt(B.lifeB)+' / '+fmt(B.maxB))
 $('hp').style.width=B.life/B.max*100+'%';$('rage').style.width=B.rage+'%';$('ehp').style.width=B.lifeB/B.maxB*100+'%'
 $('ult').classList.toggle('ready',B.rage>=100)
 $('ult').style.setProperty('--cd',(100-B.rage)+'%');$('ult').dataset.cd=B.rage<100?B.rage+'%':''
 $('tip').hidden=B.started
}
function setup(n=S.stage,tower=false){
 let ch=chapters[n],stat=stats(),maxB=Math.round(([60,106,156,175,246,288,355,395,468][n]*10000)*(1+S.cycle*1.25))
 const floor=(S.floor||0)+1
 if(tower)maxB=Math.round(1400000*Math.pow(1.105,Math.min(floor,50))*(1+Math.max(0,floor-50)*.08))
 B={n,tower,floor,started:false,done:false,life:stat.hp,max:stat.hp,atk:stat.atk,lifeB:maxB,maxB,rage:40,hits:0,combo:0,wait:2.4,guard:0,block:0,bolt:0,hit:0,wind:0,comboTime:0,swipes:0,armor:false,reborn:false,time:0}
 hold=false;vfx.length=0;msgTime=0
 $('scenery').style.backgroundImage='url(bg'+(ch[2]||'')+'.webp)'
 $('beast').src='b'+n+'.webp';$('beast').alt=ch[1];$('enemy').style.opacity='1'
 el('chapter',tower?'天劫塔 · 第 '+floor+' 層':(S.cycle?'輪迴 '+S.cycle+' · ':'')+'第'+'一二三四五六七八九'[n]+'章 · '+ch[0]);el('bossname',ch[1])
 for(let id of ['alert','combo','message'])el(id,'')
 dress();fit();hud();cooldowns();closePanel()
}
function tell(s,t=1.35){el('message',s);msgTime=t}
function animate(id,frames,d){if($(id).animate)$(id).animate(frames,{duration:d,easing:'ease-out'})}
function shake(n){animate('world',[{transform:'translate('+n+'px,-3px)'},{transform:'translate(-'+n+'px,3px)'},{transform:'none'}],160)}
function damage(d,big=false,word=''){
 if(B.done)return
 d=Math.round(d*(B.armor?.42:1))
 B.lifeB=Math.max(0,B.lifeB-d);B.combo++;B.hits++;B.comboTime=1.6
 B.rage=Math.min(100,B.rage+5)
 if(B.combo>1)html('combo','<b>'+B.combo+'</b> 連擊')
 label(foe.x-foe.w*.12,foe.y-foe.w*.12,word+d,big)
 if(big)shake(5)
 animate('enemy',[{transform:'translateX(2%)',filter:'brightness(2)'},{transform:'none',filter:'none'}],155)
 if(B.lifeB===0){
 if(B.n===3&&!B.reborn){B.lifeB=B.maxB*.36;B.reborn=true;tell('浴火重生！');sparks(foe.x,foe.y,60)}
 else finish(true)
 }
 hud()
}
function strike(){
 if(B.hit>0||B.done)return
 B.hit=.225
 if(B.n===2&&B.wind>0){hurt(.073);tell('反斬！用落雷破招');return}
 let crit=B.hits%5===0||random()<.16
 if(!B.swipes){
 pose(B.hits%2+1)
 let step=Math.min(foe.x-anchor.x-anchor.w*.42,anchor.w*.63)
 animate('player',[{transform:'translateX(0)'},{transform:'translateX('+step+'px)',offset:.30},{transform:'translateX(0)'}],222)
 }
 slash(B.hits);sfx('slash')
 if(B.wind>0&&B.n===6&&++B.breaks>=6)interrupt()
 damage((crit?9999:3800+random()*1200)*B.atk/100,crit,crit?'暴擊 ':'')
}
function interrupt(){B.wait=2.6;B.wind=0;el('alert','');tell('破招成功！');B.rage=Math.min(100,B.rage+18)}
function act(id){
 if(paused||B.done)return
 audioStart()
 if(id==='ult'&&B.rage<100){tell('連斬儲滿怒氣就可以斬魂');return}
 B.started=true
 if(id==='hit')strike()
 if(id==='block'&&B.block<=0){B.block=3.8;B.guard=2.1;sfx('shield');tell('金鐘護體')}
 if(id==='bolt'&&B.bolt<=0){
 B.bolt=4.8;B.armor=false
 if(B.wind>0&&[2,5].includes(B.n))interrupt()
 effect('bolt',.38,foe.x,foe.y);sparks(foe.x,foe.y,36,'#ddbcff');sfx('boom')
 damage(235*B.atk,true,'雷 ')
 }
 if(id==='ult'&&B.rage>=100){
 B.rage=0;pose(3);B.swipes=7;B.delay=.085;sfx('boom')
 effect('flash',.28,0,0,{color:'#ffcb75'})
 effect('ring',.52,foe.x,foe.y,{color:'#ff4200'})
 animate('player',[{transform:'translateX(0)'},{transform:'translate(44%,-22%)'},{transform:'translateX(0)'}],680)
 damage(520*B.atk,true,'斬魂 ')
 }
 hud()
}
function hurt(k){
 if(B.done)return
 if(B.guard>0){
 B.life=Math.min(B.max,B.life+Math.round(B.max*.08));B.rage=Math.min(100,B.rage+15)
 sfx('shield');sparks(anchor.x,anchor.y,24,'#65ebff');tell('格擋反擊 · 回血 8%');damage(166*B.atk,true)
 }else{
 let d=Math.round(k*10000*(B.tower?1.6+B.floor*.22:1+B.n*.29+S.cycle*1.65))
 B.life=Math.max(0,B.life-d);label(anchor.x,anchor.y,'-'+d,false,'#ff5544')
 effect('flash',.21,0,0,{color:'#fa1700'});sfx('boom');shake(7)
 if(B.n===7)B.lifeB=Math.min(B.maxB,B.lifeB+d*6)
 if(!B.life)finish(false)
 }
 hud()
}
function enemyAttack(){
 animate('enemy',[{transform:'translateX(-23%) rotate(-6deg)'},{transform:'none'}],330)
 effect('ring',.32,anchor.x,anchor.y,{color:'#ff5221'})
 if(B.n===4){B.armor=true;tell('玄甲護體 · 用落雷擊碎')}
 if(B.n===5)B.rage=Math.max(0,B.rage-40)
 let k=[.18,.135,.20,.245,.23,.23,.41,.275,.26][B.n]
 if(B.n===6&&B.guard>0){B.guard=0;k/=2}
 hurt(k)
 if(--B.count>0)B.wind=.32
 else{B.wait=B.n===8?2.1:2.45;el('alert','')}
}
function cooldowns(){
 for(let id of ['bolt','block']){
 const left=B[id],s=$(id)
 s.dataset.cd=left>0?Math.ceil(left):'';s.style.setProperty('--cd',100*left/(id==='bolt'?4.8:3.8)+'%')
 }
}
function tick(dt){
 clock+=dt
 if(msgTime>0&&(msgTime-=dt)<=0)el('message','')
 if(B.done){if(B.end<1.42)pose(0);if((B.end-=dt)<=0)result();return}
 if(!B.started)return
 B.time+=dt
 if(B.tower){
 let left=Math.ceil(30-B.time)
 el('chapter','天劫塔 '+B.floor+' 層 · 餘下 '+Math.max(0,left)+' 秒')
 if(left<=0){finish(false);return}
 }
 for(let id of ['hit','guard','block','bolt'])B[id]=Math.max(0,B[id]-dt)
 if(B.comboTime>0&&(B.comboTime-=dt)<=0){B.combo=0;el('combo','')}
 if(B.swipes>0)pose(B.swipes>4?3:2)
 else if(B.hit<.075)pose(0)
 if(hold)strike()
 if(B.done)return
 if(B.swipes>0&&(B.delay-=dt)<=0){B.delay=.086;slash(B.swipes);sfx('slash');damage(93*B.atk,--B.swipes===0)}
 if(B.done)return
 if(B.wind>0){
 if((B.wind-=dt)<=0)enemyAttack()
 }else if((B.wait-=dt)<=0){
 B.wind=B.n===6?1.85:1.45;B.breaks=0
 B.count=B.n===1?2:B.n===8&&B.lifeB<B.maxB/2?3:1
 el('alert',chapters[B.n][3]+' ・ '+([2,5].includes(B.n)?'落雷破招':B.n===6?'連斬六刀':'快開金鐘罩'))
 }
 cooldowns()
}
let last=0
function frame(t){let dt=Math.min(.05,(t-last)/1000);last=t;if(!paused){tick(dt);paint(dt)}requestAnimationFrame(frame)}
function loot(){
 const n=B.n,missing=[0,1,2,3,4].filter(i=>!S.items[n*5+i])
 let pool=[0,1,2,3,4].sort(()=>random()-.5)
 let order=Array.from(new Set([...(n===0&&!S.wins?[0,4]:[]),...missing.sort(()=>random()-.5),...pool]))
 let drops=order.slice(0,random()<.3?4:3).map(i=>n*5+i)
 let gold=480+160*n,jade=8+n
 if(B.tower){S.floor=B.floor;gold+=B.floor*220;jade+=15;drops=order.map(i=>n*5+i)}
 for(let id of drops){
 let rank=(B.tower?B.floor+3:1+n)+S.cycle*9+Math.floor(random()*3)
 if(S.items[id]){jade+=5;rank=Math.max(rank,S.items[id]+1)}
 S.items[id]=rank
 let j=id%5
 if(strength(id)>strength(S.gear[j]))S.gear[j]=id
 }
 S.gold+=gold;S.jade+=jade
 $('map').classList.toggle('new',S.wins===0);S.wins++;S.record=Math.max(S.record,B.hits)
 S.reward={drops,gold,jade,n,tower:B.tower,advance:!B.tower&&n===S.stage&&!S.complete,hits:B.hits,time:B.time.toFixed(1)}
 save()
}
function finish(win){
 B.done=true;B.end=win?1.8:1;hold=false;B.win=win;el('alert','')
 if(win){
 loot();sparks(foe.x,foe.y,70);sfx('gold');tell('首領擊破 · 神裝掉落！',2)
 $('enemy').style.opacity='0';animate('enemy',[{opacity:1,filter:'brightness(3)'},{opacity:0,transform:'scale(.75)'}],550)
 let len=S.reward.drops.length
 S.reward.drops.forEach((id,i)=>{
 const node=document.createElement('div')
 node.innerHTML=icon(id);node.className='fall'
 node.style.left=(55+(i-(len-1)/2)*12)+'%';node.style.animationDelay=i*.09+'s'
 $('game').append(node)
 })
 }
}
function openPanel(title,content,type='page',canClose=true){
 paused=true;hold=false;modal=type;$('veil').hidden=false
 html('panel',(canClose?'<button class="close" data-do="close" aria-label="關閉">×</button>':'')+'<h1>'+title+'</h1>'+content+(noSave?'<small>暫時無法儲存，關閉網頁會失去進度。</small>':''))
 $('panel').scrollTop=0
}
function closePanel(){paused=false;modal='';$('veil').hidden=true;last=performance.now()}
const btn=(op,name,main=false,cl='wide')=>'<button class="'+cl+(main?' main':'')+'" data-do="'+op+'">'+name+'</button>'
const tile=(id,slot,sel=false)=>'<button data-do="slot'+slot+'" class="item '+(sel?'active':'')+'">'+(id==null?'<div class="empty">＋</div>'+slots[slot]:icon(id)+itemName(id)+'<br>+'+S.items[id])+'</button>'
function result(){
 document.querySelectorAll('.fall').forEach(x=>x.remove())
 if(!B.win&&!S.reward){
 openPanel(B.tower?'天劫未過':'惜敗',(B.tower?'<h2>第 '+B.floor+' 層 · 限時 30 秒</h2>':'')+'<p>'+rules[B.n]+'</p><small>裝備同金幣全部保留，重新挑戰會補滿氣血。</small>'+btn('retry','再戰 '+chapters[B.n][1],true)+btn('home','返回主線'),'loss',false);return
 }
 const r=S.reward
 openPanel(r.tower?'天劫塔 · 全套掉落':'神裝降臨','<h2>'+chapters[r.n][1]+' · '+r.time+' 秒 · '+r.hits+' 擊</h2><div class="row">'+r.drops.map(id=>'<div class="item">'+icon(id)+itemName(id)+' +'+S.items[id]+'</div>').join('')+'</div><small>已自動穿上較強神裝 · 重複掉落自動升階</small><hr><div>金幣 +'+fmt(r.gold)+'　靈玉 +'+r.jade+'</div>'+btn('story',r.advance?'揭開下一段故事':'返回主線',true)+(r.tower?btn('tower','繼續挑戰下一層'):!r.advance?btn('again','再刷一次'):''),'win',false)
}
function story(){
 const r=S.reward,n=r.n,ch=chapters[n]
 if(!r.advance){delete S.reward;save();setup();return}
 let good=S.choices.filter(i=>i===0).length>=4
 const ending=good?'萬家燈火':'天下第一刀'
 openPanel(n===8?ending:ch[0]+' · 餘音','<p>'+ch[5]+'</p>'+(n===8?
 '<p>'+(good?'你將刀掛喺糖水舖門口。每年赤月，成條街嘅細路都嚟跟你學刀，叫你一聲師父。':'你獨自守住天門。每有一張借命契飛上嚟，你就一刀斬開，等世間再冇人要攞命抵債。')+'</p><small>九章通關 · 已解鎖輪迴挑戰</small>'+btn('end','返回赤月城',true):
 btn('choose0',ch[6]+'<small>俠義 · 氣血上限 +800</small>',false,'wide choice')+btn('choose1',ch[7]+'<small>霸道 · 攻擊加成 +5%</small>',false,'wide choice')),'story',false)
}
function intro(n){
 let ch=chapters[n]
 openPanel(ch[0],'<p>'+ch[4]+'</p><hr><h2>'+ch[1]+' · '+ch[3]+'</h2><p>'+rules[n]+'</p>'+btn('go'+n,'迎戰'+ch[1],true),'intro',false)
}
let puzzle
function sideStory(){
 const bell=S.stage%4===2
 openPanel(bell?'奇遇 · 銅鈴回聲':'奇遇 · 命契殘頁','<p>'+(bell?'霧裏面傳嚟熟悉嘅鈴聲。記住亮起嘅次序，再逐粒撳返出嚟，就可以叫醒守路嘅小靈狐。':'天帝將借命契藏喺一疊假契入面。搵出三個「命」字，唔好誤觸「令」字，就可以解開石咒。')+'</p><h2>獎勵 · 1,888 金幣 ＋ 30 靈玉</h2>'+btn('trial','開始試煉',true)+btn('next','繼續主線'),'side',false)
}
function trial(){
 if(S.stage%4===2){
 let order=Array.from({length:S.stage===2?4:6},()=>Math.floor(random()*4))
 let cur=puzzle={order,i:0,ready:false}
 openPanel('銅鈴回聲','<h2 id="hint">記住亮起順序</h2><div class="row">'+[...'風火山雷'].map((v,i)=>'<button class="rune" id="r'+i+'" data-do="note'+i+'">'+v+'</button>').join('')+'</div>'+btn('next','跳過'),'bell',false)
 let j=0
 function blink(){
 if(modal!=='bell'||puzzle!==cur)return
 if(j>=order.length){cur.ready=true;el('hint','輪到你 · 0 / '+order.length);return}
 let b=$('r'+order[j++]);b.classList.add('lit');sfx('shield');setTimeout(()=>b.classList.remove('lit'),440);setTimeout(blink,700)
 }
 setTimeout(blink,500)
 }else{
 let positions=Array.from({length:16},(_,i)=>i).sort(()=>random()-.5).slice(0,3)
 puzzle={positions,i:0}
 openPanel('命契殘頁','<h2 id="hint">揀出「命」字 · 0 / 3</h2><div class="sigils">'+Array.from({length:16},(_,i)=>'<button id="s'+i+'" class="seal" data-do="seal'+i+'">'+(positions.includes(i)?'命':'令')+'</button>').join('')+'</div>'+btn('next','跳過'),'seals',false)
 }
}
function playNote(i){
 if(!puzzle.ready)return
 if(puzzle.order[puzzle.i++]!==i)return trialEnd(false)
 sfx('shield');el('hint','輪到你 · '+puzzle.i+' / '+puzzle.order.length)
 if(puzzle.i===puzzle.order.length)trialEnd(true)
}
function findSeal(i){
 if(!puzzle.positions.includes(i))return trialEnd(false)
 $('s'+i).disabled=true;sfx('shield');el('hint','揀出「命」字 · '+(++puzzle.i)+' / 3')
 if(puzzle.i===3)trialEnd(true)
}
function trialEnd(ok){
 if(ok){S.gold+=1888;S.jade+=30;save();sfx('gold')}
 openPanel(ok?'試煉成功':'差少少！',ok?'<h2>金幣 +1,888　靈玉 +30</h2>':btn('trial','再試一次'), 'trialend',false)
 $('panel').insertAdjacentHTML('beforeend',btn('next','繼續主線',true))
}
function route(){
 $('map').classList.toggle('new',false)
 let rows=chapters.map((ch,n)=>'<button class="wide entry" data-do="view'+n+'" '+(n>S.stage?'disabled':'')+'><img src="b'+n+'.webp"><span>'+ch[0]+'<small>'+ch[1]+' · '+Object.keys(S.items).filter(k=>Math.floor(k/5)===n).length+'/5 神裝</small></span><em>'+(n>S.stage?'未開啟':n===S.stage&&!S.complete?'主線':'再戰')+'</em></button>').join('')
 openPanel('九境征途','<small>選擇已開啟章節重戰，收集每一套神裝。<br>轉換章節會重新開始該場戰鬥。</small>'+(S.wins?btn('tower','天劫塔 · 第 '+((S.floor||0)+1)+' 層 · 必掉全套',false,'wide tower'):'')+(S.complete?btn('cycle','開啟輪迴 '+(S.cycle+1),true):'')+rows,'map')
}
function inventory(slot=0){
 const list=Object.keys(S.items).map(Number).filter(id=>id%5===slot).sort((a,b)=>strength(b)-strength(a))
 openPanel('神裝寶庫','<small>已收集 '+Object.keys(S.items).length+' / 45　·　揀部位查看神裝</small><div class="row">'+S.gear.map((id,i)=>tile(id,i,slot===i)).join('')+'</div><hr><h2>'+slots[slot]+'</h2>'+(list.map(id=>btn('equip'+id,icon(id)+'<span>'+itemName(id)+' +'+S.items[id]+'<small>攻擊 +'+strength(id)*[2,1,.5,1.5,1][slot]+'%　氣血 +'+strength(id)*[50,150,200,100,100][slot]+'</small></span><em>'+(id===S.gear[slot]?'已穿戴':'穿戴')+'</em>',false,'wide entry')).join('')||'<p>擊敗首領必掉三件或以上神裝，首次擊敗赤焰龍王必得神兵同羽翼。</p>')+btn('best','一鍵穿戴最強神裝',true)+btn('look'+suit(),'刀客幻化 · '+styles[suit()]),'bag')
}
function price(){return [500+S.forge*160,6+S.forge*2]}
function forge(){
 let [g,j]=price(),ok=S.gold>=g&&S.jade>=j
 openPanel('神兵鍛造','<img width="110" src="ui2.webp"><h2>刀魂 +' +S.forge+'</h2><p>每次鍛造永久提升基礎攻擊 6% 同氣血上限 800。更換神裝後仍然有效。</p><small>金幣 '+fmt(S.gold)+'　靈玉 '+S.jade+'</small><hr>'+(ok?btn('upgrade','鍛造 · '+fmt(g)+' 金幣 ＋ '+j+' 靈玉',true):'<small>需要 '+fmt(g)+' 金幣、'+j+' 靈玉。再戰首領就有機會儲夠。</small>'+btn('map','前往征途')),'forge')
}
function refresh(){
 let stat=stats();B.life=Math.max(1,Math.round(B.life/B.max*stat.hp));B.max=stat.hp;B.atk=stat.atk;dress();save();hud()
}
function pause(){
 if(B.done||paused)return
 openPanel('赤月斬魂','<h2>'+chapters[B.n][0]+' · '+chapters[B.n][1]+'</h2><p>'+chapters[B.n][4]+'</p><p>'+rules[B.n]+'</p><hr><p>按住普攻連斬，第一刀必定暴擊。金鐘罩可擋招回血，落雷造成重擊，怒氣滿就可以施展斬魂。</p><small>進度自動儲存喺呢個瀏覽器，重新開啟會由本章開戰。</small>'+btn('close','繼續戰鬥',true)+btn('retry','重新挑戰'),'pause')
}
$('panel').onclick=e=>{
 let a=e.target.closest('button')?.dataset.do;if(!a)return
 const n=Number(a.match(/\d+/)?.[0])
 if(a==='close')closePanel()
 else if(a==='retry')setup(B.n,B.tower)
 else if(a==='home')setup()
 else if(a==='tower'){
 delete S.reward;save()
 let floor=(S.floor||0)+1,m=(floor*5+4)%9
 openPanel('天劫塔 · 第 '+floor+' 層','<h2>'+chapters[m][1]+'</h2><p>限時 30 秒。擊破首領會獲得全套五件神裝。每過一層，首領都會變強。</p><p>'+rules[m]+'</p>'+btn('ascend'+m,'登塔挑戰',true)+btn('home','返回主線'),'tower',false)
 }
 else if(a.startsWith('ascend'))setup(n,true)
 else if(a==='trial')trial()
 else if(a.startsWith('note'))playNote(n)
 else if(a.startsWith('seal'))findSeal(n)
 else if(a==='next')intro(S.stage)
 else if(a==='map')route()
 else if(a==='story')story()
 else if(a==='again'){const stage=S.reward.n;delete S.reward;save();setup(stage)}
 else if(a==='end'){S.complete=true;delete S.reward;save();setup(0);route()}
 else if(a==='cycle')openPanel('再踏輪迴','<p>保留所有神裝、等級、金幣同鍛造，重置故事選擇同章節。首領會更強，神裝掉落階級亦會提升。</p>'+btn('restart','進入輪迴',true)+btn('map','返回征途'))
 else if(a==='restart'){S.complete=false;S.cycle++;S.stage=0;S.choices=[];save();intro(0)}
 else if(a.startsWith('choose')){S.choices.push(n);S.stage++;delete S.reward;save()
 if([2,4,6,8].includes(S.stage))sideStory()
 else intro(S.stage)}
 else if(a.startsWith('view'))intro(n)
 else if(a.startsWith('go'))setup(n)
 else if(a.startsWith('look')){if(modal==='look'){S.look=n;dress();save()}wardrobe()}
 else if(a==='auto'){delete S.look;dress();save();wardrobe()}
 else if(a==='gear')inventory()
 else if(a.startsWith('slot'))inventory(n)
 else if(a.startsWith('equip')){S.gear[n%5]=n;refresh();inventory(n%5);sfx('shield')}
 else if(a==='best'){for(let id of Object.keys(S.items).map(Number))if(strength(id)>strength(S.gear[id%5]))S.gear[id%5]=id;refresh();closePanel();tell('已穿戴最強神裝')}
 else if(a==='upgrade'){
 let [g,j]=price()
 if(S.gold>=g&&S.jade>=j){S.gold-=g;S.jade-=j;S.forge++;refresh();forge();sfx('gold')}
 }
}
for(let [id,fn] of Object.entries({bag:()=>inventory(),map:route,forge,pause}))$(id).onclick=()=>{if(!B.done)fn()}
for(let id of ['hit','ult','block','bolt']){
 $(id).addEventListener('pointerdown',e=>{
 if(e.button!==0||paused||B.done)return
 e.preventDefault()
 if(id==='hit'){hold=true;try{$(id).setPointerCapture(e.pointerId)}catch{}}
 act(id)
 })
 $(id).onclick=e=>{if(e.detail===0)act(id)}
}
for(let e of ['lostpointercapture','pointerup','pointercancel'])$('hit').addEventListener(e,()=>hold=false)
window.addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.key==='Escape'){if(!paused)pause();else $('panel').querySelector('.close')?.click();return}
 if(paused)return
 const id=({' ':'hit',q:'block',w:'bolt',e:'ult'})[e.key]
 if(id){e.preventDefault();if(id==='hit')hold=true;act(id)}
})
window.addEventListener('keyup',e=>{if(e.key===' ')hold=false})
window.addEventListener('blur',()=>{hold=false;if(B.started)pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){music.pause();pause()}})
soundIcon();setup();if(S.reward)result();requestAnimationFrame(frame)
