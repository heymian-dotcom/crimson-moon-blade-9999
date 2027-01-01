'use strict'
const Realms=[
 {
 name:'赤月行省',pack:'烽煙再起',npc:'守城校尉',guide:3,pet:6,
 tale:'赤月城開門嗰朝，守軍發現城外多咗三千個自己。每一個都記得屋企人個名，亦都話城入面嗰個先係假。',
 end:'你斬開城樓銅鏡，守軍同影子一齊放低兵器。原來鏡中人畀困咗足足十年，等緊嘅只係一封家書。',
 terrain:[0,1,0,6,4,3],dec:[4,0,1,2,3,5,6,7,8],mobs:[0,1,2,3,7,14],boss:[2,1,6,3,0,8],
 places:['赤月城外','落楓古道','斷戟營','百戰沙場','焚旗關','銅鏡皇城'],
 raids:['夜襲兵營','無人鏢局','百鬼城樓','火鳳校場','雙生王陵','裂鏡龍宮'],
 scenes:['尋回失蹤斥候嘅腰牌','替郵差打通送信條路','救出被當成奸細嘅影子','奪返兩軍爭緊嘅血旗','截住點燃烽火嘅死士','劈開製造分身嘅古鏡'],
 lore:['營門背面寫住聽日嘅死傷數字。','最後一鏢係一副空棺，收件人係你。','守夜人每過一更就老十歲。','有人用火鳳嘅血練不死軍。','王陵裏面有兩位一模一樣嘅太子。','龍王收埋嘅鏡碎可以照出另一個世界。']
 },
 {
 name:'雪魄北境',pack:'冰川龍墓',npc:'雪山藥師',guide:0,pet:7,
 tale:'雪每落一寸，村民就會忘記一個親人。藥師將全村名字紋喺手臂上，好驚聽朝連自己都唔記得。',
 end:'冰壁背後有一條沉睡嘅白龍。你放走佢口中嘅記憶，雪山第一次落暖雨。藥師終於記得返屋企條路。',
 terrain:[2,2,7,3,2,7],dec:[18,19,20,11,5,7,8],mobs:[9,12,21,23,0,17],boss:[1,4,7,5,2,0],
 places:['霜河驛','白狼嶺','寒星湖','千年冰窟','無聲雪頂','沉龍淵'],
 raids:['雪夜孤村','冰牙獸穴','凍海沉舟','霜骨牢','天池劍塚','北辰冰宮'],
 scenes:['尋找被雪埋住嘅名牌','護送狼群最後一隻幼崽','敲碎冰面下嘅鎖鏈','救出凍結嘅採藥人','重燃山頂引路明燈','取回白龍吞下嘅記憶'],
 lore:['每間屋都有碗仲熱嘅粥。','狼王用人話叫你唔好行近。','沉船上飄住南方王朝嘅旗。','冰囚話自己係一百年後嘅你。','冰下萬把劍一齊指向北方。','宮殿就快沉入萬年冰縫。']
 },
 {
 name:'幽冥澤國',pack:'百鬼渡魂',npc:'渡魂人',guide:2,pet:7,
 tale:'忘川渡口只收一枚銅錢，死人上船，活人落船。近月落船嘅人愈來愈多，河岸就愈縮愈窄。',
 end:'渡魂人翻轉船底，放返成條河入海。你終於明白，每次佢划槳，都係送緊自己個女返人間。',
 terrain:[7,1,5,3,7,3],dec:[9,10,11,12,13,14,15,7],mobs:[5,6,8,15,16,26,24],boss:[7,5,2,4,6,8],
 places:['忘川古渡','黑竹沼','千燈墟','枯骨長廊','落魂水寨','森羅大殿'],
 raids:['紙人花轎','斷橋鬼市','走屍義莊','無常獄','黃泉深井','輪迴地府'],
 scenes:['尋回被偷走嘅船錢','趕走收買亡魂嘅巫師','點起返魂燈','從骨牢救出擺渡人','截斷通往陽間嘅暗渠','改寫判官嘅生死簿'],
 lore:['新娘冇影，花轎卻重過座山。','鬼市最值錢嘅貨係活人嘅夢。','棺材裏面傳出打更聲。','黑白無常用錯咗一本生死簿。','井底可以望見自己出世嗰日。','輪迴盤轉錯方向，萬鬼倒行。']
 },
 {
 name:'熔岩荒漠',pack:'炎獄神兵',npc:'鑄魂鐵匠',guide:1,pet:6,
 tale:'荒漠裏面有個鐵匠，每日都要打爛一把自己鑄嘅刀。今日最後一把刀飛走咗，沿路將沙變成火海。',
 end:'神兵碎成千百件農具。鐵匠放低大錘，拎起鋤頭。焦土入面生出第一棵麥苗。',
 terrain:[6,6,4,3,4,4],dec:[11,13,15,21,22,23,2],mobs:[4,10,11,13,18,19],boss:[6,4,0,2,3,8],
 places:['沙海綠洲','毒蠍峽','赤銅礦場','地心棧道','炎魔祭壇','萬刃火山'],
 raids:['流沙盜窟','狂蠍巢穴','焚鐵地宮','巨靈爐心','鳳凰禁地','末日熔城'],
 scenes:['尋找水源被截斷嘅原因','奪回防毒藥方','救走困喺礦井嘅工人','開啟地底洩洪閘','毀掉餵養神兵嘅祭壇','追上失控嘅最後一刀'],
 lore:['沙盜新王從來冇喺日頭現身。','萬蠍朝拜一隻銅造嘅手掌。','地宮每過一刻就下降十丈。','巨靈嘅心臟仍然推動風箱。','涅槃火熄之前要救出鳳凰蛋。','地火沿住古城嘅血脈流動。']
 },
 {
 name:'青丘仙域',pack:'妖狐幻夢',npc:'青丘使者',guide:4,pet:7,
 tale:'青丘人人都戴面具。狐后話只要集齊六個真名，就可以叫醒一個永遠唔肯醒嘅人。',
 end:'最後一個真名係凌霄。你除下面具，所有認識你嘅人都記得你，包括你自己。',
 terrain:[5,1,5,7,1,5],dec:[24,26,5,8,12,14,1,16],mobs:[17,20,21,22,5,23],boss:[5,1,3,7,4,5],
 places:['桃花塢','碧竹林','織夢花園','幻月池','萬妖古樹','九尾天闕'],
 raids:['狐仙嫁衣','竹海迷蹤','花神密室','鏡月雙潭','天妖洞府','夢中長安'],
 scenes:['摘低桃樹上嘅假面','跟住失去名字嘅信使','剪斷織夢蛛絲','喺倒影入面尋回真身','解開古樹根部嘅封印','同狐后交換最後一個真名'],
 lore:['嫁衣每一針都藏住一句誓言。','竹葉沙沙聲其實係一幅地圖。','花神開出一朵食夢嘅花。','兩個月亮有一個係眼睛。','群妖正為一個凡人加冕。','夢裏嘅長安每日重複同一晚。']
 },
 {
 name:'九霄天界',pack:'天帝之怒',npc:'守門仙翁',guide:2,pet:8,
 tale:'天門裂開，眾仙排隊逃難。守門仙翁將鎖匙交畀你，話天帝已經三百年冇離開過龍椅。',
 end:'龍椅上得一件空袍。你一刀斬破天命，凡人嘅故事由今日開始，再唔使等神仙落筆。',
 terrain:[0,2,5,6,4,3],dec:[16,17,23,25,6,13,3,20],mobs:[11,14,19,22,25,26],boss:[4,1,5,3,0,8],
 places:['南天門','浮雲棧','瑤池禁苑','星墜古城','雷刑台','凌霄寶殿'],
 raids:['天兵點將台','雲上龍牢','仙人棋局','墜星神殿','滅世雷池','逆天終局'],
 scenes:['守住最後一批逃難仙人','搶返被奪走嘅天門鎖匙','找出被封口嘅史官','尋回被抹走嘅天書','救出受刑嘅前任天帝','揭開龍椅上嘅秘密'],
 lore:['天兵已經收到攻打人間嘅密令。','龍牢鎖住嘅係整片天空。','仙人用城池做棋子。','星辰墜落之前送出最後一道光。','雷池將要抹走凡間一切姓名。','你遇見仲未成為天帝嘅少年。']
 }
]
const Beasts='鐵背狼 赤巾賊 骸骨槍兵 青面獸 毒蠍王 怨靈 古屍 血牙豬 魔翼蝠 雪怪 蛇妖 魔槍將 玄冰巨靈 炎蜥 金甲衛 亡魂術士 毒蛛 千年樹妖 野火精 鐵騎魔 金翅蜂 雪狐 鴉妖 霜弓手 海蟹將 石翼獸 骨皇'.split(' ')
const Kings='赤焰龍王 霜牙狼神 夜叉刀聖 浴火朱雀 玄甲山君 九尾狐后 裂地牛魔 冥海骨蛟 滅世天帝'.split(' ')
const Titles='破軍 霜魂 幽冥 熾日 幻月 天命'.split(' ')
const Qual=['精良','稀有','史詩','傳說','神裝','至尊']
const Colors=['#bee1c6','#62d9ff','#df91ff','#ffab48','#ffe16b','#ff7761']
const Parts='神兵 戰盔 戰甲 神戒 羽翼 靈墜'.split(' ')
const Suffix='刃 冠 甲 戒 翼 佩'.split(' ')
const Masks=['疾風','血契','金剛','雷鳴','戰意','破甲']
const Trials=['追獵','伏擊','尋寶','救援','護送','鎮守','破陣','討伐','決戰']
const Hazards=['烈焰隕石','冰霜陷阱','吸魂毒霧','狂暴獸群','幻影分身','天雷追擊']
const Legends=['鳴金召援','霜牙連撲','刀陣反擊','浴火重生','玄甲護體','魅影分身','裂地重擊','噬血回魂','九霄天罰']
const Bless=['刀氣 · 傷害 +18%','回春 · 吸血 +3%','輕功 · 移速 +20%']
const loreAt=(n,d)=>Realms[Math.floor(n/6)][d?'lore':'scenes'][n%6]
const areaName=(n,d=false)=>Realms[Math.floor(n/6)][d?'raids':'places'][n%6]
const floorNames='山門 前庭 迷道 禁牢 迴廊 戰台 祭壇 王庭 深淵'.split(' ')
const Frontiers=[
 {title:'烽火連城',name:'赤焰軍令',desc:'擊殺敵人累積軍令。集齊八枚，下一刀會引落火雨，轟擊附近敵人。',power:'烈焰普攻 · 每八刀觸發火雨',relic:'i0',hero:'鎮關將軍'},
 {title:'雪域寒潮',name:'不融之心',desc:'每二十秒吹起暴雪。靠近地圖上嘅暖爐可避過寒潮，否則行動會短暫變慢。',power:'冰魄護體 · 護體時凍結近身怪三秒',relic:'i14',hero:'雪山龍使'},
 {title:'百鬼夜行',name:'渡魂長明燈',desc:'每擊破五隻怪就會招來一隻追魂鬼，殺死佢必得傳說級以上裝備。',power:'還魂 · 力竭時即場回復一半氣血，每兩分鐘一次',relic:'i11',hero:'千魂引路人'},
 {title:'地火奔流',name:'熔爐帝印',desc:'火山每隔一段時間噴發。三條火徑連環爆裂，睇清紅圈，用瞬步脫身。',power:'地火 · 瞬步後留低爆炸，灼傷附近敵人',relic:'i4',hero:'不滅炎君'},
 {title:'幻狐秘藏',name:'青丘狐符',desc:'寶箱有真假之分。開啟假寶箱會放出兩隻守寶妖狐。真寶箱會掉兩件神裝。',power:'靈狐伴行 · 靈獸攻擊有機會再打一次',relic:'ui7',hero:'青丘夢客'},
 {title:'天罰雷劫',name:'天雷神珠',desc:'每十二秒，天雷會追擊你三次。用護體硬接最後一擊可以儲滿怒氣。',power:'連鎖落雷 · 落雷再彈射至三個目標',relic:'ui8',hero:'九天劍主'}
]
const WildNames='獅心戰皇 霜翼魔龍 碧煞鬼后 銅牙巨象 三首獄犬 靈犀鹿神 熔岩巨靈 怒海鯊王 曜日劍仙'.split(' ')
const WildPowers='猛獅戰吼 冰翼突襲 百鬼奪魄 鐵蹄踐踏 獄犬圍獵 靈泉再生 地心爆炎 追命水牢 萬劍歸宗'.split(' ')
const Threads=[
 ['腰牌背面刻住一個「影」字，仲黐住一塊紅楓葉。','郵差從未離開過古道。十年來，佢每日都收到同一封求援信。','影子話，血旗下埋住一面照得見往事嘅鏡。','舊戰旗拆開兩半，裏面藏住銅鏡皇城嘅路線。','烽火熄滅，守軍終於見到對岸嗰班人都拎住同一封家書。'],
 ['名牌上寫住白狼嶺。村民話成條村從來冇人去過嗰度。','狼崽將你帶到冰面，水底傳出一聲嘆息。','鎖鏈斷開，一籮結霜嘅草藥浮出水面。','採藥人畫低一條上山嘅路，每過一刻就會消失一段。','引路燈照穿風雪，白龍嘅鱗片喺崖底閃閃發光。'],
 ['銅錢每一面都刻住同一個女仔嘅樣。','巫師收買嘅亡魂，全部都聲稱見過個女仔。','千盞燈只照出一個影，佢指住骨牢。','渡魂人話女兒畀人寫入生死簿兩次，一生一死。','河水倒流，判官遺落嘅硃砂筆指住大殿。'],
 ['水井入面只剩下一副發熱嘅蠍殼。','藥方嘅最後一味材料，係赤銅礦底嘅寒鐵。','礦工拎出一幅地熱圖，話成個荒漠就係一座鑄爐。','冷水湧入爐心，蒸氣映出祭壇嘅形狀。','鎖住刀魂嘅鐵鏈都熔咗，神兵直飛火山口。'],
 ['假面內側有個你認得嘅指模。','信使交出一封信，落款嘅名字被蜘蛛食咗。','斷絲喺水面寫出一行字，叫你千祈唔好望自己。','倒影比你先一步轉身，行入萬妖古樹。','樹根下藏住一個舊名，只差最後一筆就寫得完。'],
 ['逃難仙人話，天帝鎖低咗所有可以落凡間嘅橋。','鎖匙打開嘅竟然係一本空白史書。','史官用茶水令書上嘅墨跡重新浮現，記載天帝早已退位。','星光照住天書，前任天帝嘅罪名係「還人自由」。','天帝將皇冠交畀你。佢話，戴上去就永遠除唔返落嚟。']
]
const Jobs=[
 {name:'戰士',hero:'凌霄',role:'近戰爆發',tag:'一刀秒怪',tint:'#ffc060',range:2.3,stat:'攻擊',cd:[.46,11,4.4,1,3.2],skills:['重斬','護體','烈火刀','旋風斬','衝鋒'],icons:[0,1,2,3,12],
 desc:['一刀斬殺鎖定嘅普通怪，對精英同首領造成重擊。','短時間大幅減傷，回復兩成氣血。','烈焰刀氣劈向前方，貫穿成排敵人。','怒氣全滿時橫掃身邊敵人，造成大範圍重擊。','向前衝刺，撞暈沿途敵人。'],
 set:'烈火刀傷害增加 50%，命中時額外回復氣血。',names:['破軍','霜魂','幽冥','熾日','幻月','天命'],parts:['戰刃','戰盔','戰甲','神戒','羽翼','戰佩']},
 {name:'法師',hero:'紫焰',role:'遠程群攻',tag:'火牆燒群怪',tint:'#b5caff',range:5.4,stat:'魔法',cd:[.5,12,6,1,3.8],skills:['火球','魔法盾','火牆','冰風暴','瞬移'],icons:[4,5,6,7,13],
 desc:['遠距離發射火球，爆開時濺射附近怪物。','魔法護盾減傷四秒，回復少量氣血。','點按在目標腳下放火，或拖到指定位置放開，持續八秒燒傷經過嘅怪。','怒氣全滿時召喚冰雨，凍住範圍內所有敵人。','瞬間移動一段距離，短暫免傷。'],
 set:'火牆闊度同長度增加，持續傷害提升 35%。',names:['熾星','寒霄','冥火','燎天','幻霞','天雷'],parts:['法杖','法冠','法袍','魔戒','冰翼','靈鏈']},
 {name:'道士',hero:'玄真',role:'召喚輔助',tag:'召喚神獸',tint:'#85f3bf',range:4.65,stat:'道術',cd:[.48,8,7,1,3.6],skills:['靈符','治癒術','神獸','施毒術','遁術'],icons:[8,9,10,11,14],
 desc:['打出靈符，指揮神獸集火同一個敵人。','即時回復四成氣血，獲得短暫護身效果。','召喚神獸跟隨、追擊同噴火。再次施放可令神獸狂暴六秒。','怒氣全滿時散播毒霧，持續扣血並令敵人受傷加深。','快速移位並召回神獸護身。'],
 set:'神獸傷害提升 50%，每次噴火都會回復主人氣血。',names:['青陽','寒玉','陰陽','朱砂','靈狐','太清'],parts:['道劍','道冠','道袍','靈戒','仙翼','道符']}
]
const gearTitle=g=>{let j=Jobs[g.job||0];return (g.futureSet!=null?"封存 #"+g.futureSet+" ":j.names[g.set])+j.parts[g.slot]}
const loadoutFields=['equipped','library','bag','vaultGear','recycled','forge','practice','autoSkills','wear','jobKills','pity','first']
const skillRank=n=>1+[20,100,400,1200].filter(t=>n>=t).length

