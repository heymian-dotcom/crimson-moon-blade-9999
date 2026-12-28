# 赤月斬魂
> **最新指示　先上線獨立版 V18.1，停下等擁有者試玩。** 兩條正式分支都已在 `1f9cb84`，Pages 已核對。Netlify 仍顯示 V18.0，先查現有部署及核對兩站，勿再推正式分支。工作分支保留 V24 本機原型，V18.2 至 V24 不部署，不開公開測試。

## 開工之前

先轉去工作分支 `claude/sleepy-carson-gudgzv`。最新嘅進度表喺嗰度，`main` 嗰份只更新到最近一次上線。唔好刪除或者 force push 呢條分支。

跟住完整讀一次 [docs/HANDOFF.md](docs/HANDOFF.md) 同 [docs/ROAD_TO_V24.md](docs/ROAD_TO_V24.md)。V18.0 未發佈，就由 HANDOFF 嘅進度表接手；發佈咗，就由 ROAD_TO_V24 第 2 節嘅表接手。由第一項未完成嘅工作開始，做完一項就更新進度表。

- V18.0 要等擁有者講「發佈」，先可以推 `main` 同 `gh-pages`。推 `main` 會即刻更新 Netlify 正式網站。
- 現時只獲准發佈獨立版 V18.1。後續處理見 ROAD_TO_V24 第 3、4 節。
- 唔好重寫成個遊戲，唔好刪除現有功能，唔好覆蓋玩家存檔。
- 一次只做一版，上線同核對完先開始下一版。擁有者講有問題，就先修正，再做新功能。
- 每次改完遊戲程式，都要跑齊 `npm test` 同 `npm run accept`。做法睇 `docs/HANDOFF.md` 第 4 節。
- 講測試結果嗰陣，分清楚邊啲係模擬、邊啲係真機。未做過就講未做過。

## 發佈安排

每次發佈遊戲更新，都要同步更新兩個正式網址。

- [Netlify](https://crimson-moon-blade-9999.netlify.app/) 已連接呢個 GitHub 倉庫。沿用現有站點同 `netlify.toml`，由 `main` 發佈。
- [GitHub Pages](https://heymian-dotcom.github.io/crimson-moon-blade-9999/) 由 `gh-pages` 根目錄發佈。將同一個測試過嘅版本同步到 `main` 同 `gh-pages`，保留 `.nojekyll`。

等兩邊部署完成，再由兩個公開網址核對首頁、遊戲程式、樣式同離線戰鬥程式 `idle.js`，試開今次更新嘅玩法。交付時附上兩條試玩連結。如果其中一邊仲係舊版，就講明邊一邊未同步。

兩個網址嘅瀏覽器存檔各自獨立。提醒已有進度嘅玩家沿用原本網址。
