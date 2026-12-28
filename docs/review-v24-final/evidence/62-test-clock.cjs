'use strict'
// 倉庫自己的測試會不會隨日期或鐘點變紅？用假時鐘由指定日期開始，逐日（香港正午）跑 npm test 的同一份清單；另選一日逐半小時跑。
// 用法：[MOON_ROOT=…] [TAG=v24] node 62-test-clock.cjs [日數=6] [半小時格數=0] [只跑這個檔案]
// 結果寫入 data/62-test-clock-<TAG>.json。只讀，不改任何檔案。
const {spawnSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs'),{save}=require('./lib.cjs')
const root=path.resolve(process.env.MOON_ROOT||path.join(__dirname,'../../..')),tag=process.env.TAG||'v24',days=+(process.argv[2]||6),slots=+(process.argv[3]||0),only=process.argv[4]
const list=only||JSON.parse(fs.readFileSync(path.join(root,'package.json'))).scripts.test.replace('node --test ','')
const noon=Date.UTC(2026,11,28,4),half=Date.UTC(2026,11,27,16,10),hk=t=>new Date(t+288e5).toISOString().slice(0,16).replace('T',' ')
const one=t=>{const r=spawnSync('bash',['-c','node --test --test-reporter=tap '+list],{cwd:root,encoding:'utf8',maxBuffer:1<<27,env:{...process.env,FAKE_NOW:String(t),NODE_OPTIONS:'-r '+path.join(__dirname,'fake-clock.cjs')}}),o=r.stdout
 const row={香港時間:hk(t),通過:+(o.match(/^# pass (\d+)/m)||[])[1],失敗:+(o.match(/^# fail (\d+)/m)||[])[1],失敗測試:[...o.matchAll(/^not ok \d+ - (.*)$/gm)].map(m=>m[1])};console.log(tag,row.香港時間,'通過',row.通過,'失敗',row.失敗,row.失敗測試.join('；'));return row}
const out={版本:tag,清單:list,逐日:[],逐半小時:[]}
for(let d=0;d<days;d++)out.逐日.push(one(noon+d*864e5))
for(let h=0;h<slots;h++)out.逐半小時.push(one(half+h*18e5))
const sum=a=>({次數:a.length,有失敗:a.filter(r=>r.失敗).length,失敗測試:[...new Set(a.flatMap(r=>r.失敗測試))]})
out.合計={逐日:sum(out.逐日),逐半小時:sum(out.逐半小時)};console.log(JSON.stringify(out.合計));save(`62-test-clock-${tag}.json`,out)
