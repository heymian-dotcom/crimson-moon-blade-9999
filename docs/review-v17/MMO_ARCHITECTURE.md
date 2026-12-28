# MMO_ARCHITECTURE · 真正多人在線技術架構

---

## 0. 結論

**選用：Node.js + TypeScript + Colyseus（WebSocket）、PostgreSQL、Valkey／Redis、Docker，放在一部新加坡雲主機；網頁靜態檔案放免流量費的靜態主機。**

三個理由：

1. **V17 引擎可以直接搬上伺服器。** `lands`、`clans`、`field` 等檔案沒有 DOM，現在已經在 Node 測試與 Web Worker 中運行。用其他語言就要重寫約 5,000 行並重新調校。
2. **效能足夠。** 我用 V17 的 `Terrain` 與碰撞寫了一個權威房間原型：100 人擠在同一個畫面、每秒 20 次更新，只用單核 13.9%。
3. **初期成本最低。** 100 人同時在線約每月 US$62（HK$485）。

**最大的風險不是技術，而是人口密度。** 100 人分散在 36 張圖，每張不足 3 人，世界會像空城。所以開服只開放 12 張圖，並用殘影補充。

---

## 0.1 原型實測

自製原型（`evidence/room/`），每名機器人每秒送出 15 次輸入，伺服器負責移動、碰撞、範圍攻擊、視野過濾及二進位差異封包：

| 情景 | 單核 CPU | 每次更新 | 最長一次 | 每人下行 | 平均可見單位 | 記憶體 |
| --- | --- | --- | --- | --- | --- | --- |
| 50 人同屏 | 7.7% | 1.6 毫秒 | 5.1 毫秒 | 6.3 KB/秒 | 37 | 71 MB |
| **100 人同屏** | **13.9%** | **4.4 毫秒** | 6.5 毫秒 | 14.2 KB/秒 | 74 | 73 MB |
| 200 人同屏 | 30.7% | 11.8 毫秒 | 16.6 毫秒 | 27.8 KB/秒 | 140 | 102 MB |
| 300 人分 30 張圖 | 22.5% | 7.3 毫秒 | 10.7 毫秒 | 1.1 KB/秒 | 7 | 80 MB |

**限制**：原型用 `ws` 套件而不是 Colyseus，沒有技能特效、掉落、資料庫，客戶端在同一部機。以下容量估算全部乘 4 倍安全系數，正式版必須重做壓力測試。

---

## 0.2 技術比較

| 技術 | 適合度 | 角色 | 理由 |
| --- | --- | --- | --- |
| **Node.js + TypeScript** | ★★★★★ | 遊戲及 API 伺服器 | 直接重用引擎；前後端共用型別與公式 |
| **WebSocket** | ★★★★★ | 傳輸 | iPhone Safari 上最成熟、最簡單的雙向即時選項 |
| **Colyseus** | ★★★★★ | 房間框架 | 內建房間、配對、斷線重連、每人視野過濾（`StateView`）、多進程擴展；預設每 50 毫秒同步，與本方案一致 |
| **PostgreSQL** | ★★★★★ | 唯一事實來源 | 裝備與交易需要真正的交易與約束 |
| **Redis／Valkey** | ★★★★ | 多進程協調、排行榜、限流 | Colyseus 多進程需要；單進程階段可與主機同放 |
| **Docker** | ★★★★ | 部署 | 用 Compose 即可；5,000 人以下不需要 Kubernetes |
| **Supabase** | ★★★★ | 登入 + 早期 PostgreSQL | 省去自建登入。**不可用它做即時同步**：Pro 方案每月含 500 萬則訊息，100 人每秒 15 次輸入，55 分鐘就用完 |
| **Cloudflare Durable Objects** | ★★★ | 日後的聊天、行會、市場協調 | 費用按活動時間計，出站流量免費，很適合低流量單例。不適合大混戰：單一物件軟上限約每秒 1,000 個請求，100 人輸入已達 1,500 |
| **Nakama** | ★★★ | 後備方案 | 社交、排行、儲存齊全，單核可承載約 2 萬連線（無自訂邏輯）。但權威戰鬥要改寫成它的執行環境，失去重用引擎的優勢 |
| **Go** | ★★ | 暫不需要 | 效能更好，但目前瓶頸不在 CPU。真的需要時，只抽出單一熱點服務 |

