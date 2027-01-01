# 赤月斬魂 · 上線紀錄

## V24.2.2　2026-12-30　赤沙空城

- 兩條正式分支上次同步至 [9401145](https://github.com/heymian-dotcom/crimson-moon-blade-9999/commit/9401145c410b51182c8af5de3302d655d09b2f45)。GitHub Pages 首頁同清單共 694 項通過。當時 Netlify 原站仍係 V18。
- [永久傷亡、守軍名冊同重播說明](review-v24-final/WORLD-24.2.2.md)。之後嘅手機流暢修訂位於工作分支 156df4d 至 eb0435c，今版已經納入。

## V24.2.1　2026-12-30　六境戰線，GitHub Pages 已上線

- 擁有者已指示上線。19:22 UTC 將 `main` 同 `gh-pages` 由 `80ba674` 一次過快轉至 [`f642fd2`](https://github.com/heymian-dotcom/crimson-moon-blade-9999/commit/f642fd2f94cac400a75308fd3f0409416d4ccb0e)。[工作分支測試](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52821815508)、[Pages 部署](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52822621026)同 [main 測試](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52822624887)全部成功。
- 19:29 UTC 核對 [GitHub Pages](https://heymian-dotcom.github.io/crimson-moon-blade-9999/) 同 [V24.2.1 連結](https://heymian-dotcom.github.io/crimson-moon-blade-9999/?v=24.2.1)，兩者各自通過 694／694，包括首頁同 [693 個發佈檔案](../releases/v24.2.1.json)。[兩站及瀏覽器核對紀錄](review-v24-final/evidence/v24.2.1/public-sites.json)
- [Netlify 原站](https://crimson-moon-blade-9999.netlify.app/) 仍然係 V18，符合舊版 53／53。核對新版入口只得樣式吻合，另外六項仍舊。未能登入原專案查閱部署紀錄，原因未確認。保留原址、雲端存檔函數同設定，等兩站都核對成功先加版本標籤。兩站各自儲存本機角色，轉站前請先喺原網址同原瀏覽器匯出 JSON。
- 上線前修復步行完成異境狩獵後，重載、查懸賞同離場遇到缺少爭王資料嘅錯誤，亦修復本機測試伺服器過早顯示未完成備份嘅問題。多人服務未開放。單元測試 300／300。Chromium 驗收 49／49、194／194、2／2。WebKit 驗收 49／49、193 通過、1 項 Chromium 專用多點觸控測試略過、2／2。
- 兩款瀏覽器都喺 Pages 用隔離測試檔開新角色、重載同升級 V18.0、V18.1 存檔。以同一個合成 790 級戰士、相同按鍵同固定時間步進，經歷一至七星、國戰、奪旗、斬帝、登基、拾取首冠獎勵，再步行返赤沙市集。每次 690 幀，冇開選單，冇遊戲例外。Chromium 記錄 20,641 斬，WebKit 記錄 20,649 斬。兩次都取得龍璽。無讀寫真實玩家存檔。今次網頁驗收用自動化瀏覽器，未用 iPhone 真機。[開發期間逐項驗收及效能數據](review-v24-final/V24.2.1_REPORT.md)

## V24.1.2　2026-12-30　百人圍城，工作分支試玩，未上線

- `381e69c` 加入單機「百人圍城」。[遊戲清單](../releases/v24.1.2.json) 本機 113／113 相符，包含戰場程式、樣式同 33 個所需圖檔。只更新 `claude/sleepy-carson-gudgzv`，冇推正式分支、加標籤或開預覽站。
- 06:34 UTC 再核對兩個公開網址。首頁、`index.html`、`app.webmanifest`、`play.js`、`field.js`、`idle.js`、`style.css` 都冇加版本參數。[GitHub Pages](https://heymian-dotcom.github.io/crimson-moon-blade-9999/) 7／7 符合 V24.1，[Netlify](https://crimson-moon-blade-9999.netlify.app/) 7／7 符合 V18.0。兩站都未有今次嘅入口，未用中國內地網絡實測。
- [試玩同驗收](review-v24-final/V24.1.2_REPORT.md) · [兩站核對結果](review-v24-final/evidence/v24.1.2/public-sites.json) · [進度表](review-v24-final/12_CODEX_HANDOFF.md#7-進度表)。原本 Netlify 專案仲等緊授權，保留原址同雲端存檔函數。已有角色請繼續沿用原本網址及瀏覽器，先匯出 JSON 備份。

## V24.1.1　2026-12-30　工作分支試玩，未上線

- [790 級、八將同國戰試玩報告](review-v24-final/V24.1.1_REPORT.md)　·　[遊戲清單](../releases/v24.1.1.json)　·　[兩站核對結果](review-v24-final/evidence/v24.1.1/public-sites.json)。試玩程式定稿 `79caf3c`，只推 `claude/sleepy-carson-gudgzv`。冇郁正式分支、玩家存檔或版本標籤。
- `main` 同 `gh-pages` 仍然係 V24.1 嘅 `80ba674`。03:34 UTC [GitHub Pages](https://heymian-dotcom.github.io/crimson-moon-blade-9999/?v=24.1) 核對 V24.1 共 83／83 相符，無版本參數 7／7 相符。
- [Netlify](https://crimson-moon-blade-9999.netlify.app/) 仲係 V18.0。03:34 UTC 有同冇版本參數都係 7／7 符合 V18.0，跟 V24.1 比較只有 `style.css` 相符。03:51 UTC 再逐檔查舊版清單，53／53 符合 V18.0。未取得[原站部署紀錄](https://app.netlify.com/projects/crimson-moon-blade-9999/deploys)嘅存取權，未能確認點解未更新。未由中國內地網絡實測。
- 原站授權後先查正式部署，沿用原本雲端存檔函數同網址。確認發佈範圍後按[交接第 10 節](review-v24-final/12_CODEX_HANDOFF.md#10-擁有者說發佈之後)核對兩站。已有角色請保留原本網址同瀏覽器，先另存 JSON 備份。

## V24.1　2026-12-29　GitHub Pages 已上線，Netlify 仍係 V18.0

- 03:13 UTC 將 `main` 同 `gh-pages` 由 `1f9cb84` 快轉至 [3e4b0d7](https://github.com/heymian-dotcom/crimson-moon-blade-9999/commit/3e4b0d7412123d61c765923664a133779b74754b)，03:14:36 UTC [首次部署](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52439302389)完成。[同一次 main 驗收](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52439307154)嘅 Chromium 工序達到 15 分鐘限時而終止。之後只改雙人連線測試關閉瀏覽器同伺服器嘅次序。03:26 UTC 兩條分支一齊快轉至 [80ba674](https://github.com/heymian-dotcom/crimson-moon-blade-9999/commit/80ba674341f28bcb17fd17e7e3d303765adf30df)，遊戲程式冇再改。
- 由覆核文件後起計共 33 個提交到正式版，當中 M01 至 M19 逐步提交。冇強制推送。最後一次嘅[工作分支測試](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52440363029)、[main 測試](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52440938231)同 [Pages 部署](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52440936575)全部成功。呢份上線紀錄只推工作分支。
- **[GitHub Pages V24.1](https://heymian-dotcom.github.io/crimson-moon-blade-9999/?v=24.1)**　03:27:00 UTC 完成更新。首頁加 82 個檔案共 83／83 符合 SHA-256，另測無參數入口共 7／7。Chromium 觸控同 WebKit 滑鼠試過拉出蓄力、拖回取消、六王戰績同繼續推圖。兩個引擎嘅選角、開紅門檻、掛機重載、V18.0 及正式 V18.1 舊檔原文備份都通過，公開多人入口冇開放。正式 `idle.js` 用模擬角色結算五分鐘，擊殺 263。再用公開站程式分別模擬戰士、法師、道士離線八小時，獨立重跑嘅總擊殺 30,584／30,493／30,929。每個職業 144 段都增加咗擊殺數，冇跳過要手動突破嘅章節。[核對數據](review-v24-final/evidence/v24.1/production.json) · [掛機](review-v24-final/evidence/v24.1/pages-game.jpg) · [六王決戰](review-v24-final/evidence/v24.1/pages-gate.jpg) · [開紅](review-v24-final/evidence/v24.1/pages-red.jpg)
- **[Netlify](https://crimson-moon-blade-9999.netlify.app/)**　03:30 UTC 再查，加同唔加版本參數各查一次，首頁、`index.html`、`app.webmanifest`、`play.js`、`field.js`、`idle.js`、`style.css` 全部符合 V18.0。只有 `style.css` 亦符合 V24.1。Netlify CLI 27.33.0 喺 `80ba674` 嘅乾淨複本執行 `netlify build --offline --context production` 成功，兩個函數都打包成功。本機未登入，未能確認現有專案點解未更新。冇用舊站當新版做試玩，亦未建立 `v24.1` 標籤。
- 下一步喺[原本 Netlify 專案](https://app.netlify.com/projects/crimson-moon-blade-9999/deploys)查 `main` 嘅 `80ba674` 有冇觸發部署、發佈係咪暫停。保留雲端存檔函數。同步後按[兩站核對做法](review-v24-final/evidence/v24.1/README.md)重跑，兩站確認後先標記版本。已有角色嘅玩家請沿用原網址同瀏覽器，兩站嘅本機進度唔共用。

### 發佈前驗收

- 擁有者已指示修復後直接上線。[驗收報告](review-v24-final/V24.1_REPORT.md) · [19 步同 23 項任務](review-v24-final/12_CODEX_HANDOFF.md#7-進度表) · [自動驗收原始結果](review-v24-final/evidence/v24.1/verify-24.1.json) · [82 檔清單](../releases/v24.1.json)
- 發佈前，兩條正式分支同為 `1f9cb84`。GitHub Pages 首頁及六個檔案符合 V18.1，Netlify 同一組只符合 V18.0，主程式及離線程式均未跟隨上次更新。Netlify 平台註解除外。原本嘅雲端存檔函數、站點設定及 `.nojekyll` 保留。
- 單元 244／244，Chromium 及 WebKit 各 49／49、124／124、兩項掛機檢查通過。V24.1 完整自動驗收 33／33，另核對處決錄影同戰鬥時鐘。未測實體 iPhone、真雲端存檔或真人多人連線。
- 遊戲檔案定稿 [a7fec2a](https://github.com/heymian-dotcom/crimson-moon-blade-9999/commit/a7fec2a)。[兩站核對做法](review-v24-final/evidence/v24.1/README.md)。公開網址實測只寫喺[工作分支上線紀錄](https://github.com/heymian-dotcom/crimson-moon-blade-9999/blob/claude/sleepy-carson-gudgzv/docs/RELEASE_LOG.md)，避免單為改文件再次觸發正式部署。

<a id="v181-candidate"></a>

## V18.1　2026-12-28　Pages 已上線，Netlify 未同步

- 擁有者指定先上獨立 V18.1 試玩。採用工作分支歷史的 [229279b](https://github.com/heymian-dotcom/crimson-moon-blade-9999/tree/229279b)，[驗收紀錄](https://github.com/heymian-dotcom/crimson-moon-blade-9999/blob/1f9cb840f4d10fb36f8a1270bf5bfa3ab3a3c1e1/docs/RELEASE_LOG.md)及[59 檔清單](../releases/v18.1.json)。原型 `7a6f6d4` 及 V18.2 至 V24 未部署。核對正式版請另開 `git worktree add --detach ../verify-v181 1f9cb84`。
- [程式 Actions](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52270710335) 及[發佈前 Actions](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52271053962) 成功。10:01 UTC 將 `main` 及 `gh-pages` 一次快進至 [1f9cb84](https://github.com/heymian-dotcom/crimson-moon-blade-9999/commit/1f9cb840f4d10fb36f8a1270bf5bfa3ab3a3c1e1)。[main 測試](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52271566273) 及 [Pages 部署](https://github.com/heymian-dotcom/crimson-moon-blade-9999/actions/runs/52271564530) 成功。未再推送正式分支。
- 發佈前全新複本通過 117 項單元及 92 項驗收，包括十版存檔及回退。相同程式先前通過 WebKit 58 項、8,844 步隨機操作及獨立覆核後回歸。野外模擬幀率降幅 9.7%，接近限額。未做 iPhone 真機或真人測試。
- Pages 首頁及清單 59 檔通過。Chromium 模擬手機選職前下載 1,898,156 bytes，二段蓄力轉向、300 毫秒格擋、本機存檔及重新載入成功。另在 V18.0 匯出三職業測試檔，經 Pages V18.1 匯入，本機原文一致。再由 Pages 匯出到隔離的 V18.0，金幣、等級、裝備、背包、成長及三職資料保留。沒有改動雲端函數。
- 10:28 UTC Netlify 仍顯示 V18.0。未能確認原因，未加 v18.1 標籤。下一步查 Netlify 現有部署狀態，等版本同步後核對兩站及實測，再加標籤和新增歷史存檔測試。切勿部署工作分支原型。

## V24　開發分支，未上線

詳見 [Claude 覆核包](REVIEW_V24.md) 及[各版變更清單](review-v24/changes.json)。遊戲版 `2dcc379`，WebKit 前景測試調度 `47f2797`。`eb55333` 修正跨幀負半徑與反擊消耗，`142bd30` 處理收招時選擇地圖，`2dcc379` 等已命中的傷害結算，逾時、死亡或開紅即取消。所有提交均在工作分支，沒有發佈標籤。

遊戲提交 `2dcc379` 通過 GitHub Actions，單元 216 / 216、Chromium 49 / 49 及 92 / 92。WebKit 分組重跑 49 / 49 及 92 / 92。三個種子共 5370 步。十份歷史存檔及十四份開發版三職樣本均完成相容測試。沒有真機或公開服結果。

管理命令、功能旗標、排程、公告、郵件、備份、監控和元老傳承。完成 SQLite 複本還原及 50 份外觀測試，100 連線 40 秒、25 次重連。只開放本機，尚未驗收全部路線圖條件。

## V23　開發分支，未上線

10 萬次單庫守恆模擬，69879 次成交、30121 次回滾，差額零。三場四十角色攻城演練。未滿 14 天，市場與面交預設關閉，未做真機幀率。

## V22　開發分支，未上線

新手保護、雙方開紅、隊友防誤傷、死亡庇護、世界王及可追溯裝備。伺服器計算傷害和戰利品，角色無法自行上報戰力。未開放外部測試。

## V21　開發分支，未上線

npm run world 只綁定 127.0.0.1。SQLite 儲存訪客、離線進度及封鎖。原型用原有造型及地磚，雙指戰鬥、重連、延遲格擋與同圖傳音。40 個實際連線的同步、刪除及重連測試通過。未租用伺服器。

## V20.2　開發分支，未上線

新增城防與鏢局，兩款設施破門後都有路到王座。24 王沿用八組招式及額外機制，未做到全部專屬戰。

## V20.1　開發分支，未上線

深入失敗只清未撤離物品，仇人簿記錄勝負和懸賞。修正單次拾取同時換下寶庫及身上裝備時，保護原有戰技。

## V20.0　開發分支，未上線

每圖獨立推算妖氣、繁榮、通緝及佔領，半小時輪換，戰鬥疊加天氣與八套預警。24 小時追算及八王測試通過，事件觸發規則仍簡化。

## V19.3　開發分支，未上線

補足 36 件的裝備、覺醒及戰鬥掛鉤。新增冰封、雙獸追擊、毒霧與拉怪。各有持有、啟用、戰鬥、存讀測試，未逐項驗證設計數值。

## V19.2　開發分支，未上線

加入六章後升階、自願化名分享、兩個來源白名單、範圍檢查與舉報。只測本機，未呼叫正式服務。採最近五十次手動出招的摘要，尚欠按完整戰局採樣。

## V19.1　開發分支，未上線

24 種詞綴及洗練，首十八件神器，手動斬王六次保底。最強配搭按套裝、詞綴及戰力比較。修正追回裝備編號、保留歷史回收記錄，損壞的舊套裝仍走救援。

## V19.0　開發分支，未上線

存檔沿用 v2，逐步加 schema、裝備編號與封存標記。控制指令轉入帶型別的模組，保留既有腳本供舊測試及離線 Worker。切圖釋放未用圖像，主圖帶版本號。

## V18.3　開發分支，未上線

調整掉落與外觀門檻，老角色保留外觀及經驗，開荒禮盒附神器券。自願亮屏、錯誤次數及遊玩統計只留本機。今日一刀用日期種子，每日三刀，外觀碎片未設兌換。

## V18.2　開發分支，未上線

加入一瓶藥、輪流預警、攻城手動開局與獎勵上限。100 場舊戰績作對照。首批 800 場同級亂按勝率偏低，微調普攻與戰力壓縮。共用選敵與定價，戰術仍分開。

## V18.1　開發原型 7a6f6d4，未上線

50ms 模擬、插值、擊退碰撞、蓄力與職業連鎖、破防處決、閃避反擊、小屏幕操作及延遲載圖。131 項單元、49 項舊驗收及流動操作測試通過。仍需實機及長時間手感覆核。

## V18.0　2026-12-28　已上線

- 測試程式為 `0f0bfde`，[清單](../releases/v18.json) 52 項 SHA-256 與發佈前複本一致。工作分支、PR #2、main 測試及 Pages 部署均成功，PR 已合併。
- 改動包括選單掛機結算、換裝及贖回保護、上鎖、回收確認及五分鐘撤銷、主畫面搬檔入口、損壞存檔救援、畫面錯誤恢復、光暈減負和雲端新槽位限額。
- 發佈前重跑單元測試 116／116，Chromium 驗收 49／49。隨機操作種子 1、2、3 共 4,953 步，無例外、無異常數值，存檔有效。未做 WebKit。
- 首發至 V17 共九版通過雙向讀檔。V17 可開 V18 存檔，但不認得上鎖。經 V17 轉職返回 V18 時清理錯職業的臨時回收紀錄，保留有效紀錄。
- 流暢度沿用交接時的軟件繪圖比較，攻城由 V17 的 10.2 到 23.3 fps，並非真機數字。此次核對野外、爭王、攻城、天帝試煉每格光暈模糊操作為零，未另測開紅幀率。下載量改善排在 V18.1。
- 沒有獨立覆核。擁有者已確認試玩無問題，並批准發佈。未由開發者做 iPhone 真機及真人測試。雲端已做記憶體模擬及兩站實測。
- 沒有放寬舊驗收。站點從倉庫根目錄發佈，故在 Netlify 加上明確的文件路徑 404 規則，避免單靠忽略清單。GitHub Pages 保留公開文件和 `.nojekyll`。
- 按交接第 8 節發佈本版。未收到方案及餘額時依路線圖暫當免費，後續新版須確認額度才可推上正式站。

2026-12-28 08:25 UTC 同步快進兩條正式分支至 `e830d08`。兩站首頁及清單 52 檔均通過（Netlify 略過平台 HTML 註解），Netlify 的 `/docs/HANDOFF.md` 回應 404。Chromium 在兩個全新環境開啟 V18，於 Netlify 試上鎖、回收、撤銷及建立一個測試角色雲端存檔，Pages 輸入讀檔碼核對金幣及裝備後上傳，Netlify 讀回成功。08:27 UTC 已核對遠端標籤 `v18.0` 指向同一版本。
另以 WebKit 模擬核對 Netlify 行囊及跨站讀檔。後續改為開發分支模式，不部署。
