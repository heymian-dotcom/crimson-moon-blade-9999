'use strict'
// An isolated 60-second session on the actual boss, rendering and input path.
// Only anonymous counters in RAM. Never connect the save desk in this mode.
const drill=new URLSearchParams(location.search).get('drill')==='1'
const TouchTrial=(()=>{
 let running=false,since=null,held=0,peak=1,paired=0,cancelled=0,basic=0,skills=0,last=-1
 function hero(){
  const job=Number(new URLSearchParams(location.search).get('job'))
  return {...saveBase(),job:[0,1,2].includes(job)?job:0,chosen:true,hasSeenForms:true,level:60}
 }
 function sample(){
  if(running)peak=Math.max(peak,window.visualViewport?.scale||1)
 }
 function start(){
  running=true
  $('trialReadout').hidden=false
  sample()
  toast('練習 · 左手推搖桿，右手連撳普攻同技能',3)
 }
 function track(i){
  if(!running||menu)return
  if(i)skills++
  else basic++
  if(joyId!==null&&(controlled().joy.x||controlled().joy.y))paired++
 }
 function stick(on){
  if(!running)return
  if(on&&since===null)since=performance.now()
  if(!on&&since!==null){held+=(performance.now()-since)/1000;since=null}
 }
 function tick(){
  if(!running)return
  sample()
  const n=Math.floor(crownFight.elapsed*5)
  if(n===last)return
  last=n
  el('trialReadout','試刀　雙手 '+paired+'　縮放 '+peak.toFixed(2)+'×')
 }
 function report(f,finish=false){
  stick(false);sample()
  if(finish){running=false;$('trialReadout').hidden=true;leaveKing()}
  const roleButtons=Jobs.map((job,i)=>'<a class="wide" href="?v=24.2.1&drill=1&job='+i+'">'+job.name+'再試</a>').join('')
  open(finish?'試刀紀錄':'試刀暫停',
   '<div class="trialReport"><strong>最高縮放 '+peak.toFixed(2)+'×</strong>'+
   '<p>推住搖桿出招 '+paired+' 次<br>推桿 '+held.toFixed(1)+' 秒　普攻 '+basic+' 次　技能 '+skills+' 次<br>系統取消觸控 '+cancelled+' 次</p></div>'+
   '<small>只計今場收到嘅按掣，包括冷卻中。取消觸控可能由系統手勢引起。練習唔會改存檔，數據只留喺呢一頁。</small>'+
   (finish?roleButtons:main('kingResume','繼續試刀'))+
   '<a class="wide" href="?v=24.2.1">返回主遊戲</a>',finish?'drillDone':'kingPause',false)
 }
 if(drill){
  window.visualViewport?.addEventListener('resize',sample)
  window.addEventListener('pointercancel',e=>{
   if(running&&!menu&&e.target.closest?.('#joystick,.skill'))cancelled++
  },true)
 }
 return {hero,start,tick,track,report,stick}
})()
