// 由 bugs-1.mjs、bugs-2.mjs、old-bugs.mjs 產生 03_BUG_REPORT.md
import {writeFileSync} from 'node:fs'
import {severe} from './bugs-1.mjs'
import {minor} from './bugs-2.mjs'
import {old} from './old-bugs.mjs'
export const bugs=[...severe,...minor].sort((a,b)=>a.sev.localeCompare(b.sev)||a.id.localeCompare(b.id))
const count=(f)=>bugs.filter(f).length,sum=f=>bugs.filter(f).reduce((s,b)=>s+b.days,0)
const levels=['P0','P1','P2','P3'],areas=['單機','多人','殘影','測試']
const must=b=>b.before.startsWith('必須')||b.before.includes('前必須')||b.before.startsWith('與 V24-01')
const r=n=>+n.toFixed(1)
let out=`# Bug 清單

> 覆核日期：2026-12-28。遊戲程式：\`2dcc379\`（V24）。行號以此提交為準。
> 每個問題都在乾淨複本重現過，或註明只由源碼判斷。沒有修改任何遊戲檔案。
> 相關文件：[逐版審計](02_VERSION_AUDIT.md)　[修復次序](11_ROAD_TO_V30.md)　[給 Codex 的指令](12_CODEX_HANDOFF.md)

## 1. 結論

今次共發現 **${bugs.length} 個新問題**，估計修復 ${r(sum(()=>true))} 人日。

| 級別 | 準則 | 單機 | 多人 | 殘影函數 | 倉庫測試 | 合計 | 人日 |
| --- | --- | --- | --- | --- | --- | --- | --- |
${levels.map(l=>`| **${l}** | ${{P0:'失去存檔、無法進行、嚴重崩潰、重要資料錯誤',P1:'核心戰鬥、掉落、PK、經濟、多人同步的嚴重問題',P2:'體驗、平衡、效能、操作',P3:'視覺、文字、細節'}[l]} | ${areas.map(a=>count(b=>b.sev===l&&b.area===a)).join(' | ')} | **${count(b=>b.sev===l)}** | ${r(sum(b=>b.sev===l))} |`).join('\n')}
| 合計 | | ${areas.map(a=>count(b=>b.area===a)).join(' | ')} | **${bugs.length}** | ${r(sum(()=>true))} |

- **最先修 V24-01。** 全自動玩家約三小時後就再沒有任何收益。改動很小，估計半日。
- V24-02、V24-10 屬多人版。多人版沒有公開，所以現時沒有玩家受影響；但任何真人登入之前一定要修好。
- **沒有發現會令單機玩家失去裝備或存檔的新問題。** 舊的四個裝備消失漏洞已修復，本次重新測試通過。
- **V24-03、V24-04、V24-54 在正式網站的 V18.1 同樣存在。** 新角色用決鬥或野外開紅，十分鐘都可以刷出過百件至尊；Lv.1 空手可以自動攻城必勝。V24-25、29、39、50、52 亦在正式版 V18.1 證實存在，V24-27 源碼相同；其餘問題沒有逐項在正式版核對。
- 舊 BUG_REPORT 25 項：已修復 ${old.filter(o=>o[3]==='已修復').length} 項、部分修復 ${old.filter(o=>o[3]==='部分修復').length} 項、仍存在 ${old.filter(o=>o[3]==='仍存在').length} 項、再次出現 ${old.filter(o=>o[3]==='再次出現').length} 項、未能驗證 ${old.filter(o=>o[3]==='未能驗證').length} 項。詳見第 5 節。

## 2. 總表

| 編號 | 級別 | 範圍 | 問題 | 人日 | 封測前必須 |
| --- | --- | --- | --- | --- | --- |
${bugs.map(b=>`| [${b.id}](#${b.id.toLowerCase()}) | ${b.sev} | ${b.area} | ${b.name} | ${b.days} | ${must(b)?'是':'建議'} |`).join('\n')}

## 3. 逐項詳情

腳本編號指 [evidence](evidence/README.md) 內的檔案，例如 \`15-afk-stall.cjs\`。
多人版從未公開。因為倉庫是公開的，多人問題的重現方法只寫本機測試腳本，不列操作步驟。
`
for(const l of levels){
 out+=`\n### ${l}\n`
 for(const b of bugs.filter(b=>b.sev===l)){
  out+=`\n<a id="${b.id.toLowerCase()}"></a>\n\n#### ${b.id}　${b.name}\n\n`
  out+=`| 級別 | 範圍 | 所屬版本 | 修復工作量 | 封測前必須解決 |\n| --- | --- | --- | --- | --- |\n| ${b.sev} | ${b.area} | ${b.ver} | ${b.days} 人日 | ${b.before} |\n\n`
  for(const [k,v] of [['檔案及行號',b.files],['重現步驟',b.steps],['預期結果',b.expect],['實際結果',b.actual],['根本原因',b.cause],['影響範圍',b.scope],['建議修復',b.fix],['修復後驗收',b.test]])out+=`- **${k}**　${v}\n`
 }
}
out+=`
## 4. 不屬於遊戲功能的問題

### 測試腳本問題

| 編號 | 問題 | 證據 | 處理 |
| --- | --- | --- | --- |
| T-1 | 36 件神器的行為測試驗不出神器失效 | \`26-mutation.cjs\`：逐件拿走全部效果，36／36 仍然通過，發現 0 件。只拿走每級 +3% 攻擊，36 條才全部失敗 | 每件改為「有神器」與「沒有神器」同種子對照，並把突變測試加入 CI |
| T-2 | PK 基準腳本用了遊戲不存在的步長，而且只測戰士 | \`tools/bench/pk.cjs\` 以 1/30 秒推進，遊戲固定 1/20 秒。同一情況 240 場，戰士同級亂按由 29% 變 50%；補齊其他模組則沒有影響（\`51-pk-step.cjs\`）。腳本寫死戰士，所以沒有發現法師、道士同級亂按是 0%（人手砌的角色；自然存檔是 88% 至 100%） | 改為 0.05 秒，並分三職業輸出 |
| T-3 | 十萬次守恆只有兩個帳號、一件裝備、單執行緒、記憶體資料庫 | \`tools/bench/settle.mjs\` | 改為 200 帳號、2,000 件裝備、八個同時連線、磁碟資料庫，並隨機終止程序 |
| T-4 | 舊存檔測試沒有包括正式版 V18.1 | \`tools/bench/saves-v24.cjs\` 只有開發版。本次以 \`14-saves.cjs\` 補測，通過 | 把 \`1f9cb84\` 加入樣本清單 |
| T-5 | V18.2、V18.3、V19.0 各只有兩條新驗收，V19.2 一條 | 逐條閱讀 \`tests/accept/\` | 按第 3 節每個問題的「修復後驗收」補上 |
| T-6 | 整套測試隨日期變紅 | 已列為 [V24-52](#v24-52) | 見該項 |

### 測試環境問題

| 編號 | 問題 | 影響 | 處理 |
| --- | --- | --- | --- |
| E-1 | 首次執行 WebKit 驗收時，11 組有 8 組出現「Page crashed」 | 原因是本次隔離環境欠缺影音套件，與遊戲無關 | 補齊後重跑，49／49 及 92／92 全部通過 |
| E-2 | CI 只執行 Chromium，沒有 WebKit | iPhone 使用 Safari 引擎，問題較遲才會發現 | CI 加入 WebKit 工作 |
| E-3 | 幀率測試使用軟件繪圖 | 只可以比較版本之間的相對變化，不代表手機幀率 | 以真機補測 |
| E-4 | 沒有 iPhone 真機 | Safari 手勢、縮放、發熱、耗電、七日清除儲存全部**未測試** | 按 [08](08_MOBILE_AND_PERFORMANCE.md) 第 6 節清單由擁有者錄影 |

### 發佈及流程問題

| 編號 | 問題 | 影響 | 處理 |
| --- | --- | --- | --- |
| R-1 | 工作分支與正式網站是兩套不同的 V18.1 | 正式版玩家升級到 V24 後，親手普攻會變慢，處決慢鏡及專屬動畫會換成較簡單的特效 | 下一版先合併候選版的七項做法，見 [02](02_VERSION_AUDIT.md) 第 4 節 |
| R-2 | 按上線紀錄，2026-12-28 10:28 UTC 時 Netlify 仍是 V18.0，GitHub Pages 已是 V18.1 | 兩邊存檔格式相容，但玩家見到不同玩法 | 按 RELEASE_LOG 記錄的下一步處理。本次按指示沒有連接正式服務，沒有核對現況 |
| R-3 | V18.1 至 V24 在約半小時內連續提交，沒有逐版試玩 | V18.3 的死循環帶到其後 11 個版本都沒有人發現 | 恢復一次一版；每版最少跑三小時全自動模擬 |

本次覆核自己的腳本亦出現過錯誤，全部已改正並重跑，例如切換職業測試繞過了轉職畫面，一度誤報「技能按鈕未更新」。這些不計入遊戲問題，說明見 [evidence/README.md](evidence/README.md)。

## 5. 舊 BUG_REPORT 25 項重新檢查

「部分修復」表示原本最嚴重的後果已經處理，但仍有未做的部分。

| 編號 | 問題 | 舊級別 | 結論 | 今次證據 |
| --- | --- | --- | --- | --- |
${old.map(o=>`| BUG-${o[0]} | ${o[1]} | ${o[2]} | **${o[3]}** | ${o[4]} |`).join('\n')}
`
writeFileSync(new URL('../../03_BUG_REPORT.md',import.meta.url),out)
writeFileSync(new URL('../data/bug-count.json',import.meta.url),JSON.stringify({total:bugs.length,days:r(sum(()=>true)),byLevel:Object.fromEntries(levels.map(l=>[l,{count:count(b=>b.sev===l),single:count(b=>b.sev===l&&b.area==='單機'),days:r(sum(b=>b.sev===l))}])),old:old.map(o=>[o[0],o[3]])},null,1))
console.log(bugs.length,out.length,old.length)
