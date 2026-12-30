# V24.1.1　覆核資料

[改動及數據解讀](../../V24.1.1_REPORT.md)　·　[遊戲檔案清單](../../../../releases/v24.1.1.json)

遊戲使用 `79caf3c`。後續 `a7b29ff` 增加測試選項、核對工具同文件，兩者嘅遊戲清單 82 個檔案逐一相同。全套回歸測試用獨立複本，保留 Git 歷史。指令由倉庫根目錄執行。需要 Node.js 22.16 或以上、Playwright Chromium 同 WebKit。錄影另需 ffmpeg，搬檔測試另需 tar。驗收用嘅虛構角色只喺本機運行。

## 重跑

```bash
npm ci
npm install --no-save playwright@1.66.1
export MOON_ROOT="$PWD" MOON_OUT="$(mktemp -d)" NODE_PATH="$PWD/node_modules"
export MOON_SHOTS="$MOON_OUT/shots"
mkdir -p "$MOON_SHOTS"
E=docs/review-v24-final/evidence
P="$E/v24.1.1"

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
node "$E/v24.1/verify-site.mjs" local --release=24.1.1

node tools/bench/xp-790.cjs
node tools/bench/encirclement.cjs
node tools/bench/battalions.cjs
node tools/bench/encirclement.cjs --single-guard
node tools/bench/battalions.cjs --single-guard
node "$P/file-transfer.cjs"
WEBKIT=1 node "$P/file-transfer.cjs"
node "$P/finish-capture.cjs"
```

Linux 測試機嘅 WebKit 使用軟件繪圖。為避免 Mesa 使用測試機唔支援嘅指令，WebKit 指令另設 `GALLIUM_OVERRIDE_CPU_CAPS=sse2` 同 `LP_NATIVE_VECTOR_WIDTH=128`。測試機已裝好執行庫，另設 `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`。冇省略測試或放寬門檻。全套驗收唔好用 `--quick`。

- [測試指令結果](checks.json) · [修正前嘅失敗個案](red-cases.json) · [六次隨機操作](random-input.json) · [舊版升降級](14-saves.json)
- [經驗對照](xp.jsonl)入面 `first` 係第一次到達 791 級嘅模擬秒數。零代表六分鐘內未升級。`offline` 用離線程式相同戰鬥模組。真正 Worker 測試喺 [browser-24.1.1.cjs](../../../../tests/accept/browser-24.1.1.cjs)。
- [野外](hunt.jsonl)同[國戰](war.jsonl)每行一場，職業 0、1、2 係戰士、法師、道士。地圖由 0 起計。國戰 `swings` 係實際出過手嘅電腦人物數目，`attackers` 係向玩家出手嘅先鋒數目。
- [野外單次防禦](single-hunt.jsonl)同[國戰單次防禦](single-war.jsonl)用一樣嘅初始裝備。每次預告到最後 0.17 秒只試一次格擋或者身法。
- [搬檔測試](file-transfer.json)以 V18.0 同本版各開一頁，在瀏覽器匯出 JSON、匯入、比較、確認、重新載入。重跑離線版可將下載嘅 `赤月斬魂-離線單機.html` 路徑當第一個參數。唔好傳真實存檔畀測試腳本。
- [處決九格](finish.jpg)由上至下係戰士、法師、道士，由左至右係野外、爭王、縮短特寫。[事件數據](finish.json)及[重錄工具](finish-capture.cjs)。每職業一段 4.2 秒靜音錄影，三個場景各 1.4 秒。角色先設半血，對手預先破防，適合睇動作同時序。
- [離線檔案紀錄](offline.json)列出交付物雜湊、測試視窗、匯出經驗同示範片原始幀號。錄影用實際遊戲程式配合模擬操作，影片有剪接、局部慢放及定格。幀號按剪輯前每秒 30 格計。另交嘅離線 HTML 只供試玩，正式部署使用倉庫遊戲程式。

### 單一 HTML 離線版

用交付嘅可存檔離線 HTML，唔好用 790 級快速試玩檔。以下指令嘅 `FILE` 指向解壓後嘅檔案。測試喺全新嘅瀏覽器空間建立三個臨時角色。做完會關閉瀏覽器。

```bash
FILE="$HOME/Downloads/赤月斬魂-離線單機.html"
node "$P/idle-file.cjs" "$FILE" 28800
WEBKIT=1 node "$P/idle-file.cjs" "$FILE" 480
WEBKIT=1 node "$P/idle-file.cjs" "$FILE" 28800
```

[三職掛機結算紀錄](idle-file.jsonl)。`workerXp` 係背景模擬停低嗰刻嘅經驗，`pending` 係仲未收取嘅掉落。`expected` 逐份計算升級同餘數，對照實際遊戲返回主畫面後嘅進度。再經兩次匯出及匯入，測試經驗有冇重複派發。另設一個獨立角色，差一點升級，留一份 61 點嘅掉落檢查跨級。`singleClaim` 要係 `true`。背景模擬沿用遊戲本身嘅隨機數，重跑擊殺數可以唔同。

## 幀率

[第 5.3 節](../../12_CODEX_HANDOFF.md#53-效能)要求分開量度。開兩個本機靜態伺服器，3120 用 V24，3121 用本版。停低其他測試再量度。基準 `cdfcb82` 同 `2dcc379` 只差文件。

```bash
node tools/frame-rate.cjs 3120 3121 5
node tools/bench/crowd.cjs
WEBKIT=1 node tools/bench/crowd.cjs
```

[幀率逐輪原始數字](performance.json)。八將同國戰嘅優化前比較用獨立目錄解開 `git archive 5719984`。用本版 `tools/bench/crowd.cjs` 測量，另將 `MOON_ROOT` 指向該目錄嘅絕對路徑。量度本版時改返做本版目錄。執行前停低其他測試。

額外嘅 WebKit 測量沿用原有 97% 門檻。獨立複製 `tools/frame-rate.cjs`，只將開頭 `{chromium}` 改成 `{webkit:chromium}`，使用相同嘅兩個本機伺服器。首五輪野外低過門檻，保留回傳碼 1。兩次跟進分別只跑 `field`，第一組種子 186 至 195，每輪十秒。第二組用返 181 至 185，每輪六秒。[V24-56](../../03_BUG_REPORT.md#v24-56)記低實際限制。

## 正式站只讀核對

[兩站回應摘要同逐檔雜湊](public-sites.json)。以下只讀公開靜態檔案，唔會建立角色、讀取雲端存檔或者部署。Netlify 首頁只移除平台加嘅指定註解，原本回應雜湊亦有保留。版本參數只供核對，唔會令舊站升級。

```bash
T=docs/review-v24-final/evidence/v24.1/verify-site.mjs
node "$T" pages
node "$T" pages --plain --fast
node "$T" netlify --release=18
node "$T" netlify --release=18 --plain --fast
node "$T" netlify --release=24.1 --fast
node "$T" netlify --release=24.1 --plain --fast
```

V24.1.1 真正部署後，用 `--release=24.1.1` 再逐站核對。版本唔符會報錯，唔應該當部署成功。
