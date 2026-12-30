# 赤月斬魂
> **最新指示　照 [V24.1 交接第 7 節](docs/review-v24-final/12_CODEX_HANDOFF.md#7-進度表) 接手，唔好自行上線。** 工作分支係擁有者追加嘅 V24.1.2「百人圍城」單機試玩版，進度喺第 7 節末段。V24.1 已同步兩條正式分支。Pages 已上線，Netlify 待核對原本專案，見[上線紀錄](docs/RELEASE_LOG.md)。多人只限本機。

## 開工之前

先轉去工作分支 `claude/sleepy-carson-gudgzv`。最新嘅進度表喺嗰度，`main` 嗰份只更新到最近一次上線。唔好刪除或者 force push 呢條分支。

以擁有者最新指示及 [V24.1 交接](docs/review-v24-final/12_CODEX_HANDOFF.md) 為準。開工前睇第 7 節及 [上線紀錄](docs/RELEASE_LOG.md)。歷史文件 HANDOFF、ROAD_TO_V24 記錄以往安排。

- 今次只包括 V24.1 單機版、V24.1.1 升級、圍攻及國戰修訂，同擁有者追加嘅 V24.1.2 滿畫面敵軍連斬。下一版本要等擁有者另外指示，唔好自行開工或發佈。
- 唔好重寫成個遊戲，唔好刪除現有功能，唔好覆蓋玩家存檔。
- 一次只做一版，上線同核對完先開始下一版。擁有者講有問題，就先修正，再做新功能。
- 每次改完遊戲程式，都要跑齊 `npm test` 同 `npm run accept`。另跑 `WEBKIT=1 npm run accept`，完整清單見 V24.1 交接第 5 節。
- 講測試結果嗰陣，分清楚邊啲係模擬、邊啲係真機。未做過就講未做過。

## 發佈安排

每次發佈遊戲更新，都要同步更新兩個正式網址。

- [Netlify](https://crimson-moon-blade-9999.netlify.app/) 沿用現有站點同 `netlify.toml`，由 `main` 發佈。
- [GitHub Pages](https://heymian-dotcom.github.io/crimson-moon-blade-9999/) 由 `gh-pages` 根目錄發佈。將同一個測試過嘅版本同步到 `main` 同 `gh-pages`，保留 `.nojekyll`。

等兩邊部署完成，再由兩個公開網址核對首頁、遊戲程式、樣式同離線戰鬥程式 `idle.js`，試開今次更新嘅玩法。交付時附上兩條試玩連結。如果其中一邊仲係舊版，就講明邊一邊未同步。

兩個網址嘅瀏覽器存檔各自獨立。提醒已有進度嘅玩家沿用原本網址。
