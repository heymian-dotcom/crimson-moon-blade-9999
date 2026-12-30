'use strict'
// V24 最終覆核共用工具。只讀取遊戲原始碼，在記憶體建立虛構角色，不接觸玩家存檔、不連網。
// load({root})            讀取磁碟上的版本（預設是本倉庫）
// load({commit:'e830d08'}) 由 git 歷史讀取舊版本
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')
const REPO=path.join(__dirname,'../../..')
const ROOT=process.env.MOON_ROOT||REPO
const ORDER=['lands','clans','relics','realm','field','challenge','world-kings','guild-rally','field-kings','king-skills','outlands','archive','street','roads']
const NAMES=['lordRound','lordAt','Realm','legendNames','Relics','treasures','affixes','Adventure','saveBase','waitingKings','canSweepGate','tier','gearState','bossKit','bossNeed','canSweep','Regalia','Jobs','Outlands','Realms','dist','point','posePoint','soulRank','autoSpend','cost','itemId','StreetBattle','Fellowship','FieldHunt','CrownBattle','enterOutland','stockRoamer','kingHealth','HeroArchive','settleCrown','rng','newQuest','pathDistance','qKey','crownDrop','BotBrain','startJourney','chapterCaps','offlineCredit','gearTitle','Kings','WarriorNames','GuildNames','identify','aimAngle','radialPoint','upgradeSave','stash','Terrain','areaName','outland','growthPlan','GuildRally','WildNames','Legends','ringCenter','ringRadius','crownClearance','kingMap','strikeSeal']
const cache=new Map()
function source({commit,root=ROOT,files=ORDER}={}){
 const key=(commit||root)+(files===ORDER?'':':'+files)
 if(cache.has(key))return cache.get(key)
 let src
 if(commit){
  const run=(...a)=>execFileSync('git',a,{cwd:REPO,encoding:'utf8',maxBuffer:3e7})
  const has=new Set(run('ls-tree','--name-only',commit).split('\n'))
  src=files.filter(n=>has.has(n+'.js')).map(n=>run('show',commit+':'+n+'.js')).join('\n')
 }else src=files.filter(n=>fs.existsSync(path.join(root,n+'.js'))).map(n=>fs.readFileSync(path.join(root,n+'.js'),'utf8')).join('\n')
 cache.set(key,src);return src
}
function load({seed=12345,now,patch,...where}={}){
 // patch：只在記憶體改寫源碼作修復實驗，永遠不寫回遊戲檔案
 const src=patch?patch(source(where)):source(where),math=Object.create(Math);let s=seed>>>0
 math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
 // 可選：固定時鐘，令世界事件、天氣、首領可以重現
 const D=now==null?Date:class extends Date{constructor(...a){a.length?super(...a):super(typeof now==='function'?now():now)}static now(){return typeof now==='function'?now():now}}
 const get=NAMES.map(n=>n+':typeof '+n+"==='undefined'?undefined:"+n).join(',')
 const E=new Function('Math','Date',src+'\nreturn {'+get+'}')(math,D)
 E.reseed=v=>{s=v>>>0};return E
}
// 建立一個完成主線、穿齊六件裝備的虛構角色。grade 0-5，power 為每件戰力。
function hero(E,{job=0,level=60,n=16,grade=4,power=400,rank=40,set=null,k=5000,journey=true,chapter=6,gear=true}={}){
 const s={...E.saveBase(),chosen:true,job,level,k,jobKills:k,time:1}
 for(let i=0;i<36;i++)s.quests['f'+i]={...E.newQuest(),wins:1,done:true,step:6,count:1}
 s.n=n;s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0}
 if(gear)s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:set??slot%3,grade,rank,power,mod:slot}))
 s.wear=false
 if(!journey)delete s.time
 const g=new E.Adventure(s)
 if(g.s.journey)Object.assign(g.s.journey,{chapter,voucher:false})
 return g
}
// 預設寫入本目錄的 data/；設定 MOON_OUT 就寫到指定資料夾，不會蓋過覆核當日的原始數據。
const OUT=process.env.MOON_OUT||path.join(__dirname,'data')
const save=(name,data)=>{fs.mkdirSync(path.dirname(path.join(OUT,name)),{recursive:true});fs.writeFileSync(path.join(OUT,name),typeof data==='string'?data:JSON.stringify(data,null,1)+'\n')}
const avg=a=>a.reduce((x,y)=>x+y,0)/(a.length||1)
const pct=(a,b)=>(100*(a/b-1)).toFixed(1)+'%'
module.exports={load,hero,save,avg,pct,ROOT,REPO,source}
