'use strict'
// 轉職保留：三職業各自穿戴、鎖定背包、鍛造、練習；來回轉 10 次及存讀檔後逐件核對編號、戰力、詞綴、神器、赤魂。
const {load,hero,save}=require('./lib.cjs'),E=load({seed:9}),g=hero(E,{job:0,level:80,n:10,grade:4,power:300,rank:20,k:8000}),s=g.s,snap={},bad=[]
const uids=()=>s.equipped.map(x=>x&&[x.uid,x.power,x.affix?x.affix.type+'級'+x.affix.rank:null,x.set].join('/')),kit=()=>JSON.stringify({穿戴:uids(),背包:s.bag.map(x=>x.uid),寶庫:Object.keys(s.library).length,鍛造:s.forge,練習:s.practice})
g.s.journey.artifacts={1:2,17:0};g.s.journey.dust=500
for(const j of [0,1,2]){g.changeJob(j);for(let i=0;i<6;i++){const o={job:j,slot:i,set:i%6,grade:4,rank:20,mod:i,power:310+i};g.collect({g:o,gold:0,jade:0,xp:0})}s.forge[j]=7;for(let k=0;k<3;k++)g.collect({g:{job:j,slot:k,set:1,grade:3,rank:9,mod:0,power:90+k},gold:0,jade:0,xp:0});snap[j]=kit()}
const relic=JSON.stringify([s.journey.artifacts,s.journey.dust])
for(let i=0;i<10;i++){const j=(i*2+1)%3;g.changeJob(j);if(kit()!==snap[j])bad.push('第 '+(i+1)+' 次轉職後第 '+j+' 職業有變')}
if(JSON.stringify([s.journey.artifacts,s.journey.dust])!==relic)bad.push('神器或赤魂有變')
let raw=JSON.parse(JSON.stringify(s)),valid=true;try{E.HeroArchive.validate(JSON.stringify(s))}catch(e){valid=String(e)}const g2=new E.Adventure(raw);for(const j of [1,2,0]){g2.changeJob(j);const u=JSON.stringify(raw.equipped.map(x=>x&&x.uid)),w=JSON.stringify(JSON.parse(snap[j]).穿戴.map(x=>x&&+x.split('/')[0]));if(u!==w)bad.push('存讀檔後第 '+j+' 職業裝備編號不同')}
const all=[];for(const j of [0,1,2])for(const x of JSON.parse(snap[j]).穿戴.concat())all.push(x.split('/')[0]);const out={匯入檢查接受:valid,核對職業:3,轉職次數:13,問題:bad,裝備編號重複:all.length-new Set(all).size,有詞綴而保留的件數:[0,1,2].map(j=>JSON.parse(snap[j]).穿戴.filter(x=>x.split('/')[2]!=='').length).join('／')};console.log(out);save('31-class-switch.json',out)