即時部分的費用比較（只計戰鬥房間）：100 人在線，Durable Objects 約 US$56，雲主機 US$24；1,000 人時約 US$402 對 US$168。

---

## 1. 架構圖

```mermaid
flowchart LR
  subgraph 手機瀏覽器
    UI[現有 UI 及 Canvas]
    ENG[共用引擎<br/>預測及單機]
    NET[網絡層<br/>插值、重連]
    UI <--> ENG
    ENG <--> NET
  end
  CDN[靜態主機<br/>HTML JS 圖片]
  subgraph 新加坡主機
    GW[反向代理 TLS]
    API[API 服務<br/>登入 市場 郵件 行會]
    subgraph Colyseus
      M1[地圖房間]
      M2[世界首領房間]
      M3[攻城房間]
      CH[聊天及隊伍]
    end
    SCH[排程器<br/>刷新 賽季 事件]
  end
  PG[(PostgreSQL<br/>唯一事實來源)]
  RD[(Valkey<br/>在線狀態 排行 限流)]
  AUTH[登入服務]
  OPS[營運後台]
  CDN --> 手機瀏覽器
  NET -- WebSocket --> GW --> Colyseus
  NET -- HTTPS --> GW --> API
  API --> PG
  Colyseus -- 掉落 結算 --> PG
  Colyseus <--> RD
  API <--> RD
  SCH --> RD
  SCH --> PG
  API --> AUTH
  OPS --> API
```

**原則**：房間負責「正在發生的事」，PostgreSQL 負責「已經發生的事」。任何有價值的變動（裝備、貨幣、交易）必須先寫入資料庫，才告訴玩家成功。

---

## 2. V17 源碼去留

| 檔案 | 處理 | 說明 |
| --- | --- | --- |
| `lands.js` | **共用，直接保留** | 資料表及公式，改為 ES 模組並加型別 |
| `field.js` | **共用，拆分** | `Terrain`、尋路、`pathDistance`、`projectileContact` 原樣保留；`Adventure` 拆成 `World`（多人）與 `Hero`（單人） |
| `clans.js`、`street.js`、`guild-rally.js`、`field-kings.js` | **共用，合併 AI** | 規則保留；六套 AI 合併為 `BotBrain`；移除「玩家只有一個」的假設 |
| `king-skills.js`、`outlands.js`、`challenge.js` | **共用** | 首領招式全部是世界座標，可直接在伺服器運行；`challenge.js` 維持單機試煉 |
| `world-kings.js` | **伺服器** | 時間推算保留作單機；多人由排程器控制刷新 |
| `idle.js` | **雙用** | 單機維持 Worker；多人改為伺服器公式結算 |
| `archive.js`、`save-desk.js`、`game-save.mjs` | **單機保留** | 亦用作舊檔遷移入口 |
| `paint`、`hunt`、`scenery`、`field-effects`、`divine-fx`、`crown-paint` | **客戶端，保留** | 只讀取狀態，不需要知道狀態來自本機還是伺服器 |
| 全部 `*-ui.js`、`play.js` | **客戶端，逐步拆分** | `action(op)` 指令改為經傳輸層送出 |

我估計約 **75% 的引擎代碼與 90% 的畫面代碼**可以沿用。

最需要改寫的是這個假設：`Adventure` 內 `this.hero` 只有一個，`hit()` 直接修改 `this.hp`。改為 `hit(attacker, target, …)`，單機只是「世界內只有一名真人」的特例。

---

## 3. 移到伺服器的邏輯

| 必須在伺服器 | 可在客戶端預測 | 只在客戶端 |
| --- | --- | --- |
| 傷害、暴擊、死亡 | 自己的移動 | 特效、音效、鏡頭 |
| 掉落、拾取、裝備變更 | 技能起手動作 | 介面、選單 |
| 經驗、貨幣、鍛造、洗練 | 冷卻顯示 | 造型預覽 |
| 冷卻、怒氣、控制狀態 | 命中火花與停頓 | 小地圖路線 |
| 首領 AI、刷新、仇恨 | | |
| PK 判定、罪惡值、懸賞 | | |
| 離線收益 | | |
| 亂數 | | |

