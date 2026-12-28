import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {home} from '../server/start.mjs'
import {Operations,snapshot} from '../server/ops.mjs'
const file=home+'/world.db'
const [op='status',a,b,c,...rest]=process.argv.slice(2)
if(op==='backup'||op==='restore'){
 const source=op==='backup'?file:resolve(a),dest=resolve(op==='backup'?a:b)
 console.log('複本已核對 · 角色數目',await snapshot(source,dest))
}else{
 if(!existsSync(file))throw Error('先啟動本機世界')
 const db=new Operations(file)
 try{
  switch(op){
   case 'status':break
   case 'reports':console.table(db.all('SELECT * FROM reports ORDER BY at DESC LIMIT 30'));break
   case 'flag':if(!['on','off'].includes(b))throw Error('on / off');db.flag(a,b==='on');break
   case 'schedule':db.schedule(a,[...rest].join(' '),Date.parse(b),Date.parse(c));break
   case 'mail':db.letter(Number(a),[b,c,...rest].filter(Boolean).join(' '));break
   case 'audit':db.reconcile();break
   default:throw Error('status | reports | flag | schedule | mail | audit | backup | restore')
  }
  console.log(JSON.stringify(db.status(),null,2))
 }finally{db.db.close()}
}
