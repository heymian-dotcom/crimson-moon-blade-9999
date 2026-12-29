import {Store,flags} from './store.mjs'
import {World,distance,maps} from './world.mjs'
maps.push('冰河谷','幽冥澤','赤沙營','青丘林','天界階','沉星湖','斷魂關','落日港','長夜城','雷鳴渡','赤月峰')
Object.assign(flags,{pvp:true,party:true,boss:true,gear:true})
export class FrontierStore extends Store{
 constructor(file){
  super(file)
  this.db.exec(`
   CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY AUTOINCREMENT,owner INTEGER,rank INTEGER,power INTEGER,listed INTEGER DEFAULT 0);
   CREATE TABLE IF NOT EXISTS ledger(seq INTEGER PRIMARY KEY,item INTEGER,src INTEGER,dst INTEGER,reason TEXT,at INTEGER);
   CREATE TABLE IF NOT EXISTS rivalry(id INTEGER PRIMARY KEY,heat INTEGER DEFAULT 0,slain INTEGER DEFAULT 0,last INTEGER DEFAULT 0);
   CREATE TABLE IF NOT EXISTS friends(a INTEGER,b INTEGER,PRIMARY KEY(a,b));
  `)
 }
 grant(owner,rank,power,reason,at){
  return this.atomic(()=>{
   const id=this.run('INSERT INTO items(owner,rank,power) VALUES(?,?,?)',owner,rank,power).lastInsertRowid
   this.run('INSERT INTO ledger(item,src,dst,reason,at) VALUES(?,0,?,?,?)',id,owner,reason,at)
   return id
  })
 }
 equipment(id){
  return this.all('SELECT id,rank,power,listed FROM items WHERE owner=? ORDER BY listed ASC,power DESC,id LIMIT 24',id)
 }
 forget(id){
  this.run('DELETE FROM friends WHERE a=? OR b=?',id,id)
  this.run('DELETE FROM rivalry WHERE id=?',id)
  this.run("INSERT INTO ledger(item,src,dst,reason,at) SELECT id,owner,0,'delete',? FROM items WHERE owner=?",Date.now(),id)
  this.run('DELETE FROM items WHERE owner=?',id)
 }
}
export class Frontier extends World{
 stock(i){
  const max=5500+1000*i
  return [...super.stock(i),{...this.monster(i,14),x:22,y:11,max,hp:max,boss:true,shares:new Map()}]
 }
 joined(p){
  this.db.run('INSERT OR IGNORE INTO rivalry(id) VALUES(?)',p.id)
  const {heat,slain,last}=this.db.one('SELECT * FROM rivalry WHERE id=?',p.id)
  Object.assign(p,{heat,slain,red:false,shield:Math.max(this.time+5000,last+60000),party:0})
 }
 left(p){
  this.leaveParty(p)
  for(const m of this.areas[p.map].monsters)m.shares?.delete(p.id)
 }
 leaveParty(p){
  const group=p.party
  if(!group)return
  p.party=0
  for(const q of this.users.values())if(q.party===group&&p.id===group){q.party=0;this.message(q,'隊長已離隊')}
 }
 extras(p){
  const items=this.db.equipment(p.id),weapon=items.find(v=>!v.listed)
  p.power=weapon?.power||0;p.rank=weapon?.rank||0
  const friends=this.db.all('SELECT b FROM friends WHERE a=?',p.id).map(v=>v.b)
  return {items,friends,heat:p.heat,slain:p.slain}
 }
 publicHero(p){return {red:p.red,party:p.party,rank:p.rank}}
 damageBonus(p,m){
  const nearby=p.party&&[...this.users.values()].some(q=>q!==p&&p.party===q.party&&p.map===q.map&&distance(p,q)<5)
  if(m.boss)m.shares.set(p.id,(m.shares.get(p.id)||0)+1)
  return nearby?1.25:1
 }
 reward(p,m){
  if(!this.flags.gear)return
  const winner=m.boss?this.users.get([...m.shares].sort((a,b)=>b[1]-a[1])[0]?.[0])||p:p
  m.shares?.clear()
  if(m.boss||(p.kills+1)%3===0){
   const rank=m.boss?2:1
   this.db.grant(winner.id,rank,rank*12+p.map*2,m.boss?'boss':'hunt',this.time)
   this.message(winner,m.boss?'世界首領 · 神兵入帳':'斬妖三連 · 靈兵入帳')
   this.sync(winner)
  }
 }
 duel(p,t,reach,skill){
  if(!t||p===t||!p.red)return false
  if(!this.flags.pvp||!t.red||!p.map||p.map!==t.map||p.party&&t.party===p.party||p.clan&&t.clan===p.clan||distance(p,t)>reach||t.guard||p.shield>this.time||t.shield>this.time||t.hp<=0)return true
  if(Math.max(p.kills,t.kills)>3*Math.min(p.kills,t.kills)+25)return true
  p.cd=skill?14:8
  if(skill)p.ability=75
  const d=Math.round((skill?152:65)*Math.min(1.6,Math.max(.65,((50+p.power)/(50+t.power))**.6)))
  t.hp-=d
  this.local(p,{kind:'fx',fx:'hit',x:t.x,y:t.y,d,id:p.id})
  if(t.hp<=0){
   t.shield=this.time+(t.enlisted?25000:60000);t.red=false
   const bounty=t.heat*2
   this.db.atomic(()=>{
    this.db.run('UPDATE rivalry SET heat=min(100,heat+12),slain=slain+1 WHERE id=?',p.id)
    this.db.run('UPDATE rivalry SET heat=0,last=? WHERE id=?',this.time,t.id)
    this.db.run('UPDATE heroes SET coins=coins+? WHERE id=?',bounty,p.id)
   })
   p.heat=Math.min(100,p.heat+12);p.slain++;t.heat=0
   this.sync(p);this.sync(t)
   this.local(p,{kind:'note',text:p.name+' 斬倒 '+t.name+' · 賞金 '+bounty+' · 原裝保留'})
  }
  return true
 }
 extraCommand(p,a,t){
  if(a.kind==='travel'&&Number.isInteger(a.map)&&maps[a.map]&&p.hp>0){
   if(p.red)return this.message(p,'先收刀再傳送')
   if(this.areas[a.map].back)return this.message(p,'該區維修中 · 一分鐘內重開')
   if(p.cd||p.pending.length){
    p.nextMap=a.map;p.travelUntil=this.time+1500
    this.message(p,'收招及結算傷害後傳送');return
   }
   p.nextMap=null
   for(const m of this.areas[p.map].monsters)m.shares?.delete(p.id)
   p.map=a.map;p.x=5;p.y=6;p.until=0;this.persist(p)
  }else if(a.kind==='red'){
   if(p.red){p.red=false;p.shield=this.time+10000;return}
   if(!this.flags.pvp||!p.map||p.kills<5||p.shield>this.time)return this.message(p,'需斬妖五次、離開庇護圖及等候保護完結')
   p.red=true;this.message(p,'已開紅 · 只可攻擊其他紅名')
  }else if(a.kind==='leave')this.leaveParty(p)
  else if(t&&t!==p&&!t.blocks.has(p.id)&&!p.blocks.has(t.id)&&this.flags.party){
   if(a.kind==='friend'){
    this.db.run('INSERT OR IGNORE INTO friends VALUES(?,?)',p.id,t.id);this.sync(p)
    this.message(p,'已關注 '+t.name)
   }else if(a.kind==='invite'&&(!p.party||p.party===p.id)&&!t.party){
    t.invite={from:p.id,until:this.time+30000};this.message(t,p.name+' 邀請入隊 · 打開江湖接受')
   }else if(a.kind==='accept'&&!p.party&&p.invite?.from===t.id&&p.invite.until>this.time&&(!t.party||t.party===t.id)){
    if([...this.users.values()].filter(q=>q.party===t.id).length>=5)return
    p.party=t.party=t.id;p.invite=null;this.message(p,'已組隊 · 靠近隊友增傷')
   }
  }
 }
}
