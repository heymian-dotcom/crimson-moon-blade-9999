const {load,hero}=require('../../docs/review-v24-final/evidence/lib.cjs')
for(let job=0;job<3;job++){
 const E=load({seed:790,now:1798430400000}),g=hero(E,{job,n:35,level:790,power:810,rank:64}),s=g.s
 const a={job,xp:0,gold:0,divine:0,supreme:0,artifact:0},orig=g.collect.bind(g)
 g.collect=o=>{a.gold+=o.gold;a.xp+=o.xp*g.xpRate;if(o.g?.grade===4)a.divine++;if(o.g?.grade===5)a.supreme++;orig(o)}
 g.auto=2
 for(let i=0;i<12000;i++)g.update(.05)
 console.log({...a,k:s.k-5000,artifact:Object.keys(s.journey.artifacts||{}).length})
}
