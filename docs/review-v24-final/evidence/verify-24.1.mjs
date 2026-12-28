// V24.1 一次過驗收：同時執行多個覆核腳本，再逐項列出合格與否。
// 在 V24 上執行，大部分應該不合格；V24.1 完成後應該全部合格。標準寫在每項的 want，不可為了通過而改。
// 用法：MOON_ROOT=<遊戲目錄> node verify-24.1.mjs [--quick] [--only=2,3] [--jobs=3] [--no-browser]
//   --quick       場數減少，約三分之一時間。勝率只供參考，交貨前要跑完整一次
//   --only=2,3    只驗收 24.1-2 及 24.1-3
//   --no-browser  略過瀏覽器項目，會標示「未執行」，不算合格
// 結果寫到 MOON_OUT（預設是系統暫存資料夾），不會蓋過覆核的原始數據。需要完整 git 歷史（15、01、18、14 會讀舊版本）。
import {spawn,execFileSync} from 'node:child_process'
import {readFileSync,mkdirSync,readdirSync,existsSync,writeFileSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const here=dirname(fileURLToPath(import.meta.url)),args=process.argv.slice(2),flag=n=>args.includes('--'+n),opt=(n,d)=>args.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]??d
const root=resolve(process.env.MOON_ROOT||join(here,'../../..')),dir=resolve(process.env.MOON_OUT||join(tmpdir(),'moon-verify')),quick=flag('quick'),only=opt('only','').split(',').filter(Boolean).map(Number)
mkdirSync(join(dir,'shots'),{recursive:true})
const env={...process.env,MOON_ROOT:root,MOON_OUT:dir,MOON_SHOTS:join(dir,'shots')};for(const k of ['TAG','FIX_STALL','WEBKIT'])delete env[k]
if(!env.NODE_PATH)try{env.NODE_PATH=execFileSync('npm',['root','-g'],{encoding:'utf8',shell:process.platform==='win32'}).trim()}catch{}