// A form comes from the six pieces currently worn. Cosmetic overrides only affect the costume.
const Regalia=[
 {name:'初行',need:0,hue:'#f6c87e',edge:'#ed9047',shine:'#fff4ca'},
 {name:'赤狼',need:1200,hue:'#ff7735',edge:'#c3270d',shine:'#ffef90'},
 {name:'霜蓮',need:4000,hue:'#64eaff',edge:'#1970ea',shine:'#ecffff'},
 {name:'夜羽',need:8000,hue:'#da8aff',edge:'#7625e3',shine:'#ffedff'},
 {name:'炎龍',need:12000,hue:'#ffb62e',edge:'#ed3700',shine:'#fff9ad'},
 {name:'碧霄',need:20000,hue:'#54ffbf',edge:'#008e78',shine:'#ecffac'},
 {name:'獄煞',need:30000,hue:'#ff5353',edge:'#ae0641',shine:'#ffecab'},
 {name:'星穹',need:45000,hue:'#88aaff',edge:'#442eff',shine:'#ffccff'},
 {name:'天帝',need:65000,hue:'#ffdf67',edge:'#ff782b',shine:'#ffffef'}
]
const QiNames=['初式','聚氣','破境','化神','無雙']
const BeastTitles=['赤焰幼獅','碧玉靈狼','霜角麒麟','紫電翼獅','鎏金龍獸']
const starCost=n=>n*(n+3)
const soulRank=value=>Math.floor((Math.sqrt(9+4*value)-3)/2)
function formOf(score){
 let tier=0
 while(tier+1<Regalia.length&&Regalia[tier+1].need<=score)tier++
 return tier
}
function spiritLevel(form,practice){
 return Math.min(4,Math.floor((form+1+(skillRank(practice)>=4&&form>=2?1:0))/2))
}
function initGrowth(s){
 s.growth??={}
 if(!s.growth[s.job]){
 // Earlier saves tracked kills per profession, but no per-slot soul balances.
 const refund=Math.floor((s.jobKills||0)*1.75)
 s.growth[s.job]={soul:Array.from({length:6},(_,i)=>Math.floor((refund+5-i)/6)),highest:0,look:-1,credit:refund}
 }
 return s.growth[s.job]
}
// The blade is trained per profession. Like forge and souls, it follows
// the slot. An empty slot grants no bonus, including after a PK loss.
const TemperKills=[30,100,260,600,1200],idleGuarantee=150
function bladeGain(growth,item,rank=growth.temper||0){
 return item?Math.floor(item.power*rank*.08):0
}
function temperOffer(s){
 const p=initGrowth(s),n=p.temper||0,weapon=s.equipped[0],hits=p.bladeKills||0
 const cost=900*(n+1),jade=6*(n+1),need=TemperKills[n]||0
 return {n,cost,jade,need,hits,weapon,gain:bladeGain(p,weapon),
  next:bladeGain(p,weapon,need?n+1:n),ready:!!(weapon&&need&&hits>=need&&s.gold>=cost&&s.jade>=jade)}
}
function gearState(s,items=s.equipped){
 const growth=initGrowth(s)
 const stars=growth.soul.map(soulRank)
 let resolve=0,total=0,forge=0
 items.forEach((item,i)=>{
 if(!item)return
 total+=stars[i];forge+=s.forge[i]
 resolve+=item.power+stars[i]*22+s.forge[i]*40+(i===0?bladeGain(growth,item):0)
 })
 const limit=s.journey?Math.min(8,2+s.journey.chapter):8
 return {resolve,total,stars,forge,form:Math.max(growth.inherited||0,Math.min(formOf(resolve),limit))}
}
const cleaveLanes=level=>[1,3,3,5,7][level]
const cleaveReach=level=>5.6+level*.28
const skillRange=(j,level)=>[4.5,3.8,3.9][j]+level*.24
const beastRadius=level=>2+level*.29
function wallOffsets(level,full){
 let out=[[0,0]],n=3+Number(full)+Number(level>=1)+Number(level>=3)
 for(let sign of [-1,1]){
 for(let i=1;i<=n;i++)out.push([0,sign*i*.86])
 if(level>=2)for(let i=1;i<=level;i++)out.push([sign*i*.86,0])
 }
 return out
}
const Mantles=[
 {name:'白虎',hue:'#ceefff',edge:'#418a9d',shine:'#ffffff'},
 {name:'朱雀',hue:'#ff69ba',edge:'#e72956',shine:'#fff1a1'},
 {name:'蒼龍',hue:'#27e6ff',edge:'#008ed6',shine:'#ffe7ad'}
]
const mantleStart=4,soulTurn=540
const allLooks=[...Regalia,...Mantles]
const atlasFor=look=>look>=9?look+2:look
function nextMantle(growth){
 // New forms always get their turn before cycling through the unlocked wardrobe.
 return growth.turns<3?growth.turns+1:((growth.phase||0)+1)%4
}
function updateMantle(growth,form){
 const total=growth.soul.reduce((sum,x)=>sum+x,0)
 growth.total=total
 if(form>=mantleStart)growth.start??=Math.min(total,800)
 const turns=growth.start===undefined?0:Math.max(0,Math.floor((total-growth.start)/soulTurn))
 if(turns!==growth.turns)growth.phase=turns===growth.turns+1?nextMantle(growth):turns%4
 if(form>growth.highest)growth.phase=0
 growth.highest=Math.max(growth.highest,form)
 growth.turns=turns
 growth.unlocked=Math.min(3,turns)
 return form>=mantleStart&&growth.phase?8+growth.phase:form
}

