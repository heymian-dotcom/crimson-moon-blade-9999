'use strict'
// 24 首領的行為：會不會移動、追擊、普攻；離開 10 格會怎樣；掛機時會怎樣；玩家變強後傷害會否相對下降；電腦行會會否先開打。
const {load,hero,save}=require('./lib.cjs')
const now=Date.UTC(2026,11,28,1,5),out={}
function arena(n,o={}){const E=load({seed:9,now}),g=hero(E,{level:80,n:16,power:400,...o});g.mobs=[];g.s.k=0;g.realm=E.Realm.state(g.s);g.realm.weather=0;const p=g.land.free.find(p=>[-7,7].every(d=>g.land.pass(p.x+d,p.y))&&[-6,6].every(d=>g.land.pass(p.x,p.y+d)))||g.land.free[300];Object.assign(g.hero,p);const m=E.Realm.summon(g,g.land.closest({x:p.x+4,y:p.y}),n);m.life=m.max=1e15;return {E,g,m}}
{ // 玩家企定 60 秒：首領移動多少、有沒有近身攻擊（不經警示圈的傷害）
 const rows=[];for(let n=0;n<24;n++){const {E,g,m}=arena(n);g.max=1e12;g.hp=1e12;const start={x:m.x,y:m.y};let far=0,strikes=0,zones=0
  const harm=g.harm.bind(g);g.harm=(d,who)=>{if(who===m)strikes++;return harm(d,who)};const zone=g.zone.bind(g);g.zone=(...a)=>{zones++;return zone(...a)}
  for(let t=0;t<1200;t++){g.auto=0;g.invul=0;g.update(.05);far=Math.max(far,E.dist(start,m))}
  rows.push({首領:E.legendNames[n],最遠移動格:+far.toFixed(2),近身攻擊次數:strikes,警示圈:zones})}
 out.企定六十秒=rows
}
{ // 玩家走開 12 格外
 const {E,g,m}=arena(6);let zones=0;g.zone=()=>{zones++;return {}};const away=g.land.free.filter(p=>E.dist(p,m)>14&&E.dist(p,m)<18)[0];Object.assign(g.hero,away);const s={x:m.x,y:m.y};for(let t=0;t<600;t++)g.update(.05);out.離開14格三十秒={招式次數:zones,首領移動:+E.dist(s,m).toFixed(2)}
}
{ // 掛機
 const {E,g,m}=arena(6);let zones=0;const z=g.zone.bind(g);g.zone=(...a)=>{if(a[5]===m)zones++;return z(...a)};g.auto=2;const life=m.life;for(let t=0;t<600;t++)g.update(.05);out.掛機三十秒={招式次數:zones,首領掉血:life-m.life}
}
{ // 玩家變強：同一招對弱裝與強裝的傷害佔血量
 const rows=[];for(const power of [100,400,1200]){const {g,m}=arena(6,{power,level:120});let d=0;g.zone=(p,r,dmg)=>{d=Math.max(d,dmg);return {}};m.pulse=0;g.auto=0;g.update(.05);rows.push({裝備戰力:power,玩家最大血量:g.max,一招傷害佔最大血量:(100*d/g.max).toFixed(0)+'%'})}out.裝備變強後首領傷害=rows
}
{ // 首領出現時電腦玩家有沒有自己開打
 const E=load({seed:9,now}),g=hero(E,{level:80,n:16,power:400});for(let t=0;t<200&&!g.legend;t++)g.update(.05);const L=g.legend;out.當值首領=L?{名稱:L.name,位置:[L.x,L.y]}:'此刻無';if(L){L.life=L.max=1e12;const away=g.land.free.filter(p=>E.dist(p,L)>14)[0];for(let t=0;t<1200;t++){Object.assign(g.hero,away);g.hp=g.max;g.update(.05)}out.玩家不在場六十秒首領掉血=L.max-L.life}
}
{ // 圖鑑寫的來源與實際掉落：每隻首領只會給第一件對得上的神器
 const E=load({seed:9,now}),gives={};for(let id=0;id<24;id++){const {m}=arena(id);(gives[m.artifact]??=[]).push(E.legendNames[id])}
 out.神器來源=E.treasures.slice(1).map((a,i)=>({編號:i+1,神器:a.name,圖鑑寫的來源:a.source,實際由哪隻首領取得:(gives[i+1]||[]).join('、')||(i+1===33?'深入第五層固定':'沒有（只能靠隨機保底路徑抽中）')}))
}
console.log(JSON.stringify({...out,企定六十秒:undefined,神器來源:undefined}));console.table(out.神器來源);save('16-boss-behaviour.json',out)
