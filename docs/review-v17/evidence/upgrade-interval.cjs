// Expected time between real upgrades once item level is capped: today versus affix rolls + supply rates proposed for V19.
let s=99;const R=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),ri=n=>Math.floor(R()*n)
// today: power = (rank*8+18+rand12)*(.68+grade*.13), rank = tier+rand4+1; full supply of ~590 divine+/h at tier 82
const now=()=>{const rank=83+ri(4),grade=R()<.065?5:4;return (rank*8+18+ri(12))*(.68+grade*.13)}
// proposed: same base roll, four affixes out of 24, nine of which suit the build, tier 1..5 weighted, 70..100% roll
const W=[.34,.28,.20,.12,.06],V=[.02,.03,.042,.056,.072]
const aff=(n,luck=0)=>{let v=0;const used=new Set();while(used.size<n){const a=ri(24);if(used.has(a))continue;used.add(a);if(a<9){let r=Math.max(0,R()-luck),t=0;while(t<4&&r>W[t]){r-=W[t];t++}v+=V[t]*(.7+.3*R())}}return v}
const next=(grade)=>{const rank=83+ri(4);return (rank*8+18+ri(12))*(.68+grade*.13)*(1+aff(grade===5?5:4,grade===5?.0:0))}
const sim=(rate,make,hours)=>{const best=Array(6).fill(0),ev=[];let t=0;while(t<hours){t+=-Math.log(1-R())/rate;const i=ri(6),v=make();if(v>best[i]*1.005){ev.push(t);best[i]=v}}return ev}
const band=[[0,5],[5,20],[20,50],[50,100]],N=300
const table=(name,rate,make)=>{const c=band.map(()=>0);for(let i=0;i<N;i++)for(const t of sim(rate,make,100))band.forEach(([a,b],j)=>{if(t>=a&&t<b)c[j]++});return {方案:name,...Object.fromEntries(band.map(([a,b],j)=>['第'+a+'–'+b+'小時',(c[j]/N/(b-a)>=.5?(c[j]/N/(b-a)).toFixed(1)+' 次/時':'每 '+((b-a)*N/Math.max(1,c[j])).toFixed(1)+' 小時一次')]))}}
console.table([table('V17 現況（掛機 590 件/時）',590,now),table('新制 純掛機（神裝 10 件/時）',10,()=>next(4)),table('新制 手動（神裝 24＋至尊 4 件/時）',28,()=>next(R()<4/28?5:4))])
