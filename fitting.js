'use strict'
// Gear and appearance are independent. The gallery has its own actor, inventory and targets.
const ClassicNames=['赤金龍焰','冰魄寒鋒','紫晶魔刃']
let stage=null,glowTime=0
function unlockedLook(n,g){
 return Number.isInteger(n)&&n>=0&&n<allLooks.length&&(n<9?n<=g.growth.highest:n-8<=g.growth.unlocked)
}
function suitTitle(g){return g.classic>=0?ClassicNames[g.classic]:allLooks[g.costume].name}
function isPinned(g){return g.classic>=0||g.growth.look>=0}
function meter(g){
 const a=Regalia[g.form],b=Regalia[g.form+1]
 const next=g.growth.start===undefined?soulTurn:soulTurn-(g.growth.total-g.growth.start)%soulTurn
 return {
  ratio:b?(g.resolve-a.need)/(b.need-a.need):1-next/soulTurn,
  text:b?'再升 '+fmt(b.need-g.resolve)+' 點變身「'+b.name+'」':'天帝 · 再集 '+next+' 魂換形',
  remaining:next
 }
}
function lookAssets(look=G.costume){
 return ['form'+atlasFor(look),'form9',...(S.job===2?['form10']:[])]
}
function prepareOutfit(){
 for(const name of lookAssets())loadAsset(name)
 if(G.form<8)loadAsset('form'+(G.form+1))
 if(G.form>=mantleStart){
  const next=nextMantle(G.growth)
  loadAsset('form'+atlasFor(next?8+next:G.form))
 }
}
function gearHud(dt){
 const parent=$('play'),tone=allLooks[G.costume],marker=G.costume+'-'+G.outfit+'-'+G.form+'-'+G.classic+'-'+S.job+'-'+G.palette.hue
 if(parent.dataset.suit!==marker){
  parent.dataset.suit=marker
  parent.style.setProperty('--aura',tone.hue)
  parent.style.setProperty('--aura2',G.palette.edge)
  parent.style.setProperty('--qi',G.palette.hue)
  el('jobLabel',G.job.name+' · '+(G.classic>=0?'幻化':tone.name))
 }
 glowTime=Math.max(0,glowTime-dt)
 $('shortcuts').classList.toggle('shining',glowTime>0)
 $('attune').style.width=(100*meter(G).ratio).toFixed(2)+'%'
}
function skillEffect(g,i){
 const job=g.s.job,level=g.artLevel(i)
 if(i===0)return !job?'橫掃 '+(2.38+level*.12).toFixed(2)+' 步 · 普通怪一刀秒殺':
  (job===1?'火球濺射':'靈符鎖敵')+(level?' · 額外追擊 '+Math.ceil(level/2)+' 隻':'')
 if(i===1)return '護身 '+([2.7,4,1.6][job]*g.factor(1)).toFixed(1)+' 秒 · 回復 '+Math.round([20,10,40][job]*g.factor(1))+'% 氣血'
 if(i===2){
  if(!job)return cleaveLanes(level)+' 道刀氣 · 貫穿 '+cleaveReach(level).toFixed(2)+' 步'
  if(job===1)return (level>=2?'十字火牆':'直列火牆')+' · '+wallOffsets(level,g.empowered()).length+' 團烈焰 · 持續 8 秒'
  return g.companionName+' · '+(level===4?'每擊噴火':'每 '+(level>=2?2:3)+' 擊噴火')
 }
 if(i===3)return ['刀刃橫掃','冰封','毒霧'][job]+'半徑 '+skillRange(job,level).toFixed(2)+' 步'+(job===2?' · 持續 8 秒':'')
 return (2+level)+' 道殘影 · 免傷 '+(.65*g.factor(4)).toFixed(2)+' 秒'
}
function bust(look,job){
 const n=atlasFor(look),a=ArmorRects[n],[x,y,w,h]=a.boxes[job*4]
 return '<i class="bust" style="aspect-ratio:'+w+'/'+h+';background-image:url(form'+n+'.webp);background-size:'+100*a.w/w+'% '+100*a.h/h+'%;background-position:'+100*x/(a.w-w)+'% '+100*y/(a.h-h)+'%"></i>'
}
function activeHuntSets(){
 const groups=new Map()
 for(const gear of S.equipped)if(gear?.set>=6)groups.set(gear.set,(groups.get(gear.set)||0)+1)
 let text=''
 for(const [set,n] of groups){
  if(n<2)continue
  const def=Outlands[set-6],buffs=def.traits.slice(0,n>=4?2:1).map(t=>t[0])
  text+='<small class="block good">'+G.job.names[set]+' '+n+'/6 · '+buffs.join('、')+'</small>'
 }
 return text
}
function gearHeader(){
 const u=meter(G),growth=G.growth
 const variant=G.form>=mantleStart?'<small class="block">換形 '+growth.turns+' 次 · 攻擊 +'+(Math.sqrt(growth.turns)*.9).toFixed(1)+'%'+(G.form<8?' · 再集 '+u.remaining+' 魂換形':'')+'</small>':''
 const face=G.classic>=0?'<img src="p'+G.classic+'0.webp" alt="">':bust(G.costume,S.job)
 return '<div class="gearSummary" style="--accent:'+allLooks[G.costume].hue+'">'+
  '<button class="attire" data-op="fitting" aria-label="試穿同試招">'+face+'</button><div>'+
  '<strong>'+suitTitle(G)+'<small>'+(isPinned(G)?'已固定':'跟裝變身')+'</small></strong>'+
  '<span>神裝值 '+fmt(G.resolve)+' · 裝力 '+fmt(G.kit.power)+'</span>'+
  '<div class="progression"><i style="width:'+100*u.ratio+'%"></i></div>'+
  '<small>'+u.text+'</small></div></div>'+variant+
  row(main('fitting','試穿・試招'),isPinned(G)?button('pin:-1','跟裝變身','wide'):button('skills','技能 · '+QiNames[G.artLevel(2)]))+
  '<small>戰力 '+fmt(G.rating)+'　·　圖鑑 '+Object.keys(S.codex[S.job]).length+' / '+(setCount*6)+'　·　合計 ★'+G.starCount+'</small>'+
  activeHuntSets()+
  button('bossKit','打王要求 · '+(G.sweepBoss?'本區首領可掛機':'本區首領要手打'),'kitLink')
}
function starNotes(i){
 const up=starCost(G.stars[i]+1)-G.growth.soul[i]
 return '<div class="soulNotes">★'+G.stars[i]+'　再集 '+up+' 魂升星　·　鍛造 +'+S.forge[i]+'</div>'
}
function gearNotice(){
 if(S.chosen&&S.k>0&&!S.hasSeenForms){
  S.hasSeenForms=true
  toast('神裝已同步 · 撳「神裝」試穿試招',5)
  glowTime=6
 }
}
function gearAlert(k,z){
 glowTime=3
 if(k==='star'){
  line(G.job.parts[z.slot]+' 升至 ★'+z.n+'　神裝值 '+fmt(G.resolve),G.palette.hue)
  return
 }
 if(k==='skillUp'){
  line(G.job.skills[z]+' 突破 · '+QiNames[G.artLevel(z)],G.palette.hue)
 }else{
  prepareOutfit()
  const rise=k==='transform'&&z.after>z.before
  const name=k==='transform'?Regalia[G.form].name:allLooks[G.outfit].name
  const title=k==='mantle'?'神魂換形':rise?'神裝進階':'神裝回落'
  const t=title+' · '+name+(isPinned(G)?'（外觀已固定）':'')
  toast(t,3)
  line(t,G.palette.hue)
 }
 sound('level')
}
function pinOutfit(n){
 if(n!==-1&&!unlockedLook(n,G))return
 G.growth.look=n
 G.growth.classic=-1
 if(S.job===0)S.skin=-1
 prepareOutfit()
 P.event('mantle',G.growth.turns)
 close();sound('level')
 toast(n===-1?'已開啟跟裝變身':'已固定「'+suitTitle(G)+'」外觀')
}
function practiceArena(job,practice,setBonus){
 const demo=new Adventure(saveBase())
 demo.changeJob(job)
 demo.s.practice=practice.slice()
 demo.setBonus=setBonus
 demo.land.grid.fill(0)
 demo.mobs=[];demo.hero=point(10,10);demo.s.first=false
 demo.train=i=>{demo.castId=i} // Freeze proficiency during previews.
 return demo
}
function trialForm(demo,look,currentForm){
 demo.form=look<9?look:Math.max(mantleStart,currentForm)
 demo.outfit=demo.growth.look=look
}
function strikeTrial(demo,i){
 const j=demo.s.job
 demo.resetClass()
 demo.hero=point(10,10);demo.face=1;demo.mobs=[];demo.cds.fill(0)
 demo.invul=demo.strike=demo.guard=0;demo.rage=100
 let x=10+(j===0?(i===0?1.8:2.15):j===1&&i===2?4.35:4)
 let spots=[[x,10]]
 if(i===0&&j||i===2||i===3){
  const dif=i===3||i===2?2.65:1.84
  spots.push([x-.25,10-dif],[x-.25,10+dif])
 }
 if(i===2&&j===1)spots.push([x+2.2,10],[x-2.2,10])
 if(i===3){
  const centre=j?x:10
  const reach=skillRange(j,2)
  spots.push([centre+reach*.88,10-reach*.47],[centre+reach*.88,10+reach*.47])
 }
 for(const [x,y] of spots){
  const m=demo.spawn(point(x,y),1,1)
  m.life=m.max=1e10
 }
 demo.target=demo.mobs[0]
 demo.skill(i)
}
function dressRoom(){
 trialRequest=false
 const d=practiceArena(S.job,S.practice,G.setBonus)
 open('神裝試煉','<div class="salon">'+
 '<div class="fitLeft"><div class="fitStage"><canvas id="showHero" aria-label="試穿外觀和技能演示"></canvas>'+
 '<div class="fitName"><b id="fitTitle"></b><small id="fitStatus"></small></div>'+
 '<button data-op="walkPose" id="poseButton">跑動</button></div>'+
 '<div id="testKit"></div><div id="tryDetail"></div></div>'+
 '<div class="fitRight"><div id="wardOptions"></div><div id="wearOptions"></div>'+
 '<small class="block">全部造型都可以試。撳技能試招，唔扣怒氣。<br>固定外觀唔影響實戰能力同技能特效。</small>'+
 '<div class="row">'+button('gear','返回神裝','')+(S.job===0?button('looks','經典幻化',''):button('skills','技能設定',''))+'</div>'+button('compareFilm','三職對比片 · 24 秒')+'</div></div>','fitting')
 const canvas=$('showHero'),p=new Painter(d,canvas.getContext('2d'),art)
 d.emit=(k,z)=>{if(!['message','practice','damage','heal','skillUp'].includes(k))p.event(k,z)}
 stage={d,p,canvas,look:G.costume,index:2,walking:false,anim:0,w:0,h:0,missing:false}
 setTrial(G.costume)
}
function setTrial(n){
 if(!stage||!Number.isInteger(n)||!allLooks[n])return
 const a=stage,visible=unlockedLook(n,G),pinned=isPinned(G)
 a.look=n
 a.p.fx=[];a.d.resetClass();a.d.hero=point(10,10);a.d.invul=a.d.guard=a.d.strike=0;a.d.mobs=[]
 a.anim=0;a.walking=false
 trialForm(a.d,n,G.form)
 const tone=allLooks[n]
 const here=n===G.costume&&G.classic===-1,rule=n<9?'神裝值 '+fmt(tone.need):'炎龍後換形 '+(n-8)+' 次'
 el('fitTitle',tone.name+' · '+G.job.name)
 el('fitStatus',here?'正在穿戴':visible?'已解鎖':'試穿 · '+rule)
 $('fitTitle').style.color=tone.hue
 html('wardOptions',allLooks.map((l,i)=>{
  const earned=unlockedLook(i,G),worn=i===G.costume&&G.classic<0
  const sub=worn?'穿戴中':earned?'已解鎖':i<9?fmt(l.need)+' 點':'換形 '+(i-8)+' 次'
  return '<button data-op="tryLook:'+i+'" aria-pressed="'+(i===n)+'" style="--tone:'+l.hue+'"><strong>'+l.name+'</strong><small>'+sub+'</small></button>'
 }).join(''))
 html('wearOptions',row(visible?main('pin:'+n,here&&pinned?'已固定':'固定外觀'):'<button disabled>尚未解鎖</button>',button('pin:-1',pinned?'跟裝變身':'跟裝變身 ✓',pinned?'main':'wide')))
 el('poseButton','跑動')
 const sprite='form'+atlasFor(n)
 a.missing=!art[sprite]
 if(a.missing)el('fitStatus','載入造型中…')
 for(const file of lookAssets(n))loadAsset(file).then(ok=>{
  if(stage!==a||a.look!==n||file!==sprite)return
  a.missing=!ok
  el('fitStatus',!ok?'載入失敗 · 撳造型重試':here?'正在穿戴':visible?'已解鎖':'試穿 · '+rule)
 })
 if(a.repeat)trySkill(a.index,true)
 else showSkillLine(a)
}
function showSkillLine(a){
 const j=a.d.job,k=a.index,tone=allLooks[a.look]
 html('testKit',j.icons.map((n,i)=>'<button data-op="trySkill:'+i+'" aria-pressed="'+(i===k)+'" style="--tone:'+tone.hue+'"><img alt="" src="sk'+n+'.webp">'+j.skills[i]+'</button>').join(''))
 html('tryDetail','<b style="color:'+tone.hue+'">'+QiNames[a.d.artLevel(k)]+'</b>　'+skillEffect(a.d,k))
}
function trySkill(i,replay=false){
 if(!stage||i<0||i>4)return
 const a=stage
 a.index=i;a.repeat=true;a.walking=false
 a.p.fx=[]
 strikeTrial(a.d,i)
 a.anim=[1.32,2,S.job===2?3.8:S.job===1?2.8:1.65,2.6,1.45][i]
 a.span=a.anim
 el('poseButton','跑動')
 showSkillLine(a)
 if(!replay)sound(i===4?'dash':i===1?'block':i===0?'cut':'boom')
}
function walkTrial(){
 const a=stage
 if(!a)return
 a.walking=!a.walking
 a.anim=0;a.repeat=false;a.p.fx=[];a.d.resetClass();a.d.invul=a.d.guard=0
 el('poseButton',a.walking?'企定':'跑動')
}
// The same spell dispatcher and painter drive combat and the training arena.
function drawTrial(a,w,h,dt){
 const {p,d,index:i}=a,j=d.s.job,c=p.c
 c.clearRect(0,0,w,h)
 p.w=w;p.h=h
 if(a.missing)return
 const active=a.anim>0
 const step=dt*(active?[.31,.75,j===2?.91:j===1?.73:.37,.57,.46][i]:1)
 d.clock+=step
 if(active){
  d.classTick(step)
  d.strike=Math.max(0,d.strike-step)
  d.guard=Math.max(0,d.guard-step)
  d.invul=Math.max(0,d.invul-step)
  a.anim=Math.max(0,a.anim-dt)
 }else{
  d.guard=d.invul=0
 }
 const zoom=active?Math.min(1,a.anim/.28):0
 const full=Math.min(.315*h,.212*w)
 let unit=full,left=w*.5,bottom=h*.823
 if(j===2&&!active){left=w*.36;unit=Math.min(full,w*.163)}
 if(active){
  if(i===0){unit=Math.min(h*.224,w/(j?8.1:6));left=w*.275;bottom=.667*h}
  if(i===1){unit=Math.min(h*.25,w*.183);bottom=.74*h}
  if(i===2){
   unit=Math.min(h*(j===1?.104:j===0?.15:.153),w/(j===2?7:10.25))
   left=w*.184;bottom=h*(j===2?.6:j===1?.586:.56)
  }
  if(i===3){unit=Math.min(.109*h,w/12.4);left=j?w*.595-4*unit:w*.5;bottom=h*.56}
  if(i===4){unit=Math.min(.215*h,w/8.2);left=w*.735;bottom=h*.755}
  const idleX=j===2?w*.36:w*.5,idleU=j===2?Math.min(full,w*.163):full
  left=idleX+(left-idleX)*zoom;bottom=.823*h+(bottom-.823*h)*zoom
  unit=idleU+(unit-idleU)*zoom
 }
 p.u=unit;p.v=unit*.77;p.font=12
 p.x=left-d.hero.x*unit;p.y=bottom-d.hero.y*p.v
 if(active){
  c.save();c.globalAlpha=zoom
  if(i!==1&&i!==4)for(const m of d.mobs){
   const pos=p.screen(m)
   p.shadow(pos.x,pos.y,unit*.7)
   p.img('m5',pos.x,pos.y,unit*1.38,true,m.life<m.max?.78:.96)
  }
  p.magic()
  c.restore()
 }
 let pose=active&&d.strike>0?3:a.walking?1+Math.floor(d.clock*8)%2:0
 if(active&&i===4&&a.anim>.72)pose=1
 p.dress(left,bottom,unit,d.clock,j,a.look,d.form,pose,1,true,d.form*4)
 p.barrier(left,bottom,unit,d.clock)
 if(active&&d.beast){
  const b=p.screen(d.beast)
  c.save();c.globalAlpha=zoom;p.familiar(d.beast,b.x,b.y,unit,d.clock,0);c.restore()
 }
 if(j===2&&zoom<1){
  c.save();c.globalAlpha=1-zoom
  const avatar={fury:0,hit:0,face:1,run:a.walking}
  p.familiar(avatar,w*.729,.852*h,Math.min(full,w*.16)*.87,d.clock,Math.sin(3*d.clock)*unit*.025)
  c.restore()
 }
 p.paintFX(step)
 if(active){
  const hits=d.mobs.filter(m=>m.life<m.max).length
  if(hits&&a.span-a.anim>.29&&zoom>.75){
   const size=clamp(h*.064,12,24)
   p.label('命中 '+hits+' 隻',w*.5,h-size*1.15,d.palette.shine,size,true)
  }
 }
}
function renderFitting(dt){
 if(!stage)return
 const {canvas,p}=stage,{clientWidth:w,clientHeight:h}=canvas
 if(!w||!h)return
 if(w!==stage.w||h!==stage.h){
  stage.w=w;stage.h=h
  const scale=Math.min(2.5,devicePixelRatio||1)
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  p.c.setTransform(scale,0,0,scale,0,0)
 }
 drawTrial(stage,w,h,Math.min(.05,dt))
}
