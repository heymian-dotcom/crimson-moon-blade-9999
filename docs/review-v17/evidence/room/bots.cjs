const WebSocket=require('ws'),[,,port,n,rooms,mode]=process.argv;let k=0
for(let i=0;i<+n;i++)setTimeout(()=>{const ws=new WebSocket('ws://127.0.0.1:'+port+'/?r='+(i%+rooms));let a=Math.random()*6.28
 ws.on('open',()=>setInterval(()=>{if(Math.random()<.1)a=mode==='pile'?Math.random()*6.28:a+Math.random()-.5;const go=Math.random()<.85;ws.send(Buffer.from([go?Math.cos(a)*127&255:0,go?Math.sin(a)*127&255:0,Math.random()<.12?2:1]))},66));ws.on('error',()=>{})},i*4)
