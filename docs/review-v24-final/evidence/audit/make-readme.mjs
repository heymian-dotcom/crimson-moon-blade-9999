// 產生 evidence/README.md，並核對資料夾內每個腳本都有列出、每個列出的腳本都存在。
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {severe} from './bugs-1.mjs'
import {minor} from './bugs-2.mjs'
const here=new URL('../',import.meta.url),read=f=>readFileSync(new URL(f,here),'utf8'),D=f=>JSON.parse(read('data/'+f)),ls=d=>readdirSync(new URL(d,here))
const v=D('verify-24.1.json').總計,t=D('trial/verify-24.1.json').總計
// [檔案, 用途, 用法（省略＝不用參數）, 引用文件]
const groups=[
['戰鬥、手感、對戰',[
 ['01-attack-feel.cjs','同一目標每分鐘普攻次數，V18.0／正式 V18.1／V24 對照','','05'],
 ['18-combat-rules.cjs','V18.1 驗收項目獨立驗證，分 A 至 F 六段','<A｜B｜C｜D｜E｜F>','05'],
 ['45-knockback.cjs','擊退次數及擊殺速度，三張地圖各十個種子','<職業>','05'],
 ['49-guard-standard.cjs','野外、爭王、六王試煉的完美格擋及極限閃避時間窗','','05、08'],
 ['06-pk-matrix.cjs','開紅及決鬥勝率：職業 × 戰力比 × 打法','<職業> <每格場數> [神器]','05'],
 ['40-pk-calibrate.cjs','開紅校準試算，只改記憶體','<職業> <場數> …','05'],
 ['41-duel-calibrate.cjs','決鬥校準試算，只改記憶體','<職業> <場數> <氣血倍率> <傷害倍率>','05'],
 ['04-control-pk.cjs','冰封時間、精英鎖控。**決鬥部分選錯了對手，沒有參考價值，以 06 為準**','','06'],
 ['34-ai-behaviour.cjs','電腦玩家會不會逃、集火、召援、執裝、搶王','','05、07'],
 ['51-pk-step.cjs','開發者 PK 基準為何只得約 24%：步長、模組逐樣試','[每格場數]','05'],
 ['52-kill-rate.cjs','親手玩對全自動的清怪速度，三個版本','[職業] [分鐘] [種子數]','02、05'],
 ['57-execute-gate.cjs','第二章突破條件「處決一次」，普通玩法做不做到','[種子數] [職業]','02、03'],
 ['58-dodge-out.cjs','瞬步離開紅圈算不算完美閃避','','02、03'],
 ['68-natural-fights.cjs','**用自然成長存檔**量開紅、決鬥、攻城、守城勝率。難度結論以此為準','street｜duel｜siege｜defend <職業> <每格場數> [存檔]','02、05'],
 ['69-real-power.cjs','同一戰力比，自然角色實際輸出比砌裝角色高多少','','03、05'],
 ['70-standard-hero.cjs','砌裝角色的勝率為何與自然存檔相差甚遠','[每格場數]','02、05'],
 ['71-new-duel.cjs','Lv.1 新角色的決鬥勝率','[每格場數]','05']]],
['行會與攻城',[
 ['12-siege.cjs','攻城勝率：打法 × 難度 × 三種裝備水平','<每格場數> [職業] [角色 0-2]','05'],
 ['42-siege-calibrate.cjs','攻城校準試算。檔名有 `-fine` 的數據用「裝備落後」角色','<場數> <職業> <難度> <倍率>','05'],
 ['33-defend-weak.cjs','守城勝率','','05'],
 ['32-fort.cjs','一夜築城的實際影響','<場數> <攻｜守>','05'],
 ['46-siege-farm.cjs','同一角色一日連打十場，獎勵會否無限累積','<場數> <職業> [難度]','05']]],
['神器、詞綴、裝備、經濟',[
 ['02-relics.cjs','36 件神器逐件實測：清怪、首領、觸發率、覺醒','','06'],
 ['03-relic-defects.cjs','針對性測試：所寫條件下有沒有真的生效','','06'],
 ['50-relic-charge.cjs','「蓄雷靈鏈」與蓄力斬共用冷卻','','03'],
 ['05-affixes.cjs','24 種詞綴 × 三職業','','06'],
 ['26-mutation.cjs','逐件拿走神器效果，看現有測試能否發現','','06'],
 ['27-schools.cjs','八大流派清怪及首領效率','','06'],
 ['13-drops.cjs','各來源的品階及詞綴','','06'],
 ['39-grade-source.cjs','一小時內神裝及至尊來自哪裏','','06'],
 ['29-gold-flow.cjs','金幣收入與支出','<a｜b｜c>','06'],
 ['07-duel-farm.cjs','新角色十分鐘只做決鬥，得到多少裝備','','05'],
 ['09-delve.cjs','赤月深入：神器速度、撤離風險','','07'],
 ['17-delve-collect.cjs','輪流換地圖，多久集齊神器','','07'],
 ['47-delve-rules.cjs','深入、護鏢、宣戰九條防刷規則','','05、07'],
 ['60-loadout.cjs','「一鍵最強」及自動換裝，與真正最佳配搭差多少','<存檔資料夾> …','03、06'],
 ['63-promise.cjs','寫明「必出神裝」的來源，實際得多少件','','02、03、06'],
 ['64-drop-plan.cjs','新掉落表試算，只改記憶體','<小時> <種子數> <方案> …','03、06'],
 ['66-dust-share.cjs','赤魂有多少來自裝備自動回收','','03、06'],
 ['76-elite-move.cjs','精英關現況；另在記憶體試算「精英一交手先出一招」','[種子數] [霸體受傷比例x氣血倍數,…]','04、05、11'],
 ['77-low-health.cjs','親手玩十分鐘，氣血低過一半的時間佔幾多；另拿走自動回血作對照','[分鐘]','04'],
 ['73-idle-gold.cjs','自然存檔掛機的金幣收入及贖金，用來定護鏢獎金及贖金','[分鐘]','03、05']]],
['成長與耐玩',[
 ['08-growth.cjs','由全新角色開始的成長曲線','<職業> <auto｜manual｜mixed> <小時> [種子]','04、06'],
 ['15-afk-stall.cjs','掛機死循環，逐版本找出由哪一版開始','','03'],
 ['36-offline-time.cjs','八小時離線結算要多少秒。**只印出，不寫檔**','<V18.0｜V24> <職業>','08'],
 ['43-novelty.cjs','每小時有多少新事物、有沒有危險','<職業> <模式> <小時> [種子]','04'],
 ['44-thirty-days.cjs','三十日：每日親手四十分鐘加一晚離線','<職業> <日數> [種子]','04'],
 ['55-rules-extra.cjs','離線四成折算、自動升級會不會亂花、二小時上限','[職業]','02、03、06'],
 ['67-player-types.cjs','喜歡 PK、喜歡收藏、高戰力老玩家三類的時間點','pk｜old <職業>｜collect','04']]],
['首領、地圖、世界',[
 ['10-bosses.cjs','24 隻新首領的招式指紋及實戰','','07'],
 ['16-boss-behaviour.cjs','首領會不會移動、追擊；電腦行會會不會先開打','','07'],
 ['11-world.cjs','八事件、四天氣及四項世界狀態，有沒有改變玩法','','07'],
 ['28-map-tour.cjs','36 張野外、36 個副本逐張巡查','','07'],
 ['53-difficulty.cjs','五層難度：普通怪、精英、新首領、六王','<A｜B> [種子數]','02、07'],
 ['56-boss-natural.cjs','用自然成長存檔再打一次 24 隻首領','[種子數]','02、07'],
 ['61-outlands.cjs','異境十八張逐張實際打一次','[種子數]','02、07']]],
['存檔與舊問題',[
 ['14-saves.cjs','V18.0、正式 V18.1、V24 來回升降級；未來裝備','','02、03'],
 ['31-class-switch.cjs','來回轉職十次，裝備逐件核對','','02'],
 ['19-old-bugs.cjs','舊 BUG_REPORT 可用引擎重驗的項目','','03'],
 ['37-gap-checks.cjs','補測零碎項目','<A｜B｜C｜D 職業｜E>','02、05'],
 ['30-shadow.mjs','殘影配對：同時上傳、舉報、過濾','','03'],
 ['62-test-clock.cjs','倉庫自己的測試會不會隨日期變紅','[日數] [半小時格數] [檔案]','02、03'],
 ['65-engine-same.cjs','V19.0 引擎整理前後，同一種子的結果是否相同','[掛機分鐘] [PK 場數] [攻城場數]','02'],
 ['74-changes-json.mjs','開發者改動清單與提交歷史逐版比較','','02'],
 ['75-chain-damage.cjs','九條職業連鎖：連着放與隔開放的總傷害，六個種子平均','<版本標籤>','05、03']]],
['多人',[
 ['20-mp-functions.mjs','44 項功能，真實 WebSocket 客戶端','','09'],
 ['21-mp-latency.mjs','延遲下的格擋成功率','','09'],
 ['22-mp-bandwidth.mjs','流量由甚麼組成，幾種改法的試算','','09'],
 ['23-mp-crash.mjs','強制終止、隨機斷線後核對帳本','','09'],
 ['24-mp-capacity.mjs','伺服器與機械人分開程序的容量測試','','09'],
 ['25-mp-siege.mjs','四十人攻城、拖延、重複領獎、一萬次登入登出','','09'],
 ['35-cost-model.mjs','每月成本估算','','09'],
 ['38-tick-guard.mjs','一步出錯會不會全服停機','','03、09'],
 ['48-mp-backups.mjs','有沒有定時備份，備份能否開啟','','03、09'],
 ['54-mp-extra.mjs','怪物同步、世界首領分獎、雙方攻城打到結算、對帳、市場及面交過期','','02、09'],
 ['59-mp-escape.mjs','對戰或首領戰中途斷線會怎樣','','02、09'],
 ['72-shared-code.cjs','單機規則有多少可以與伺服器共用（粗略估計）','','09']]],
['瀏覽器（`browser/`）',[
 ['browser/b1-afk-stall.cjs','死循環在畫面上是甚麼樣','','03'],
 ['browser/b2-monkey.cjs','隨機操作','<種子> <秒>','08'],
 ['browser/b3-first-load.cjs','首次下載量','[版本目錄] [Mbps]','08'],
 ['browser/b4-slow-net.cjs','慢網絡入場時間線（只限 Chromium）','<版本目錄> <Mbps>','08'],
 ['browser/b5-controls.cjs','六個視窗的按鈕大小、重疊、選單層數','[版本目錄]','08'],
 ['browser/b6-touch.cjs','雙手操作及蓄力手勢','<se｜i15｜max｜i15_land> <減速倍數> [職業] [滑動次數]','08'],
 ['browser/b7-old-bugs.cjs','亮屏、圖片記憶體、離線計算出錯','<wake｜worker｜memory> [版本目錄]','03、08'],
 ['browser/b8-shots.cjs','截圖','<組別> [版本目錄]','08'],
 ['browser/b9-battle-shots.cjs','首領、PK、攻城、圖鑑截圖','<bosses｜swing｜pk｜siege｜books｜crown>','08'],
 ['browser/b10-two-players.mjs','兩個獨立瀏覽器加十二個機械人登入本機多人版，並截圖。截圖資料夾要先建立','','09'],
 ['browser/b11-pause-resume.cjs','命中停頓、切走返回、切換地圖及職業','','08'],
 ['browser/b12-overlap.cjs','介面互相遮擋','','08'],
 ['browser/b13-interpolate.cjs','畫面插值、死亡消失方式','','05'],
 ['browser/b14-atlas.cjs','世界地圖、深入、築城、洗練選單截圖','','08'],
 ['browser/b15-hud-map.cjs','搖桿離邊距離、按鈕座標','','08'],
 ['browser/b16-upgrade-copy.cjs','升級前自動備份五項規則','','11'],
 ['browser/b17-first-look.cjs','慢網絡：由按下「進入江湖」到見到主角要多久','<Mbps> <職業>','08、11'],
 ['browser/b18-response.cjs','由碰到螢幕到出招、扣血、走動要多少毫秒（只限 Chromium）','[版本目錄] [職業] [次數]','05、08'],
 ['browser/b19-frame-rate.cjs','兩個版本輪流量野外、開紅、攻城幀率','<舊版目錄> <新版目錄> [輪數] [秒]','08'],
 ['browser/b20-long-idle.cjs','真實時間連續掛機，逐分鐘記錄記憶體及幀率（只限 Chromium）','[版本目錄] [分鐘] [職業]','08'],
 ['browser/b21-daily-blade.cjs','今日一刀：三次上限、翌日重設、重新載入','','02'],
 ['browser/b22-chain-cast.cjs','左手推搖桿，右手連續放招；未就緒時有沒有提示（只限 Chromium）','[職業] [減速倍數]','03、08'],
 ['browser/b23-cross-browser.cjs','Chromium 與 WebKit 互相匯入存檔，逐欄比較','<存檔.json> [V18.0 目錄] [正式 V18.1 目錄]','02']]]
]
const listed=groups.flatMap(g=>g[1].map(r=>r[0])),tools=['lib.cjs','bot.cjs','out.mjs','fake-clock.cjs','verify-24.1.mjs','browser/web.cjs']
const actual=[...ls('.').filter(f=>/\.(cjs|mjs)$/.test(f)),...ls('browser').filter(f=>/\.(cjs|mjs)$/.test(f)).map(f=>'browser/'+f)]
for(const f of actual)if(!listed.includes(f)&&!tools.includes(f))throw Error('README 沒有列出 '+f)
for(const f of [...listed,...tools])if(!actual.includes(f))throw Error('README 列出但不存在 '+f)
for(const g of groups)for(const r of g[1])if(r.length!==4||!r[3])throw Error('欄位不齊 '+r[0])
if(new Set(listed).size!==listed.length)throw Error('重複列出')
const logs=ls('logs');const log=n=>{const f=logs.find(x=>x.startsWith(n));if(!f)throw Error('沒有紀錄 '+n);return `[紀錄](logs/${f})`}
const passed=n=>{const t=read('logs/'+logs.find(x=>x.startsWith(n+'-'))),k=x=>+t.match(new RegExp('^# '+x+' (\\d+)','m'))[1];if(k('fail')||k('pass')!==k('tests'))throw Error(n+' 有失敗');return `${k('pass')}／${k('tests')}`}
const total=[...severe,...minor].length,files=[...new Set(ls('trial-patches').filter(f=>f.endsWith('.patch')).flatMap(f=>[...read('trial-patches/'+f).matchAll(/^diff --git a\/(\S+)/gm)].map(m=>m[1])))]
const patches=ls('trial-patches').filter(f=>f.endsWith('.patch')).sort()
const doc={'02':'02_VERSION_AUDIT','03':'03_BUG_REPORT','04':'04_GAMEPLAY_REVIEW','05':'05_COMBAT_AND_PVP','06':'06_EQUIPMENT_AND_ECONOMY','07':'07_BOSS_AND_WORLD','08':'08_MOBILE_AND_PERFORMANCE','09':'09_MULTIPLAYER_REVIEW','11':'11_ROAD_TO_V30'},cite=s=>s.split('、').map(k=>`[${k}](../${doc[k]}.md)`).join('、')
const o=`# 覆核證據

> 覆核日期：2026-12-28。遊戲程式：\`2dcc379\`（V24），文件 \`223654c\`。
> 本資料夾只有測試腳本、數據、紀錄、截圖、參考修補檔。**沒有改動任何遊戲檔案，沒有連接正式網站，沒有使用真實玩家存檔。**
> 本頁由 [audit/make-readme.mjs](audit/make-readme.mjs) 產生，並核對每個腳本都有列出。

## 目錄

| 位置 | 內容 |
| --- | --- |
| \`*.cjs\`、\`*.mjs\` | ${listed.filter(f=>!f.startsWith('browser/')).length} 個引擎及伺服器測試 |
| \`browser/\` | ${listed.filter(f=>f.startsWith('browser/')).length} 個真瀏覽器測試 |
| [\`verify-24.1.mjs\`](verify-24.1.mjs) | V24.1 一句指令驗收 |
| \`data/\` | V24 實測結果（JSON） |
| \`data/natural/\` | 三職業由第一級自然玩出來的存檔（十分鐘至十小時），量難度一律用它 |
| \`data/trial/\` | 套用 ${patches.length} 份修補檔之後的結果。**不是 V24 的表現** |
| \`trial-patches/\` | ${patches.length} 份參考修補檔，合共改 ${files.length} 個檔案。**未套用到遊戲** |
| \`logs/\` | 指定測試的原始輸出 |
| \`shots/\` | ${ls('shots').length} 張截圖 |
| \`audit/\` | 各份文件的資料檔及產生器 |
| [\`FINDINGS_LOG.md\`](FINDINGS_LOG.md) | 補測過程逐項紀錄：每個數字由哪個腳本、哪個角色量出來 |
| [\`CHECKLIST.md\`](CHECKLIST.md) | 初稿寫好後，獨立核對者提出的意見及處理結果 |

## 測試環境

| 項目 | 內容 |
| --- | --- |
| 電腦 | 四核、15 GB 記憶體的 Linux 雲端測試機，沒有顯示卡 |
| Node | 22.24.0。另用 22.12.0、22.15.1、22.16.0 執行多人測試，見 [V24-55](../03_BUG_REPORT.md#v24-55)。GitHub Actions 用 Node 24 |
| Chromium | 159.0.8154.112（Playwright 1.63.0），手機尺寸及觸控為模擬 |
| WebKit | 26.6（Playwright 官方 1.63.0 映像），桌面 Linux 引擎。**不等於真機 iPhone Safari** |
| 真機 | **沒有。** 所有 iPhone、Android 項目未測試 |
| 伺服器 | 只聽 \`127.0.0.1\`，資料庫放臨時資料夾，每次用完刪除 |
| 存檔 | 全部由腳本即時建立的虛構角色 |

## 怎樣重跑

\`\`\`bash
# 在倉庫根目錄。需要完整 git 歷史，因為部分腳本會讀 V18.0 及正式 V18.1
npm ci
export MOON_ROOT=$PWD MOON_OUT=/tmp/moon-check MOON_SHOTS=/tmp/moon-check/shots NODE_PATH=$(npm root -g)
mkdir -p $MOON_SHOTS
node docs/review-v24-final/evidence/15-afk-stall.cjs
\`\`\`

| 環境變數 | 作用 |
| --- | --- |
| \`MOON_ROOT\` | 被測的遊戲目錄。不設定就是本倉庫 |
| \`MOON_OUT\` | 結果寫到哪裏。**不設定會蓋過覆核原始數據** |
| \`MOON_SHOTS\` | 截圖寫到哪裏 |
| \`WEBKIT=1\` | 改用 WebKit（b1、b2、b3、b5、b6、b10、b11、b16、b19、b21；b23 兩個引擎都用） |
| \`FAKE_NOW\` | 固定起始日期（毫秒），配合 \`NODE_OPTIONS="-r <本目錄>/fake-clock.cjs"\`。**在 V24 原版跑 \`npm test\` 前建議設為 1798430400000**，否則每六日有三日會因珍獸輪換失敗一條，見 [V24-52](../03_BUG_REPORT.md#v24-52)。套用第 00 份修補之後不用再設。不可設成將來的日期，否則 \`npm run accept\` 的離線收益一條會假失敗，因為瀏覽器仍用真時間 |
| \`TAG\` | 檔名加標記，比較舊版時用 |
| \`FIX_STALL=1\` | 在記憶體修好死循環（08、43、44）。V24.1 修好之後，會報「找不到源碼片段」，屬正常，不用再設 |
| \`LAG=1\` | 42 改用裝備落後的角色 |

大部分腳本使用固定種子及固定時鐘，重跑結果逐字相同。涉及真實時間的（瀏覽器、伺服器、容量）會有輕微上落。

## 測試結果

### 指定測試

全部在乾淨複本執行，由 \`npm ci\` 開始。

| 指令 | V24 結果 | 套用修補檔之後 |
| --- | --- | --- |
| \`npm ci\` | 49 個套件，0 個漏洞　${log('01')} | — |
| \`npm test\` | 216／216　${log('02')} | ${passed('t02')}　${log('t02')} |
| \`npm run net\` | 9／9　${log('03')} | ${passed('t03')}　${log('t03')} |
| \`npm run conservation\` | 100,000 次，差異 0　${log('04')} | 差異 0　${log('t04')} |
| \`node tools/bench/saves-v24.cjs\` | 14 個版本全部來回通過　${log('05')} | 相同　${log('t05')} |
| \`node docs/review-v17/evidence/save-compat.cjs\` | 10 個歷史版本全部通過　${log('06')} | 相同　${log('t06')} |
| \`npm run accept\`（Chromium） | 49／49 及 92／92　${log('07')} | 49／49 及 92／92　${log('t07')} |
| \`WEBKIT=1 npm run accept\` | 49／49 ${log('08')} 及 92／92 ${log('09')} | 49／49 及 92／92　${log('t08')} |
| \`node tools/bench/pk.cjs 80\` | 亂按 0／0／25／100／100%，識玩 33／95／99／100／100%　${log('10')} | — |
| \`node tools/bench/room.mjs 40 1800\` | 通過。4,348,766,521 位元組，重連 10 次　${log('11')} | — |
| \`node tools/bench/room.mjs 100 40\` | 通過。559,306,065 位元組，重連 25 次　${log('12')} | — |
| \`node tools/frame-rate.cjs\`（同機幀率比較） | V18.0 對 V24 ${log('13')}；正式 V18.1 對 V24 ${log('14')}；V24 對 V24，即工具誤差 ${log('16')} | V24 對試行版 ${log('15')} |

V24 一欄用固定日期執行。試行版一欄用真實時鐘，在香港 12 月 29 日執行，即未修正時會變紅的日子；多出的 ${parseInt(passed('t02'))-216} 條是第 08 及 14 份修補附的新測試。試行版另有七個舊測試檔的前提已按新規則更新，見 [12 第 4.2 節](../12_CODEX_HANDOFF.md#42-要跟規則更新的舊測試)。

### 全部通過，為甚麼仍有 ${total} 個問題

- 守恆模擬只有兩個帳號、一件裝備、單一執行緒。
- 開發者的 PK 基準只測戰士街頭開紅，用砌出來的角色，而且每步 1/30 秒，正式遊戲是 0.05 秒。真實成長的角色同級亂按勝 88% 至 100%。
- 36 件神器各有一條測試，但逐件拿走效果之後，沒有一條測試發現（\`26-mutation.cjs\`）。
- 沒有一條測試會檢查連續掛機數小時後仍有擊殺，所以死循環由 V18.3 一直留到 V24。

### 失敗分類

| 類別 | 情況 | 處理 |
| --- | --- | --- |
| **遊戲問題** | 掛機十小時模擬，約 3.2 小時後擊殺歸零 | [V24-01](../03_BUG_REPORT.md#v24-01) |
| 遊戲問題 | 九條防刷規則全部不合格 | [V24-05](../03_BUG_REPORT.md#v24-05)、[V24-06](../03_BUG_REPORT.md#v24-06) |
| 遊戲問題 | 伺服器一步出錯，全服停機；沒有定時備份 | [V24-10](../03_BUG_REPORT.md#v24-10)、[V24-13](../03_BUG_REPORT.md#v24-13) |
| 遊戲問題 | 延遲 300 毫秒時格擋只有 31% 成功 | [V24-36](../03_BUG_REPORT.md#v24-36) |
| 遊戲問題 | \`verify-24.1.mjs\` 在 V24：合格 ${v.合格}、不合格 ${v.不合格} | 逐項見 [12 第 5.1 節](../12_CODEX_HANDOFF.md#51-一句指令) |
| **測試環境問題** | WebKit 首次執行，八組頁面崩潰（通過 3／11） ${log('x-webkit')} | 測試機欠缺圖形及影音程式庫。在隔離目錄補齊後重跑，49／49 及 92／92 |
| 測試環境問題 | WebKit 沒有多點觸控注入，也不能限速 | 只派發兩個指標事件；慢網絡只測 Chromium，已註明 |
| 測試環境問題 | 沒有顯示卡，幀率由處理器繪圖 | 只作同機比較，不代表手機幀率 |
| **測試腳本問題**（覆核者自己的） | 04 的決鬥部分選了最弱對手 | 改用 06 的數字 |
| 測試腳本問題 | 29a 初版用了已有裝備的角色 | 改由全新存檔開始，數字已更新 |
| 測試腳本問題 | 18-C、27 沒有固定時鐘，每次略有不同 | 已固定 |
| 測試腳本問題 | 45 初版只用一個種子，上落約一成 | 改為十個種子平均 |
| 測試腳本問題 | 25 在登入後五秒保護期內開始攻擊，自行中斷 | 先推進六秒 |
| 測試腳本問題 | 12、33 的 Lv.70 角色沒有設章節，加了資格後被拒 | 設為已突破兩章；被拒時寫「不可報名」 |
| 測試腳本問題 | 54 的攻城一段在登入庇護未完結時就報名。庇護中不可報名是第 08 份修補的新規則，所以試行版其中一場沒有人參戰 | 先推進一步才報名，並加一場必定打滿二十五分鐘的情景；V24 及試行版都已重跑 |
| 測試腳本問題 | 48 把資料庫的暫存檔也當成備份 | 只檢查 \`.db\` |
| 測試腳本問題 | 49 初版用錯六王試煉的步進函數 | 已改正 |
| 測試腳本問題 | 幀率比較第一次執行，臨時網頁伺服器沒有把 \`.mjs\` 當成程式檔，頁面記錄了錯誤，工具即時停止 | 改用 \`python3 -m http.server\`，見 [12 第 5.3 節](../12_CODEX_HANDOFF.md#53-效能) |
| **測試腳本問題**（開發者的） | \`npm test\` 內珍獸一條隨香港日期輪換，每六日有三日失敗 | [V24-52](../03_BUG_REPORT.md#v24-52)。本次用固定日期重跑，216／216 |
| 測試腳本問題（開發者的） | \`package.json\` 寫 Node 22.12 可用，實際要 22.16 | [V24-55](../03_BUG_REPORT.md#v24-55) |
| 測試腳本問題（開發者的） | \`tools/frame-rate.cjs\` 用第一級角色。V24.1 加了資格限制之後，會量不到攻城及開紅 | 第 00 份修補已改 |
| 測試腳本問題（覆核者自己的） | 初期用「砌裝標準角色」校準難度，與真實玩家相差甚遠 | 難度結論全部改用自然存檔（68），舊數字已註明「砌裝角色」 |

## V24.1 驗收結果

| | 合格 | 不合格 | 要人手核對 |
| --- | --- | --- | --- |
| V24 原版 [數據](data/verify-24.1.json) | ${v.合格} | ${v.不合格} | ${v.要人手核對} |
| 試行版 [數據](data/trial/verify-24.1.json) | ${t.合格} | ${t.不合格} | ${t.要人手核對} |

- V24 原版的「三職業掛機十小時」使用先前同一腳本、同一種子的數據（\`08-growth-*-auto-10h.json\`）；戰士及法師重跑過一次，逐字相同。
- 標準定稿之後，入場、多人攻城、伺服器遇錯、測試日期四項有改動。V24 原版只重跑這四項，其餘沿用同一日較早的完整執行；試行版則全部重跑。
- 測試日期一項要讀 \`tests/field-kings.cjs\` 的固定日期，試行版是在會變紅的日子（香港 12 月 29 日）執行。

## 腳本一覽

除特別註明，結果寫到 \`data/\` 內同編號的 JSON。

${groups.map(([name,rows])=>`### ${name}

