// Loads the untouched V17 engine sources with a seeded Math.random.
const fs=require('fs'),R=require('path').join(__dirname,'../../../')
module.exports=(seed=12345,files=['lands','clans','relics','realm','field','challenge','world-kings','guild-rally','field-kings','king-skills','outlands','archive','street'])=>{
 const src=files.map(n=>fs.readFileSync(R+n+'.js','utf8')).join('\n')
 const math=Object.create(Math);let s=seed>>>0
 math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
 const names=['Realm','legendNames','Relics','treasures','affixes','Adventure','saveBase','waitingKings','canSweepGate','tier','gearState','bossKit','bossNeed','canSweep','Regalia','Jobs','Outlands','Realms','dist','point','posePoint','soulRank','autoSpend','spentPoints','lessonBonus','forgePrice','lessonPrice','cost','itemId','StreetBattle','Fellowship','FieldHunt','CrownBattle','enterOutland','stockRoamer','kingHealth','makeRelic','bankRelic','huntLedger','HeroArchive','settleCrown','rng','divinePiece','qKey','newQuest','kingMap','lordOffset','featuredIds','strikeSeal','crownDrop','startRush','sameEquipment']
 const get=names.map(n=>n+':typeof '+n+"==='undefined'?undefined:"+n).join(',')
 return new Function('Math',src+'\nreturn {'+get+'}')(math)
}
