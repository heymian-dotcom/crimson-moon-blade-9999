// 由 road-a.mjs、road-b.mjs、road-c.mjs 產生 11_ROAD_TO_V30.md，並核對沒有遺漏：
// 03 的每個 Bug、10 的每個新玩法、02 的每個未達標項目，都必須恰好落在一個版本。
import {writeFileSync,existsSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {severe} from './bugs-1.mjs'
import {minor} from './bugs-2.mjs'
import {a} from './features-a.mjs'
import {b} from './features-b.mjs'
import {versions as old,marks,weight,pooled,total} from './score.mjs'
import {first} from './road-a.mjs'
import {second} from './road-b.mjs'
import {third} from './road-c.mjs'
import {ok} from './road-ok.mjs'
const root=new URL('../../../../',import.meta.url).pathname,bugs=[...severe,...minor],feats=[...a,...b],plan=[...first,...second,...third],errs=[]
const unmet=[];for(const [v,items] of old)for(const r of items)if(r[1]!=='ok')unmet.push({v,name:r[0],mark:marks[r[1]],days:r[9]||0})
const r1=n=>+n.toFixed(1),kinds=['must','should','later'],labels=['必做','應做','可延後'],slug=v=>v.toLowerCase().replace('.','-')
// 展開任務
for(const v of plan){let n=0;for(const k of kinds)v[k]=v[k].map(t=>{
 const id=v.ver.slice(1)+'-'+ ++n
 if(!t.feat)return {...t,id,art:0}
 const i=feats.findIndex(f=>f.id===t.feat);if(i<0)throw Error('沒有新玩法 '+t.feat)
 const f=feats[i];if(f.ver!==v.ver)errs.push(`新玩法 ${t.feat} 在 10 寫 ${f.ver}，路線圖放在 ${v.ver}`)
 return {...t,id,no:i+1,name:f.name,how:f.core.replace(/見第 4 節/,'見 [10 第 4 節](10_NEW_FEATURES.md#4-六條專精新玩法-6-詳細)').replace(/\]\(#(?=[lf]\d)/g,'](10_NEW_FEATURES.md#'),files:f.files,days:f.days,art:f.art,test:f.test}
})
 v.tasks=kinds.flatMap(k=>v[k]);v.sum=k=>v[k].reduce((s,t)=>s+t.days,0);v.total=v.tasks.reduce((s,t)=>s+t.days,0);v.artDays=v.tasks.reduce((s,t)=>s+t.art,0)}
// 核對一：Bug
const where={};for(const v of plan)for(const t of v.tasks)for(const x of t.bugs){const id='V24-'+x;(where[id]??=[]).push(t);t.ver=v.ver}
for(const x of bugs)if((where[x.id]||[]).length!==1)errs.push(`${x.id} 出現 ${(where[x.id]||[]).length} 次`)
for(const id of Object.keys(where))if(!bugs.some(x=>x.id===id))errs.push('沒有這個 Bug '+id)
// 核對二：新玩法
const fw={};for(const v of plan)for(const t of v.tasks)if(t.feat){if(fw[t.feat])errs.push('新玩法重複 '+t.feat);fw[t.feat]={v,t}}
for(const f of feats)if(!fw[f.id])errs.push('新玩法遺漏 '+f.id)
// 核對三：02 未達標項目
const done={},some={};for(const v of plan)for(const t of v.tasks){for(const n of t.fill){if(n<1||n>unmet.length)errs.push('沒有項目 '+n);(done[n]??=[]).push({v,t})}for(const n of t.part)(some[n]??=[]).push({v,t})}
unmet.forEach((x,i)=>{const n=i+1,c=(done[n]||[]).length;if(!c)errs.push(`02 項目 ${n}「${x.name}」沒有去向${some[n]?'（只有部分）':''}`);if(c>1&&new Set(done[n].map(d=>d.v.ver)).size>1)errs.push(`02 項目 ${n} 在多個版本完成`)})
// 每個任務都要有一行驗收（新玩法的驗收在 10）
for(const v of plan){const o={...ok[v.ver]};for(const t of v.tasks)if(!t.feat){if(!o[t.name])errs.push(`${t.id}「${t.name}」沒有驗收`);t.ok=o[t.name];delete o[t.name]}for(const k of Object.keys(o))errs.push(`${v.ver} 驗收「${k}」沒有對應任務`)}
// 核對四：檔案及行號。設定 V181=<正式 V18.1 目錄> 會一併核對該版行號
const made=new Set,seen=new Set,off=process.env.V181?process.env.V181.replace(/\/?$/,'/'):null,lines=(dir,f)=>readFileSync(dir+f,'utf8').split('\n').length
for(const v of plan)for(const t of v.tasks){let last='',dir=root;for(const m of t.files.matchAll(/`([^`]+)`/g)){
 let s=m[1];if(s.startsWith('v18.1:')){if(!off){last='';dir=null;continue}s=s.slice(6);dir=off}else if(/^[a-z]/i.test(s))dir=root
 const q=s.match(/^([\w./*-]+?)(?::(\d+)(?:-(\d+))?)?$/);if(!q)continue
 if(/^\d+(-\d+)?$/.test(s)){if(dir&&last&&existsSync(dir+last)){const hi=+s.split('-').pop();if(hi>lines(dir,last))errs.push(`${t.id} 行號超出 ${last}:${s}`)}continue}
 last=q[1];if(last.includes('*'))continue
 if(!existsSync(dir+last)){made.add(last);continue}
 seen.add(last);if(q[2]&&+(q[3]||q[2])>lines(dir,last))errs.push(`${t.id} 行號超出 ${s}`)}}
if(process.argv.includes('--check')){console.log(errs.length?errs.join('\n'):'沒有遺漏');console.log('未存在的檔案：',[...made].sort().join('、'));for(const v of plan)console.log(v.ver,...kinds.map(k=>r1(v.sum(k))),'合計',r1(v.total),'美術',v.artDays);process.exit()}
if(errs.length)throw Error(errs.join('\n'))

// 核對五：分批交付包括全部必做及應做
for(const v of plan)if(v.batch){const all=v.batch.flatMap(x=>x[1]),want=v.must.length+v.should.length;for(let n=1;n<=want;n++)if(all.filter(x=>x===n).length!==1)errs.push(`${v.ver} 第 ${n} 項在分批表出現 ${all.filter(x=>x===n).length} 次`);if(all.some(n=>n>want))errs.push(v.ver+' 分批表包括了可延後項目')}
// 核對六：驗收表提到的腳本真的存在，否則必須是本路線圖新增的檔案
const fresh=new Set([...made,...plan.flatMap(v=>v.make||[])].map(x=>x.replace(/^.*\//,'')));for(const v of plan)for(const row of [...v.tests,...v.targets,...v.nums,...v.tasks.filter(t=>t.ok).map(t=>[t.ok])])for(const m of row.join(' ').matchAll(/`((?:[\w./-]+\/)?[\w.-]+\.(?:cjs|mjs))[^`]*`/g)){const f=m[1];if(![f,'docs/review-v24-final/evidence/'+f,'docs/review-v24-final/evidence/browser/'+f].some(p=>existsSync(root+p))&&!fresh.has(f.replace(/^.*\//,'')))errs.push(`${v.ver} 驗收提到不存在的腳本 ${f}`)}
if(errs.length)throw Error(errs.join('\n'))
// 推算：假如到某版為止全部通過驗收，V18.1 至 V24 原有需求的功能實現率
const reach=k=>{let n=0;return old.map(([,items])=>items.reduce((s,r)=>{if(r[1]==='ok')return s+1;const d=done[++n]||[];return s+(d.some(x=>plan.indexOf(x.v)<=k&&(!x.t.late))?1:weight[r[1]])},0)/items.length).reduce((s,x)=>s+x,0)/old.length*100}
for(const v of plan)for(const t of v.later)t.late=true
const pc=n=>Math.round(n)+'%',link=t=>`[${t.id}](#t${t.id.replace(/\./g,'')})`,bugLink=x=>`[V24-${x}](03_BUG_REPORT.md#v24-${x})`
const itemName=n=>`「${unmet[n-1].name.replace(/\|/g,'／')}」`
const all=k=>r1(plan.reduce((s,v)=>s+(k==='total'?v.total:k==='art'?v.artDays:v.sum(k)),0)),V=x=>plan.find(v=>v.ver===x)
const arch=V('V24.2').tasks.slice(0,4).reduce((s,t)=>s+t.days,0),mp=V('V24.1').tasks.filter(t=>t.files.includes('server/')).reduce((s,t)=>s+t.days,0)
const m1=arch+V('V28').sum('must'),m2=m1+V('V28').sum('should')+V('V29').sum('must'),m3=m2+V('V29').sum('should')+V('V30').total
const v24=t=>V('V24.1').tasks.includes(t)
for(const t of plan.flatMap(v=>v.tasks))if(t.patch&&!existsSync(new URL(`../trial-patches/${t.patch}.patch`,import.meta.url)))throw Error('沒有修補檔 '+t.patch)
const task=t=>{
 const fix=[...t.bugs.map(bugLink)],fill=t.fill.map(itemName),part=t.part.map(itemName)
 let s=`- <a id="t${t.id.replace(/\./g,'')}"></a>**${t.id}　${t.name}**（${t.days} 人日${t.art?`，美術 ${t.art}`:''}）　${t.feat?`新玩法 ${t.no}。${t.how}［[完整規格及驗收](10_NEW_FEATURES.md#f${t.no})］`:t.how+(/[。！？]$/.test(t.how)?'':'。')}\n`
 if(t.files!=='—')s+=`  - 檔案：${t.files.replace(/v18\.1:/g,'正式 V18.1 的 ').replace(/`正式 V18\.1 的 /g,'正式 V18.1 的 `')}\n`
 if(t.ok)s+=`  - 驗收：${t.bugs.length?t.bugs.map(x=>`[V24-${x}](03_BUG_REPORT.md#v24-${x})`).join('、')+' 的「修復後驗收」；':''}${t.ok}。\n`
 if(t.tried)s+=`  - 試行：${t.tried}。［[修補檔](evidence/trial-patches/${t.patch}.patch)］\n`
 else if(v24(t))s+='  - 未試行\n'
 if(fix.length||fill.length||part.length)s+=`  - ${[fix.length&&'修復 '+fix.join('、'),fill.length&&'補齊審計項目'+fill.join(''),part.length&&'部分補齊'+part.join('')].filter(Boolean).join('；')}\n`
 return s}
const born=new Set
const section=v=>{
 const L=v.labels||labels,have=new Set,make=new Set(v.make)
 for(const t of v.tasks){for(const m of t.files.matchAll(/`([^`]+)`/g)){const s=m[1].replace(/^v18\.1:/,'').replace(/:.*$/,'');if(!/[./]/.test(s)||/^\d|^[A-Za-z]+\.[a-z]+$/.test(s)&&!/\.(js|mjs|cjs|css|html|yml|json)$/.test(s))continue;(s.includes('*')||existsSync(root+s)?have:make).add(s)}}
 const later=[...make].filter(x=>born.has(x));later.forEach(x=>make.delete(x));make.forEach(x=>born.add(x))
 let s=`\n<a id="${slug(v.ver)}"></a>\n\n## ${v.ver}　${v.name}\n\n${v.line}\n\n### 一、具體目標\n\n| 指標 | 起點 | 本版目標 | 量度 |\n| --- | --- | --- | --- |\n${v.targets.map(r=>'| '+r.join(' | ')+' |').join('\n')}\n\n### 二、必須完成功能\n`
 if(v.batch)s+=`\n分 ${v.batch.length} 次交付，每次都可以單獨試玩及停下：\n\n| 交付 | 任務 | 人日 |\n| --- | --- | --- |\n${v.batch.map(([n,ids])=>`| **${n}** | ${ids.map(i=>link(v.tasks[i-1])).join('、')} | ${r1(ids.reduce((x,i)=>x+v.tasks[i-1].days,0))} |`).join('\n')}\n`
 kinds.forEach((k,i)=>{if(v[k].length)s+=`\n**${L[i]}**（${r1(v.sum(k))} 人日）\n\n${v[k].map(task).join('')}`})
 const bs=v.tasks.flatMap(t=>t.bugs.map(x=>[x,t])).sort((x,y)=>x[0]-y[0])
 s+=`\n### 三、要修復的 Bug\n\n${bs.length?`| 編號 | 級別 | 問題 | 任務 |\n| --- | --- | --- | --- |\n${bs.map(([x,t])=>{const g=bugs.find(y=>y.id==='V24-'+x);return `| ${bugLink(x)} | ${g.sev} | ${g.name} | ${link(t)} |`}).join('\n')}`:'本版沒有既有 Bug。開工前如有新發現，P0、P1 一律先修。'}\n`
 s+=`\n### 四、技術方案\n\n${v.tech.map(x=>'- '+x).join('\n')}\n`
 s+=`\n### 五、涉及檔案\n\n- **修改**　${[...have].sort().map(x=>'`'+x+'`').join('、')||'沒有'}\n${later.length?`- **修改較早版本新增的**　${later.sort().map(x=>'`'+x+'`').join('、')}\n`:''}- **新增**　${[...make].sort().map(x=>'`'+x+'`').join('、')||'沒有'}\n`
 s+=`\n### 六、前置依賴\n\n${v.deps.map(x=>'- '+x).join('\n')}\n`
 s+=`\n### 七、數值設計\n\n| 項目 | 數值 | 來源或量度 |\n| --- | --- | --- |\n${v.nums.map(r=>'| '+r.join(' | ')+' |').join('\n')}\n`
 s+=`\n### 八、美術需求\n\n${v.art.map(x=>'- '+x).join('\n')}\n`
 s+=`\n### 九、可執行驗收測試\n\n先跑[共同指令](#23-共同測試指令)，再逐項執行：\n\n| 執行 | 通過條件 |\n| --- | --- |\n${v.tests.map(r=>'| '+r.join(' | ')+' |').join('\n')}\n${v.tasks.some(t=>t.feat)?'\n新玩法各有自己的驗收標準，寫在 [10 第 5 節](10_NEW_FEATURES.md#5-逐項規格)每項之內，全部要加入 `npm run accept`。\n':''}`
 s+=`\n### 十、效能目標\n\n${v.perf.map(x=>'- '+x).join('\n')}\n\n### 十一、存檔兼容\n\n${v.saves.map(x=>'- '+x).join('\n')}\n`
 s+=`\n### 十二、預計開發時間\n\n| ${kinds.map((k,i)=>v[k].length?L[i]:null).filter(Boolean).join(' | ')} | 合計 |${v.artDays?' 美術另計 |':''}\n|${kinds.filter(k=>v[k].length).map(()=>' --- |').join('')} --- |${v.artDays?' --- |':''}\n| ${kinds.filter(k=>v[k].length).map(k=>r1(v.sum(k))+' 人日').join(' | ')} | **${r1(v.total)} 人日** |${v.artDays?` ${v.artDays} 人日 |`:''}\n`
 s+=`\n### 十三、風險及回退\n\n| 風險 | 處理 |\n| --- | --- |\n${v.risk.map(r=>'| '+r.join(' | ')+' |').join('\n')}\n\n**回退**　${v.back}\n`
 return s}
const out=`# 開發路線圖：V24.1 至 V30

> 日期：2026-12-28。以 V24（\`2dcc379\`）實際程式為底。
> **全部是計劃，沒有開始製作，沒有改動遊戲，沒有部署。**
> 本文件由 [evidence/audit/road-a、road-b、road-c](evidence/audit/) 產生。人日由程式加總，並自動核對沒有遺漏：${bugs.length} 個 Bug、${feats.length} 個新玩法、${unmet.length} 個未達標審計項目，各有一個版本負責。
> 相關文件：[總結](01_EXECUTIVE_SUMMARY.md)　[Bug 清單](03_BUG_REPORT.md)　[新玩法](10_NEW_FEATURES.md)　[給 Codex 的指令](12_CODEX_HANDOFF.md)

## 1. 總覽

**次序只有一個原則：先令現有內容真正生效，再加新內容，最後才接真人。**

| 版本 | 主題 | 必做 | 應做 | 可延後 | 合計 | 美術 | 玩家會感覺到 |
| --- | --- | --- | --- | --- | --- | --- | --- |
${plan.map(v=>`| [${v.ver}](#${slug(v.ver)}) | ${v.name} | **${r1(v.sum('must'))}** | ${r1(v.sum('should'))||'—'} | ${r1(v.sum('later'))||'—'} | ${r1(v.total)} | ${v.artDays||'—'} | ${v.feel} |`).join('\n')}
| 合計 | | **${all('must')}** | ${all('should')} | ${all('later')} | ${all('total')} | ${all('art')} | |

單位是人日：一名熟悉本倉庫的工程師或 Codex 專注工作一日，包括寫程式及自動測試，不包括美術、擁有者試玩及等候批准。V28、V29 的「必做」是第一批，「應做」是第二批。

### 1.1 為甚麼用驗收而不是日期量度進度

V18.1 至 V24 原路線圖估計約 240 人日。提交紀錄顯示，由 V18.1 到 V24 最後修正相隔約 31 分鐘。結果是版本號到了 V24，[功能實現只有 ${pc(total.build)}](02_VERSION_AUDIT.md)。

所以這份路線圖只有一種進度：**該版的驗收表通過了多少項**。版本號、提交數目、程式行數都不算。

如果到某一版為止的必做及應做全部通過驗收，V18.1 至 V24 原有需求的功能實現率會是（推算，不是實測）：

| 現況 | ${plan.map(v=>v.ver).join(' | ')} |
| --- |${plan.map(()=>' --- |').join('')}
| ${pc(reach(-1))} | ${plan.map((v,k)=>pc(reach(k))).join(' | ')} |

最後不是 100%，因為有三項放在「可延後」：錯誤回報及匿名統計、兩部裝置雲端讀檔、第 17 至 24 號首領。

驗收表寫明「應做」的行，只做必做時不用通過；連應做一齊做，就全部要通過。

### 1.2 兩條路線

| 路線 | 次序 | 到「同朋友一齊玩」 | 適合 |
| --- | --- | --- | --- |
| **甲：單機先行**（建議） | V24.1 → V24.2 → V24.3 → V25 → V26 → V27 → V28 → V29 → V30 | 約 ${Math.round(plan.slice(0,6).reduce((s,v)=>s+v.sum('must'),0)+V('V28').sum('must'))} 人日（只計必做） | 想先令遊戲本身好玩 |
| **乙：朋友服捷徑** | V24.1 → V24.2.0 架構 → V28 第一批 → 回到 V24.2 餘下部分 | 約 ${Math.round(V('V24.1').total+m1)} 人日 | 想盡快約朋友試 |

建議行甲，並在 **V24.3 完成後設一個決定點**。那時共用核心已經存在，可以隨時轉去 V28 第一批，毋須重做任何東西。
乙可以做到，代價是現時未校準的數值及共用招式的首領會一併搬到多人版，之後要改兩次。

### 1.3 多人里程碑

由現況開始累計，只計多人所需，不計單機內容。V24.1 內另有 ${r1(mp)} 人日多人修正。

| 里程碑 | 累計人日 | 包括 | 開放之前 |
| --- | --- | --- | --- |
| 朋友服（10 人） | **約 ${Math.round(m1/5)*5}** | V24.2.0 架構首四項 ${r1(arch)}、V28 第一批 ${r1(V('V28').sum('must'))} | 擁有者批准主機及開支 |
| 小型封測（50 人） | 約 ${Math.round(m2/5)*5} | 加 V28 第二批、V29 第一批；另需 V25 首八隻首領 | 連續七日零 P0 |
| 公開測試（100 人） | 約 ${Math.round(m3/5)*5} | 加 V29 第二批、V30；另需 V26 四幕攻城 | 連續十四日零 P0、三次還原演練、律師檢查私隱政策 |
| 正式營運 | 約 270 至 320 | 再加市場開放、客服、活動編排、法律文件 | 市場前十四日對帳零差異 |

逐項規模、伺服器及費用見 [09 第 6 節](09_MULTIPLAYER_REVIEW.md#6-七個規模)。

**有四個多人 Bug 排在 V28，其中 [V24-02](03_BUG_REPORT.md#v24-02) 是 P0。** 原因：多人版現時只在本機執行，沒有真人角色可以失去；這四項（V24-02、[11](03_BUG_REPORT.md#v24-11)、[12](03_BUG_REPORT.md#v24-12)、[48](03_BUG_REPORT.md#v24-48)）又要改連線及帳號底層，早做會在換底層時重做一次。條件是：**任何真人登入之前，V28 第一批必須全部完成**，包括朋友試玩。如果行路線乙，它們會一齊提早。

## 2. 每版共同規則

### 2.1 開工前

1. 讀 [12_CODEX_HANDOFF.md](12_CODEX_HANDOFF.md) 及本版整節。
2. 由乾淨複本跑一次共同指令，記下結果作為基準。基準本身不通過，就先停下報告。
3. 每項修正先寫一條**在現況會失敗**的測試，再改程式。

### 2.2 完成的定義

一個任務要同時符合以下各點，才可以在進度表打勾：

- 玩家由正常入口用得到，不是只有函數、按鈕或名稱。
- 本版驗收表相關各行通過，並附輸出檔。
- 拿走該功能時，最少一條測試會失敗。
- 舊存檔可以升級；新存檔可以退回上一版，等級、金幣、裝備不變。
- 沒有做過的測試寫「未測試」。WebKit 通過不等於 iPhone 通過。

一個版本完成之後**停下**，交試玩方法及測試結果，等擁有者試玩。擁有者講「發佈」，才可以推 \`main\` 及 \`gh-pages\`。

### 2.3 共同測試指令

\`\`\`bash
# 在倉庫根目錄執行。全部只用本機，結果寫到 /tmp/moon-check，不會蓋過覆核原始數據
export MOON_ROOT=$PWD MOON_OUT=/tmp/moon-check MOON_SHOTS=/tmp/moon-check/shots NODE_PATH=$(npm root -g)
mkdir -p $MOON_SHOTS; E=docs/review-v24-final/evidence

npm ci
npm test && npm run accept                          # Chromium
WEBKIT=1 npm run accept                             # WebKit，首次要先安裝 Playwright WebKit
npm run net && npm run conservation
node tools/bench/saves-v24.cjs && node docs/review-v17/evidence/save-compat.cjs
node $E/14-saves.cjs                                # V18.0、正式 V18.1 與本版來回升降，要有完整 git 歷史
for s in 1 2 3; do node $E/browser/b2-monkey.cjs $s 60; WEBKIT=1 node $E/browser/b2-monkey.cjs $s 60; done
\`\`\`

以下各版的腳本，沒有寫路徑的都在 \`docs/review-v24-final/evidence/\`，瀏覽器腳本（\`b\` 開頭）在其下 \`browser/\`。每個腳本的用法見 [evidence/README.md](evidence/README.md)。寫明「新增」或「新檔」的測試，由該版建立。

「具體目標」表的「起點」是 V24 實測值；如果較早版本已經訂了目標，就用該目標值作起點。

### 2.4 三條不可破的規則

1. **不可為了通過而改低標準。** 標準本身有錯，就寫明原因，由擁有者決定。
2. **一次只做一版。** 發現下一版的問題，記下來，不要順手做。
3. **多人功能只在本機。** 市場、面交、真人交易、公開伺服器全部保持關閉，直至擁有者書面批准。
${plan.map(section).join('')}
## 附錄一　Bug 去向

| Bug | 級別 | 範圍 | 問題 | 版本 | 任務 |
| --- | --- | --- | --- | --- | --- |
${bugs.map(x=>{const t=where[x.id][0];return `| ${bugLink(x.id.slice(4))} | ${x.sev} | ${x.area} | ${x.name} | ${t.ver} | ${link(t)} |`}).join('\n')}

## 附錄二　V18.1 至 V24 未達標項目去向

[02](02_VERSION_AUDIT.md) 共有 ${unmet.length} 項未達標。「部分」表示較早版本先做一部分。

| # | 原版本 | 項目 | 狀態 | 完成於 | 較早的部分 |
| --- | --- | --- | --- | --- | --- |
${unmet.map((x,i)=>`| ${i+1} | [${x.v}](02_VERSION_AUDIT.md#${x.v.toLowerCase().replace(/\./g,'')}) | ${x.name.replace(/\|/g,'／')} | ${x.mark} | ${done[i+1].map(d=>link(d.t)).join('、')} | ${(some[i+1]||[]).map(d=>link(d.t)).join('、')||'—'} |`).join('\n')}

## 附錄三　四十個新玩法去向

| # | 新玩法 | 優先級 | 版本 | 任務 | 程式 | 美術 |
| --- | --- | --- | --- | --- | --- | --- |
${feats.map((f,i)=>`| ${i+1} | [${f.name}](10_NEW_FEATURES.md#f${i+1}) | ${f.pri} | ${f.ver} | ${link(fw[f.id].t)} | ${f.days} | ${f.art} |`).join('\n')}
`
const file=new URL('../../11_ROAD_TO_V30.md',import.meta.url);writeFileSync(file,out);console.log('11_ROAD_TO_V30.md',out.split('\n').length,'行',Buffer.byteLength(out),'位元組');console.log('里程碑',r1(m1),r1(m2),r1(m3),'架構',arch,'多人修正',mp,'推算',plan.map((v,k)=>pc(reach(k))).join(' '))
export {plan,where,fw,done,some,unmet,bugs,feats}
