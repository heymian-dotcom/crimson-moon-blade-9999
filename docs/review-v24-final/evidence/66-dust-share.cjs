'use strict'
// 赤魂收入有幾多來自裝備自動回收：新角色掛機一小時、手動一小時，三職業各一個種子。用法：node 66-dust-share.cjs
const {load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs'),out=[]
for(const mode of ['掛機','手動'])for(const job of [0,1,2]){
 let clock=Date.UTC(2026,11,28,0,0);const E=load({seed:900+job*7+101,now:()=>clock}),s={...E.saveBase(),chosen:true,job},g=new E.Adventure(s);E.startJourney(s)
 const start=s.journey.dust||0;let rec=0;const collect=g.collect.bind(g);g.collect=o=>{const a=s.journey.dust;collect(o);rec+=s.journey.dust-a}
 let gain=0,last=s.journey.dust
 const {dist}=E;let hold=null,held=null
 for(let t=0;t<72000;t++){
  if(mode==='掛機')g.auto=1
  else{if(g.auto)g.cancel()
   if(!g.stun&&!g.wait){
    if(g.kingReady)E.settleCrown(g,{result:{won:true,time:90,clean:false,swift:false},mode:'gate',region:g.region,rank:g.gateRank,seal:0,hearts:2,elapsed:120,g:{s}})
    else if(g.q.done){g.next();g.auto=0}
    else{const h=g.hero,boss=g.legend&&!g.legend.dead?g.legend:null
     if(!hold||hold.dead||hold.remove||(hold.life==null?!g.nodes.includes(hold):!g.mobs.includes(hold))||g.q.sub&&!hold.quest||boss&&hold!==boss||held!==g.q)hold=boss||g.objective(),held=g.q
     const near=g.nearest(g.mobs,h,m=>!m.dead&&(!m.boss||m===hold||m.legend!=null)&&dist(m,h)<g.job.range+1.1&&g.land.clear(h,m))
     if(near){if(!g.target||g.target.dead||dist(g.target,h)>g.job.range+1.2)g.target=near;if(g.goTo)g.cancelNav();manual(g,t)}
     else{g.press=false;if(hold&&(t%10===0||!g.way.length))g.tap(hold,hold.life?hold:null)}}}}
  g.update(.05);clock+=50
  if(s.journey.dust>last)gain+=s.journey.dust-last;last=s.journey.dust
 }
 out.push({玩法:mode,職業:['戰士','法師','道士'][job],一小時赤魂收入:gain,來自自動回收:rec,比例:Math.round(100*rec/gain)+'%'})
}
console.table(out);save('66-dust-share.json',out)