---

## 4. 權威伺服器如何管理價值

### 4.1 一次攻擊

```mermaid
sequenceDiagram
  participant C as 客戶端
  participant R as 地圖房間
  participant D as PostgreSQL
  C->>C: 立即播放揮刀、火花、停頓
  C->>R: 輸入（序號、方向、按鍵、時間）
  R->>R: 檢查冷卻、距離、視線、狀態
  R->>R: 計算傷害與死亡
  R-->>C: 結果（目標、傷害、暴擊）
  C->>C: 顯示數字；如未命中則不顯示
  R->>R: 目標死亡，擲骰掉落
  R->>D: 寫入地上物（擁有權、期限、結算編號）
  R-->>C: 掉落出現
  C->>R: 拾取
  R->>D: 交易：轉移擁有權並記帳
  D-->>R: 成功
  R-->>C: 裝備入袋
```

### 4.2 裝備

- 每件有伺服器產生的唯一編號與擁有者。客戶端只能送「把編號 X 穿到部位 Y」，不能送裝備內容。
- 屬性由伺服器以共用公式計算，客戶端計算只供顯示。

### 4.3 掉落

- 亂數種子在擊殺時由伺服器產生並記錄，可事後覆核。
- 保底計數存於資料庫，與掉落在同一個交易內更新。

### 4.4 交易

見第 12 節。

---

## 5. 即時同步、插值與延遲

### 5.1 節奏

| 項目 | 設定 |
| --- | --- |
| 伺服器模擬 | 固定 20 次／秒 |
| 客戶端送輸入 | 15 次／秒，每次 8 字節 |
| 快照 | 近距離 20 次／秒，遠距離 5 次／秒，每單位 8 字節 |
| 他人顯示延後 | 100 毫秒（兩個快照），用作平滑插值 |
| 心跳 | 5 秒 |

輸入格式：序號 2、客戶端時間 2、方向 2、按鍵 1、瞄準角 1。
單位格式：編號 2、X 2、Y 2（1/64 格精度）、狀態及朝向 1、氣血 1。

### 5.2 自己：預測與校正

客戶端用同一個 `move()` 與地圖立即移動，並保存未確認輸入。收到伺服器位置後，由該序號重播其餘輸入。誤差小於 0.15 格在 100 毫秒內滑回；大於 1.5 格直接瞬移。

### 5.3 他人：插值

永遠顯示 100 毫秒前的位置。封包遺失時最多外推 120 毫秒，之後停住。

### 5.4 格擋如何在延遲下保持公平

這是手感最關鍵的一點。規則：**看見金光時按下，就應該成功。**

1. 每五秒以心跳估算時鐘差與往返時間。
2. 伺服器用玩家按下的時間（而不是收到的時間）判斷格擋，最多容忍 120 毫秒。
3. 殺招傷害延後 120 毫秒才最終結算，期間收到有效格擋便取消。
4. 往返時間超過 240 毫秒時，不再放寬，並顯示網絡警告。
5. 時間戳若與統計明顯不符，視為作弊訊號。

攻擊方在 PK 中因此會偶爾見到「打中了但對方擋住」。這個取捨偏向防守者，因為成功格擋是最重要的爽點。

### 5.5 網絡條件目標

香港至新加坡一般數十毫秒，屬可接受範圍，但**我沒有實測**，V21 第一個驗收項目就是量度真實手機網絡。

---

## 6. 分區與視野

- **一張圖一個房間**，人數上限 80，超過自動開分流。隊伍與行會成員優先同一分流。
- 世界首領圖上限 150；攻城 100。
- **開服只開 12 張野外圖**，按在線人數逐步開放，維持每張圖 8 人以上。
- 視野用 4×4 格的空間格仔查找，範圍為闊 ±12、高 ±11 格，離開時多留 2 格緩衝，避免邊緣閃爍。
- 每人最多同步 60 個單位，優先次序：自己目標 → 正在攻擊你的人 → 隊友 → 行會 → 最近的人 → 怪物。其餘每秒兩次以「人群點」顯示。
- 轉圖時由舊房間寫入狀態、產生一次性入場券（10 秒有效），新房間憑券讀取，確保同一角色不會同時存在兩處。

