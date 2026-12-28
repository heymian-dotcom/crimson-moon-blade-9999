'use strict'
// 粗略統計：八個引擎檔案，以方法為單位，有幾多行不直接碰存檔、不碰畫面、不碰「唯一主角」。
// 用法：node 72-shared-code.cjs　（以文字規則判斷，只作估計，不代表可以原封不動搬到伺服器）
const fs=require('fs'),path=require('path'),{ROOT,save}=require('./lib.cjs')
const files=['lands','king-skills','outlands','relics','challenge','field-kings','clans','field'],rows=[],sum={行數:0,不碰存檔及畫面:0,亦不碰唯一主角:0}
for(const f of files){
 const text=fs.readFileSync(path.join(ROOT,f+'.js'),'utf8'),blocks=[];let cur=[]
 for(const l of text.split('\n')){if(/^( ?(static |async |get |set )?[A-Za-z_$][\w$]*\([^)]*\)\{|(async )?function |const [A-Za-z_$]+=|class )/.test(l)&&cur.length){blocks.push(cur);cur=[]}cur.push(l)}
 blocks.push(cur)
 const r={檔案:f+'.js',行數:0,不碰存檔及畫面:0,亦不碰唯一主角:0,全域亂數:(text.match(/\b(rnd|rand|choose)\(/g)||[]).length}
 for(const b of blocks){const x=b.join('\n'),n=b.filter(l=>l.trim()).length;r.行數+=n
  const store=/\bthis\.s\b|\bs\.(gold|bag|equipped|library|level|xp|jade|souls|journey|stats|seconds|wild|gems)\b|localStorage|\bsave\(/.test(x),dom=/document\.|window\.|navigator\.|querySelector|innerHTML/.test(x),hero=/this\.(hero|hp|max|cds|target|auto)\b/.test(x)
  if(!store&&!dom){r.不碰存檔及畫面+=n;if(!hero)r.亦不碰唯一主角+=n}}
 rows.push(r);for(const k of Object.keys(sum))sum[k]+=r[k]
}
save('72-shared-code.json',{rows,合計:sum,百分比:{不碰存檔及畫面:+(sum.不碰存檔及畫面/sum.行數*100).toFixed(1),亦不碰唯一主角:+(sum.亦不碰唯一主角/sum.行數*100).toFixed(1)}})
