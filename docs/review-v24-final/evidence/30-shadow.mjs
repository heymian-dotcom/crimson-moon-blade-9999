// 殘影配對函數（netlify/functions/shadow.mjs）本機測試：以記憶體假儲存取代 Netlify Blobs，不連線任何服務。
import {readFileSync} from 'node:fs'
import {put} from './out.mjs'
const src=readFileSync(process.env.MOON_ROOT+'/netlify/functions/shadow.mjs','utf8'),store=new Map(),wait=ms=>new Promise(r=>setTimeout(r,ms))
globalThis.__store={async get(k){await wait(3);const v=store.get(k);return v===undefined?null:JSON.parse(v)},async setJSON(k,v){await wait(3);store.set(k,JSON.stringify(v))}}
const m=await import('data:text/javascript;base64,'+Buffer.from(src.replace("import {getStore} from '@netlify/blobs'","const getStore=()=>globalThis.__store")).toString('base64')),call=(body,{origin='https://heymian-dotcom.github.io',type='application/json',method='POST'}={})=>m.default(new Request('http://x/api/shadow',{method,headers:{origin,'content-type':type},body:method==='POST'?(typeof body==='string'?body:JSON.stringify(body)):undefined}))
const card=(name,o={})=>({name,job:0,look:3,tier:10,gear:[1,2,3,4,5,6],practice:[1,2,3,4,5],style:Array(12).fill(8),...o}),out={}
out.正常上傳=(await call(card('旅人甲'))).status;const second=await (await call(card('旅人乙'))).json();out.第二人取回=second.map(x=>x.name)
out.外站來源=(await call(card('旅人丙'),{origin:'https://example.com'})).status;out.過大內容=(await call('x'.repeat(5000))).status;out.粗俗名稱=(await call(card('屌你個樣'))).status;out.負數裝備=(await call(card('旅人丁',{gear:[-1,0,0,0,0,0]}))).status
out.儲存欄位=Object.keys(JSON.parse(store.get('pool/1'))[0])
// 逐個上傳 200 次：每次下一個人能否取回上一個人
store.clear();let hit=0;for(let i=0;i<200;i++){const r=await (await call(card('序'+String(i).padStart(3,'0').replace(/\d/g,d=>'零一二三四五六七八九'[d])))).json();if(i&&r[0]?.name.endsWith(String(i-1).padStart(3,'0').replace(/\d/g,d=>'零一二三四五六七八九'[d])))hit++}out.逐個上傳取回率=(hit/199*100).toFixed(1)+'%'
// 同時上傳：讀後寫會不會互相覆蓋
const lost=[];for(const n of [2,5,20]){store.clear();await Promise.all(Array.from({length:n},(_,i)=>call(card('同時'+'甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉'[i]))));lost.push(n+' 人同時上傳，最後留低 '+JSON.parse(store.get('pool/1')).length)}out.同時上傳=lost
// 舉報後會不會下架
store.clear();await call(card('違規者'));const id=JSON.parse(store.get('pool/1'))[0].id;out.舉報回應=(await call({report:id})).status;const after=await (await call(card('旅人戊'))).json();out.舉報後仍會配對=after.some(x=>x.id===id)
console.log(JSON.stringify(out,null,1));put('30-shadow.json',JSON.stringify(out,null,1))
