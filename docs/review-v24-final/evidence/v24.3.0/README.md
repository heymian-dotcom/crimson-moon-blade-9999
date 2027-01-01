# V24.3.0　覆核方法

本機單機版。所有測試都用獨立瀏覽器同測試角色。唔會讀玩家嘅瀏覽器資料。數據定義、分批結果同限制見 [驗收報告](../../WORLD-24.3.0.md)。需要完整 Git 歷史、Node.js ≥22.16、Playwright 1.66.1 同兩款瀏覽器，安裝方法見 [V24.1.2](../v24.1.2/README.md)。由倉庫根目錄執行，每輪用獨立輸出目錄。

```sh
export MOON_ROOT="$PWD"
export MOON_OUT="$(mktemp -d)"
export MOON_SHOTS="$MOON_OUT/shots"
export NODE_PATH="$PWD/node_modules"
mkdir -p "$MOON_SHOTS"
npm ci
npm install --no-save --package-lock=false playwright@1.66.1
npx playwright install chromium webkit
npm test
npm run accept
WEBKIT=1 npm run accept
npm run net
npm run conservation
node tools/bench/saves-v24.cjs
node docs/review-v17/evidence/save-compat.cjs
node docs/review-v24-final/evidence/14-saves.cjs
node docs/review-v24-final/evidence/verify-24.1.mjs --jobs=2
for id in 79a155f 9401145 eb0435c
do
  node tools/bench/upgrade-24.2.cjs "$id"
done
```

## 過門、雙指指令同爭王掣位

沿用上面嘅 `MOON_OUT`。第一組用搖桿行過南面入口，另一隻手外拉蓄力、追王同連撳兩個破印符。另一次喺行軍時落令、擂鼓同投石。Chromium 用兩個同步觸點，WebKit 呢組用指標事件。

```sh
for engine in chromium webkit
do
  if [ "$engine" = webkit ]; then export WEBKIT=1; else unset WEBKIT; fi
  node --test --test-name-pattern='second thumb|southern outland' tests/accept/browser-24.3.cjs
  for scale in 1 3
  do
    MOON_OUT="$MOON_OUT/$scale" DSF=$scale node tools/bench/field-layout.cjs
  done
  node docs/review-v24-final/evidence/browser/b6-touch.cjs i15 1 0 20
done
unset WEBKIT
```

`field-layout` 只做掣位驗收，開始前已放好角色。逐個量度 58 組視窗同安全區，分開 Lv.40 手動爭王、Lv.790 達標掛機同異境四鍵破印。安全區用 CSS 變數模擬。開打前後量度搖桿同六個出招掣，並檢查 44 像素觸控範圍、中心有冇被遮住、爭王指令同戰況有冇疊住技能。按像素比例、引擎及情境記錄座標到 `$MOON_OUT/1/field-layout` 同 `$MOON_OUT/3/field-layout`，出錯會影相。加 `SHOTS=1` 可以留低每張畫面。

野外王有自己嘅時鐘。逐個轉屏要一段時間，其他行會會趁呢段時間爭王。所以量掣位時連埋日曆一齊暫停，並用同一區同一個王另算 86 秒後被擊敗嘅狀態。實戰、重播同即時跑分冇用呢個掣位設定。

最後一組保留原版蓄力測試。三組手勢各 20 次，輕滑同退回要 0 次誤發，向外拉 50 像素要 20 次蓄力。另查放手後搖桿歸零、普攻停止同技能唔會卡住。

## 由赤沙市集行入皇宮

另一個終端機執行 `python3 -m http.server 3121 --bind 127.0.0.1`。或者先用 `node tools/pack-world.cjs "$MOON_OUT/game"` 打包，執行 `node "$MOON_OUT/game/local.cjs"`，將下面 URL 改做 `http://127.0.0.1:24202/`。裝置模擬尺寸為 393 × 659，DPR 2。呢組用倉庫三份自然成長兩小時 Lv.60 角色。測試喺開局前固定時間、亂數同取樣幀，第一幀起只靠輸入。隊伍組用總覽撳「一鍵組滿」。雙指組只用 Chromium 嘅觸控輸入，左手搖桿、右手長按敵人拔刀，出招時放開普攻再接返。每幀取樣世界同鏡頭，另存意圖同實際接觸點。影片長度同實時 FPS 分開計。

