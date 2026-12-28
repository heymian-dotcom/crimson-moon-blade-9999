'use strict'
// 電腦玩家行為量度。甲、街頭開紅：殘血會不會退、有沒有避開玩家、會不會集火、會不會執地上的裝備、有沒有召援。
// 乙、野外日常：玩家企定十分鐘，附近電腦玩家打甚麼、有沒有搶走玩家腳邊的怪、有沒有執裝。丙、新首領：玩家不在場十分鐘有沒有人去打。丁、野外爭王：玩家到場前血量。
const {load,hero,save,avg}=require('./lib.cjs'),out={}
{const s={場數:0,敵人殘血時的移動:{靠近:0,遠離:0,不動:0},同一刻多人打同一目標:0,多人在場時刻:0,地上戰利品被電腦拾走:0,掉落件數:0,援兵到場人數:0,同時出殺招最多人數:0,敵方出殺招次數:0}
 for(let seed=1;seed<=24;seed++){const E=load({seed}),{dist}=E,g=hero(E,{job:seed%3,level:60,n:16,grade:4,power:400});g.social.join(0);g.social.fill();const r=g.social.street,v=g.social.list.find(v=>r.hostile(v)&&v.id%6===1);if(!v)continue
  Object.assign(v,g.land.closest({x:g.hero.x+3,y:g.hero.y}));r.arm();if(!r.engage(v))continue;s.場數++;let end=null,seen=new Set();const em=g.emit;g.emit=function(k,z,...q){if(k==='streetEnd')end=1;if(k==='windup')s.敵方出殺招次數++;return em?.call(this,k,z,...q)};const last=new Map(),mine=new Set()
  for(let t=0;t<1500&&!end&&r.battle;t++){const f=r.focus();if(f&&!f.dead){if(dist(f,g.hero)>2)g.tap(f,f);else{g.target=f;g.press=true;g.manualUntil=g.clock+1}}
   g.update(.05);if(!r.battle)break;const live=r.enemies;live.forEach(e=>seen.add(e.id));s.同時出殺招最多人數=Math.max(s.同時出殺招最多人數,live.filter(e=>e.street.tell).length)
   for(const e of live){const p=last.get(e);if(p&&e.life<e.max*.25&&t%5===0){const d=dist(e,g.hero)-p;s.敵人殘血時的移動[d<-.12?'靠近':d>.12?'遠離':'不動']++}if(t%5===0)last.set(e,dist(e,g.hero))}
   if(live.length>1&&t%10===0){s.多人在場時刻++;const c={};for(const e of live){const foes=[g.hero,...r.allies].filter(x=>x===g.hero||!x.dead);foes.sort((a,b)=>dist(a,e)-dist(b,e));const k=foes[0]===g.hero?'我':foes[0]?.id;c[k]=(c[k]||0)+1}if(Math.max(...Object.values(c))>1)s.同一刻多人打同一目標++}
   for(const o of g.pickups)if(o.pk&&!mine.has(o)){mine.add(o);s.掉落件數++}for(const o of mine)if(o.taken){s.地上戰利品被電腦拾走++;mine.delete(o)}}
  s.援兵到場人數+=Math.max(0,seen.size-1)}
 s.每場援兵=+(s.援兵到場人數/s.場數).toFixed(1);out.街頭開紅=s;console.log(JSON.stringify(s,null,1))}
{const rows=[];for(const seed of [3,8,15]){const E=load({seed}),{dist}=E,g=hero(E,{job:0,level:40,n:8,power:150});g.invul=1e9;let kills=0,near=0,pick=0,drops=0;const l=new Map();for(let t=0;t<12000;t++){g.auto=0;g.press=false;g.cancelNav?.();g.update(.05);for(const m of g.mobs){if(m.dead&&!l.get(m)&&!m.boss){kills++;if(dist(m,g.hero)<6)near++}l.set(m,!!m.dead)}for(const o of g.pickups)if(o.taken)pick++}rows.push({種子:seed,十分鐘電腦擊殺:kills,其中在我六格內:near,被執走裝備:pick})}console.table(rows);out.野外日常=rows}
{const E=load({seed:5,now:Date.UTC(2026,11,28,1,5)}),g=hero(E,{job:0,level:60,n:12,power:300});g.realm=E.Realm.state(g.s);g.s.k=0;const far=g.land.free.filter(p=>E.dist(p,g.hero)>15)[0],m=E.Realm.summon(g,far);const a=m.life;for(let t=0;t<12000;t++){g.auto=0;g.update(.05)}out.新首領無人在場十分鐘後血量=Math.round(100*m.life/a)+'%';console.log('新首領無人在場十分鐘',out.新首領無人在場十分鐘後血量)}
{const E=load({seed:5}),rows=[];const g=hero(E,{job:0,level:60,n:12,power:300});let at=0;g.lordTime=()=>at;g.s.worldKings={epoch:0,salt:77,maps:{}};for(const age of [5,15,30,45,60,75]){at=1200+age-E.lordRound(g,8,1200).age;const z=E.lordAt(g,8,at);rows.push({大王出現後秒數:Math.round(z.age),血量:z.pct+'%',在場電腦人數:z.count,領先行會:['赤虎盟','蒼龍會','碧羽堂'][z.leader],已被搶走:z.gone})}console.table(rows);out.野外爭王未到場=rows}
save('34-ai-behaviour.json',out)