| 腳本 | 用途 | 參數 | 引用 |
| --- | --- | --- | --- |
${rows.map(([f,use,arg,at])=>`| [\`${f.replace('browser/','')}\`](${f}) | ${use} | ${arg?'`'+arg+'`':'—'} | ${cite(at)} |`).join('\n')}`).join('\n\n')}

共用工具：[\`lib.cjs\`](lib.cjs) 在記憶體載入遊戲引擎，[\`bot.cjs\`](bot.cjs) 是會格擋、閃避、放技能的程式玩家，[\`out.mjs\`](out.mjs) 統一輸出位置，[\`browser/web.cjs\`](browser/web.cjs) 開本機靜態伺服器。

## 參考修補檔

${patches.map(f=>`- [${f}](trial-patches/${f})`).join('\n')}

依次序套用。只在隔離複本試過，沒有套用到遊戲，亦未經擁有者試玩。使用方法見 [12 第 4 節](../12_CODEX_HANDOFF.md#4-v241-逐步做法)。

## 重新產生文件

\`\`\`bash
cd docs/review-v24-final/evidence/audit
node score.mjs                 # 重算完成度
for n in 02 03 04 05 06 07 08 09 10 11 12 01 readme; do node make-\$n.mjs; done   # 01 亦會產生 FINAL_REVIEW_V24.md
node make-11.mjs --check       # 只核對路線圖有沒有遺漏。設 V181=<正式 V18.1 目錄> 會同時核對該版行號
node check-links.mjs           # 檢查所有連結、錨點、截圖
\`\`\`

## 限制

- 程式玩家不會學習，不會厭倦，也不會失手。勝率與真人必定有出入。
- 三十日、十小時等結果全部是加速模擬，不是真實遊玩。
- 容量測試的伺服器與機械人在同一部電腦，沒有真實網絡延遲。
- 每月成本是估算，沒有真實營運數據。
`
writeFileSync(new URL('README.md',here),o);console.log('README.md',o.split('\n').length,'行，腳本',listed.length)
