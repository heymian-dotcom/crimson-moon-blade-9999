// 實測結果的寫入位置。預設寫入本目錄的 data/；設定 MOON_OUT 就改寫到指定資料夾，不會蓋過覆核當日的原始數據。
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=process.env.MOON_OUT||fileURLToPath(new URL('data/',import.meta.url))
export const put=(name,text)=>{mkdirSync(dir,{recursive:true});writeFileSync(join(dir,name),text)}
