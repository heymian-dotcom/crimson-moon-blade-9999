'use strict'
// 幀率比較：直接執行開發者的 tools/frame-rate.cjs，兩個版本各開一個只聽本機的伺服器，輪流量度野外、開紅、攻城。
// 可以改用 WebKit。沒有顯示卡，全部由處理器繪圖，只可以比較同一部電腦上兩個版本，不代表手機。
// 用法：[WEBKIT=1] node b19-frame-rate.cjs <舊版目錄> <新版目錄> [輪數] [秒]
const fs=require('fs'),path=require('path'),{serve}=require('./web.cjs'),{ROOT,save}=require('../lib.cjs'),wk=!!process.env.WEBKIT,[a,b,rounds='3',seconds='6']=process.argv.slice(2)
;(async()=>{
 const one=await serve(path.resolve(a)),two=await serve(path.resolve(b)),port=s=>new URL(s.url).port,lines=[],log=console.log
 let src=fs.readFileSync(path.join(ROOT,'tools/frame-rate.cjs'),'utf8');if(wk)src=src.replace("const {chromium}=require('playwright')","const {webkit:chromium}=require('playwright')")
 process.argv=[process.argv[0],'frame-rate',port(one),port(two),rounds,seconds]
 console.log=(...v)=>{lines.push(v.join(' '));log(...v)}
 process.on('exit',()=>{console.log=log;const r=lines.filter(l=>l.includes('→')).map(l=>{const m=l.match(/^(\w+) ([\d.]+) → ([\d.]+) (\S+)/);return {場景:{field:'野外',red:'開紅',siege:'攻城'}[m[1]],舊版:+m[2],新版:+m[3],變化:m[4]}});if(r.length===3)save(`b19-frame-rate-${path.basename(a)}-${path.basename(b)}-${wk?'webkit':'chromium'}.json`,{引擎:wk?'WebKit':'Chromium',舊版:path.basename(a),新版:path.basename(b),每場秒:+seconds,輪數:+rounds,結果:r})})
 new Function('require','process',src)(require,process)
 const t=setInterval(()=>{if(lines.filter(l=>l.includes('→')).length===3){clearInterval(t);one.close();two.close();setTimeout(()=>process.exit(0),1500)}},500)
})().catch(e=>{console.error(String(e.stack||e).slice(0,500));process.exit(1)})
