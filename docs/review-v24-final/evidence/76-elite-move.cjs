'use strict'
// 精英關（每張圖尾王之前要斬八至十隻精英）現況，以及「精英要有一招必須應對」的試算。只改記憶體，不改遊戲。
// 現況：精英每 5.7 秒一次震地，傷害 1,260 × 地圖係數，預兆 1.6 秒。
// 加重：同一招，傷害 ×8（合乎進度的角色約失三成氣血）。
// 起手式：精英一交手就先出這一招（預兆 1.2 秒、傷害 ×8）；出招期間霸體，只受部分傷害；完美格擋或極限閃避即時破防。氣血可另加倍數。
// 用法：node 76-elite-move.cjs [種子數] [霸體受傷比例×氣血倍數,…]
const fs=require('fs'),path=require('path'),{load,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const N=+(process.argv[2]||5),list=(process.argv[3]||'0.2x1,0.35x1').split(','),rows=[]
const swap=(src,a,b)=>{if(src.split(a).length!==2)throw Error('找不到要改的一行：'+a.slice(0,60));return src.replace(a,()=>b)}
const slam='m.sentinel?this.max*.115:this.scale*1260,1.6,0,m)'
const plans={現況:s=>s,加重:s=>swap(s,slam,slam.replace('1260','10080'))}
for(const x of list){const [k,hp]=x.split('x').map(Number);plans[`起手式，霸體受傷 ${k*100}%`+(hp>1?`，氣血 ×${hp}`:'')]=s=>{
 s=swap(s,'if(m.elite&&!m.boss&&!m.rare&&d<5&&m.cd<=0){\n m.cd=5.7\n this.zone(h,1.9,'+slam,'if(m.elite&&!m.boss&&!m.rare&&d<5&&(m.cd<=0||!m.opened&&!m.sentinel)){\n m.cd=5.7;m.opened=true;if(!m.sentinel)m.armor=this.clock+1.2\n this.zone(h,1.9,m.sentinel?this.max*.115:this.scale*10080,m.sentinel?1.6:1.2,0,m)')
 s=swap(s,'if(m.broken>this.clock)d=Math.round(d*1.45)','if(m.broken>this.clock)d=Math.round(d*1.45)\n else if(m.elite===1&&(m.armor>this.clock||!m.opened&&!m.sentinel&&!m.rare))d=Math.round(d*'+k+')')
 if(hp>1)s=swap(s,'elite?211000:',`elite?${211000*hp}:`)
 return swap(s,'}else this.stagger(m,35)\n','}else this.stagger(m,35)\n  if(m?.armor>this.clock-.2){m.armor=0;this.stagger(m,100);this.answered=(this.answered||0)+1}\n')}}
const modes=['親手，識應對','親手，不應對','全自動推圖']
for(const plan in plans)try{load({seed:1,now:0,patch:plans[plan]})}catch(e){if(!/找不到要改/.test(e.message))throw e;console.log('略過試算方案（遊戲已改寫）：'+plan);delete plans[plan]}
for(const plan in plans)for(const mode of modes)for(const at of ['30m','1h','2h','4.5h'])for(const job of [0,1,2])for(let n=0;n<N;n++){
 let now=Date.UTC(2026,11,28,1,0);const E=load({seed:11+n*37,now:()=>now,patch:plans[plan]}),s=JSON.parse(fs.readFileSync(path.join(__dirname,'data/natural',job+'-'+at+'.json'),'utf8')),g=new E.Adventure(s,()=>{}),{dist}=E
 const elite=m=>m&&m.elite===1&&!m.boss&&!m.rare&&!m.sentinel,first=new Map(),took=[];let hits=0,loss=0,falls=0,was=true,least=1,slams=0,seen=new WeakSet(),hold=null
 g.q.step=g.order().indexOf(7);g.q.count=0;g.q.sub=0;g.q.done=false;g.wait=0;g.assign();if(g.type!==7)throw Error('不是精英關 '+g.type) // 有存檔停在過關等候，先清除
 const total=g.quota,q=g.q
 const hit=g.hit.bind(g);g.hit=(m,...a)=>{if(elite(m)&&!first.has(m.uid))first.set(m.uid,g.clock);const b=m.dead;hit(m,...a);if(elite(m)&&!b&&m.dead&&first.has(m.uid)){took.push(g.clock-first.get(m.uid));first.delete(m.uid)}}
 const harm=g.harm.bind(g);g.harm=(d,m)=>{const b=g.hp;harm(d,m);if(elite(m)&&d>g.scale*1000&&g.hp<b){hits++;loss+=(b-g.hp)/g.max}}
 let t=0;for(;t<300*20&&!g.wait&&g.q===q&&g.type===7;t++){
  if(mode==='全自動推圖'){if(!g.auto&&!g.stun){g.press=false;g.auto=1}}
  else if(!g.stun){if(g.auto)g.cancel()
   if(!hold||hold.dead||hold.remove||!g.mobs.includes(hold))hold=g.objective()
   const h=g.hero,near=g.nearest(g.mobs,h,m=>!m.dead&&(!m.boss||m===hold)&&dist(m,h)<g.job.range+1.1&&g.land.clear(h,m))
   if(near){if(!g.target||g.target.dead||dist(g.target,h)>g.job.range+1.2)g.target=near;if(g.goTo)g.cancelNav();manual(g,t,{dodge:mode==='親手，識應對'})}
   else{g.press=false;if(hold&&(t%10===0||!g.way.length))g.tap(hold,hold.life?hold:null)}}
  g.update(.05);now+=50
  for(const z of g.zones)if(elite(z.m)&&z.radius===1.9&&!seen.has(z)){seen.add(z);slams++}
  if(g.hp>0)least=Math.min(least,g.hp/g.max);if(was&&g.hp<=0)falls++;was=g.hp>0
 }
 took.sort((a,b)=>a-b)
 rows.push({方案:plan,打法:mode,存檔:at,職業:['戰士','法師','道士'][job],種子:n,要斬:total,已斬:took.length,完成:took.length>=total,過關秒:t/20,每隻用時:took[took.length>>1]||0,出招:slams,捱中:hits,應對成功:g.answered||0,失血合計:loss,最低氣血:least,氣絕:falls})
}
const add=(l,k)=>l.reduce((a,x)=>a+x[k],0),mean=(l,k)=>add(l,k)/l.length,sum=[]
for(const plan in plans)for(const mode of modes){const l=rows.filter(x=>x.方案===plan&&x.打法===mode);sum.push({方案:plan,打法:mode,完成:l.filter(x=>x.完成).length+'／'+l.length,每隻用時秒:+mean(l,'每隻用時').toFixed(2),過關秒:Math.round(mean(l,'過關秒')),每隻出招:+(add(l,'出招')/add(l,'已斬')).toFixed(2),'出招有捱中%':Math.round(100*add(l,'捱中')/Math.max(1,add(l,'出招'))),應對成功:add(l,'應對成功'),'捱中一次失血%':Math.round(100*add(l,'失血合計')/Math.max(1,add(l,'捱中'))),'最低氣血%':Math.round(100*Math.min(...l.map(x=>x.最低氣血))),每關氣絕:+mean(l,'氣絕').toFixed(2)})}
const cells=[]
for(const plan in plans)for(const mode of modes)for(const at of ['30m','1h','2h','4.5h'])for(const job of ['戰士','法師','道士']){const l=rows.filter(x=>x.方案===plan&&x.打法===mode&&x.存檔===at&&x.職業===job);cells.push({方案:plan,打法:mode,存檔:at,職業:job,場數:l.length,每隻用時秒:+mean(l,'每隻用時').toFixed(2),過關秒:Math.round(mean(l,'過關秒')),出招:add(l,'出招'),捱中:add(l,'捱中'),應對成功:add(l,'應對成功'),'捱中一次失血%':Math.round(100*add(l,'失血合計')/Math.max(1,add(l,'捱中'))),'最低氣血%':Math.round(100*Math.min(...l.map(x=>x.最低氣血))),每關氣絕:+mean(l,'氣絕').toFixed(2)})}
console.table(sum);save('76-elite-move.json',{平均:sum,逐格:cells})