```sh
export URL=http://127.0.0.1:3121/
out="$MOON_OUT"
for j in 0 1 2
do
  export MOON_OUT="$out/job-$j"
  mkdir -p "$MOON_OUT"
  parry=1
  if [ "$j" = 0 ]; then parry=''; fi
  PHONE=1 TOUCH=1 RATE=30 WAIT_PARRY="$parry" POST_SAVE="$MOON_OUT/king.json" node tools/bench/campaign.cjs "$j"
  node tools/bench/check-campaign.cjs "$j"
done
export MOON_OUT="$out/team"
mkdir -p "$MOON_OUT"
PHONE=1 TOUCH=1 PARTY=1 RATE=30 POST_SAVE="$MOON_OUT/king.json" node tools/bench/campaign.cjs 0
node tools/bench/check-campaign.cjs 0
MOON_OUT="$out/replay" PHONE=1 TOUCH=1 PARTY=1 RATE=30 REPLAY="$MOON_OUT/campaign-0/inputs.json" node tools/bench/campaign.cjs 0
cmp "$MOON_OUT/campaign-0/log.json" "$out/replay/campaign-0/log.json"
node tools/bench/street-negative.cjs
export MOON_OUT="$out"
```

鍵盤組唔設 `TOUCH`，用 WASD、Z、空白、Q、E、R 同 T。法師同道士用 `WAIT_PARRY=1`，戰士唔設。每條片按自己嘅 `config.json` 同 `inputs.json` 重播，組隊組先跑畫面內嘅四下操作。錄影加 `CAPTURE=1`，全部 JPG 依照檔名順序以每秒 30 格封裝。清城片每秒 10 格。重播驗收包括同一個主角、世界、鏡頭、七個星級、八將實數、單一皇帝、門、旗、龍璽、戰利品及返到市集。兩次和平進城同兩次登基後返市集以外，過界逐次核對血量、冷卻、掉落物、同一批追兵、按住移動同出刀。用下面指令接住王座後存檔清城，再由同一存檔喺野外挑戰萬斬。

```sh
POST_SAVE="$out/job-0/king.json" CLEARED_SAVE="$out/empty.json" node tools/bench/empty-city.cjs
TITLE_SAVE="$out/title.json" node tools/bench/crown-streak.cjs "$out/empty.json"
```

清城錄影用鍵鼠操作戰士嘅登基存檔，以每秒十格連續錄到最後一人倒下。重新載入後再驗 240 秒。要重現鍵鼠錄影嘅存檔，請用相同職業嘅鍵鼠 `inputs.json` 同設定。以上指令由雙指組登基檔繼續，兩個角色打完仗嘅民眾傷亡可以唔一樣。

### 由街戰一直打到六境出征

`FRONT_MARCH=1` 用另一份自然遊玩四個半小時、已打通六境野外嘅角色。開局前透過總覽由副本返回同區野外，核對等級、職業、地圖同原裝數值。隊伍同進城操作同上。錄影由第一步起保持連續，登基、領獎之後行到鼓旁，撳左上角出兵，再撳軍令三次。逐幀檢查六條獨立戰線，最後行返赤沙市集。

```sh
export MOON_OUT="$out/six"
mkdir -p "$MOON_OUT"
FRONT_MARCH=1 PHONE=1 TOUCH=1 PARTY=1 WAIT_PARRY=1 RATE=30 POST_SAVE="$MOON_OUT/king-0.json" node tools/bench/campaign.cjs 0
node tools/bench/check-campaign.cjs 0
node tools/bench/resume-fronts.cjs "$MOON_OUT/king-0.json"
WEBKIT=1 node tools/bench/resume-fronts.cjs "$MOON_OUT/king-0.json"
MOON_OUT="$out/six-replay" FRONT_MARCH=1 PHONE=1 TOUCH=1 PARTY=1 RATE=30 REPLAY="$out/six/campaign-0/inputs.json" node tools/bench/campaign.cjs 0
for name in inputs log events config touches
do
  cmp "$out/six/campaign-0/$name.json" "$out/six-replay/campaign-0/$name.json" || exit 1
done
export MOON_OUT="$out"
```

`resume-fronts` 使用上面嘅原始快照。重開前模擬已離開一小時，停喺第一幀對照戰果、人物同六境每個士兵。撳一次軍令，等世界推進，再重讀一次。期間冇攻擊、加兵或離線結算指令。