---

## 7. 同屏 50 至 100 人的方案

### 伺服器

| 手段 | 作用 |
| --- | --- |
| 空間格仔 | 範圍技能只檢查附近單位 |
| 每次技能最多命中 12 個目標 | 防止一招觸發上百次計算 |
| 同一目標的傷害 50 毫秒內合併 | 減少封包 |
| 差異編碼 | 沒有變化的單位不送 |
| 遠處降頻 | 頻寬減約四成 |
| 大型戰場獨立進程 | 不影響其他地圖 |

### 手機

| 手段 | 作用 |
| --- | --- |
| 移除全部 `shadowBlur` | 模擬中攻城幀率約 2.2 至 2.7 倍（BUG-10） |
| 完整繪畫最近 24 人，其餘用單張貼圖、每秒 10 格動畫 | |
| 他人特效減至三成，並提供「只看自己特效」開關 | |
| 名字只顯示 12 個，敵人與隊友優先 | 沿用現有標籤避讓 |
| 傷害數字只顯示與自己有關的 | |
| 自動畫質：連續兩秒低於 40 fps 就降一級，共四級 | |

目標：iPhone 12 在 60 人混戰維持 40 fps 以上，需要真機驗證。

---

## 8. 資料庫結構

以下為核心部分，約束寫在資料庫層，而不是只靠程式。

