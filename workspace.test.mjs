import {DatabaseSync} from 'node:sqlite'
import {timingSafeEqual} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {authenticate} from './auth.js'
import {publicSite,saveSettings,readSettings} from './site.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('migrations/0005_workspace.sql','utf8'))
crypto.subtle.timingSafeEqual=timingSafeEqual
const env={ADMIN_PASSWORD:crypto.randomUUID(),TURNSTILE_SITE_KEY:'mock',TURNSTILE_SECRET:'mock',DB:{
 prepare(sql){
  const stmt=db.prepare(sql)
  let args=[]
  return {bind(...v){args=v;return this},first:key=>key?stmt.get(...args)?.[key]:stmt.get(...args),run:()=>({meta:stmt.run(...args)})}
 },
 async batch(queries){return queries.map(q=>q.run())}
}}
const origin='https://example.test'
const request=(path,fields,cookie='')=>{
 const body=new URLSearchParams(fields)
 return new Request(origin+path,{method:'POST',headers:{origin,cookie,'content-length':String(body.toString().length)},body})
}
let action='other'
globalThis.fetch=async()=>Response.json({success:true,hostname:'example.test',action})
const login=(password='bad',username='admin')=>authenticate(request('/admin/login/',{username,password,'cf-turnstile-response':'mock'}),env,{})
assert.equal((await login()).status,403)
action='admin_login'
assert.equal((await login('bad','typo')).status,401)
for(const seconds of [0,0,15,60,300,900]){
 const response=await login()
 assert.equal(response.status,seconds?429:401)
 if(seconds){
  assert.equal(+response.headers.get('retry-after'),seconds)
  assert.equal((await login(env.ADMIN_PASSWORD)).status,429)
  db.exec('UPDATE login_state SET until_time=0')
 }
}
assert.equal((await login()).status,423)
assert.equal((await login(env.ADMIN_PASSWORD)).status,423)
db.exec(readFileSync('unlock-admin.sql','utf8'))
const ok=await login(env.ADMIN_PASSWORD)
assert.equal(ok.status,303)
const cookie=ok.headers.get('set-cookie').split(';')[0]
const inbox=()=>authenticate(new Request(origin+'/admin/',{headers:{cookie}}),env,{})
assert.equal(await inbox(),null)
await authenticate(request('/admin/logout/',{},cookie),env,{})
assert.match(await (await inbox()).text(),/cf-turnstile/)
assert(await saveSettings(env,new URLSearchParams({Instagram:'https://instagram.com.attacker.test/'})))
assert(await saveSettings(env,new URLSearchParams({whatsapp:'javascript:void(0)'})))
assert.equal(await saveSettings(env,new URLSearchParams({whatsapp:'+91 99999 99999'})),undefined)
const session=crypto.randomUUID()
for(const id of [session,session,crypto.randomUUID(),'']){
 const req=request('/api/site/',{session:id,path:'/about/'})
 req.cf={city:'Delhi',country:'IN'}
 const result=await publicSite(req,env,{waitUntil(){}})
 assert.equal((await result.json()).whatsapp,null)
}
assert.deepEqual({...db.prepare('SELECT count(*) sessions,sum(views) views,location FROM visits').get()},{sessions:2,views:3,location:'Delhi, IN'})
console.log('Lockouts, recovery, logout, publishing validation and traffic counts passed')
