'use strict'
// Loaded before every other script, so it still works when the stored hero,
// or one of the other files, stops the game from starting.
const Rescue=(()=>{
 const key='crimson-six-v2',log=[]
 let missing=false                // one of the game files did not load, so the save is not to blame
 const practice=new URLSearchParams(location.search).get('drill')==='1'
 const get=k=>{try{return practice?null:localStorage.getItem(k)}catch{return null}}
 const read=raw=>{try{return JSON.parse(raw)}catch{return undefined}}
 const started=()=>{try{return ready===true}catch{return false}}
 // With a save cut off half way the game would offer a new hero and silently save nothing.
 function torn(){
  const raw=get(key)
  if(raw===null)return false
  const state=read(raw)
  return !state||typeof state!=='object'||Array.isArray(state)
 }
 function note(e){log.push({when:Date.now(),text:String(e?.stack||e).slice(0,600)});if(log.length>20)log.shift()}
 function mayReload(){
  try{
   const last=Number(sessionStorage.getItem('crimson-retry'))||0
   sessionStorage.setItem('crimson-retry',Date.now())
   return Date.now()-last>60000
  }catch{return false}
 }
 // Every different damaged save is kept. A later repair never replaces an earlier one.
 function keep(raw){
  for(let n=1;;n++){
   const k=key+'-broken'+(n>1?'-'+n:''),old=get(k)
   if(old===raw)return
   if(old===null){localStorage.setItem(k,raw);return}
  }
 }
 // The cloud may hold a better hero than a backup or a new one. A revision that
 // never matches makes the server ask the player to compare before replacing it.
 function put(raw,cloud=false){
  try{
   const now=get(key),link=read(get(key+'-cloud'))
   if(now!==null)keep(now)
   if(link&&!cloud)localStorage.setItem(key+'-cloud',JSON.stringify({...link,revision:'00000000-0000-0000-0000-000000000000'}))
   localStorage.setItem(key,raw);location.reload()
  }catch{alert('未能寫入本機，請先匯出原始存檔。')}
 }
 function fresh(event){
  const b=event.target
  if(b.dataset.sure)put(JSON.stringify(saveBase()))
  else{b.dataset.sure='1';b.textContent='再撳一次：另存舊檔，開新角色'}
 }
 const who=raw=>{const s=read(raw),job=['戰士','法師','道士'][s?.job];return job&&s.level?'（'+job+' Lv.'+s.level+'）':''}
 // Players may send this file to someone for help, so leave the private cloud code out.
 function copies(){
  const out={}
  try{for(const k of Object.keys(localStorage))if(k.startsWith(key+'-')&&!/-(cloud|tab)$/.test(k))out[k]=get(k)}catch{}
  return out
 }
 function exportRaw(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'crimson-raw-1',state:get(key),copies:copies(),log})],{type:'application/json'}))
  a.download='赤月斬魂-原始存檔-'+Date.now()+'.json';document.body.appendChild(a);a.click();a.remove()
 }
 async function fromCloud(event){
  const b=event.target;b.disabled=true
  try{
   const link=JSON.parse(get(key+'-cloud')),data=await HeroArchive.download(link.code)
   HeroArchive.validate(data.raw)
   localStorage.setItem(key+'-cloud',JSON.stringify({...data.pair,auto:link.auto}))
   put(data.raw,true)
  }catch{b.disabled=false;b.textContent='未能讀取雲端，請稍後再試'}
 }
 function show(){
  if(document.getElementById('rescue'))return
  const has=get(key)!==null,box=document.createElement('section');box.id='rescue'
  box.style.cssText='position:fixed;inset:0;z-index:99;background:#100e14;color:#f6e7c8;padding:12vh 24px;overflow:auto;text-align:center'
  const add=(tag,text,run)=>{const n=document.createElement(tag);n.textContent=text;if(run){n.onclick=run;n.style.cssText='display:block;width:min(100%,420px);min-height:48px;margin:12px auto;border:1px solid #b98a4e;border-radius:4px;background:#3a1d14;color:#ffe9c2;font-size:17px'}box.appendChild(n)}
  add('h2','遊戲遇到問題')
  add('p',(missing?'有遊戲檔案未能下載，請檢查網絡，再重新載入。':'')+(has?'你嘅存檔仲喺呢部機，未有改動。':'')+(missing?'':has?'請先匯出原始存檔，再揀下面一個方法。':'請重新載入。'))
  if(has)add('button','匯出原始存檔',exportRaw)
  add('button','重新載入',()=>location.reload())
  if(has&&!missing){
   if(read(get(key+'-cloud'))?.code)add('button','由雲端讀返存檔',fromCloud)
   for(const [k,name] of [['-previous','改用讀檔前備份'],['-before-v13','改用 V13 升級前備份']]){const raw=get(key+k);if(raw&&read(raw))add('button',name+who(raw),()=>put(raw))}
   try{for(const k of Object.keys(localStorage).filter(k=>k.startsWith(key+'-up-')).sort().reverse()){const raw=get(k);if(raw&&read(raw))add('button','改用升級前備份 '+k.slice((key+'-up-').length)+who(raw),()=>put(raw))}}catch{}
   if((torn()||!started())&&typeof saveBase==='function')add('button','開新角色',fresh)
  }
  document.body.appendChild(box)
 }
 window.addEventListener('error',e=>{
  if(e.target!==window){if(e.target?.tagName!=='SCRIPT')return;missing=true}
  note(e.error||e.message||'script '+e.target.src)
  if(started())return
  setTimeout(()=>{
   if(started())return
   show()
   // A very slow connection can still finish loading behind this page.
   const wait=setInterval(()=>{if(started()){clearInterval(wait);if(!torn())document.getElementById('rescue')?.remove()}},500)
  },6500)
 },true)
 window.addEventListener('unhandledrejection',e=>note(e.reason))
 if(torn())document.addEventListener('DOMContentLoaded',show)
 return {note,show,mayReload,exportRaw,get log(){return log}}
})()