const jobs=[0,1,2],name=['戰士','法師','道士'],P=s=>parseFloat(s),D=quick?12:40,A=quick?4:16,base=f=>JSON.parse(readFileSync(join(here,'data',f),'utf8'))
const J=f=>JSON.parse(readFileSync(join(dir,f),'utf8')),like=re=>J(readdirSync(dir).filter(f=>re.test(f))[0]??'沒有輸出檔')
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,passed=rows=>({got:`${rows.filter(r=>r.合格==='合格').length}／${rows.length} 行合格${rows.some(r=>r.合格!=='合格')?'，不合格：'+rows.filter(r=>r.合格!=='合格').map(r=>r.規則||r.情況||r.項目||[r.模式,r.招式].join('')).join('、'):''}`,ok:rows.every(r=>r.合格==='合格')})
const duel=(who,style)=>jobs.map(j=>J(`06-pk-matrix-${j}.json`).find(r=>r.場景==='決鬥・'+who&&r.打法===style)),cells=(rows,k)=>rows.map(r=>P(r[k])),siege=(j,kit,diff,style)=>P(J(`12-siege-${j}-${kit}.json`).find(r=>r.難度===diff&&r.打法===style).勝率)
const S=(...a)=>a.join(' '),pk=jobs.map(j=>S('06-pk-matrix.cjs',j,D)),wars=jobs.flatMap(j=>[S('12-siege.cjs',quick?2:6,j,0),S('12-siege.cjs',A,j,2)])
// 每項：任務、檢查、要執行的腳本、標準、判斷
const plan=[
 [1,'達標尾王門口掛機三百秒',['15-afk-stall.cjs'],'重新入圖 ≤20 次，擊殺 ≥150',()=>{const r=J('15-afk-stall.json').逐版本.filter(x=>x.版本.startsWith('目前程式'));return {got:r.map(x=>`入圖 ${x.重新入圖次數}、擊殺 ${x.擊殺}`).join('；'),ok:r.length>0&&r.every(x=>x.重新入圖次數<=20&&x.擊殺>=150)}}],
 [1,'三職業掛機十小時',jobs.map(j=>S('08-growth.cjs',j,'auto',quick?5:10)),'每段每分鐘擊殺都多於 20',()=>{const r=jobs.map(j=>Math.min(...J(`08-growth-${j}-auto-${quick?5:10}h.json`).rows.slice(1).map(x=>x['擊殺/分'])));return {got:'最低 '+r.join('／'),ok:r.every(x=>x>20)}}],
 [2,'新角色十分鐘只做決鬥',['07-duel-farm.cjs'],'神裝加至尊 ≤1 件',()=>{const r=J('07-duel-farm.json').filter(x=>x.做法==='只做決鬥');return {got:r.map(x=>`${x.職業} ${x.神裝掉落+x.至尊掉落} 件`).join('、'),ok:r.every(x=>x.神裝掉落+x.至尊掉落<=1)}}],
 [2,'決鬥好手，亂撳',pk,'×0.8 ≤15%、×1 為 35 至 65%、×1.4 ≥90%',()=>{const r=duel('好手','亂撳');return {got:['×0.8','×1','×1.4'].map(k=>k+' '+cells(r,k).join('／')).join('；'),ok:cells(r,'×0.8').every(v=>v<=15)&&cells(r,'×1').every(v=>v>=35&&v<=65)&&cells(r,'×1.4').every(v=>v>=90)}}],
 [2,'決鬥好手，識格擋閃避',pk,'×1 ≥90%',()=>{const v=cells(duel('好手','識格擋閃避'),'×1');return {got:v.join('／'),ok:v.every(x=>x>=90)}}],
 [2,'決鬥霸主',pk,'亂撳 ×1 ≤15%；識玩 ×1.4 ≥90%',()=>{const a=cells(duel('霸主','亂撳'),'×1'),b=cells(duel('霸主','識格擋閃避'),'×1.4');return {got:`亂撳 ${a.join('／')}；識玩 ${b.join('／')}`,ok:a.every(x=>x<=15)&&b.every(x=>x>=90)}}],
 [3,'Lv.1 空手攻城',wars,'九種組合全部 0%（不可報名）',()=>{const r=jobs.flatMap(j=>J(`12-siege-${j}-0.json`)).map(x=>P(x.勝率)||0);return {got:`最高 ${Math.max(...r)}%`,ok:Math.max(...r)===0}}],
 [3,'合乎標準角色，霸業攻城',wars,'全自動 ≤15%；亂撳三職業平均 30 至 60%；識玩 ≥85%',()=>{const [a,b,c]=['全自動','亂撳','識玩'].map(s=>jobs.map(j=>siege(j,2,'霸業',s)));return {got:`全自動 ${a.join('／')}；亂撳 ${b.join('／')}；識玩 ${c.join('／')}`,ok:a.every(x=>x<=15)&&mean(b)>=30&&mean(b)<=60&&c.every(x=>x>=85)}}],
 [3,'合乎標準角色，血戰攻城',wars,'亂撳三職業平均 ≥70%；識玩 ≥90%',()=>{const [b,c]=['亂撳','識玩'].map(s=>jobs.map(j=>siege(j,2,'血戰',s)));return {got:`亂撳 ${b.join('／')}；識玩 ${c.join('／')}`,ok:mean(b)>=70&&c.every(x=>x>=90)}}],
 [3,'合乎標準角色，霸業全自動守城',['33-defend-weak.cjs'],'≤50%，Lv.1 不可報名',()=>{const r=J('33-defend.json'),a=P(r.find(x=>x.角色.startsWith('合乎')&&x.難度==='霸業').勝率)||0,b=Math.max(...r.filter(x=>x.角色.startsWith('Lv.1')).map(x=>P(x.勝率)||0));return {got:`${a}%；Lv.1 ${b}%`,ok:a<=50&&b===0}}],
 [3,'同一角色一日連打十場',['46-siege-farm.cjs 10 0'],'每種難度至尊 ≤9 件',()=>{const r=J('46-siege-farm-0.json'),m=Math.max(...r.map(x=>x.至尊));return {got:`最多 ${m} 件`,ok:m<=9}}],
 [4,'深入、護鏢、宣戰九條規則',['47-delve-rules.cjs'],'全部合格',()=>passed(J('47-delve-rules.json'))],
 [4,'新戰士三十分鐘深入',['09-delve.cjs'],'神器 ≤3 件',()=>{const r=Object.entries(J('09-delve.json')).find(([k])=>k.startsWith('全新戰士'))[1];return {got:`打贏 ${r.打贏層數} 層，神器 ${r.神器數} 件`,ok:r.神器數<=3}}],
 [6,'手動與掛機普攻每分鐘',['01-attack-feel.cjs'],'手動 ≥129／117／125，與掛機相差 ≤1%，三種幀率相同',()=>{const all=J('01-attack-feel.json').filter(x=>x.版本==='V24'),n=x=>[x['30fps 次/分'],x['60fps 次/分'],x['120fps 次/分']],m=all.filter(x=>x.操作==='長按手動').map(n),a=all.filter(x=>x.操作==='自動掛機').map(n);return {got:`手動 ${m.map(x=>x[1]).join('／')}，掛機 ${a.map(x=>x[1]).join('／')}`,ok:m.every((x,i)=>x[1]>=[129,117,125][i]&&Math.abs(x[1]/a[i][1]-1)<=.01)&&[...m,...a].every(x=>Math.max(...x)-Math.min(...x)<=1)}}],
 [6,'掛機一小時擊殺，與 V18.0 相比',['18-combat-rules.cjs F'],'相差 ≤10%',()=>{const r=J('18-combat-rules-F.json').掛機擊殺.filter(x=>x.版本==='V24');return {got:r.map(x=>x.相對V18).join('／'),ok:r.every(x=>Math.abs(P(x.相對V18))<=10)}}],
 [7,'手動十分鐘擊退普通怪',jobs.map(j=>S('45-knockback.cjs',j)),'戰士 ≥120 次、法師道士 ≥90 次；每分鐘擊殺與 V24 相差 ≤5%',()=>{let ok=true;const got=jobs.map(j=>{const r=J(`45-knockback-${j}.json`),b=base(`45-knockback-${j}.json`),fly=r.map(x=>x.十分鐘擊退平均),d=r.map((x,i)=>100*(x.每分鐘擊殺/b[i].每分鐘擊殺-1));ok&&=Math.min(...fly)>=(j?90:120)&&d.every(x=>Math.abs(x)<=5);return `${name[j]} ${Math.min(...fly)} 至 ${Math.max(...fly)} 次，擊殺最多差 ${Math.max(...d.map(Math.abs)).toFixed(1)}%`}).join('；');return {got,ok}}],
 [8,'普攻與蓄力手勢',['browser/b6-touch.cjs i15 1 0 20'],'按鈕內滑動誤觸 0；拖離 50 像素必定蓄力；拖回必定取消',()=>{const r=like(/^b6-touch-chromium-i15-1x-0/);return {got:`誤觸 ${r.輕滑變蓄力次數}；拖離 ${r.拖出五十像素變蓄力}；拖回仍蓄力 ${r.拖出再拖回仍蓄力}`,ok:r.輕滑變蓄力次數==='0/20'&&r.拖出五十像素變蓄力==='20/20'&&r.拖出再拖回仍蓄力==='0/20'}}],
 [9,'舊存檔升級降級、未來裝備匯入',['14-saves.cjs'],'等級、金幣、裝備不變；未來裝備可以匯入',()=>{const r=J('14-saves.json'),same=r.三程.every(x=>x.V24接受==='是'&&P(x.升級後攻擊)===0&&x.舊版接受倒退==='是'&&x.倒退後有變==='無'),f=String(r.未來裝備.匯入或雲端讀取未來裝備);return {got:`${r.三程.length} 個角色來回${same?'不變':'有變'}；未來裝備 ${f}`,ok:same&&/^可以/.test(f)}}],
 [10,'慢網絡入場見到主角',['browser/b17-first-look.cjs 3 0','browser/b17-first-look.cjs 3 2'],'3 Mbps：選角畫面關閉後 ≤1 秒',()=>{const r=[0,2].map(j=>J(`b17-first-look-3m-${j}.json`).關閉後等主角秒);return {got:`戰士 ${r[0]} 秒、道士 ${r[1]} 秒`,ok:r.every(x=>typeof x==='number'&&x<=1)}}],
 [11,'六個視窗的戰場按鈕',['browser/b5-controls.cjs'],'搖桿離左邊 ≥32 像素；沒有重疊、出界、細過 44 像素',()=>{const r=like(/^b5-controls-.*chromium/).戰場,x=Math.min(...r.map(v=>v.搖桿離左邊)),bad=r.filter(v=>v.細過44||v.重疊||v.出界);return {got:`最少 ${x} 像素；${bad.length} 個視窗有問題`,ok:x>=32&&!bad.length}}],
 [12,'三個模式的完美格擋及極限閃避',['49-guard-standard.cjs'],'護體 0.30 秒、瞬步 0.24 秒（容許一步）',()=>passed(J('49-guard-standard.json'))],
 [12,'最後一刻瞬步離開紅圈',['58-dodge-out.cjs'],'圈落下前 0.24 秒內瞬步離開，全部算極限閃避',()=>{const d=J('58-dodge-out-v24.json'),q=d.直接造圈,z=d.精英放圈,n=q.reduce((a,r)=>a+r.離開紅圈,0),k=q.reduce((a,r)=>a+r.離開後判極限閃避,0),m=z.reduce((a,r)=>a+r.離開紅圈,0),j=z.reduce((a,r)=>a+r.判極限閃避,0);return {got:`直接造圈 ${k}／${n}；精英放圈 ${j}／${m}`,ok:n>0&&m>0&&k===n&&j>=m*.98}}],
 [15,'升級前自動備份',['browser/b16-upgrade-copy.cjs'],'五行全部合格',()=>passed(J('b16-upgrade-copy.json'))],
 [16,'多人攻城：一個人不能拖住全場',['25-mp-siege.mjs'],'20 對 5 有勝負；兩邊復活庇護者不計人數',()=>{const r=J('25-mp-siege.json').拖延.find(x=>x.攻方===5);return {got:r?`${r.結果}（${r.分鐘} 分鐘）`:'沒有這一行',ok:!!r&&!/無人奪城/.test(r.結果)&&r.分鐘<10}}],
 [17,'多人攻城：沒有對手沒有獎',['25-mp-siege.mjs'],'20 對 0、20 對 1 不派獎；對帳差異 0；一萬次登入登出零倒退',()=>{const d=J('25-mp-siege.json'),r=d.拖延.filter(x=>x.攻方<=1),clean=d.攻城.every(x=>x.對帳差異===0)&&d.萬次斷線.資料倒退===0&&d.萬次斷線.對帳差異===0;return {got:r.map(x=>`20 對 ${x.攻方}：${x.結果}`).join('；'),ok:r.length===2&&r.every(x=>!/奪城$/.test(x.結果)||/無人奪城|不派獎/.test(x.結果))&&clean}}],
 [18,'伺服器遇錯不停機',['38-tick-guard.mjs'],'兩種情況其他玩家都不受影響',()=>{const r=J('38-tick-guard.json');return {got:r.map(x=>x.結果).join('；'),ok:r.every(x=>x.結果.includes('其他玩家不受影響'))}}],
 [19,'多人資料定時備份',['48-mp-backups.mjs'],'最少 3 份，全部可以開啟',()=>{const r=J('48-mp-backups.json');return {got:`${r.備份份數} 份`,ok:r.備份份數>=3&&r.全部可以開啟}}],
 [20,'自動測試',[],'CI 有 WebKit；有 `tests/accept/v24.1.cjs`',()=>{const ci=readFileSync(join(root,'.github/workflows/test.yml'),'utf8'),a=/webkit/i.test(ci),b=existsSync(join(root,'tests/accept/v24.1.cjs'));return {got:`CI ${a?'有':'沒有'} WebKit；${b?'有':'沒有'}測試檔`,ok:a&&b}}]
].filter(p=>!only.length||only.includes(p[0]))
// 沒有自動驗收，要另外核對
const manual=[[13,'處決','三職業各錄一段：有慢鏡、有各自動作、設定可以縮短；野外、爭王都有'],[14,'時鐘','`npm test` 內要有接觸時刻及蓄力冷卻的測試'],[21,'iPhone 真機','由擁有者按 08 第 6 節錄影']].filter(p=>!only.length||only.includes(p[0]))