```sql
CREATE TABLE account (
  id uuid PRIMARY KEY, auth_id text UNIQUE NOT NULL, created_at timestamptz DEFAULT now(),
  status text NOT NULL DEFAULT 'active', trade_unlock_at timestamptz NOT NULL
);

CREATE TABLE hero (
  id bigserial PRIMARY KEY, account_id uuid REFERENCES account, server_id int NOT NULL,
  name text NOT NULL, job smallint CHECK (job BETWEEN 0 AND 2),
  level int NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 999), xp bigint NOT NULL DEFAULT 0 CHECK (xp >= 0),
  chapter smallint NOT NULL DEFAULT 1, sin int NOT NULL DEFAULT 0 CHECK (sin >= 0),
  map_id int, x real, y real, state jsonb NOT NULL DEFAULT '{}',   -- 技能研習、設定等低價值資料
  room_token uuid, version int NOT NULL DEFAULT 0, last_seen timestamptz,
  UNIQUE (server_id, name)
);

CREATE TABLE wallet (
  hero_id bigint REFERENCES hero, currency text, balance bigint NOT NULL CHECK (balance >= 0),
  PRIMARY KEY (hero_id, currency)
);

-- 每一筆貨幣變動，只可新增，不可修改
CREATE TABLE ledger (
  id bigserial PRIMARY KEY, hero_id bigint NOT NULL, currency text NOT NULL,
  delta bigint NOT NULL, balance_after bigint NOT NULL CHECK (balance_after >= 0),
  reason text NOT NULL, ref text NOT NULL, created_at timestamptz DEFAULT now(),
  UNIQUE (reason, ref, hero_id, currency)          -- 同一原因同一編號不可入帳兩次
);

CREATE TABLE item (
  uid uuid PRIMARY KEY, base_job smallint, base_set smallint, slot smallint CHECK (slot BETWEEN 0 AND 5),
  grade smallint, rank smallint, power int, affix jsonb NOT NULL DEFAULT '[]',
  relic smallint, awaken smallint NOT NULL DEFAULT 0, bound boolean NOT NULL DEFAULT false,
  holder_kind text NOT NULL CHECK (holder_kind IN ('bag','worn','vault','ground','escrow','trophy','gone')),
  holder_id bigint, locked boolean NOT NULL DEFAULT false, origin text NOT NULL, version int NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX one_worn_per_slot ON item (holder_id, base_job, slot) WHERE holder_kind = 'worn';
CREATE INDEX item_holder ON item (holder_kind, holder_id);

CREATE TABLE item_event (              -- 兵器傳記及追查
  id bigserial PRIMARY KEY, uid uuid REFERENCES item, kind text, from_id bigint, to_id bigint,
  detail jsonb, ref text NOT NULL, created_at timestamptz DEFAULT now(), UNIQUE (uid, kind, ref)
);

CREATE TABLE guild (id bigserial PRIMARY KEY, server_id int, name text, level int DEFAULT 1, fund bigint DEFAULT 0 CHECK (fund >= 0), UNIQUE (server_id, name));
CREATE TABLE guild_member (hero_id bigint PRIMARY KEY REFERENCES hero, guild_id bigint REFERENCES guild, role text, merit bigint DEFAULT 0);
CREATE TABLE guild_relation (a bigint, b bigint, kind text, until timestamptz, CHECK (a < b), PRIMARY KEY (a, b));
CREATE TABLE territory (server_id int, map_id int, guild_id bigint, control real, upkeep_due timestamptz, PRIMARY KEY (server_id, map_id));

CREATE TABLE listing (                 -- 拍賣行
  id uuid PRIMARY KEY, item_uid uuid UNIQUE REFERENCES item, seller_id bigint, price bigint CHECK (price > 0),
  state text NOT NULL CHECK (state IN ('open','sold','cancelled','expired')), expires_at timestamptz
);
CREATE TABLE trade (                   -- 面對面交易
  id uuid PRIMARY KEY, a_id bigint, b_id bigint, offer_a jsonb, offer_b jsonb, hash text,
  state text NOT NULL CHECK (state IN ('draft','locked','done','void')), created_at timestamptz DEFAULT now()
);
CREATE TABLE mail (id uuid PRIMARY KEY, hero_id bigint, title text, attach jsonb, claim_key text UNIQUE, claimed_at timestamptz, expires_at timestamptz);

CREATE TABLE encounter (               -- 首領、攻城、擂台等每一場
  id uuid PRIMARY KEY, kind text, ref text, state text NOT NULL CHECK (state IN ('open','settled','void')),
  result jsonb, started_at timestamptz, settled_at timestamptz
);
CREATE TABLE pity (hero_id bigint, boss_id int, misses int DEFAULT 0, PRIMARY KEY (hero_id, boss_id));
CREATE TABLE bounty (id uuid PRIMARY KEY, target_id bigint, sponsor_id bigint, amount bigint CHECK (amount > 0), state text, hunter_id bigint, expires_at timestamptz);
CREATE TABLE feud (hero_id bigint, enemy_id bigint, kills int, deaths int, last_at timestamptz, PRIMARY KEY (hero_id, enemy_id));
CREATE TABLE season_score (season int, board text, hero_id bigint, score bigint, PRIMARY KEY (season, board, hero_id));
CREATE TABLE shadow (hero_id bigint PRIMARY KEY, build jsonb, habit jsonb, wins int, losses int, updated_at timestamptz);

CREATE TABLE idem (key text PRIMARY KEY, response jsonb, created_at timestamptz DEFAULT now());
CREATE TABLE gm_log (id bigserial PRIMARY KEY, actor text, approver text, action text, target text, detail jsonb, created_at timestamptz DEFAULT now());
```

**寫入策略**

| 資料 | 時機 |
| --- | --- |
| 裝備、貨幣、交易、郵件 | 即時，交易內完成 |
| 經驗、任務進度 | 每 10 秒合併，離開房間時必寫 |
| 位置、氣血 | 每 60 秒，離開時必寫 |
| 聊天 | 不入主資料庫，保留 7 日供舉報 |

以每人平均五秒一次即時寫入，加上每 10 秒合併的經驗與每 60 秒的位置計，1,000 人在線約每秒 320 次寫入，單部中型 PostgreSQL 可以應付。

---

## 9. 斷線重連與異常結算

