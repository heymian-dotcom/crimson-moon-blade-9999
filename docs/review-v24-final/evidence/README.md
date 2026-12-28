# 覆核證據

> 覆核日期：2026-12-28。遊戲程式：`2dcc379`（V24），文件 `223654c`。
> 本資料夾只有測試腳本、數據、紀錄、截圖、參考修補檔。**沒有改動任何遊戲檔案，沒有連接正式網站，沒有使用真實玩家存檔。**
> 本頁由 [audit/make-readme.mjs](audit/make-readme.mjs) 產生，並核對每個腳本都有列出。

## 目錄

| 位置 | 內容 |
| --- | --- |
| `*.cjs`、`*.mjs` | 50 個引擎及伺服器測試 |
| `browser/` | 17 個真瀏覽器測試 |
| [`verify-24.1.mjs`](verify-24.1.mjs) | V24.1 一句指令驗收 |
| `data/` | V24 實測結果（JSON） |
| `data/trial/` | 套用十三份修補檔之後的結果。**不是 V24 的表現** |
| `trial-patches/` | 13 份參考修補檔。**未套用到遊戲** |
| `logs/` | 指定測試的原始輸出 |
| `shots/` | 76 張截圖 |
| `audit/` | 各份文件的資料檔及產生器 |

## 測試環境

| 項目 | 內容 |
| --- | --- |
| 電腦 | 四核、15 GB 記憶體的 Linux 雲端測試機，沒有顯示卡 |
| Node | 22.24.0。GitHub Actions 用 Node 24 |
| Chromium | 159.0.8154.112（Playwright 1.63.0），手機尺寸及觸控為模擬 |
| WebKit | 26.6（Playwright 官方 1.63.0 映像），桌面 Linux 引擎。**不等於真機 iPhone Safari** |
| 真機 | **沒有。** 所有 iPhone、Android 項目未測試 |
| 伺服器 | 只聽 `127.0.0.1`，資料庫放臨時資料夾，每次用完刪除 |
| 存檔 | 全部由腳本即時建立的虛構角色 |

## 怎樣重跑

```bash
# 在倉庫根目錄。需要完整 git 歷史，因為部分腳本會讀 V18.0 及正式 V18.1
npm ci
export MOON_ROOT=$PWD MOON_OUT=/tmp/moon-check MOON_SHOTS=/tmp/moon-check/shots NODE_PATH=$(npm root -g)
mkdir -p $MOON_SHOTS
node docs/review-v24-final/evidence/15-afk-stall.cjs
```

| 環境變數 | 作用 |
| --- | --- |
| `MOON_ROOT` | 被測的遊戲目錄。不設定就是本倉庫 |
| `MOON_OUT` | 結果寫到哪裏。**不設定會蓋過覆核原始數據** |
| `MOON_SHOTS` | 截圖寫到哪裏 |
| `WEBKIT=1` | 改用 WebKit（b1、b2、b3、b5、b6、b10、b11、b16） |
| `TAG` | 檔名加標記，比較舊版時用 |
| `FIX_STALL=1` | 在記憶體修好死循環（08、43、44）。V24.1 修好之後，會報「找不到源碼片段」，屬正常，不用再設 |
| `LAG=1` | 42 改用裝備落後的角色 |

大部分腳本使用固定種子及固定時鐘，重跑結果逐字相同。涉及真實時間的（瀏覽器、伺服器、容量）會有輕微上落。

## 測試結果

### 指定測試

全部在乾淨複本執行，由 `npm ci` 開始。