const run=cmd=>new Promise(done=>{const [file,...rest]=cmd.split(' '),t0=Date.now(),p=spawn(process.execPath,[join(here,file),...rest],{env,cwd:here});let err='',tail='';p.stdout.on('data',b=>tail=(tail+b).slice(-2000));p.stderr.on('data',b=>err=(err+b).slice(-3000))
 const kill=setTimeout(()=>p.kill('SIGKILL'),40*60e3);p.on('close',code=>{clearTimeout(kill);const s=((Date.now()-t0)/1000).toFixed(0);console.log(`${code?'✗':'✓'} ${cmd}　${s} 秒`);if(code)writeFileSync(join(dir,'error-'+file.replace(/\W+/g,'-')+'.txt'),tail+'\n'+err);done([cmd,code])})})
const cmds=[...new Set(plan.flatMap(p=>p[2]))],state=new Map,browser=c=>c.startsWith('browser/'),skip=flag('no-browser')
// 先跑純運算（可並行），再逐個跑瀏覽器（量時間，不可互相爭處理器）
const queue=cmds.filter(c=>!browser(c)),width=+opt('jobs',3);console.log(`遊戲：${root}\n結果：${dir}\n共 ${cmds.length} 個指令${quick?'（快速模式，勝率只供參考）':''}`)
await Promise.all(Array.from({length:width},async()=>{while(queue.length){const [c,x]=await run(queue.shift());state.set(c,x)}}))
if(!skip)for(const c of cmds.filter(browser)){let [,x]=await run(c);if(x)[,x]=await run(c);state.set(c,x)}

