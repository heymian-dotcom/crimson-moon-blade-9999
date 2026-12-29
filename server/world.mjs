import {clean} from './store.mjs'
export const maps=['赤月河谷']
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const valid=(x,y)=>x>=1&&x<=31&&y>=1&&y<=21
const round=n=>Math.round(n*100)/100
export class World{
 constructor(store,now=Date.now()){
  this.db=store;this.time=now;this.tickNo=0;this.users=new Map();this.areas=[]
  this.flags=store.options()
  for(let i=0;i<maps.length;i++){
   this.areas.push({monsters:this.stock(i),loot:[],serial:0})
  }
 }
 // 一張圖的全部怪物。開服及出錯後重開都用這個函數。
 stock(i){return Array.from({length:14},(_,k)=>this.monster(i,k))}
 monster(map,k){
  const hp=120+map*15
  return {id:k,x:8+(k*7)%21,y:5+(k*11)%14,hp,max:hp,cd:0,wind:0,dead:0}
 }
 login(data,send,disconnect){
  const record=this.db.account(data,this.time)
  if(!record)return
  const {row,token}=record,old=this.users.get(row.id)
  if(old){this.leave(old);old.close();Object.assign(row,{x:old.x,y:old.y,map:old.map,seen:this.time})}
  const away=this.flags.offline?Math.max(0,Math.min(480,Math.floor((this.time-row.seen)/60000))):0
  this.db.run('UPDATE heroes SET coins=coins+?,seen=? WHERE id=?',away,this.time,row.id)
  const p={...row,send,close:disconnect,hp:old?.hp??500,max:500,dx:0,dy:0,seq:0,ack:0,cd:0,guard:0,guardCd:0,pending:[],lastChat:-2000,
    blocks:new Set(this.db.all('SELECT target FROM blocks WHERE user=?',row.id).map(r=>r.target))}
  this.users.set(p.id,p)
  this.joined?.(p)
  send({kind:'welcome',token,id:p.id,away,maps});this.sync(p)
  return p
 }
 sync(p){
  const row=this.db.one('SELECT kills,coins FROM heroes WHERE id=?',p.id)
  if(!row)return
  Object.assign(p,row);p.send({kind:'bag',...row,...this.extras?.(p)})
 }
 persist(p){
  this.db.run('UPDATE heroes SET x=?,y=?,map=?,seen=? WHERE id=?',p.x,p.y,p.map,this.time,p.id)
 }
 leave(p){
  if(!p||this.users.get(p.id)!==p)return
  this.persist(p);this.users.delete(p.id)
  this.left?.(p)
 }
 message(p,text){p.send({kind:'note',text})}
 local(p,msg){
  for(const q of this.users.values())if(q.map===p.map&&!q.blocks.has(p.id))q.send(msg)
 }
 command(p,a){
  if(!p||p!==this.users.get(p.id)||!a||typeof a.kind!=='string')return
  const other=Number.isSafeInteger(a.id)?this.users.get(a.id):null
  switch(a.kind){
   case 'move':{
    if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||!Number.isSafeInteger(a.seq)||a.seq<=p.seq)return
    const n=Math.max(1,Math.hypot(a.x,a.y))
    p.dx=a.x/n;p.dy=a.y/n;p.seq=a.seq;p.until=this.time+350;break
   }
   case 'guard':
    if(!p.guardCd&&p.hp>0){p.guardCd=32;p.guard=6;p.pending.length=0;this.local(p,{kind:'fx',id:p.id,fx:'guard',x:p.x,y:p.y})}
    break
   case 'attack':if(this.flags.combat&&p.hp>0&&!p.cd)this.attack(p,a,other);break
   case 'chat':{
    const text=clean(a.text)
    if(text&&this.flags.chat&&this.time-p.lastChat>=1100){
     p.lastChat=this.time;p.line=text;this.local(p,{kind:'chat',id:p.id,name:p.name,text})
    }
    break
   }
   case 'block':case 'report':
    if(other&&other!==p&&!p.blocks.has(other.id)){
     if(a.kind==='report')this.db.run('INSERT INTO reports VALUES(?,?,?,?)',p.id,other.id,this.time,other.line||'')
     p.blocks.add(other.id);this.db.run('INSERT OR IGNORE INTO blocks VALUES(?,?)',p.id,other.id)
     this.message(p,a.kind==='block'?'已封鎖':'已舉報及封鎖')
    }
    break
   case 'delete':
    if(a.confirm===p.name){this.leave(p);this.db.remove(p.id);p.send({kind:'deleted'});p.close()}
    break
   default:this.extraCommand?.(p,a,other)
  }
 }
 attack(p,a,other){
  const skill=a.skill===true&&!p.ability
  const reach=skill?5:p.job===0?2.7:4.5
  if(this.duel?.(p,other,reach,skill))return
  const area=this.areas[p.map]
  const targets=area.monsters.filter(m=>!m.dead&&(!m.boss||this.flags.boss)&&distance(m,p)<reach).sort((a,b)=>distance(a,p)-distance(b,p))
  if(!targets.length)return
  p.cd=skill?11:6
  if(skill)p.ability=65
  for(const m of targets.slice(0,skill&&p.job===1?6:1)){
   const d=Math.round(((skill?[245,145,180]:[78,50,57])[p.job]+(p.power||0))*(this.damageBonus?.(p,m)??1))
   m.hp=Math.max(0,m.hp-d)
   if(skill&&p.job===2)p.hp=Math.min(p.max,p.hp+100)
   this.local(p,{kind:'fx',id:p.id,fx:skill?'skill':'hit',x:m.x,y:m.y,d})
   if(m.hp===0){
    m.dead=m.boss?1200:130;m.wind=0
    this.db.run('UPDATE heroes SET kills=kills+1 WHERE id=?',p.id)
    area.loot.push({id:++area.serial,x:m.x,y:m.y,coins:m.boss?500:10+p.map,until:this.time+20000})
    this.reward?.(p,m);this.sync(p)
   }
  }
 }
 tick(now){
  this.time=now;this.tickNo++
  if(this.tickNo%20===0){this.flags=this.db.options();this.scheduled?.()}
  for(const [i,area] of this.areas.entries())if(area.back&&area.back<=now){area.back=0;area.faults=0;area.monsters=this.stock(i)}
  const groups=this.areas.map(()=>[])
  for(const p of this.users.values()){
   p.ack=p.seq
   for(const k of ['cd','guard','guardCd','ability'])p[k]=Math.max(0,(p[k]||0)-1)
   if(p.until>=now){
    const x=p.x+p.dx*.23,y=p.y+p.dy*.23
    if(valid(x,y)){p.x=x;p.y=y}
   }
   if(p.nextMap!=null&&(now>p.travelUntil||p.red)){
    p.nextMap=null;this.message(p,'戰鬥中 · 傳送取消')
   }
   if(p.nextMap!=null&&!p.cd&&!p.pending.length){
    const map=p.nextMap;p.nextMap=null
    this.command(p,{kind:'travel',map})
   }
   groups[p.map].push(p)
   while(p.pending[0]?.due<=now){
    const hit=p.pending.shift()
    if(!p.guard&&this.flags.combat)p.hp-=hit.d
   }
   if(p.hp<=0){p.nextMap=null;p.x=5;p.y=6;p.hp=p.max;p.guard=60;p.pending=[];p.until=0;this.message(p,'力竭回營 · 庇護三秒')}
   if(this.tickNo%100===0)this.persist(p)
  }
  for(const [index,players] of groups.entries()){
   if(!players.length||this.areas[index].back)continue
   try{this.areaStep(index,players,now);this.areas[index].faults=0}catch(e){this.fault(index,players,e)}
  }
 }
 // 一張圖出錯只影響該圖；連續三步都錯就關閉六十秒，玩家送回主城，之後換一批新怪物重開。
 fault(index,players,e){
  const area=this.areas[index];area.faults=(area.faults||0)+1
  console.error('地圖 '+index+' 出錯（'+area.faults+'）',e?.stack||e)
  if(area.faults<3)return
  for(const p of players){p.map=this.areas[0].back||index===0?this.areas.findIndex((a,i)=>i!==index&&!a.back):0;if(p.map<0)p.map=0;p.x=5;p.y=6;p.nextMap=null;p.pending=[];this.message(p,'該區維修中 · 已送回主城')}
  area.monsters=[];area.loot=[];area.back=this.time+60000
 }
 areaStep(index,players,now){
   const area=this.areas[index]
   for(const [k,m] of area.monsters.entries()){
    if(m.dead){if(!--m.dead){m.hp=m.max;m.cd=12}continue}
    if(!this.flags.combat||m.boss&&!this.flags.boss)continue
    if(m.wind){
     if(!--m.wind){
      for(const p of players)if(distance(p,m.target)<(m.boss?3.3:1.6)&&!p.guard)p.pending.push({due:now+150,d:m.boss?180:38})
      this.local(players[0],{kind:'fx',fx:'impact',...m.target})
     }
     continue
    }
    if(m.cd){m.cd--;continue}
    let t=null,best=m.boss?9:5
    for(const p of players)if(distance(m,p)<best){t=p;best=distance(m,p)}
    if(t){
     if(best<(m.boss?7:1.5)){m.target={x:t.x,y:t.y};m.wind=m.boss?23:14;m.cd=m.boss?22:32}
     else{m.x+=.09*(t.x-m.x)/best;m.y+=.09*(t.y-m.y)/best}
    }
   }
   area.loot=area.loot.filter(o=>{
    const p=players.find(v=>distance(v,o)<1.6)
    if(p){this.db.run('UPDATE heroes SET coins=coins+? WHERE id=?',o.coins,p.id);this.sync(p);return false}
    return o.until>now
   })
   this.areaTick?.(index,players)
   if(this.tickNo%2)return
   const frame={kind:'frame',map:index,tick:this.tickNo,
    players:players.map(p=>({id:p.id,name:p.name,job:p.job,x:round(p.x),y:round(p.y),hp:p.hp,guard:p.guard,ack:p.ack,cd:p.ability,...this.publicHero?.(p)})),
    mobs:area.monsters.filter(m=>!m.dead&&(!m.boss||this.flags.boss)).map(m=>({id:m.id,x:round(m.x),y:round(m.y),hp:m.hp,max:m.max,boss:m.boss,wind:m.wind,target:m.wind?m.target:undefined})),loot:area.loot}
   const payload=JSON.stringify(frame)
   for(const p of players)p.send(payload)
 }
}