| 情況 | 處理 |
| --- | --- |
| 短暫斷線 | 保留座位 45 秒，重連後送完整快照 |
| PK 或首領戰中斷線 | 角色留在場上 15 秒，由 AI 防守，**不可藉斷線逃跑** |
| 鎖屏、切換 App | iOS 會暫停網頁連線，視作斷線；返回時自動重連，超過 45 秒轉為離線掛機 |
| 房間進程崩潰 | 最多損失 10 秒經驗；裝備因即時入庫不會遺失 |
| 首領已倒但未結算 | `encounter` 停在 `open` 超過 5 分鐘，由排程器按已記錄貢獻補發郵件 |
| 攻城中途崩潰 | 該場作廢，雙方退回費用並補償，不改變城主 |
| 資料庫短暫不可用 | 房間暫停掉落與拾取，戰鬥可繼續，畫面顯示「入庫中」；超過 60 秒安全關閉房間 |
| 版本更新 | 新房間用新版，舊房間不再收人，最多 15 分鐘後結束 |

---

## 10. 舊單機存檔如何遷移

### 10.1 為何不可以直接匯入

舊檔是 `localStorage` 內的明文 JSON，任何人都可以改金幣；離線收益相信裝置時鐘，調快時鐘就可以重複領取。即使沒有作弊，一個掛機 100 小時的角色有 2,000 多級與 77 萬金幣時薪，直接進入新服會立即摧毀經濟。

### 10.2 「傳承」方案：榮譽全數帶走，經濟重新開始

| 舊有資產 | 新服得到 | 綁定 | 理由 |
| --- | --- | --- | --- |
| 全部外觀、圖鑑、稱號 | 完整保留 | 是 | 不影響平衡 |
| 名字、行會名 | 優先保留 14 日 | — | 身份認同 |
| 最珍貴的三件裝備 | 轉為**幻化**與一把「傳承兵器」（屬性隨等級成長） | 是 | 心愛的刀仍然陪著你 |
| 遊玩成就 | 傳承點，換取以下獎勵 | 是 | 見下 |
| 金幣、靈玉、等級、數值 | 不帶入 | — | 公平 |
| **單機角色** | **原封不動，繼續遊玩** | — | 沒有任何損失 |

傳承點以可信範圍計算，設有遞減與上限：

```
傳承點 = 20 × ln(1 + 可信時數) + 每通關一章 5 + 每種首領首殺 2 + 六王每星 1，上限 260
```

可換：開服首週經驗 +20%、背包格、坐騎外觀、綁定神器一件（80 點，三選一）、專屬頭像框、行會創立費減免。**沒有任何可交易物品。**

### 10.3 流程

1. 玩家登入新帳號，在單機「存檔」頁按「申請傳承」。
2. 瀏覽器以讀檔碼解密後，把明文送到遷移服務。**讀檔碼本身不離開瀏覽器。**
3. 伺服器做合理性檢查，上限來自本次模擬：

| 檢查 | 上限 |
| --- | --- |
| 每小時擊殺 | 7,000（掛機實測最高約 4,500） |
| 每小時金幣 | 300 萬（掛機約 80 萬，手動開紅實測約 220 萬） |
| 裝備戰力 | 1,504 |
| 10 小時內等級 | 700（掛機實測約 510 至 535） |
| 首領首殺次序 | 必須符合解鎖條件 |

4. 通過者按內容計點；不通過者只發外觀與基本 40 點，並可申訴，不作公開指責。
5. 每份存檔（以槽位雜湊識別）與每個帳號只可申請一次，寫入唯一鍵。
6. 申請期 60 日，之後關閉。

---

## 11. 保留單機模式

單機永不關閉，亦不需要網絡。

```
              ┌── LocalTransport ── 本機 World（現有做法）
UI ── Command ┤
              └── RemoteTransport ─ WebSocket ─ 伺服器 World
```

- UI 只送出指令及讀取狀態，不知道背後是哪一種。
- 標題畫面分「單機江湖」與「赤月世界」，兩邊存檔完全分開，避免誤會。
- 單機可下載殘影，令單機玩家亦有真人味道。
- 引擎測試同時跑兩種傳輸，確保規則一致。

---

## 12. 防止重複與不一致

**五條鐵律**

