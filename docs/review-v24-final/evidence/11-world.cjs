'use strict'
// 世界狀態：八事件、四天氣、通緝、繁榮、妖氣、佔領。做法：同一角色、同一亂數種子、同一時刻，只改一個狀態，
// 手動清怪 90 秒，再比較整個世界的指紋（擊殺、金幣、經驗、氣血、每隻怪的位置與血量）。指紋相同＝該狀態對玩法沒有任何影響。
const {load,hero,save}=require('./lib.cjs'),{manual}=require('./bot.cjs')
const now=Date.UTC(2026,11,28,1,5)
function run(patch,{boss=false,secs=90,auto=0}={}){
 const E=load({seed:21,now}),state=E.Realm.state
 E.Realm.state=function(s,n,t){const r=state.call(E.Realm,s,n,t);if(!r.patched){Object.assign(r,patch(r)||{});r.patched=true}if(patch.force)Object.assign(r,patch.force);return r}
 const g=hero(E,{job:0,level:60,n:10,power:200,k:500});g.social.join(0);if(!boss)g.s.k=0
 g.mobs=g.mobs.filter(m=>!m.wild)
 let msg=[];g.emit=(k,z)=>{if(k==='message')msg.push(z)}
 if(boss){g.realm=E.Realm.state(g.s);const m=E.Realm.summon(g,g.land.closest({x:g.hero.x+3,y:g.hero.y}),6);m.life=m.max=1e12}
 const zones=[];const z=g.zone.bind(g);g.zone=(...a)=>{zones.push(1);return z(...a)}
 for(let t=0;t<secs*20;t++){if(auto)g.auto=2;else manual(g,t);g.update(.05)}
 return {k:g.s.k,zones:zones.length,print:JSON.stringify([g.s.k,g.s.gold,g.s.xp,Math.round(g.hp),g.hero.x.toFixed(3),g.mobs.map(m=>[m.x.toFixed(2),Math.round(m.life)])]),gold:g.s.gold,g4:[...g.s.bag,...Object.values(g.s.library)].filter(o=>o.grade>=4).length,msg}
}
const P=o=>Object.assign(()=>o,{force:o}),E=load({now}),rows=[]
const none=run(P({event:99,weather:0}))
E.Realm.events.forEach((name,event)=>{const r=run(P({event,weather:0}));rows.push({類別:'事件',名稱:name,普通清怪有分別:r.print!==none.print,說明:''})})
E.Realm.weather.forEach((name,weather)=>{const r=run(P({event:99,weather})),b=run(P({event:99,weather}),{boss:true,secs:40}),b0=run(P({event:99,weather:0}),{boss:true,secs:40});rows.push({類別:'天氣',名稱:name,普通清怪有分別:r.print!==none.print,說明:'首領戰圈數 '+b0.zones+' → '+b.zones})})
for(const [name,key,v] of [['通緝 100','heat',100],['繁榮 100','wealth',100],['妖氣 60','mist',60],['妖氣 99','mist',99],['佔領 100','flags',[100,0,0,0]],['敵對行會','rival',1]]){const r=run(P({event:99,weather:0,[key]:v}));rows.push({類別:'狀態',名稱:name,普通清怪有分別:r.print!==none.print,說明:''})}
{ // 血月：手動品階提升比率；事件五：領地救援
 const count=event=>{let a=0,n=0;for(let seed=1;seed<=30;seed++){const E=load({seed,now}),g=hero(E,{level:60,n:10,power:200});g.auto=0;g.worldEvent=event;for(let i=0;i<4000;i++){g.pickups=[];g.s.pity=0;g.drop({x:1,y:1},0);const o=g.pickups[0].g;if(o){n++;if(o.grade>=4)a++}}}return a/n}
 const a=count(99),b=count(0);rows.push({類別:'事件效果',名稱:'血月手動神裝率',普通清怪有分別:true,說明:(a*100).toFixed(2)+'% → '+(b*100).toFixed(2)+'%'})
 const r=run(P({event:5,weather:0,flags:[80,0,0,0]}));rows.push({類別:'事件效果',名稱:'雙旗對峙＋己方領地，低血救援',普通清怪有分別:r.msg.includes('領地守軍救援'),說明:'只在血量低於 25% 時補一次血，沒有雙旗玩法'})
}
{ // 宣戰、護鏢：清普通怪計不計數、要多少秒、可否連續接
 for(const kind of ['war','escort']){const E=load({seed:5,now}),g=hero(E,{level:60,n:10,power:200});g.social.join(0);g.mobs=g.mobs.filter(m=>!m.wild);let done=0,first=null,pay=0;const gold=g.s.gold,F=E.Realm.finishContract;E.Realm.finishContract=function(...x){const b=g.s.gold;F.apply(this,x);pay+=g.s.gold-b};g.emit=(k,z)=>{if(k==='message'&&/佔領度增加|護鏢成功/.test(z)){done++;first??=g.clock}}
  for(let t=0;t<600*20;t++){if(!g.stun&&!g.wait&&!E.Realm.state(g.s).contract)E.Realm.contract(g,kind);manual(g,t);g.update(.05)}
  rows.push({類別:'行會任務',名稱:kind==='war'?'宣戰':'護鏢',普通清怪有分別:true,說明:`首次完成 ${first?.toFixed(0)} 秒；十分鐘完成 ${done} 次；佔領 ${E.Realm.state(g.s).flags.slice(0,3).join('/')}；金幣 +${g.s.gold-gold}（其中任務獎金 ${Math.round(pay)}，其餘為怪物掉落）；沒有鏢車、路線或目標行會據點`})}
}
console.table(rows);save('11-world.json',rows)
