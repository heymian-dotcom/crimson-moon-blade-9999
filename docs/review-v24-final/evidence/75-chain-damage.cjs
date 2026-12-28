'use strict'
// 九條職業連鎖的傷害：連住放與隔開 1.5 秒放相比，六個種子平均。18-combat-rules.cjs D 段只有一個種子，結論以本腳本為準。
// 用法：node 75-chain-damage.cjs <版本標籤>　（用 MOON_ROOT 指定要量的版本）
const lib=require('./lib.cjs'),{hero,save}=lib,names=['戰士','法師','道士'],tag=process.argv[2]||'v24',SEEDS=[1,2,3,4,5,6]
const load=seed=>lib.load({now:Date.UTC(2026,11,28,3,5),seed})
const step=g=>g.frameStep?g.frameStep(.05):g.update(.05)
const combos=[[['破陣',[4,2]],['迴天',[1,3]],['斷岳',[2,0]]],[['餘燼',[4,0]],['蒸汽爆',[2,3]],['碎冰',[3,0]]],[['毒獸',[2,3]],['引爆',[3,0]],['替身',[4,1]]]]
function run(job,name,order,gap,seed){
 const E=load(seed),g=hero(E,{job,level:60,n:16,power:300});g.mobs=[];g.monster=()=>{}
 let got=false;const em=g.emit;g.emit=function(k,d,...r){if(k==='edge'&&d.kind===name||k==='link'&&d.name===name)got=true;return em.call(this,k,d,...r)}
 const v=Array.from({length:5},(_,i)=>{const m=g.spawn({x:g.hero.x+1.2+.2*i,y:g.hero.y+.3*(i-2)},1);m.life=m.max=1e10;return m});g.rage=100;g.target=v[0]
 for(let t=0;t<40;t++)step(g)
 g.rage=100;g.cds.fill(0);const hp=v.map(m=>m.life)
 if(name==='斷岳'){g.chain=2;g.chainUntil=g.clock+1.3}
 if(name==='迴天')g.counterUntil=g.clock+2
 g.manualSkill(order[0],v[0]);for(let t=0;t<gap;t++)step(g)
 if(name==='斷岳')g.chain=2
 g.manualSkill(order[1],v[0]);for(let t=0;t<220-gap;t++)step(g)
 return [v.reduce((s,m,i)=>s+hp[i]-m.life,0),got]
}
const rows=[],pct=x=>(x>=0?'+':'−')+Math.abs(Math.round(100*x))+'%'
for(const job of [0,1,2])for(const [name,order] of combos[job]){
 let a=0,b=0,hit=0;const each=[]
 for(const seed of SEEDS){const [x,got]=run(job,name,order,8,seed),[y]=run(job,name,order,30,seed);a+=x;b+=y;hit+=got;each.push(y?x/y-1:0)}
 rows.push({職業:names[job],連鎖:name,觸發:hit+'／'+SEEDS.length,'連住放（百萬）':+(a/SEEDS.length/1e6).toFixed(2),'隔開放（百萬）':+(b/SEEDS.length/1e6).toFixed(2),增幅:b?pct(a/b-1):'—',逐種子最低:pct(Math.min(...each)),逐種子最高:pct(Math.max(...each))})
}
console.table(rows);save(`75-chain-damage-${tag}.json`,rows)
