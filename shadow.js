'use strict'
const echoAPI='https://crimson-moon-blade-9999.netlify.app/api/shadow'
const matchingEnabled=false
let echoRivals=[]
function shadowCard(g){
 const s=g.s,history=s.journey?.fights||[]
 const style=Array.from({length:12},(_,i)=>Math.round(history.filter(a=>a===i).length*100/Math.max(1,history.length)))
 return {name:'旅人'+(s.job+1),tier:g.tier,job:s.job,look:g.costume,gear:s.equipped.map(o=>o?.power||0),practice:s.practice.slice(),style}
}
function echoes(){
 const j=Relics.book(S)
 open('殘影江湖','<h2>赤月階 '+j.moon+' / 5</h2><p>六章後花費 300 赤魂及 3 神鑄石升階，每階攻擊 +2%。</p>'+button('raiseMoon','月階突破')+
 (matchingEnabled?'<hr><p>自願參與 · 每次按「分享」會傳送化名、職業、地圖階級、外觀、六件戰力、研習與操作比例。保留最多 14 日供配對。唔會送出存檔或讀檔碼。舉報只傳殘影編號。</p>'+
 main('shareEcho','分享一次 · 配對殘影')+'<small>挑戰沿用野外 PK 跌裝規則，可贖回。</small>'+
 echoRivals.map((a,i)=>row(button('faceEcho:'+i,'挑戰 '+a.name,'main'),button('flagEcho:'+i,'舉報',''))).join(''):'<hr><p>單機版暫未開放殘影配對。</p>')+button('journey','返回江湖誌'),'echoes')
}
async function exchangeShadow(report){
 if(!matchingEnabled)return
 if(!['https://crimson-moon-blade-9999.netlify.app','https://heymian-dotcom.github.io'].includes(location.origin)){toast('本機版不連線上配對');return}
 try{
  const r=await fetch(echoAPI,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(report?{report}:shadowCard(G))})
  if(!r.ok)throw Error()
  if(report)echoRivals=echoRivals.filter(v=>v.id!==report)
  else echoRivals=(await r.json()).filter(a=>/^[一-龥A-Za-z0-9]{2,10}$/.test(a.name)&&Array.isArray(a.style)&&a.style.length===12)
  if(menu==='echoes')echoes()
  toast(report?'已舉報':echoRivals.length+' 名對手')
 }catch{toast('配對暫時未能連線')}
}
journeyTabs.push({key:'echoes',name:'赤月階 · 殘影江湖',action(k,i){
 if(k==='echoes')echoes()
 else if(k==='shareEcho')exchangeShadow()
 else if(k==='flagEcho'&&echoRivals[i])exchangeShadow(echoRivals[i].id)
 else if(k==='raiseMoon'){
  const j=S.journey
  if(j.chapter===6&&j.moon<5&&j.dust>=300&&j.stones>=3){j.dust-=300;j.stones-=3;j.moon++;G.rerate();echoes()}
  else toast('需突破六章，備妥赤魂與神鑄石')
 }else if(k==='faceEcho'&&echoRivals[i]){
  const a=echoRivals[i],f=G.social,v=f.list.find(t=>t.job===a.job&&f.eligible(t))
  if(v&&f.startPK(v)){f.duel.oldName=v.name;v.name=a.name;v.echoStyle=a.style;close()}
  else toast('未有合適對手')
 }else return false
 return true
}})
