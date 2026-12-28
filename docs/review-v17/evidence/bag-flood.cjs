// BUG-03: what if every piece taken off by automatic equipping went back to the bag?
// Ten pieces the player put in the bag, one hour of idle play, with and without that rule.
// Usage: node bag-flood.cjs [job]. Runs on V17 and on later sources.
const job=Number(process.argv[2]||0)
for(const flood of [false,true]){
 const E=require('./engine.cjs')(7+job),s=E.saveBase(),g=new E.Adventure(s),{collect}=E.Adventure.prototype
 s.chosen=true;g.changeJob(job);g.auto=1
 s.bag=Array.from({length:10},(_,i)=>({job,set:0,slot:i%6,grade:3,rank:20,mod:i%6,power:301+i}))
 const mine=s.bag.map(v=>JSON.stringify(v)),same=E.sameEquipment
 let out=0,full=0
 if(flood)g.collect=function(o){
  const old=o.g&&s.equipped[o.g.slot],r=collect.call(this,o)
  if(old&&s.equipped[o.g.slot]!==old&&![...s.bag,...Object.values(s.library)].some(v=>same(v,old))){
   s.bag.unshift(old)
   if(s.bag.length>40){
    const worst=s.bag.reduce((a,b)=>b.grade<a.grade||b.grade===a.grade&&b.power<=a.power?b:a)
    s.bag.splice(s.bag.indexOf(worst),1);out++
   }
  }
  return r
 }
 for(let i=1;i<=36000;i++){g.update(.1);if(!full&&s.bag.length>=40)full=i/600}
 console.log((flood?'舊裝全部入袋':'現有源碼　　').padEnd(8),'職業',job,'｜一小時後背包',s.bag.length,'件，擠走',out,'件，玩家收藏剩',s.bag.filter(v=>mine.includes(JSON.stringify(v))).length+'/10，滿袋時間',full?full.toFixed(1)+' 分鐘':'沒有滿')
}
