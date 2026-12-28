// Does gear matter? Same scripted player vs PK rivals, ring, siege and lords at three gear levels.
const mode=process.argv[2]
const E=require('./engine.cjs')(4242)
const {Adventure,saveBase,StreetBattle,FieldHunt,kingHealth,stockRoamer}=E
const kits={
 '新手(空手 Lv.1)':{lv:1,power:0,forge:0,soul:0},
 '1 小時(2764 裝力)':{lv:108,power:461,forge:21,soul:900,rank:45},
 '12 小時(5786 裝力)':{lv:600,power:964,forge:88,soul:19000,rank:86}
}
function hero(k,job=0){
 const s={...saveBase(),chosen:true,job,level:k.lv}
 if(k.power)s.equipped=Array.from({length:6},(_,slot)=>({job,slot,set:3,grade:5,rank:k.rank,power:k.power,mod:4}))
 s.forge=Array(6).fill(k.forge)
 s.growth={[job]:{soul:Array(6).fill(k.soul),highest:8,look:-1}}
 s.autoGrow={forge:false,study:false,reserve:0,spent:0,jade:0,forged:0,trained:0}
 return new Adventure(s)
}
const rows=[]
for(const [name,k] of Object.entries(kits)){
 const g=hero(k),F=g.social,s=g.s
 const row={kit:name,atk:+g.atk.toFixed(2),hp:g.max,rating:g.rating}
 // normal attack damage without crit
 const base=8950*g.atk
 F.join(1)
 const v=F.list.find(v=>F.street.hostile(v)&&v.id%6===0)
 F.street.arm();F.street.engage(v)
 row['開紅敵人血']=v.max;row['普攻幾多下']=+(v.max/base).toFixed(1)
 const hp0=g.hp;g.invul=g.guard=0;g.divine.ward=1e9;g.traits.guard=0;s.pet=7
 F.street.deal(v,g.hero,1);row['中一下扣血%']=+(100*(hp0-g.hp)/g.max).toFixed(1)
 F.street.end('test');g.hp=g.max
 F.ringStart();row['擂台血/普攻']=+(F.duel.v.max/base).toFixed(1);F.finishPK(false);F.street.red=false
 stockRoamer(g)
 row['世界王血/普攻']=+(kingHealth(g)/base).toFixed(0)
 F.siege(0,false);row['城門血/普攻']=+(F.war.gate.max/base).toFixed(0)
 row['守軍血/普攻']=+(F.list.find(v=>v.side<0).max/base).toFixed(1);F.end(false)
 const m=g.spawn({x:5,y:5},0,0);row['小怪血/普攻(同圖)']=+(m.life/base).toFixed(2)
 rows.push(row)
}
console.table(rows)