// Each route has an attack sequence, two seals, a six-piece family per class
// and two complementary bonuses. IDs 0..5 stay reserved for the original sets.
const HuntTraits=[
 ['攻擊 +12%', 'atk',.12],['技能冷卻 −15%','haste',.15],['氣血 +18%','hp',.18],
 ['暴擊率 +14%','crit',.14],['步速 +18%','move',.18],['受傷 −12%','guard',.12],
 ['閃避冷卻 −40%','dash',.4],['吸血 +0.6%','drain',.006],['絕技留 30 怒','rage',30]
]
const Outlands=[
 ['熔金鑄場','開山獄主','熔獄','#ff6f24','rain claw fire wheel',0,2,0,5],
 ['赤砂蟲巢','血鐮螳后','血鐮','#ff3252','pincer lane claw fan',1,4,3,1],
 ['火麟古道','燎原麟王','踏焰','#ffab26','train fire rain lane',2,1,4,8],
 ['萬年冰隙','裂冰熊祖','冰魄','#76ccff','claw fire wheel lane',3,0,2,5],
 ['雪月神殿','凝霜巫后','霜華','#82efff','wheel sword mirage tide',4,3,1,6],
 ['白骨雪原','馱城巨象','象牙','#b8caff','train tide claw rain',5,1,5,8],
 ['沉船古港','溺海大將','滄浪','#18c8b9','tide pincer lane claw',1,5,5,1],
 ['無明海溝','噬星燈魚','吞星','#b884ff','fire wheel tide pincer',3,4,7,3],
 ['引魂渡口','提燈鬼使','幽燈','#44ffb4','mirage rain tide sword',5,2,1,8],
 ['蠍尾石窟','鎏金蠍帝','穿雲','#f19833','pincer sword claw fire',0,5,3,6],
 ['日輪王庭','金翎隼皇','日冕','#ffd444','wheel fan fire train',2,4,8,0],
 ['沙葬祭壇','碧毒蛇母','蝕骨','#cbee42','rain mirage pincer tide',4,0,7,4],
 ['枯榮密林','千根木尊','枯榮','#86d552','rain tide claw train',3,2,2,7],
 ['落櫻長廊','緋扇劍姬','飛櫻','#ff85bf','mirage wheel lane sword',4,5,6,3],
 ['鹿鳴仙谷','翠角靈君','青嵐','#69ffcf','train fan tide wheel',1,2,4,1],
 ['風雷雲頂','天罰白虎','雷牙','#579cff','lane pincer train fire',2,3,6,0],
 ['鎮魔天門','四臂法相','梵天','#a85fff','wheel claw rain sword',5,0,5,7],
 ['空明帝座','金冠天魔','耀世','#ffe89c','sword train mirage wheel',0,4,0,3]
].map(([map,boss,set,hue,deck,a,b,x,y],id)=>({
 id,map,boss,set,region:Math.floor(id/3),deck:deck.split(' '),seals:[a,b],
 traits:[HuntTraits[x],HuntTraits[y]],tone:{name:set,hue,edge:hue,shine:'#fff3ce'}
}))
Jobs.forEach((j,i)=>j.names.push(...Outlands.map(r=>r.set+['戰魂','星術','真靈'][i])))
const setCount=Jobs[0].names.length
function rememberGear(s,g,job){
 if(!g)return
 const book=s.codex[g.job??job??s.job],id=g.set*6+g.slot
 if(!book[id]||book[id].power<g.power)book[id]={power:g.power,grade:g.grade,rank:g.rank}
}
// The codex records discoveries only. Never restore a sold or stolen item
// from history. Old loadouts are inactive until the player switches class.
function catalogGear(s){
 s.codex??=Jobs.map(()=>({}))
 for(const j of [0,1,2]){
  const kit=j===s.job?s:s.loadouts[j]
  if(kit)for(const g of [...Object.values(kit.library||{}),...kit.equipped,...kit.bag,...(kit.vaultGear||[])])rememberGear(s,g,j)
 }
 for(const v of s.company?.loot||[])rememberGear(s,v.gear,v.job)
}
function wornTraits(sets){
 const bonuses={atk:0,haste:0,hp:0,crit:0,move:0,guard:0,dash:0,drain:0,rage:0}
 for(let i=6;i<sets.length;i++){
  if(sets[i]<2)continue
  const r=Outlands[i-6]
  if(sets[i]>=4)bonuses.tone=r.tone
  for(const [,key,value] of r.traits.slice(0,sets[i]>=4?2:1))bonuses[key]+=value
 }
 return bonuses
}