LAYOUT=1 嘅六境測試會喺 13 個視窗尺寸量度主角、搖桿、攻擊同軍令。常規瀏覽器驗收另試出兵嗰刻立即連續轉屏，覆核軍報唔會提早佔用軍令嘅空位。

```sh
LAYOUT=1 MOON_OUT="$out/lines" node tools/bench/fronts.cjs
WEBKIT=1 LAYOUT=1 MOON_OUT="$out/lines-wk" node tools/bench/fronts.cjs
```

### 六境受降同王城反攻

`CROWN_ALL=1` 會由市集直接接住用原來嘅畫面、鏡頭、觸點、亂數同角色，向西再向北行出實際路口。軍隊遠征期間，主角去到每境已打通嘅城門，出手、增援、受降，再行返王城。測試每次受降立即收到 80 靈玉，獎勵按入帳時核對，避免自動鍛造隨後扣玉影響判斷。24 個反攻兵同 19 個援軍要有真實角色。攻方撞門唔可以令守方升星。使用投石車之後亦要見到裝填時間，漏按會即時令測試失敗。

第一輪用同一份市集輸入，之後讀畫面同路況決定下個移動方向，經雙指操作。第二輪用第一輪實際指令重播。第一份 log 最後一格同第二份 trace 第零格係同一格。第二份資料嘅觸點同指令幀號已經係全片幀號。其餘本地幀號要加 result.json 入面嘅 base。出征、收服同回防果段唔會儲存或匯入中途角色。

```sh
(
  export CROWN_ALL=1 FRONT_MARCH=1 DEFEND=1 TOUCH=1 PHONE=1 PARTY=1 RATE=30
  export REPLAY="$out/six/campaign-0/inputs.json"
  unset POST_SAVE
  MOON_OUT="$out/through" node tools/bench/campaign.cjs 0
  MOON_OUT="$out/through" node tools/bench/check-campaign.cjs 0
  export CONQUEST_REPLAY="$out/through/conquest/chromium/commands.json"
  MOON_OUT="$out/repeat" node tools/bench/campaign.cjs 0
  for name in inputs log events config touches
  do
    cmp "$out/through/campaign-0/$name.json" "$out/repeat/campaign-0/$name.json" || exit 1
  done
  for name in commands trace result touches
  do
    cmp "$out/through/conquest/chromium/$name.json" "$out/repeat/conquest/chromium/$name.json" || exit 1
  done
)
```

要輸出完整影片素材，可以喺第二輪命令加入 `CAPTURE=1 FX_TRACK="$out/war.f32"`，由第 00000 張 JPEG 開始，按每秒 30 張連續編碼。另用市集嗰刻嘅測試快照重跑兩款瀏覽器，同一輪去齊九張圖，守住王城先重開。再查六境歸屬、各境駐軍、效忠、鍛造支出、靈玉、反攻同獎勵紀錄。

```sh
MOON_OUT="$out/reopen" DEFEND=1 node tools/bench/conquest.cjs "$out/six/king-0.json"
MOON_OUT="$out/reopen" WEBKIT=1 DEFEND=1 node tools/bench/conquest.cjs "$out/six/king-0.json"
```

`tests/accept/browser-24.3.cjs` 亦會喺左手按住搖桿之下試右手擂鼓、軍令、投石、滑出按鈕、中斷、失焦、相容點擊同鍵盤。Chromium 用同步觸點，WebKit 呢項用合成指標事件。WebKit 單指操作另外有 Playwright 觸控實測。

### 同步音效

五段雙指片各自重播同一份輸入。三職同組隊用第二輪錄遊戲 Web Audio 音效，六境出征用核對過嘅輸入同時輸出畫面同音效。呢一步只喺本機伺服器執行，唔包括音樂。下面以組隊片示範。錄影同音訊重播五份 JSON 全部相同，先將原有畫面按順序同音訊合併。

```sh
mix="$out/team-sound"
mkdir -p "$mix"
MOON_OUT="$mix" PHONE=1 TOUCH=1 PARTY=1 RATE=30 REPLAY="$out/team/campaign-0/inputs.json" FX_TRACK="$mix/effects.f32" node tools/bench/campaign.cjs 0
MOON_OUT="$mix" node tools/bench/check-campaign.cjs 0
for name in inputs log events config touches
do
  cmp "$out/team/campaign-0/$name.json" "$mix/campaign-0/$name.json" || exit 1
done
```

