'use strict'
// 遊戲文字寫「必出神裝」「六件神裝」的三個來源，實際每次得幾多件神裝或以上。每格 200 次，V18.0 與目前程式對照。
// 用法：node 63-promise.cjs
const {load,hero,save}=require('./lib.cjs'),N=200,rows=[]
const promise={越境首領:'六件神裝（field.js:1206、guide.js:90、play.js:417）',珍獸:'必出兩件神裝或以上（guide.js:86）',秘寶箱:'必出神裝（field.js:1342）、真寶箱掉兩件神裝（lands.js:84）'}
for(const [ver,where] of [['V18.0',{commit:'e830d08'}],['目前程式',{}]])for(const mode of ['手動','掛機']){
 const c={}
 for(let i=0;i<N;i++){
  const E=load({seed:700+i,...where}),g=hero(E,{level:60,n:9,power:400}),h=g.hero
  g.auto=mode==='掛機'?2:0;g.s.pity=0
  const test=(name,f)=>{const n=g.pickups.length;f();const got=g.pickups.slice(n).filter(p=>p.g),good=got.filter(p=>p.g.grade>=4).length,v=c[name]??={件:0,好:0,空:0};v.件+=got.length;v.好+=good;if(!good)v.空++}
  const w=g.spawn({x:h.x+1,y:h.y},2);w.wild=true;w.id=3;test('越境首領',()=>g.kill(w))
  const r=g.spawn({x:h.x+1,y:h.y},1);r.rare=true;r.id=27;test('珍獸',()=>g.kill(r))
  test('秘寶箱',()=>g.drop({x:h.x,y:h.y,type:'chest',index:99},2))
 }
 for(const [k,v] of Object.entries(c))rows.push({版本:ver,玩法:mode,來源:k,遊戲寫:promise[k],每次件數:v.件/N,每次神裝或以上:+(v.好/N).toFixed(2),一件神裝都沒有:Math.round(100*v.空/N)+'%'})
}
console.table(rows);save('63-promise.json',rows)
