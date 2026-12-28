// Real cross-version saves: play each historical release, then load the result in the current code (and current saves in older releases).
const {execFileSync}=require('child_process'),R=require('path').join(__dirname,'../../..')
const E=require('./engine.cjs')(99)
const old=require('./releases.cjs')
const show=(c,f)=>{try{return execFileSync('git',['-C',R,'show',c+':'+f],{encoding:'utf8',maxBuffer:1e8,stdio:['ignore','pipe','ignore']})}catch{return ''}}
const build=c=>{const src=['lands','clans','field','street'].map(n=>show(c,n+'.js')).join('\n');return new Function(src+'\nreturn {Adventure,saveBase}')()}
for(const [name,c] of old){
 const line=[name.padEnd(6),c]
 try{
  const O=build(c),s=O.saveBase(),g=new O.Adventure(s);s.chosen=true
  for(const j of [1,2,0]){g.changeJob(j);g.auto=1;for(let i=0;i<1800;i++)g.update(.1)}
  const raw=JSON.stringify(s),b={atk:g.atk,hp:g.max,lv:s.level,gold:s.gold,k:s.k,eq:s.equipped.filter(Boolean).map(o=>o.power).join('/')}
  let v='通過';try{E.HeroArchive.validate(raw)}catch(e){v='❌ '+e.message}
  const n=new E.Adventure(JSON.parse(raw)),a={atk:n.atk,hp:n.max,lv:n.s.level,gold:n.s.gold,k:n.s.k,eq:n.s.equipped.filter(Boolean).map(o=>o.power).join('/')}
  for(let i=0;i<600;i++)n.update(.1)
  line.push('舊檔→現行 驗證',v,'等級/裝備/攻擊/氣血保留',a.gold>=b.gold&&a.atk>=b.atk&&a.hp>=b.hp&&a.lv===b.lv&&a.k===b.k&&a.eq===b.eq?'✓':'❌ '+JSON.stringify([b,a]),'金幣',b.gold+'→'+a.gold,'再玩一分鐘',Number.isFinite(n.rating)?'✓':'❌')
  // Rollback: a current save opened by the older engine.
  const s17=E.saveBase(),g17=new E.Adventure(s17);s17.chosen=true;g17.changeJob(1);g17.auto=1;for(let i=0;i<3000;i++)g17.update(.1)
  for(let slot=0;slot<6;slot++)g17.collect({g:{job:1,set:23,slot,grade:5,rank:70,mod:1,sigil:3,power:900},gold:0,jade:0,xp:0,pk:true})
  if(s17.bag[0])s17.bag[0].lock=true // a field that older releases do not know
  if(name==='V17'){
   const item=s17.equipped[0]
   s17.recycled={time:Date.now(),job:s17.job,items:[item],gold:item.power}
   const previous=new O.Adventure(JSON.parse(JSON.stringify(s17)))
   previous.changeJob(2)
   if(previous.s.job!==2||previous.s.recycled?.job!==1)throw Error('V17 job change not reproduced')
   const back=JSON.stringify(previous.s)
   E.HeroArchive.validate(back)
   const current=new E.Adventure(JSON.parse(back))
   if(current.s.recycled!==undefined||current.s.gold!==previous.s.gold)throw Error('Stale undo after rollback')
   line.push('｜現行檔→V17 轉職→現行 ✓')
  }
  try{const o=new O.Adventure(JSON.parse(JSON.stringify(s17)))
   if(name==='V18.0'&&(o.s.level!==s17.level||o.s.gold!==s17.gold||JSON.stringify(o.s.equipped)!==JSON.stringify(s17.equipped)||o.atk<g17.atk||o.max<g17.max))throw Error('Rollback lost progress')
   for(let i=0;i<300;i++)o.update(.1);line.push('｜現行檔→舊版',Number.isFinite(o.rating)?'✓':'❌ NaN')}catch(e){line.push('｜現行檔→舊版','❌',String(e.message).slice(0,60))}
 }catch(e){line.push('ERR',String(e.message).slice(0,90))}
 console.log(line.join(' '))
}