輸出係 48 kHz 單聲道 f32le。錄影嗰輪用 `CAPTURE=1`，`ffmpeg` 用 `-framerate 30 -i "$out/team/campaign-0/%05d.jpg" -f f32le -ar 48000 -ac 1 -i "$mix/effects.f32"`。將畫面轉成 H.264 yuv420p，聲音用 AAC，唔改畫面次序、總幀數或速度。

## 裝備、存檔、戰線

```sh
for t in world-chain junctions world-rules loadout economy seals temper vault-limit
do
  node "tools/bench/$t.cjs"
done
node tools/bench/first-hour.cjs
node tools/bench/idle-loot.cjs 7200
node tools/bench/hall-touch.cjs
WEBKIT=1 MOON_OUT="$out/wk" node tools/bench/hall-touch.cjs
MOON_OUT="$out" node tools/bench/foreground.cjs
WEBKIT=1 CAPTURE=1 MOON_OUT="$out" node tools/bench/foreground.cjs
LAYOUT=1 node tools/bench/fronts.cjs
WEBKIT=1 LAYOUT=1 node tools/bench/fronts.cjs
node tools/bench/roads.cjs ttk
for seed in 790 33 2026
do
  node tools/bench/roads.cjs maps "$seed"
done
```

`foreground` 用手提電話尺寸開獨立測試角色。相同裝備、種子同 40 格全鎖行囊，每次新錄嘅實際掉裝序號同時間會有差異。前台掛機一直等到角色練滿首階要求同親手打到神裝。唔會改快時間、設定掉寶或者喺遊戲內直接執行指令。由總覽揀優先部位、上鎖、鍛造、淬刃，重開核對所有物品編號。事件寫到 `$out/foreground/webkit/events.json`。用 `CAPTURE=1` 另錄 `live.webm`，需要 Playwright 隨附嘅 FFmpeg。錄屏嘅取樣頻率唔代表實際幀率。

`awardedAt` 用首次收穫時嘅擊殺數減去出貨後重新累計嘅保底斬數。`collectedAt` 係首次輪詢到實物嗰刻，`kills` 就係打開收穫頁嗰刻。出貨、執起同開選單之間都仲會繼續打。另對照 `events.json` 嘅 `collected`、`lock` 同 `reload`，要係同一件、冇換走原本手上嘅武器，之前所有鎖裝同隊友都要繼續喺度。

`first-hour` 由 Lv.1 空裝新檔開始，只揀武器優先同啟動一次掛機。種子 790、791、792。驗三職推圖同留圖，檢查每十分鐘嘅收穫，再由最後一次備份讀返每個實物編號。

`idle-loot` 由兩個舊提交各開三職，行囊裝滿四十件鎖定物品，每十分鐘存讀一次。每件神裝都要有實物 UID。相同數值同圖鑑紀錄唔會頂替實物。瀏覽器測試將離開時間推前一小時，實際由 Worker 逐步計算戰鬥。另有主執行緒回退測試。資源上限測試只用人造資料，唔代表正常一小時會打出咁多件。

## 手機效能

```sh
for star in 4 5 6 7
do
  node tools/bench/spacing.cjs "$star"
done
for n in 160 300 500 1000
do
  node tools/bench/roads.cjs "$n" 1200
done
for WEBKIT in '' 1
do
  export WEBKIT
  node tools/bench/streets.cjs 24
  node tools/bench/smooth.cjs 10000 field,hunt,war,seven,four,tide
  node tools/bench/tide.cjs 10000 012
  for n in 160 300 500 1000
  do
    node tools/bench/patrol.cjs 1200 "$n"
    ASSAULT=1 node tools/bench/patrol.cjs 1200 "$n"
  done
done
unset WEBKIT
```

測試幀率時逐個執行，唔同時轉片或跑其他重負載。將 `MOON_ROOT` 指向用 Git worktree 開嘅 `9401145` 同 `eb0435c` 可以重跑舊版對照。主世界壓測只喺開始時指定等級、配裝、位置、星級同熱度上限，唔代表普通玩家第一刀已經七星。城市人口有限，連砍會殺清追兵。為咗量持續負載，`patrol` 用手指事件不停繞街，四檔每 115／79／57／41 秒出一刀，無回血或加兵指令。`ASSAULT=1` 會一邊移動一邊按斬，睇準時機格擋、放無雙，最後一個兵倒下就停止計幀，1,200 秒係限時。另看 `streets` 全程按斬、三職自然戰役同 `roads` 每檔 24,000 步。唔好將引擎時間、拍片格數、平均同場、畫面可見、交戰、累計擊殺當成同一個數。
## 即時群戰同錄影負擔