1. **每個有價值的動作都有唯一編號。** 客戶端產生請求編號，伺服器以 `idem` 表記錄。重送同一編號只會得到同一個答案。
2. **貨幣只能透過帳本改變。** 餘額與帳本在同一個交易內更新；`UNIQUE (reason, ref, …)` 令同一獎勵物理上不可能入帳兩次。
3. **一件裝備只有一個持有者。** 移動裝備＝更新 `holder`，並檢查 `version`。沒有「複製」這個操作。
4. **上鎖次序固定**：先鎖角色（編號由小至大），再鎖裝備（按 uid），避免互相等待。
5. **先入庫，後通知。** 玩家看到「獲得」時，資料庫已經確認。

面對面交易的核心：

```sql
BEGIN;
SELECT * FROM trade WHERE id = $1 AND state = 'locked' FOR UPDATE;      -- 雙方已確認同一內容雜湊
SELECT * FROM hero  WHERE id IN ($a,$b) ORDER BY id FOR UPDATE;
SELECT * FROM item  WHERE uid = ANY($uids) ORDER BY uid FOR UPDATE;     -- 全部必須仍在 escrow
UPDATE item SET holder_kind='bag', holder_id=$new, version=version+1 WHERE uid=ANY($uids);
INSERT INTO ledger …;  UPDATE wallet …;                                  -- CHECK 確保不會變負數
INSERT INTO item_event …;
UPDATE trade SET state='done' WHERE id=$1;
COMMIT;
```

任何一方修改內容，雜湊改變，雙方確認自動取消，防止最後一刻換貨。

**每日對帳**：帳本總和必須等於餘額；裝備數目＝產生 − 銷毀；發現差異立即凍結相關帳號的交易並告警。

**測試**：以隨機中斷、重送、並行的方式執行 10 萬次交易，總量必須守恆。未通過不得開放市場。

---

## 13. 後台、活動與版本更新

| 模組 | 功能 |
| --- | --- |
| 玩家查詢 | 角色、裝備來歷、帳本時間線 |
| 補償 | 只能經郵件發放；超過門檻需兩人批准；全部寫入 `gm_log` |
| 活動排程 | 以設定檔描述（時間、地圖、倍率、獎勵），可預覽及一鍵停止 |
| 功能開關 | 每個新系統可即時關閉，例如發現複製漏洞時立即停市場 |
| 數值熱更 | 掉率、PK 系數等以版本化設定發佈，房間下次重開生效 |
| 監控 | 每次更新時間、在線、錯誤率、貨幣增量、PK 離線率 |
| 處分 | 警告、禁言、禁交易、封禁，附理由與申訴 |

**版本兼容**：連線時交換協定版本。伺服器同時接受目前及上一版，再舊則提示重新載入。客戶端檔名使用內容雜湊，解決新舊檔案混雜。

**安全**：全部輸入檢查範圍；移動速度超出容許值即拉回；冷卻以伺服器為準；登入、市場、聊天分開限流；密鑰只放伺服器環境變數；聊天需要字詞過濾、封鎖及舉報；提供刪除帳號，以符合私隱要求。

---

## 14. 每月成本

### 假設

- 在線人數指**高峰同時在線**，平均為高峰一半。
- 每人平均下行 5 KB/秒（原型：野外 1.1，百人混戰 14.2，混合後加協定開支）。
- CPU 按原型結果 × 4。
- 單價採 DigitalOcean 新加坡及 Supabase 公開價，2026 年 12 月以搜尋方式核對，**未能直接打開價目頁**，落單前請再確認。匯率 1 USD = 7.8 HKD。
- **不包括**人手、客服、美術、應用商店、支付手續費、法律與推廣。實際上人手才是最大成本。

| 高峰在線 | 遊戲及 API 主機 | 資料庫及登入 | 快取 | 備份 | 負載平衡 | 監控及域名 | 流量 | **合計 USD** | **合計 HKD** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 10 | 12 | 0 | 0 | 9 | 0 | 1 | 0 | **22** | **168** |
| 100 | 24 | 25 | 0 | 12 | 0 | 1 | 0 | **62** | **485** |
| 500 | 72 | 30 | 15 | 27 | 12 | 21 | 0 | **177** | **1,377** |
| 1,000 | 216 | 147 | 60 | 53 | 12 | 31 | 0 | **519** | **4,048** |
| 10,000 | 1,200 | 758 | 240 | 290 | 36 | 176 | 0 | **2,700** | **21,060** |

