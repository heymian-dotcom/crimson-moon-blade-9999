'use strict'
// 由環境變數 FAKE_NOW（毫秒）開始計時的假時鐘，供 62-test-clock.cjs 用 NODE_OPTIONS=-r 載入。時間照常流動，只改起點。
const base=+process.env.FAKE_NOW,start=process.hrtime.bigint(),Real=Date
if(base){
 const now=()=>base+Number((process.hrtime.bigint()-start)/1000000n)
 globalThis.Date=class Date extends Real{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}
}