```sh
MOON_OUT="$out" WEBKIT=1 node tools/bench/real-time.cjs
MOON_OUT="$out" WEBKIT=1 CAPTURE=1 node tools/bench/real-time.cjs
MOON_OUT="$out" node tools/bench/real-time.cjs
```

用原倉庫自然成長兩小時嘅戰士，總覽組滿隊同開實時幀率之後，由同一個存檔進城。呢組保留瀏覽器原本嘅計時器同動畫時鐘，唔覆寫時間，邊打邊讀畫面位置決定方向。遊戲唔會等輸入。相同決策同種子亦可能有唔同走位、擊殺同時間。兩個引擎都用兩個模擬觸控指標操作。每個落點都會核對有冇俾其他按掣遮住。另見上面用 Chromium 觸控通道錄製嘅固定時步版本。

每次留低 `$out/realtime/<引擎>/trace.json`。加 `CAPTURE=1` 就用 `<引擎>-film`，另錄 `combat.webm`。從離開選單到登基後行返市集，每次動畫回呼記低主角位置、血量、星級、城旗、存活、可見、交戰、手指數、時間間距同遊戲顯示嘅幀率。按四至七星另計一次。兩次實戰嘅場面未必相同，錄影前後差距只可作參考。

## 總覽同鍛造反應

```sh
node tools/bench/hall-timing.cjs 5
WEBKIT=1 node tools/bench/hall-timing.cjs 5
WEBKIT=1 node --test --test-name-pattern="forging and tempering from|the single entry switches" tests/accept/browser-24.3.cjs
```

兩個瀏覽器各自開五次，沿用舊版升級測試角色同 7 秒限制。每次開總覽同連續鍛造四次。每撳一次要收到瀏覽器實際發出嘅觸控事件。鍛造要同時有畫面提示、扣錢、提升戰力、保留武器編號同增加一次鍛造。用 `transport` 計驗收程式等候同點按來回，`done` 由瀏覽器收到按下開始計到更新資料，`next` 量到下一個動畫回呼。全部用毫秒。呢組需要獨立執行，太多程序同時搶處理器會令瀏覽器等唔到穩定畫面。

## 同一個角色行勻全部 36 張野外地圖

```sh
node tools/bench/round-trip.cjs > "$out/round-chromium.json"
WEBKIT=1 node tools/bench/round-trip.cjs > "$out/round-webkit.json"
```

同一份 790 級測試進度，從第 36 圖行到赤沙，再出城。六境每境橫過五個東西路口，再向北跨境。行完一圈，沿同一條路倒方向返嚟，再入市集。途中一直按住搖桿，只發出一個模擬觸控指標。每次過界都要用事先準備好嘅地區同已經載入嘅地面圖，過一次只計一次。全程核對世界、角色、存檔、繪圖、搖桿同時鐘。每次離開地圖都記低相鄰地圖快取數量、圖片像素面積同記憶體。WebKit 用 Linux 內容程序 RSS，Chromium 用 JS heap。環境 393 × 659，DPR 3，輸入同畫面時鐘固定 20 Hz，唔用呢組報即時幀率。

## 離開異境時嘅破印符

```sh
node --test --test-name-pattern="a late outland seal|walking through the southern outland" tests/accept/browser-24.3.cjs
WEBKIT=1 node --test --test-name-pattern="a late outland seal|walking through the southern outland" tests/accept/browser-24.3.cjs
for seed in 1 2 3; do
  node docs/review-v24-final/evidence/browser/b2-monkey.cjs "$seed" 60 || exit 1
  WEBKIT=1 node docs/review-v24-final/evidence/browser/b2-monkey.cjs "$seed" 60 || exit 1
done
```

異境按住破印符時打開戰況，關閉後要保留進度。退出再開裝備頁，即使收到原本符鍵嘅遲到指令，都唔可以轉走頁面、選錯戰印或影響角色。再入六王試煉逐個揀三款戰印。舊版隨機操作腳本記低例外後會正常結束，今次同時檢查遊戲例外、攔截、異常數值、存檔校驗、頁面例外同欠檔，任何一項出錯都要回傳失敗。
