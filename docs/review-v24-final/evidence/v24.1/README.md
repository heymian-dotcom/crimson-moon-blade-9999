# V24.1　處決錄影同發佈驗收

以下係 Chromium 由遊戲畫布逐格擷取嘅無聲片段。用測試角色同指定位置嘅破防敵人，示範由按下怒技到完成處決嘅效果。每段 4.2 秒，30 fps，唔代表實機流暢度。

| 職業 | 0 至 1.4 秒 | 1.4 至 2.8 秒 | 2.8 至 4.2 秒 |
| --- | --- | --- | --- |
| [戰士](finish-0.mp4) | 野外精英，天刃斬決 | 爭王 | 野外，縮短特寫 |
| [法師](finish-1.mp4) | 野外精英，冰封碎裂 | 爭王 | 野外，縮短特寫 |
| [道士](finish-2.mp4) | 野外精英，符陣絞殺 | 爭王 | 野外，縮短特寫 |

每段重新設為首次演出。開啟特寫係 0.60 秒，關閉係 0.18 秒，兩者都保留 0.25 秒慢鏡。三職業九次擷取都由 50% 氣血升到 62%，怒氣回復 37 點，當中 30 點來自處決，7 點來自命中。

[瀏覽器回歸測試](../../../../tests/accept/browser-24.1.cjs) 另驗證三職業 × 野外及爭王 × 兩種設定，總共十二個組合，包括無敵時間、職業、回血、怒氣及特效事件。[戰鬥規則測試](../../../../tests/accept/v24.1.cjs) 另檢查決鬥及開紅唔觸發處決。

## 重跑 V24.1 發佈前後檢查

由倉庫根目錄執行，保留完整 Git 歷史。核對 SHA-256 只需要 Node.js。瀏覽器測試另需 Playwright、Chromium 及 WebKit。以下檢查只用虛構角色同獨立瀏覽器，唔會讀寫玩家嘅雲端存檔。

```sh
export MOON_ROOT=$PWD MOON_OUT=/tmp/moon-v241 MOON_SHOTS=/tmp/moon-v241/shots
D=docs/review-v24-final/evidence/v24.1
node "$D/verify-site.mjs"
node "$D/entry-size.cjs"
WEBKIT=1 node "$D/entry-size.cjs"
node "$D/play-site.cjs"
WEBKIT=1 node "$D/play-site.cjs"
for job in 0 1 2; do node "$D/offline-worker.cjs" 28800 local "$job"; done
```

- `verify-site.mjs` 逐檔比對[發佈清單](../../../../releases/v24.1.json)。指定站點時額外檢查首頁。先核對七個請求，版本有差異就以失敗結束。Netlify 只容許去掉平台插入嘅一條 HTML 註解，保留原本雜湊值。
- `entry-size.cjs` 用瀏覽器資源時間紀錄分開選角可操作之前同埋預載完成後嘅檔案。文字用 gzip 計，其他檔案用原本大小。呢個係統一比較方法，實際網絡傳輸量視乎網站壓縮、協定同快取。
- `play-site.cjs` 實際點選戰士、進入江湖、檢查開紅限制、拉出普攻掣蓄力、拖回取消、掛機、存檔同重載。另核對兩個舊版本嘅升級備份、六王戰績嘅未突破提示、「繼續推圖」同多人入口。拖動用 Chromium 觸控注入同 WebKit 滑鼠，測試略過音訊及影片。
- `offline-worker.cjs` 由遊戲同源嘅靜態頁開啟 `idle.js`，交畀佢一個裝備達標但未突破第一章嘅測試角色。核對每 200 秒嘅結算、擊殺、進度同章節。輸入依次係模擬秒數、站點及職業編號。

正式站已完成部署後，先核對檔案，通過先做以下瀏覽器檢查。若要核對原本無版本參數嘅網址，另加 `--plain`。

```sh
for site in pages netlify; do
  node "$D/verify-site.mjs" "$site" || continue
  node "$D/play-site.cjs" "$site"
  WEBKIT=1 node "$D/play-site.cjs" "$site"
  node "$D/offline-worker.cjs" 300 "$site" 0
done
```
