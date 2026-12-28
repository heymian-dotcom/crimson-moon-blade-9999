'use strict'
// 八小時離線結算要幾多真實秒：V18.0 用自己的 idle.js 步長，V24 用自己的步長。同一角色、同一地圖、留圖刷怪。只在同一部機比較倍數。
const {load,hero,save}=require('./lib.cjs'),fs=require('fs'),path=require('path'),V=process.env.V180
const which=process.argv[2],root=which==='V18.0'?V:process.env.MOON_ROOT,idle=fs.readFileSync(path.join(root,'idle.js'),'utf8')
const E=load({seed:5,root}),g=hero(E,{job:+(process.argv[3]||0),level:60,n:16,grade:4,power:400,journey:which!=='V18.0'});g.auto=2
const step=which==='V18.0'?+(idle.match(/update\(([.\d/]+)\)/)?.[1]?.split('/').reduce((a,b)=>b?a/b:a)||.05):.05,t=process.hrtime.bigint(),n=Math.round(3600/step);for(let i=0;i<n;i++)g.update(step)
const sec=Number(process.hrtime.bigint()-t)/1e9;console.log(JSON.stringify({版本:which,步長:step,一小時計算秒:+sec.toFixed(2),推算八小時秒:+(sec*8).toFixed(1),擊殺:g.s.k-5000}))
