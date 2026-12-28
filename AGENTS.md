# 赤月斬魂

## 開工之前

先完整讀一次 [docs/HANDOFF.md](docs/HANDOFF.md)，再由入面嘅進度表接手，由第一項未完成嘅工作開始。做完一項就更新進度表。

- 擁有者講「發佈」之前，唔好推 `main` 或者 `gh-pages`，亦唔好合併 PR。推 `main` 會即刻更新 Netlify 正式網站。
- 唔好重寫成個遊戲，唔好刪除現有功能，唔好覆蓋玩家存檔。
- 一次只做一版，做完停低交俾擁有者試玩。
- 每次改完遊戲程式，都要跑齊 `docs/HANDOFF.md` 第 4 節嘅測試同驗收。
- 講測試結果嗰陣，分清楚邊啲係模擬、邊啲係真機。未做過就講未做過。

## 發佈安排

每次發佈遊戲更新，都要同步更新兩個正式網址。

- [Netlify](https://crimson-moon-blade-9999.netlify.app/) 已連接呢個 GitHub 倉庫。沿用現有站點同 `netlify.toml`，由 `main` 發佈。
- [GitHub Pages](https://heymian-dotcom.github.io/crimson-moon-blade-9999/) 由 `gh-pages` 根目錄發佈。將同一個測試過嘅版本同步到 `main` 同 `gh-pages`，保留 `.nojekyll`。

等兩邊部署完成，再由兩個公開網址核對首頁、遊戲程式、樣式同離線戰鬥程式 `idle.js`，試開今次更新嘅玩法。交付時附上兩條試玩連結。如果其中一邊仲係舊版，就講明邊一邊未同步。

兩個網址嘅瀏覽器存檔各自獨立。提醒已有進度嘅玩家沿用原本網址。
