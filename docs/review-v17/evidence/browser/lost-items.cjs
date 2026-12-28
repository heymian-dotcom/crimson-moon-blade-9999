const {open}=require('./lib.cjs')
;(async()=>{
 const t=await open({size:'i15'}),{page}=t
 const out=await page.evaluate(()=>{
  const res=[]
  const where=o=>{const f=[];if(S.equipped.some(v=>sameEquipment(v,o)))f.push('身上');if(S.bag.some(v=>sameEquipment(v,o)))f.push('背包');if(Object.values(S.library).some(v=>sameEquipment(v,o)))f.push('寶庫');return f.join('+')||'❌ 消失'}
  const setup=()=>{S.job=0;S.bag=[];S.library={};S.equipped=Array(6).fill(null);S.gold=1000;for(let set=0;set<2;set++)for(let slot=0;slot<6;slot++)S.library[set*6+slot]={job:0,set,slot,grade:5,rank:60,mod:0,power:600+set*50};S.equipped=[0,1,2,3,4,5].map(i=>S.library[i]);G.rerate()}
  // A: rare PK roll with its own sigil, worn from the bag, then "換上全套"
  setup();const pk={job:0,set:0,slot:0,grade:5,rank:58,mod:5,sigil:4,power:590};S.bag=[pk]
  action('bag');action('bagEquip:0');res.push(['A1 穿上背包 PK 至尊（帶「雙影」戰技）',where(pk)])
  action('wearSuit:1');res.push(['A2 撳「換上全套」之後',where(pk),'金幣補償',S.gold-1000])
  // B: ordinary bag item with a preferred affix, replaced from the vault
  setup();const b={job:0,set:0,slot:0,grade:5,rank:58,mod:5,power:590};S.bag=[b]
  action('bag');action('bagEquip:0');res.push(['B1 穿上背包「破甲」詞綴至尊',where(b)])
  action('gear');action('equip:6');res.push(['B2 喺寶庫換另一件之後',where(b),'金幣補償',S.gold-1000])
  // C: one tap on 一鍵最強
  setup();const c={job:0,set:0,slot:0,grade:5,rank:58,mod:5,power:590};S.bag=[c]
  action('bag');action('bagEquip:0');action('best');res.push(['C  撳「一鍵最強」之後',where(c),'金幣補償',S.gold-1000])
  // D: recycle has no confirmation
  setup();S.bag=[pk,{...pk,sigil:2,slot:3},{...b}];const n=S.bag.length;action('bag');action('recycle')
  res.push(['D  撳一下「回收所有未穿戴」',n+' 件 → '+S.bag.length+' 件','金幣 +'+(S.gold-1000),'有冇確認：冇'])
  // E: bag overflow silently drops the oldest
  setup();S.bag=Array.from({length:40},(_,i)=>i===39?pk:{...b,power:500+i,mod:i%6});G.collect({g:{...b,power:10,set:1,slot:2},gold:0,jade:0,xp:0,pk:true})
  res.push(['E  滿袋再執一件垃圾裝',where(pk),'被擠走嘅係最舊嗰件 PK 至尊'])
  return res
 })
 for(const r of out)console.log(r.join(' ｜ '))
 // two tabs
 const p2=await t.ctx.newPage();await p2.goto('http://127.0.0.1:'+(process.env.PORT||8123)+'/');await p2.waitForFunction(()=>{try{return ready}catch{return false}})
 await page.waitForTimeout(300)
 console.log('雙視窗：第一個視窗鎖定 =',await page.evaluate(()=>!document.getElementById('tabLock').hidden),' errors',t.errors.length)
 await t.browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
