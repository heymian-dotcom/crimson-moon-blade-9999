'use strict'
// 赤月深入：一、反覆深入再撤離，多久集齊 36 件神器；二、撤離有沒有風險；三、離開地圖等於安全撤離。
const {load,hero,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const out={};let clock=Date.UTC(2026,11,28,3,5)
function farm(name,opt,minutes){
 const E=load({seed:3,now:()=>clock}),g=opt.fresh?(()=>{const s={...E.saveBase(),chosen:true,job:opt.job};const g=new E.Adventure(s);E.startJourney(s);return g})():hero(E,{job:opt.job,level:opt.level,n:0,power:opt.power,chapter:opt.chapter??2})
 const j=g.s.journey;j.artifacts={};j.bound=[];j.stones=0;const times=[];let deaths=0,floors=0,lost=0,best=0
 g.emit=(k,z)=>{if(k==='revive')deaths++;if(k==='message'&&String(z).startsWith('深入第'))floors++}
 for(let t=0;t<minutes*1200;t++){
  const d=j.depth
  if(!g.stun&&!g.wait){
   if(!d)E.Realm.delve(g)
   else if(d.ready){best=Math.max(best,d.floor);if(d.floor>=(opt.floors||10))E.Realm.extract(g);else E.Realm.delve(g)}
  }
  if(g.legend&&!g.legend.dead&&!g.stun){if(E.dist(g.hero,g.legend)>g.job.range)g.tap(g.legend,g.legend);else g.target=g.legend}
  manual(g,t);g.update(.05);clock+=50
  const n=Object.keys(j.artifacts).length;while(times.length<n)times.push(+(g.clock/60).toFixed(1))
 }
 out[name]={分鐘:minutes,打贏層數:floors,最深層:best,氣絕:deaths,神器數:times.length,第1件:times[0],第5件:times[4]??'—',第10件:times[9]??'—',第20件:times[19]??'—',剩餘神鑄石:j.stones,最後取得分鐘:times.at(-1)}
}
farm('全新戰士，由零開始，每兩層撤離',{fresh:true,job:0,floors:2},30)
farm('Lv.60 戰士，第一關地圖，每十層撤離',{job:0,level:60,power:300},40)
farm('Lv.120 法師，第一關地圖，每十層撤離',{job:1,level:120,power:500},40)
{ // 打到一半時撤離、換圖
 const E=load({seed:3,now:clock}),g=hero(E,{job:0,level:120,n:0,power:500});g.s.journey.artifacts={};g.s.journey.bound=[]
 E.Realm.delve(g);g.manualUntil=1e9;const m=g.legend;m.life=1;g.hit(m,10,true);out.打贏一層後={暫存:g.s.journey.depth.loot.length}
 E.Realm.delve(g);const before=Object.keys(g.s.journey.artifacts).length;g.enter(1)
 out.第二層首領未死就換地圖={之前神器:before,之後神器:Object.keys(g.s.journey.artifacts).length,暫存仍在:!!g.s.journey.depth}
}
console.log(JSON.stringify(out,null,1));save('09-delve.json',out)