// Automatic spending uses the same prices as a single manual upgrade.
// A level unlocks one point for each profession. Only the active job spends.
const forgePrice=n=>[450+n*240,4+n*3]
const lessonPrice=n=>240+100*n+2*n*n
const lessonBonus=n=>.24*n/(28+n)
const spentPoints=points=>points.reduce((a,b)=>a+b,0)
function growthPlan(s){
 s.studies??={}
 s.studies[s.job]??=[0,0,0,0,0]
 return s.autoGrow??={forge:true,study:true,reserve:0,spent:0,jade:0,forged:0,trained:0}
}
function nextTraining(s){
 const points=s.studies[s.job]
 let i=points.indexOf(Math.min(...points))
 return {i,free:Math.max(0,s.level-spentPoints(points)),gold:lessonPrice(points[i])}
}
function nextSmith(s){
 let i=-1
 for(let k=0;k<6;k++)if(s.equipped[k]&&(i<0||s.forge[k]<s.forge[i]))i=k
 if(i<0)return null
 const [gold,jade]=forgePrice(s.forge[i])
 return {i,gold,jade}
}
function learnPoint(s,i){
 const p=s.studies[s.job]
 if(!Number.isInteger(i)||i<0||i>=5||spentPoints(p)>=s.level)return false
 const cost=lessonPrice(p[i])
 if(s.gold<cost)return false
 s.gold-=cost;p[i]++
 // Preserve proficiency earned by casting, including pre-V13 values above max.
 if(s.practice[i]<1200)s.practice[i]=Math.min(1200,s.practice[i]+20)
 return true
}
const recycleWindow=5*60*1000
function autoSpend(s,all=false){
 const plan=growthPlan(s)
 if(!s.chosen||!all&&!plan.forge&&!plan.study)return null
 // Gold is shared. Keep every job's undo affordable until its own deadline.
 let refund=0
 if(!all){
  const now=Date.now()
  for(let j=0;j<3;j++){
   const r=(j===s.job?s:s.loadouts?.[j])?.recycled
   if(r&&now-r.time<=recycleWindow)refund+=r.gold
  }
 }
 // Don't auto-spend the ransom while a gear recovery is pending.
 const reserve=Math.max(plan.reserve,refund,!all&&s.company?.loot?.some(o=>o.job===s.job)?500:0)
 const oldGold=s.gold,oldJade=s.jade
 let forged=0,trained=0
 for(let steps=0;steps<1024;steps++){
  let used=false
  if(plan.forge||all){
   const pick=nextSmith(s)
   if(pick&&s.gold-reserve>=pick.gold&&s.jade>=pick.jade){
    s.forge[pick.i]++;s.jade-=pick.jade;s.gold-=pick.gold;forged++;used=true
   }
  }
  if(plan.study||all){
   const lesson=nextTraining(s)
   if(lesson.free&&s.gold-reserve>=lesson.gold&&learnPoint(s,lesson.i)){
    trained++;used=true
   }
  }
  if(!used)break
 }
 if(!forged&&!trained)return null
 const result={forged,trained,spent:oldGold-s.gold,jade:oldJade-s.jade}
 for(const k of Object.keys(result))plan[k]+=result[k]
 return result
}
const huntDay=now=>Math.floor((now+8*3600000)/86400000)
const sentryNames=['熔岩小鬼','赤甲蟲','炭尾狐','霜背狼','深寒怨靈','白角氂牛','溺亡水手','紫鱗惡魚','鬼火骷髏','黃沙巨蠍','金翅隼','青砂毒蟒','枯木精','緋翼花妖','靈芝鹿','雷紋豹','托塔夜叉','玉獅子']

