import {FrontierStore,Frontier} from './frontier.mjs'
import {flags,clean} from './store.mjs'
import {distance,maps} from './world.mjs'
const day=86400000
Object.assign(flags,{trade:false,market:false,guild:true,siege:true,ranks:true})
export class MarketStore extends FrontierStore{
 constructor(file){
  super(file)
  this.db.exec(`
   CREATE TABLE IF NOT EXISTS purses(id INTEGER PRIMARY KEY,created INTEGER,balance INTEGER DEFAULT 0 CHECK(balance>=0));
   CREATE TABLE IF NOT EXISTS money(seq INTEGER PRIMARY KEY,src INTEGER,dst INTEGER,amount INTEGER,fee INTEGER,at INTEGER,reason TEXT);
   CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY AUTOINCREMENT,item INTEGER UNIQUE,seller INTEGER,buyer INTEGER,price INTEGER,expires INTEGER);
   CREATE TABLE IF NOT EXISTS audit(day INTEGER PRIMARY KEY,difference INTEGER);
   CREATE TABLE IF NOT EXISTS guilds(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE,owner INTEGER);
   CREATE TABLE IF NOT EXISTS members(id INTEGER PRIMARY KEY,guild INTEGER);
   CREATE TABLE IF NOT EXISTS season(player INTEGER,season INTEGER,score INTEGER,PRIMARY KEY(player,season));
   CREATE TABLE IF NOT EXISTS crowns(season INTEGER,guild INTEGER,at INTEGER);
   CREATE TABLE IF NOT EXISTS siege_rewards(guild INTEGER PRIMARY KEY,at INTEGER);
   CREATE INDEX IF NOT EXISTS equipment_owner ON items(owner,listed,power);
  `)
 }
 forget(id){
  super.forget(id)
  for(const o of this.all('SELECT * FROM offers WHERE seller=? OR buyer=?',id,id))this.withdraw(o.seller,o.id)
  const amount=this.one('SELECT balance FROM purses WHERE id=?',id)?.balance||0
  if(amount)this.run("INSERT INTO money(src,dst,amount,fee,at,reason) VALUES(?,0,?,?,?,'delete')",id,amount,amount,Date.now())
  this.run('DELETE FROM purses WHERE id=?',id)
  this.run('DELETE FROM members WHERE id=?',id)
  this.run('DELETE FROM season WHERE player=?',id)
  this.run('UPDATE guilds SET owner=(SELECT MIN(id) FROM members WHERE guild=guilds.id) WHERE owner=?',id)
  this.run('DELETE FROM guilds WHERE owner IS NULL')
 }
 issue(id,n,now){
  if(!Number.isSafeInteger(n)||n<1)return
  const credit=()=>{
   if(this.run('UPDATE purses SET balance=balance+? WHERE id=?',n,id).changes)this.run("INSERT INTO money(src,dst,amount,fee,at,reason) VALUES(0,?,?,0,?,'reward')",id,n,now)
  }
  if(this.db.isTransaction)credit()
  else this.atomic(credit)
 }
 eligible(id,now){return !!this.one('SELECT id FROM purses WHERE id=? AND created<=?',id,now-7*day)}
 offer(seller,item,price,now,buyer=0){
  if(!Number.isSafeInteger(price)||price<10||price>10000||seller===buyer||!this.eligible(seller,now))return
  if(buyer&&!this.eligible(buyer,now))return
  return this.atomic(()=>{
   if(!this.run('UPDATE items SET listed=1 WHERE id=? AND owner=? AND listed=0',item,seller).changes)return
   return this.run('INSERT INTO offers(item,seller,buyer,price,expires) VALUES(?,?,?,?,?)',item,seller,buyer,price,now+(buyer?60000:day)).lastInsertRowid
  })
 }
 withdraw(seller,id){
  const o=this.one('DELETE FROM offers WHERE seller=? AND id=? RETURNING item',seller,id)
  if(o)this.run('UPDATE items SET listed=0 WHERE owner=? AND id=?',seller,o.item)
 }
 // One offer id is consumed in the same transaction as both balance entries and ownership.
 settle(id,buyer,now,checkpoint=()=>{}){
  return this.atomic(()=>{
   const o=this.one('SELECT * FROM offers WHERE id=? AND expires>?',id,now)
   if(!o||buyer===o.seller||o.buyer&&buyer!==o.buyer||!this.eligible(buyer,now))return
   const fee=Math.ceil(o.price*.08)
   if(!this.run('UPDATE purses SET balance=balance-? WHERE id=? AND balance>=?',o.price,buyer,o.price).changes)return
   checkpoint(1)
   if(!this.run('UPDATE purses SET balance=balance+? WHERE id=?',o.price-fee,o.seller).changes)throw Error('seller no longer active')
   if(!this.run('UPDATE items SET owner=?,listed=0 WHERE id=? AND owner=? AND listed=1',buyer,o.item,o.seller).changes)throw Error('item unavailable')
   checkpoint(2)
   this.run("INSERT INTO ledger(item,src,dst,reason,at) VALUES(?,?,?,'sale',?)",o.item,o.seller,buyer,now)
   this.run("INSERT INTO money(src,dst,amount,fee,at,reason) VALUES(?,?,?,?,?,'sale')",buyer,o.seller,o.price,fee,now)
   this.run('DELETE FROM offers WHERE id=?',id);checkpoint(3)
   return o.seller
  })
 }
 difference(){
  return this.one('SELECT COALESCE(SUM(balance),0) n FROM purses').n-this.one('SELECT COALESCE(SUM(CASE WHEN src=0 THEN amount ELSE 0 END-fee),0) n FROM money').n
 }
 marketReady(now){
  const today=Math.floor(now/day)
  return this.one('SELECT COUNT(*) n FROM audit WHERE day>=? AND day<? AND difference=0',today-14,today).n===14&&this.one("SELECT value FROM options WHERE key='conservation'")?.value==='100000'
 }
}
export class Season extends Frontier{
 joined(p){
  super.joined(p)
  this.db.run('INSERT OR IGNORE INTO purses(id,created) VALUES(?,?)',p.id,this.time)
  p.clan=this.db.one('SELECT guild FROM members WHERE id=?',p.id)?.guild||0
 }
 get season(){return Math.floor(this.time/(28*day))}
 extras(p){
  const offers=this.db.all('SELECT * FROM offers WHERE expires>? AND (buyer=0 OR buyer=? OR seller=?) LIMIT 30',this.time,p.id,p.id)
  return {...super.extras(p),silver:this.db.one('SELECT balance FROM purses WHERE id=?',p.id).balance,
   clan:p.clan,guilds:this.db.all('SELECT id,name FROM guilds ORDER BY id LIMIT 30'),offers,
   market:this.flags.market&&this.db.marketReady(this.time),trade:this.flags.trade,
   top:this.flags.ranks?this.db.all('SELECT name,score FROM season JOIN heroes ON player=heroes.id WHERE season=? ORDER BY score DESC LIMIT 10',this.season):[]}
 }
 publicHero(p){return {...super.publicHero(p),clan:p.clan}}
 reward(p,m){
  super.reward(p,m)
  this.db.run('INSERT INTO season VALUES(?,?,?) ON CONFLICT(player,season) DO UPDATE SET score=score+excluded.score',p.id,this.season,m.boss?30:1)
  if(m.boss)this.db.issue(p.id,50,this.time)
 }
 extraCommand(p,a,t){
  if(a.kind==='refresh'){this.sync(p);return}
  if(a.kind==='guild'&&this.flags.guild&&!p.clan){
   const name=clean(a.name,8)
   if(name.length>=2){
    const r=this.db.run('INSERT OR IGNORE INTO guilds(name,owner) VALUES(?,?)',name,p.id)
    if(r.changes)p.clan=r.lastInsertRowid
   }else if(Number.isSafeInteger(a.guild)&&this.db.one('SELECT id FROM guilds WHERE id=?',a.guild))p.clan=a.guild
   if(p.clan)this.db.run('INSERT INTO members VALUES(?,?)',p.id,p.clan)
   this.sync(p);return
  }
  if(a.kind==='siege'&&this.flags.siege&&p.clan){
   if(p.kills<5)return this.message(p,'先擊殺五隻怪物')
   if(p.shield>this.time)return this.message(p,'庇護中 · '+Math.ceil((p.shield-this.time)/1000)+' 秒後可再參戰')
   if(this.areas[maps.length-1].back)return this.message(p,'赤月峰維修中 · 一分鐘內重開')
   this.closeSiege()
   if(!this.siege||this.siege.over)this.siege={ends:this.time+1500000,hold:0,leader:0,roster:new Map()}
   const roster=this.siege.roster
   if(!roster.has(p.clan))roster.set(p.clan,new Set())
   roster.get(p.clan).add(p.id)
   p.map=maps.length-1;p.x=5;p.y=6;p.red=true;p.enlisted=true;p.until=0
   this.message(p,'赤月峰 · 爭奪中央王座 30 秒');return
  }
  if(a.kind==='travel'&&!p.red)p.enlisted=false
  if(['offer','buy','withdraw'].includes(a.kind)){
   if(a.kind==='withdraw'&&Number.isSafeInteger(a.order))this.db.atomic(()=>this.db.withdraw(p.id,a.order))
   else{
    const sale=Number.isSafeInteger(a.order)&&this.db.one('SELECT * FROM offers WHERE id=?',a.order)
    const buyer=a.kind==='buy'?sale?.buyer:a.id
    if(buyer){
     const q=a.kind==='buy'?this.users.get(sale.seller):t
     if(!this.flags.trade||!q||q.map!==p.map||distance(p,q)>3)return this.message(p,'面交未開或距離太遠')
    }else if(!this.flags.market||!this.db.marketReady(this.time))return this.message(p,'市場尚未開放')
    if(a.kind==='offer'&&Number.isSafeInteger(a.item)){
     const ok=this.db.offer(p.id,a.item,a.price,this.time,t?.id||0)
     this.message(p,ok?'已掛單':'首七日不能交易，請確認價格及裝備')
     if(t)this.sync(t)
    }
    if(a.kind==='buy'&&sale){
     const seller=this.db.settle(a.order,p.id,this.time)
     if(this.users.has(seller))this.sync(this.users.get(seller))
     this.message(p,seller?'成交':'交易未完成')
    }
   }
   this.sync(p);return
  }
  super.extraCommand(p,a,t)
 }
 areaTick(index,players){
  const s=this.siege
  if(!this.flags.siege||index!==maps.length-1||!s||s.over||s.ends<=this.time)return
  const sides=new Set(players.filter(p=>p.enlisted&&p.red&&p.clan&&!(p.shield>this.time)&&distance(p,{x:16,y:11})<3).map(p=>p.clan))
  if(sides.size!==1){s.hold=Math.max(0,s.hold-1);return}
  const [owner]=sides
  // 至少兩個行會、各五個不同帳號參戰，佔領先計算。
  if(s.roster.get(owner)?.size<5||[...s.roster.values()].filter(v=>v.size>=5).length<2){if(this.tickNo%200===0)this.local(players[0],{kind:'note',text:'等候對手 · 雙方各要五人'});return}
  if(s.leader!==owner){s.leader=owner;s.hold=0}
  if(++s.hold%100===0)this.local(players[0],{kind:'note',text:'行會 #'+owner+' 佔領 '+s.hold/20+' 秒'})
  if(s.hold<600)return
  this.db.atomic(()=>{
   this.db.run('INSERT INTO crowns VALUES(?,?,?)',this.season,owner,this.time)
   if(this.db.one('SELECT 1 x FROM siege_rewards WHERE guild=? AND at>?',owner,this.time-20*3600000))return
   this.db.run('INSERT OR REPLACE INTO siege_rewards VALUES(?,?)',owner,this.time)
   for(const p of players)if(p.enlisted&&p.clan===owner)this.db.issue(p.id,100,this.time)
  })
  this.endSiege('赤月城主 · 行會 #'+owner)
 }
 // 有城主、時間到都由這裏收場：全部參戰者解除開紅，收到同一句結果。
 endSiege(text){
  this.siege.over=true
  for(const p of this.users.values())if(p.enlisted){p.enlisted=p.red=false;this.message(p,text);this.sync(p)}
 }
 closeSiege(){
  if(this.siege&&!this.siege.over&&this.siege.ends<=this.time)this.endSiege('時間到 · 今場沒有城主')
 }
 scheduled(){
  this.closeSiege()
  for(const o of this.db.all('SELECT id,seller FROM offers WHERE expires<=?',this.time))this.db.atomic(()=>this.db.withdraw(o.seller,o.id))
 }
}
