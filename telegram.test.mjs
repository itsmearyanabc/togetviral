import assert from 'node:assert/strict'
import {telegramPanel,configure,notify} from './telegram.js'
import worker from './worker.js'
let stored,status,saved,code,fail=false
const env={TELEGRAM_CONFIG_KEY:'1a'.repeat(32),DB:{prepare(sql){
 return {first:()=>stored,bind(...args){this.args=args;return this},run(){
 if(sql.startsWith('INSERT INTO telegram'))stored=this.args[0]
 if(sql.startsWith('DELETE'))stored=null
 if(sql.startsWith('UPDATE'))status=this.args[0]
 if(sql.startsWith('INSERT INTO leads')){saved=true;return {meta:{last_row_id:123}}}
 }}
}}}
const token='123456:'+'a'.repeat(35)
const messages=[]
globalThis.fetch=async(url,{body})=>{
 if(fail)throw Error()
 if(url.endsWith('getUpdates'))return Response.json({ok:true,result:[{message:{chat:{id:22,type:'private'},date:Math.floor(Date.now()/1000),text:'connect '+code}}]})
 messages.push(JSON.parse(body))
 return Response.json({ok:true,result:{}})
}
const panel=await telegramPanel(env)
const proof=panel.match(/name="proof" value="(.*?)"/)[1]
const data=new URLSearchParams({proof,telegram:'connect',token})
await assert.rejects(configure(env,data))
code=panel.match(/<strong>connect (.*?)</)[1]
assert.equal(await configure(env,data),'connected')
assert(!stored.includes(token))
await notify(env,23,'https://example.com')
assert.equal(status,'Sent')
assert.equal(messages.at(-1).chat_id,22)
assert.equal(messages.at(-1).text,'To Get Viral · New enquiry #23\nhttps://example.com/admin/#lead-23')
fail=true
let delivery
const body=new URLSearchParams({name:'Sample',email:'demo@example.com',brief:'Sample project'})
const req=new Request('https://example.com/api/contact/',{method:'POST',headers:{origin:'https://example.com','content-length':String(body.toString().length)},body})
assert.equal((await worker.fetch(req,env,{waitUntil(job){assert(saved);delivery=job}})).status,303)
await delivery
assert.equal(status,'Failed')
assert.equal(await configure(env,new URLSearchParams({telegram:'disconnect'})),'disconnected')
assert.equal(stored,null)
console.log('Telegram simulation passed')