// IDs 0–26 and their art are part of existing saves. Each realm adds six
// ordinary species, plus a daily rare shared with two neighbouring maps.
Beasts.push(...[
 '赤鬃狻猊 葫蘆毒蟾 枯骨弩手 焚棘山豬 紅傘魅 銅鐘力士',
 '踏雪猞猁 霜角岩羊 冰羽仙鶴 鏡花雪女 玄冰蛛王 藍面山魈',
 '渡燈玄龜 毒刺河豚 拘魂水鬼 破甲龍蝦 噬魂蚌妖 鎏金龍鯉',
 '砂棘穿山甲 炎冠蜥 禿鷹巫祝 雙刀乾屍 沙河巨鱷 銅甲機犀',
 '背囊菇精 玉兔刀客 幽火靈狐 食夢妖花 碧螳武僧 竹杖熊貓',
 '渾天魔眼 雲翎孔雀 判星筆仙 雷紋雪豹 金翼機蜓 月盾天將',
 '金鈴醒獅 月角龍螈 丹翎天凰'
].join(' ').split(' '))
const bowBeasts=new Set([5,14,15,23,28,29,31,35,36,40,41,43,44,46,47,51,53,54,57,58,59,61,64,65])
const rareIndex=(n,day)=>(day+Math.floor(n/6)+n%6)%3
const wildIndex=n=>(n*5+Math.floor(n/6))%9
const rareArts=['金鐘震地','月牙冰川','丹火三連']
const speciesKey=m=>m.sprite?.startsWith('guard')?m.sprite:(m.wild?'w':m.boss?'b':'m')+m.id
function encounter(s,m,kill=false){
 if(m.player||m.structure||m.invader||m.id==null||m.logged&&!kill)return
 m.logged=true
 const key=speciesKey(m)
 const entry=s.bestiary[key]??={kills:0}
 if(kill)entry.kills++
}