| 指令 | V24 結果 | 十三份修補檔之後 |
| --- | --- | --- |
| `npm ci` | 49 個套件，0 個漏洞　[紀錄](logs/01-npm-ci.txt) | — |
| `npm test` | 216／216　[紀錄](logs/02-npm-test.txt) | 216／216　[紀錄](logs/t02-npm-test.txt) |
| `npm run net` | 9／9　[紀錄](logs/03-npm-net.txt) | 9／9　[紀錄](logs/t03-npm-net.txt) |
| `npm run conservation` | 100,000 次，差異 0　[紀錄](logs/04-conservation.txt) | 差異 0　[紀錄](logs/t04-conservation.txt) |
| `node tools/bench/saves-v24.cjs` | 14 個版本全部來回通過　[紀錄](logs/05-saves-v24.txt) | 相同　[紀錄](logs/t05-saves-v24.txt) |
| `node docs/review-v17/evidence/save-compat.cjs` | 10 個歷史版本全部通過　[紀錄](logs/06-save-compat.txt) | 相同　[紀錄](logs/t06-save-compat.txt) |
| `npm run accept`（Chromium） | 49／49 及 92／92　[紀錄](logs/07-accept-chromium.txt) | 49／49 及 92／92　[紀錄](logs/t07-accept-chromium.txt) |
| `WEBKIT=1 npm run accept` | 49／49 [紀錄](logs/08-accept-webkit-49.txt) 及 92／92 [紀錄](logs/09-accept-webkit-92.txt) | 49／49 及 92／92　[紀錄](logs/t08-accept-webkit.txt) |
| `node tools/bench/pk.cjs 80` | 亂按 0／0／25／100／100%，識玩 33／95／99／100／100%　[紀錄](logs/10-pk-80.txt) | — |
| `node tools/bench/room.mjs 40 1800` | 通過。4,348,766,521 位元組，重連 10 次　[紀錄](logs/11-room-40-1800.txt) | — |
| `node tools/bench/room.mjs 100 40` | 通過。559,306,065 位元組，重連 25 次　[紀錄](logs/12-room-100-40.txt) | — |