**配置**

| 在線 | 主機 | 資料庫 |
| --- | --- | --- |
| 10 | 1 核 2 GB 一部，全部服務同機 | Supabase 免費版（沒有備份，只供測試） |
| 100 | 2 核 4 GB 一部 | Supabase Pro |
| 500 | 2 核 4 GB 遊戲機 × 2，API × 1 | Supabase Pro + Small 運算 |
| 1,000 | 4 核 8 GB 運算型 × 2，API × 2 | 託管 PostgreSQL 主備各一（4 GB） |
| 10,000 | 4 核 8 GB 運算型 × 12，API × 4 | 主、備、唯讀各一（16 GB） |

預計流量為 0.06、0.6、3.1、6.3、62.7 TB，全部在主機套餐包含的額度內；超出部分每 GB 約 US$0.01。

**估算誤差**：100 人或以下 ±20%，1,000 人 ±35%，10,000 人 ±50%。大規模時實際瓶頸通常是資料庫與熱點地圖，必須以壓力測試修正。

### 擴展觸發點

| 訊號 | 行動 |
| --- | --- |
| 主機 CPU 高峰持續超過 60% | 加一部遊戲機 |
| 單次更新時間 95 百分位超過 25 毫秒 | 該圖降低上限或分流 |
| 資料庫連線超過七成 | 加連線池，再升級 |
| 資料庫寫入延遲超過 20 毫秒 | 分拆帳本與聊天紀錄 |

---

## 15. 人數不足時的世界

1. 每張圖維持最少 12 名活動者：真人 → 殘影 → 電腦。
2. 事件集中：任何時候最多兩張圖有大型事件，全服可一鍵前往。
3. 首領刷新時間按在線人數調整，不會無人問津。
4. 介面老實標示「真人／殘影／電腦」。假扮真人一旦被發現，信任會崩潰。
5. 在線低於 60 人時，攻城自動改為 10 對 10 加電腦軍團。

---

## 16. 落地次序

| 階段 | 內容 | 通過標準 |
| --- | --- | --- |
| 前置（V18–V20 同步進行） | 引擎轉 ES 模組、固定步長、合併 AI、`Fighter` 介面、傳輸層抽象 | 單機行為不變，全部測試通過 |
| V21 原型 | 登入、一張圖、移動、打怪、聊天、角色保存 | 40 個機器人加 5 部真機，30 分鐘無崩潰；真機往返時間中位低於 90 毫秒 |
| V22 | 真人 PK、組隊、掉落、重連、殘影同場 | 100 個機器人同屏，95 百分位更新少於 25 毫秒；隨機斷線測試零裝備遺失 |
| V23 | 行會、市場、攻城、排行 | 10 萬次交易守恆；50 對 50 攻城演習三次 |
| V24 | 後台、賽季、遷移、正式營運 | 兩週公開測試，零 P0 |

---

## 資料來源

- [Cloudflare Durable Objects 價格](https://developers.cloudflare.com/durable-objects/platform/pricing/) · [限制](https://developers.cloudflare.com/durable-objects/platform/limits/) · [Workers 價格（靜態檔案免費）](https://developers.cloudflare.com/workers/platform/pricing/)
- [DigitalOcean Droplet 價格](https://www.digitalocean.com/pricing/droplets) · [託管資料庫](https://www.digitalocean.com/pricing/managed-databases) · [備份](https://www.digitalocean.com/pricing/backups)
- [Supabase 價格](https://supabase.com/pricing.md)
- [Colyseus 房間](https://docs.colyseus.io/room) · [重連](https://docs.colyseus.io/room/reconnection) · [擴展](https://docs.colyseus.io/scalability)
- [Nakama 基準測試](https://heroiclabs.com/docs/nakama/getting-started/benchmarks/)
