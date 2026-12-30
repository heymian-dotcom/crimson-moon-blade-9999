# V24.1.2　單機百人圍城覆核

[試玩同結果](../../V24.1.2_REPORT.md) · [遊戲檔案 SHA-256](../../../../releases/v24.1.2.json) · [正式站狀態](public-sites.json)

遊戲定稿 `381e69c67cf6e0339943646b40e4b519aba1a92f`，改動前 `c18b7d22384385b93104f59cf204b4bf7d187226`。只推工作分支。乾淨複本保留完整 Git 歷史。之後嘅覆核工具同文件冇改遊戲程式。正式站只讀核對，本機測試唔連線到正式存檔服務。

## 重跑

喺包含呢份文件嘅工作分支根目錄執行。需要 Node 22.16 或以上、Playwright 同兩個瀏覽器引擎。處決錄影另需 FFmpeg。

```bash
npm ci
npm install --no-save playwright@1.66.1
npx playwright install chromium webkit
export MOON_ROOT="$PWD" MOON_OUT="$(mktemp -d)" NODE_PATH="$PWD/node_modules"
export MOON_SHOTS="$MOON_OUT/shots"
mkdir -p "$MOON_SHOTS"
E=docs/review-v24-final/evidence
P="$E/v24.1.2"

node --test tests/accept/v24.1.2.cjs
node "$P/sensitivity.cjs"
node --test tests/accept/browser-24.1.2.cjs
WEBKIT=1 node --test tests/accept/browser-24.1.2.cjs
node "$P/assault.cjs" > "$MOON_OUT/assault.jsonl"
node "$P/multitouch.cjs"
node "$P/interruption.cjs"
WEBKIT=1 node "$P/interruption.cjs"
node tools/pack-tide.cjs "$MOON_OUT/tide.html"
for script in layout trial; do
  node "$P/$script.cjs" "$MOON_OUT/tide.html"
  WEBKIT=1 node "$P/$script.cjs" "$MOON_OUT/tide.html"
done
node "$E/v24.1/verify-site.mjs" local --release=24.1.2
```

- [出兵同操作](assault.jsonl) 共 97 行。頭 96 行用四組操作，最後一行獨立模擬 20 分鐘。`fullSteps` 計算有 160 人嘅步數。`occupiedOf60` 以 6 欄 10 行每半秒取樣。軍隊會補位，擊倒數可以大過同場人數。試玩檔未按第一個指令前唔會受傷。
- [九項反向驗證](sensitivity.json) 喺暫存目錄逐項停用或改動一條戰鬥規則。每次都先確認原版通過，改完後必須喺指定測試觸發斷言。`e6bc5d0` 補驗三職頭六刀兩次橫掃，同剩低八名主將、零擊殺嘅反殺滿怒。原本淨係用全場敵人測試，有機會俾擊殺儲怒掩蓋反殺獎勵失效。今次只改測試，保留遊戲定稿。
- [雙指](multitouch.json) 用 Chromium 觸控事件。先同時按斬同推搖桿，再放搖桿，最後移出按鈕同取消觸控。[分頁](interruption.json) 使用兩個隔離嘅測試角色，驗 39／40 級門檻、手動戰鬥停掛機、離場恢復、第二頁接手同舊頁鎖定。
- [Chromium](layout-chromium.jsonl) 同 [WebKit](layout-webkit.jsonl) 每個畫面驗 9 個操作區同開局提示，另用四位數計分測重擊提示。檢查右邊技能、移動搖桿、暫停同轉職區。見 [即玩檔](trial.json)、[完整離線檔](offline.json) 同 [交付檔案核對碼](artifacts.json)。
- [跨版搬檔](file-transfer.json) 由 `v24.1.1/file-transfer.cjs` 重跑，只將輸出標籤改成 V24.1.2 同調整共用工具路徑。每個引擎分別用本機網頁同離線 HTML，同 V18.0 各交換四份 JSON。遊戲中嘅舊角色由腳本建立。
- [實戰片段](movie.json) 由第 0 格開始計。鏡頭次序係戰士、法師、道士、戰士後段。三個職業各自開局，兩段戰士使用相同種子同操作。完整版覆核包內有逐格紀錄、重播工具同即玩 HTML。

## 整體回歸

```bash
npm test
npm run accept
WEBKIT=1 npm run accept
npm run net
npm run conservation
node tools/bench/saves-v24.cjs
node docs/review-v17/evidence/save-compat.cjs
node "$E/14-saves.cjs"
for seed in 1 2 3; do
  node "$E/browser/b2-monkey.cjs" "$seed" 60
  WEBKIT=1 node "$E/browser/b2-monkey.cjs" "$seed" 60
done
node "$E/verify-24.1.mjs" --jobs=3
WEBKIT=1 node "$E/browser/b5-controls.cjs"
node "$E/v24.1.1/finish-capture.cjs"
```

呢部 Linux 雲端機嘅 WebKit 使用軟件繪圖。執行 WebKit 嗰幾條命令時加 `GALLIUM_OVERRIDE_CPU_CAPS=sse2 LP_NATIVE_VECTOR_WIDTH=128 PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`。呢個係本機 Mesa 相容設定，冇改遊戲數值或驗收標準。

[指令同結果](checks.json) · [全部自動驗收](verify-24.1.json) · [隨機操作](monkey.json) · [舊存檔](14-saves.json) · [處決數據](finish.json) · [三職畫面](finish-suite.jpg)

## 幀率

按[交接第 5.3 節](../../12_CODEX_HANDOFF.md#53-效能)用 `git archive cdfcb82` 匯出 V24。兩個只聽 `127.0.0.1` 嘅靜態伺服器分別提供 V24 同今版。測量期間停低其他測試。

```bash
node tools/frame-rate.cjs 3120 3121 5
node tools/bench/tide.cjs 10000 012
WEBKIT=1 node tools/bench/tide.cjs 10000 012
```

[逐輪結果](performance.json)。原有三場景以 Chromium 幀率保留 97% 為門檻。「百人圍城」係新場景，另報 393 × 659、三倍像素比、種子 33 嘅繪圖次數、間距、同時繪畫嘅敵人數同特效峰值。上面兩條 `tide.cjs` 各跑三輪，第二輪先跑 WebKit。固定 30 Hz 嘅戰鬥步長同每秒畫面數分開。Linux WebKit 唔代表 iPhone 實機。
