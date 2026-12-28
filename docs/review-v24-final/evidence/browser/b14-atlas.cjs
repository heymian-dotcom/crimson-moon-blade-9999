'use strict'
// 補影世界地圖（指令是 atlas）、深入、築城及神器洗練選單。
const {shot,start,rich}=require('./b8-shots.cjs')
;(async()=>{const t=await start(rich(0,{n:3,power:300,journey:{chapter:3,artifacts:{1:3,5:0},bound:[1,5],stones:20,dust:900}})),{page}=t
 for(const [name,cmd] of [['world','atlas'],['delve','survival'],['border','border'],['temper','temper'],['relicbook','relicBook']]){const ok=await page.evaluate(c=>{if(menu)close();action(c);return !!menu},cmd);await page.waitForTimeout(500);await shot(page,'11-menu-'+name);console.log(name,ok)}
 process.exit(0)})().catch(e=>{console.error(String(e.stack||e).slice(0,400));process.exit(1)})
