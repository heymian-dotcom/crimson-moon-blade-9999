const {fork,spawn}=require('child_process')
const test=(port,players,rooms,mode)=>new Promise(res=>{const s=fork('./room.cjs',[port,rooms]);let b=[]
 s.on('message',m=>{if(m==='up'){for(let i=0;i<2;i++)b.push(spawn('node',['bots.cjs',port,players/2,rooms,mode]));setTimeout(()=>s.send('start'),3500);setTimeout(()=>s.send('stop'),8500)}
  else{b.forEach(x=>x.kill());s.kill();res({情景:rooms===1?players+' 人擠同一屏':players+' 人分 '+rooms+' 張圖',在線:m.n,'單核CPU%':m.cpu,'每tick ms':m.tick,'最長 ms':m.max,實際Hz:m.hz,'每人下行 KB/s':m.kbs,平均可見:m.vis,'記憶體MB':m.rss})}})})
;(async()=>{const rows=[];for(const a of JSON.parse(process.argv[2]))rows.push(await test(...a));console.table(rows)})()
