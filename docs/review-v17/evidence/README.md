# 證據腳本

## V18.0 驗收

```
node docs/review-v17/evidence/accept-v18.0.cjs
```

共 49 項，約一分鐘，自動開關臨時伺服器。雲端存檔用遊戲自己的伺服器程式配記憶體儲存，其他對外請求一律截停。V17 通過 9 項，套用 [`v18.0-reference.patch`](../../v18.0-reference.patch) 之後全部通過。瀏覽器部分需要 Playwright 及 Chromium，設定方法見 [HANDOFF 第 4 節](../../HANDOFF.md#4-開始)。

## 一般說明

全部只讀取源碼，不會改動遊戲、存檔或任何線上服務。需要 Node.js 22.12 以上，在倉庫根目錄先執行 `npm ci`。

亂數種子固定，結果應與報告一致；`draw-cost` 與 `room` 受機器影響，只宜比較比例。

## 引擎模擬

| 指令 | 量度甚麼 | 對應報告 |
| --- | --- | --- |
| `node growth.cjs 0 20` | 職業 0、全自動 20 小時的 V17 成長 | ECONOMY 第 1 節 |
| `node first-hour.cjs 0 16` | 首小時里程碑，16 個種子 | FINAL_REVIEW 第 6 節 |
| `node scaling.cjs` | 三種裝備等級打同一對手 | BUG-07 |
| `node siege.cjs 0 4` | 全自動攻城勝率與掉落 | BUG-08 |
| `node zero-risk-pk.cjs` | 未穿裝備職業開紅 | BUG-09 |
| `node auto-equip.cjs 0` | 自動換裝與最佳配搭的差距 | BUG-11 |
| `node bag-flood.cjs 0` | 自動換下的舊裝若全部入袋，背包多久會滿 | BUG-03 |
| `node pk-bag.cjs 10` | 開紅十分鐘拾到多少戰技裝備，背包及存檔有多大 | BUG-04 |
| `node reward-rate.cjs` | 掛機、開紅、攻城每分鐘收益 | PVP 第 1 節 |
| `node pk.cjs old` | V17 PK 勝率矩陣 | PVP 第 1 節 |
| `node pk.cjs new 1.3 2.4 3.6 0.6 80 0.8 potion:1:0.3` | 建議公式：普攻系數、殺招系數、間隔、裝備指數、場數、戰力比、藥瓶數量及回復量 | PVP 第 2.3 節 |
| `node econ.cjs 20 0` | 建議經濟公式，20 小時 | ECONOMY 第 2.5 節 |
| `node upgrade-interval.cjs` | 升級間隔蒙地卡羅 | EQUIPMENT 第 2.3 節 |
| `node save-compat.cjs` | 首發至 V17 共 9 個版本的存檔（需要完整 git 歷史） | FINAL_REVIEW 第 4.1 節 |
| `node coupling.cjs` | 模組耦合 | FINAL_REVIEW 第 3 節 |

`pk.cjs` 與 `econ.cjs` 的建議公式只套用在記憶體副本，兩個檔案同時是 V18 的參考實作。

## 測試覆蓋率

```
mkdir -p /tmp/cov
for t in attacks challenge equipment field-kings world-kings outlands guide saves battle-screen rivals street; do
  COVOUT=/tmp/cov node --require ./docs/review-v17/evidence/coverage-hook.cjs tests/$t.cjs
done
node docs/review-v17/evidence/coverage-report.cjs . /tmp/cov
```

## 瀏覽器模擬

需要 Playwright 及 Chromium。先開 `node browser/server.cjs`，再執行：

| 指令 | 量度甚麼 | 對應報告 |
| --- | --- | --- |
| `node browser/switch-app.cjs` | 五種畫面切走後有沒有掛機結算 | BUG-02 |
| `node browser/lost-items.cjs` | 換裝遺失、回收、滿袋、雙視窗 | BUG-03、04 |
| `node browser/one-exception.cjs` | 單一例外、壞檔 | BUG-05、06 |
| `node browser/draw-cost.cjs war base,noblur` | 繪圖指令與消融 | BUG-10 |
| `node browser/first-load.cjs` | 首次載入 | BUG-12 |
| `node browser/dual-thumb.cjs i15 0` | 雙拇指 | FINAL_REVIEW 第 5 節 |
| `node browser/touch-latency.cjs war base`（或 `war noblur`、`field base`） | 觸控至上屏的延遲 | FINAL_REVIEW 第 5.3 節 |
| `node browser/touch-latency.cjs drag base i15` | 左手推桿時右手拖放火牆 | FINAL_REVIEW 第 5.1 節 |
| `node browser/hud.cjs i15` | 按鈕遮擋與大小 | BUG-15 |
| `node browser/image-memory.cjs` | 圖片記憶體 | BUG-18 |
| `node browser/offline-settle.cjs` | 新角色離線八小時 | ECONOMY 第 1 節 |
| `node browser/monkey.cjs 1 38` | 隨機操作 | FINAL_REVIEW 第 2 節 |

## 多人房間原型

在 `room/` 內執行 `npm install ws@8 --no-save`，然後：

```
node run.cjs '[[9101,100,1,"pile"],[9102,300,30,"roam"]]'
```

參數為連接埠、人數、房間數、走位方式。這是容量評估用的原型，不是正式伺服器。