試行版六條舊測試的前提已按新規則更新，見 [12 第 4.2 節](../12_CODEX_HANDOFF.md#42-要跟規則更新的舊測試)。

### 全部通過，為甚麼仍有 46 個問題

- 守恆模擬只有兩個帳號、一件裝備、單一執行緒。
- 開發者的 PK 基準只測戰士街頭開紅，而且每步 1/30 秒，正式遊戲是 0.05 秒。
- 36 件神器各有一條測試，但逐件拿走效果之後，沒有一條測試發現（`26-mutation.cjs`）。
- 沒有一條測試會檢查連續掛機數小時後仍有擊殺，所以死循環由 V18.3 一直留到 V24。

### 失敗分類

| 類別 | 情況 | 處理 |
| --- | --- | --- |
| **遊戲問題** | 掛機十小時模擬，約 3.2 小時後擊殺歸零 | [V24-01](../03_BUG_REPORT.md#v24-01) |
| 遊戲問題 | 九條防刷規則全部不合格 | [V24-05](../03_BUG_REPORT.md#v24-05)、[V24-06](../03_BUG_REPORT.md#v24-06) |
| 遊戲問題 | 伺服器一步出錯，全服停機；沒有定時備份 | [V24-10](../03_BUG_REPORT.md#v24-10)、[V24-13](../03_BUG_REPORT.md#v24-13) |
| 遊戲問題 | 延遲 300 毫秒時格擋只有 31% 成功 | [V24-36](../03_BUG_REPORT.md#v24-36) |
| 遊戲問題 | `verify-24.1.mjs` 在 V24：合格 4、不合格 23 | 逐項見 [12 第 5.1 節](../12_CODEX_HANDOFF.md#51-一句指令) |
| **測試環境問題** | WebKit 首次執行，八組頁面崩潰（通過 3／11） [紀錄](logs/x-webkit-first-run-environment-failure.txt) | 測試機欠缺圖形及影音程式庫。在隔離目錄補齊後重跑，49／49 及 92／92 |
| 測試環境問題 | WebKit 沒有多點觸控注入，也不能限速 | 只派發兩個指標事件；慢網絡只測 Chromium，已註明 |
| 測試環境問題 | 沒有顯示卡，幀率由處理器繪圖 | 只作同機比較，不代表手機幀率 |
| **測試腳本問題**（覆核者自己的） | 04 的決鬥部分選了最弱對手 | 改用 06 的數字 |
| 測試腳本問題 | 29a 初版用了已有裝備的角色 | 改由全新存檔開始，數字已更新 |
| 測試腳本問題 | 18-C、27 沒有固定時鐘，每次略有不同 | 已固定 |
| 測試腳本問題 | 45 初版只用一個種子，上落約一成 | 改為十個種子平均 |
| 測試腳本問題 | 25 在登入後五秒保護期內開始攻擊，自行中斷 | 先推進六秒 |
| 測試腳本問題 | 12、33 的 Lv.70 角色沒有設章節，加了資格後被拒 | 設為已突破兩章；被拒時寫「不可報名」 |
| 測試腳本問題 | 48 把資料庫的暫存檔也當成備份 | 只檢查 `.db` |
| 測試腳本問題 | 49 初版用錯六王試煉的步進函數 | 已改正 |

## V24.1 驗收結果

| | 合格 | 不合格 | 要人手核對 |
| --- | --- | --- | --- |
| V24 原版 [數據](data/verify-24.1.json) | 4 | 23 | 3 |
| 試行版 [數據](data/trial/verify-24.1.json) | 26 | 1 | 3 |

V24 原版的「三職業掛機十小時」使用先前同一腳本、同一種子的數據（`08-growth-*-auto-10h.json`）；戰士及法師重跑過一次，逐字相同。

## 腳本一覽

除特別註明，結果寫到 `data/` 內同編號的 JSON。

### 戰鬥、手感、對戰

| 腳本 | 用途 | 參數 | 引用 |
| --- | --- | --- | --- |
| [`01-attack-feel.cjs`](01-attack-feel.cjs) | 木樁普攻次數、十分鐘擊殺，V18.0／正式 V18.1／V24 對照 | — | [05](../05_COMBAT_AND_PVP.md) |
| [`18-combat-rules.cjs`](18-combat-rules.cjs) | V18.1 驗收項目獨立驗證，分 A 至 F 六段 | `<A｜B｜C｜D｜E｜F>` | [05](../05_COMBAT_AND_PVP.md) |
| [`45-knockback.cjs`](45-knockback.cjs) | 擊退次數及擊殺速度，三張地圖各十個種子 | `<職業>` | [05](../05_COMBAT_AND_PVP.md) |
| [`49-guard-standard.cjs`](49-guard-standard.cjs) | 野外、爭王、六王試煉的完美格擋及極限閃避時間窗 | — | [05](../05_COMBAT_AND_PVP.md)、[08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`06-pk-matrix.cjs`](06-pk-matrix.cjs) | 開紅及決鬥勝率：職業 × 戰力比 × 打法 | `<職業> <每格場數> [神器]` | [05](../05_COMBAT_AND_PVP.md) |
| [`40-pk-calibrate.cjs`](40-pk-calibrate.cjs) | 開紅校準試算，只改記憶體 | `<職業> <場數> …` | [05](../05_COMBAT_AND_PVP.md) |
| [`41-duel-calibrate.cjs`](41-duel-calibrate.cjs) | 決鬥校準試算，只改記憶體 | `<職業> <場數> <氣血倍率> <傷害倍率>` | [05](../05_COMBAT_AND_PVP.md) |
| [`04-control-pk.cjs`](04-control-pk.cjs) | 冰封時間、精英鎖控。**決鬥部分選錯了對手，沒有參考價值，以 06 為準** | — | [06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`34-ai-behaviour.cjs`](34-ai-behaviour.cjs) | 電腦玩家會不會逃、集火、召援、執裝、搶王 | — | [05](../05_COMBAT_AND_PVP.md)、[07](../07_BOSS_AND_WORLD.md) |

### 行會與攻城

| 腳本 | 用途 | 參數 | 引用 |
| --- | --- | --- | --- |
| [`12-siege.cjs`](12-siege.cjs) | 攻城勝率：打法 × 難度 × 三種裝備水平 | `<每格場數> [職業] [角色 0-2]` | [05](../05_COMBAT_AND_PVP.md) |
| [`42-siege-calibrate.cjs`](42-siege-calibrate.cjs) | 攻城校準試算。檔名有 `-fine` 的數據用「裝備落後」角色 | `<場數> <職業> <難度> <倍率>` | [05](../05_COMBAT_AND_PVP.md) |
| [`33-defend-weak.cjs`](33-defend-weak.cjs) | 守城勝率 | — | [05](../05_COMBAT_AND_PVP.md) |
| [`32-fort.cjs`](32-fort.cjs) | 一夜築城的實際影響 | `<場數> <攻｜守>` | [05](../05_COMBAT_AND_PVP.md) |
| [`46-siege-farm.cjs`](46-siege-farm.cjs) | 同一角色一日連打十場，獎勵會否無限累積 | `<場數> <職業> [難度]` | [05](../05_COMBAT_AND_PVP.md) |

### 神器、詞綴、裝備、經濟

| 腳本 | 用途 | 參數 | 引用 |
| --- | --- | --- | --- |
| [`02-relics.cjs`](02-relics.cjs) | 36 件神器逐件實測：清怪、首領、觸發率、覺醒 | — | [06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`03-relic-defects.cjs`](03-relic-defects.cjs) | 針對性測試：所寫條件下有沒有真的生效 | — | [06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`50-relic-charge.cjs`](50-relic-charge.cjs) | 「蓄雷靈鏈」與蓄力斬共用冷卻 | — | [03](../03_BUG_REPORT.md) |
| [`05-affixes.cjs`](05-affixes.cjs) | 24 種詞綴 × 三職業 | — | [06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`26-mutation.cjs`](26-mutation.cjs) | 逐件拿走神器效果，看現有測試能否發現 | — | [06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`27-schools.cjs`](27-schools.cjs) | 八大流派清怪及首領效率 | — | [06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`13-drops.cjs`](13-drops.cjs) | 各來源的品階及詞綴 | — | [06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`39-grade-source.cjs`](39-grade-source.cjs) | 一小時內神裝及至尊來自哪裏 | — | [06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`29-gold-flow.cjs`](29-gold-flow.cjs) | 金幣收入與支出 | `<a｜b｜c>` | [06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`07-duel-farm.cjs`](07-duel-farm.cjs) | 新角色十分鐘只做決鬥，得到多少裝備 | — | [05](../05_COMBAT_AND_PVP.md) |
| [`09-delve.cjs`](09-delve.cjs) | 赤月深入：神器速度、撤離風險 | — | [07](../07_BOSS_AND_WORLD.md) |
| [`17-delve-collect.cjs`](17-delve-collect.cjs) | 輪流換地圖，多久集齊神器 | — | [07](../07_BOSS_AND_WORLD.md) |
| [`47-delve-rules.cjs`](47-delve-rules.cjs) | 深入、護鏢、宣戰九條防刷規則 | — | [05](../05_COMBAT_AND_PVP.md)、[07](../07_BOSS_AND_WORLD.md) |

### 成長與耐玩

| 腳本 | 用途 | 參數 | 引用 |
| --- | --- | --- | --- |
| [`08-growth.cjs`](08-growth.cjs) | 由全新角色開始的成長曲線 | `<職業> <auto｜manual｜mixed> <小時> [種子]` | [04](../04_GAMEPLAY_REVIEW.md)、[06](../06_EQUIPMENT_AND_ECONOMY.md) |
| [`15-afk-stall.cjs`](15-afk-stall.cjs) | 掛機死循環，逐版本找出由哪一版開始 | — | [03](../03_BUG_REPORT.md) |
| [`36-offline-time.cjs`](36-offline-time.cjs) | 八小時離線結算要多少秒。**只印出，不寫檔** | `<V18.0｜V24> <職業>` | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`43-novelty.cjs`](43-novelty.cjs) | 每小時有多少新事物、有沒有危險 | `<職業> <模式> <小時> [種子]` | [04](../04_GAMEPLAY_REVIEW.md) |
| [`44-thirty-days.cjs`](44-thirty-days.cjs) | 三十日：每日親手四十分鐘加一晚離線 | `<職業> <日數> [種子]` | [04](../04_GAMEPLAY_REVIEW.md) |

### 首領、地圖、世界

| 腳本 | 用途 | 參數 | 引用 |
| --- | --- | --- | --- |
| [`10-bosses.cjs`](10-bosses.cjs) | 24 隻新首領的招式指紋及實戰 | — | [07](../07_BOSS_AND_WORLD.md) |
| [`16-boss-behaviour.cjs`](16-boss-behaviour.cjs) | 首領會不會移動、追擊；電腦行會會不會先開打 | — | [07](../07_BOSS_AND_WORLD.md) |
| [`11-world.cjs`](11-world.cjs) | 八事件、四天氣及四項世界狀態，有沒有改變玩法 | — | [07](../07_BOSS_AND_WORLD.md) |
| [`28-map-tour.cjs`](28-map-tour.cjs) | 36 張野外、36 個副本逐張巡查 | — | [07](../07_BOSS_AND_WORLD.md) |

### 存檔與舊問題

| 腳本 | 用途 | 參數 | 引用 |
| --- | --- | --- | --- |
| [`14-saves.cjs`](14-saves.cjs) | V18.0、正式 V18.1、V24 來回升降級；未來裝備 | — | [02](../02_VERSION_AUDIT.md)、[03](../03_BUG_REPORT.md) |
| [`31-class-switch.cjs`](31-class-switch.cjs) | 來回轉職十次，裝備逐件核對 | — | [02](../02_VERSION_AUDIT.md) |
| [`19-old-bugs.cjs`](19-old-bugs.cjs) | 舊 BUG_REPORT 可用引擎重驗的項目 | — | [03](../03_BUG_REPORT.md) |
| [`37-gap-checks.cjs`](37-gap-checks.cjs) | 補測零碎項目 | `<A｜B｜C｜D 職業｜E>` | [02](../02_VERSION_AUDIT.md)、[05](../05_COMBAT_AND_PVP.md) |
| [`30-shadow.mjs`](30-shadow.mjs) | 殘影配對：同時上傳、舉報、過濾 | — | [03](../03_BUG_REPORT.md) |

### 多人

| 腳本 | 用途 | 參數 | 引用 |
| --- | --- | --- | --- |
| [`20-mp-functions.mjs`](20-mp-functions.mjs) | 44 項功能，真實 WebSocket 客戶端 | — | [09](../09_MULTIPLAYER_REVIEW.md) |
| [`21-mp-latency.mjs`](21-mp-latency.mjs) | 延遲下的格擋成功率 | — | [09](../09_MULTIPLAYER_REVIEW.md) |
| [`22-mp-bandwidth.mjs`](22-mp-bandwidth.mjs) | 流量由甚麼組成，幾種改法的試算 | — | [09](../09_MULTIPLAYER_REVIEW.md) |
| [`23-mp-crash.mjs`](23-mp-crash.mjs) | 強制終止、隨機斷線後核對帳本 | — | [09](../09_MULTIPLAYER_REVIEW.md) |
| [`24-mp-capacity.mjs`](24-mp-capacity.mjs) | 伺服器與機械人分開程序的容量測試 | — | [09](../09_MULTIPLAYER_REVIEW.md) |
| [`25-mp-siege.mjs`](25-mp-siege.mjs) | 四十人攻城、拖延、重複領獎、一萬次登入登出 | — | [09](../09_MULTIPLAYER_REVIEW.md) |
| [`35-cost-model.mjs`](35-cost-model.mjs) | 每月成本估算 | — | [09](../09_MULTIPLAYER_REVIEW.md) |
| [`38-tick-guard.mjs`](38-tick-guard.mjs) | 一步出錯會不會全服停機 | — | [03](../03_BUG_REPORT.md)、[09](../09_MULTIPLAYER_REVIEW.md) |
| [`48-mp-backups.mjs`](48-mp-backups.mjs) | 有沒有定時備份，備份能否開啟 | — | [03](../03_BUG_REPORT.md)、[09](../09_MULTIPLAYER_REVIEW.md) |

### 瀏覽器（`browser/`）

| 腳本 | 用途 | 參數 | 引用 |
| --- | --- | --- | --- |
| [`b1-afk-stall.cjs`](browser/b1-afk-stall.cjs) | 死循環在畫面上是甚麼樣 | — | [03](../03_BUG_REPORT.md) |
| [`b2-monkey.cjs`](browser/b2-monkey.cjs) | 隨機操作 | `<種子> <秒>` | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b3-first-load.cjs`](browser/b3-first-load.cjs) | 首次下載量 | `[版本目錄] [Mbps]` | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b4-slow-net.cjs`](browser/b4-slow-net.cjs) | 慢網絡入場時間線（只限 Chromium） | `<版本目錄> <Mbps>` | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b5-controls.cjs`](browser/b5-controls.cjs) | 六個視窗的按鈕大小、重疊、選單層數 | `[版本目錄]` | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b6-touch.cjs`](browser/b6-touch.cjs) | 雙手操作及蓄力手勢 | `<se｜i15｜max｜i15_land> <減速倍數> [職業] [滑動次數]` | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b7-old-bugs.cjs`](browser/b7-old-bugs.cjs) | 亮屏、圖片記憶體、離線計算出錯 | `<wake｜worker｜memory> [版本目錄]` | [03](../03_BUG_REPORT.md)、[08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b8-shots.cjs`](browser/b8-shots.cjs) | 截圖 | `<組別> [版本目錄]` | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b9-battle-shots.cjs`](browser/b9-battle-shots.cjs) | 首領、PK、攻城、圖鑑截圖 | `<bosses｜swing｜pk｜siege｜books｜crown>` | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b10-two-players.mjs`](browser/b10-two-players.mjs) | 兩個獨立瀏覽器加十二個機械人登入本機多人版，並截圖。截圖資料夾要先建立 | — | [09](../09_MULTIPLAYER_REVIEW.md) |
| [`b11-pause-resume.cjs`](browser/b11-pause-resume.cjs) | 命中停頓、切走返回、切換地圖及職業 | — | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b12-overlap.cjs`](browser/b12-overlap.cjs) | 介面互相遮擋 | — | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b13-interpolate.cjs`](browser/b13-interpolate.cjs) | 畫面插值、死亡消失方式 | — | [05](../05_COMBAT_AND_PVP.md) |
| [`b14-atlas.cjs`](browser/b14-atlas.cjs) | 世界地圖、深入、築城、洗練選單截圖 | — | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b15-hud-map.cjs`](browser/b15-hud-map.cjs) | 搖桿離邊距離、按鈕座標 | — | [08](../08_MOBILE_AND_PERFORMANCE.md) |
| [`b16-upgrade-copy.cjs`](browser/b16-upgrade-copy.cjs) | 升級前自動備份五項規則 | — | [11](../11_ROAD_TO_V30.md) |
| [`b17-first-look.cjs`](browser/b17-first-look.cjs) | 慢網絡：選角畫面關閉後多久見到主角 | `<Mbps> <職業>` | [08](../08_MOBILE_AND_PERFORMANCE.md)、[11](../11_ROAD_TO_V30.md) |

共用工具：[`lib.cjs`](lib.cjs) 在記憶體載入遊戲引擎，[`bot.cjs`](bot.cjs) 是會格擋、閃避、放技能的程式玩家，[`out.mjs`](out.mjs) 統一輸出位置，[`browser/web.cjs`](browser/web.cjs) 開本機靜態伺服器。

## 參考修補檔

- [01-24.1-1.patch](trial-patches/01-24.1-1.patch)
- [02-24.1-6.patch](trial-patches/02-24.1-6.patch)
- [03-24.1-7.patch](trial-patches/03-24.1-7.patch)
- [04-24.1-2.patch](trial-patches/04-24.1-2.patch)
- [05-24.1-3.patch](trial-patches/05-24.1-3.patch)
- [06-24.1-4.patch](trial-patches/06-24.1-4.patch)
- [07-24.1-9.patch](trial-patches/07-24.1-9.patch)
- [08-24.1-16.patch](trial-patches/08-24.1-16.patch)
- [09-24.1-8.patch](trial-patches/09-24.1-8.patch)
- [10-24.1-10.patch](trial-patches/10-24.1-10.patch)
- [11-24.1-15.patch](trial-patches/11-24.1-15.patch)
- [12-24.1-11.patch](trial-patches/12-24.1-11.patch)
- [13-24.1-12.patch](trial-patches/13-24.1-12.patch)

依次序套用。只在隔離複本試過，沒有套用到遊戲，亦未經擁有者試玩。使用方法見 [12 第 4 節](../12_CODEX_HANDOFF.md#4-v241-逐步做法)。

## 重新產生文件

```bash
cd docs/review-v24-final/evidence/audit
node score.mjs                 # 重算完成度
node make-02.mjs               # 02 至 12 各有一個產生器，make-11 要有正式 V18.1 複本才可以核對行號
node check-links.mjs           # 檢查所有連結、錨點、截圖
```

## 限制

- 程式玩家不會學習，不會厭倦，也不會失手。勝率與真人必定有出入。
- 三十日、十小時等結果全部是加速模擬，不是真實遊玩。
- 容量測試的伺服器與機械人在同一部電腦，沒有真實網絡延遲。
- 每月成本是估算，沒有真實營運數據。