const rows=plan.map(([n,title,need,want,judge])=>{const base={任務:'24.1-'+n,檢查:title,標準:want};if(skip&&need.some(browser))return {...base,實測:'—',結果:'未執行'}
 const bad=need.filter(c=>state.get(c));if(bad.length)return {...base,實測:'腳本中途出錯：'+bad.join('、'),結果:'不合格'}
 try{const r=judge();return {...base,實測:r.got,結果:r.ok?'合格':'不合格'}}catch(e){return {...base,實測:'讀不到結果：'+String(e.message).slice(0,80),結果:'不合格'}}})
for(const [n,title,want] of manual)rows.push({任務:'24.1-'+n,檢查:title,標準:want,實測:'—',結果:'要人手核對'})
rows.sort((a,b)=>a.任務.split('-')[1]-b.任務.split('-')[1])
console.log('');for(const r of rows)console.log(`${{合格:'✅',不合格:'❌',未執行:'⚪',要人手核對:'👀'}[r.結果]} ${r.任務}　${r.檢查}\n     標準：${r.標準}\n     實測：${r.實測}`)
const count=k=>rows.filter(r=>r.結果===k).length,sum={合格:count('合格'),不合格:count('不合格'),未執行:count('未執行'),要人手核對:count('要人手核對')}
writeFileSync(join(dir,'verify-24.1.json'),JSON.stringify({快速模式:quick,總計:sum,逐項:rows},null,1)+'\n')
console.log('\n總計：'+Object.entries(sum).map(([k,v])=>k+' '+v).join('　'));process.exit(sum.不合格||sum.未執行?1:0)
