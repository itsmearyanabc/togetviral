import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const host='http://127.0.0.1:'+(process.env.TEST_PORT||8787)
const password=JSON.parse(readFileSync('.dev.vars','utf8').trim().split('=')[1])
let auth
async function check(path,status=200,data,login=false){
 const res=await fetch(host+path,{headers:{Origin:host,...(login?{Cookie:auth}:{})},redirect:'manual',method:data?'POST':'GET',body:data?new URLSearchParams(data):undefined})
 assert.equal(res.status,status,path+' '+res.status)
 if(res.headers.has('set-cookie'))auth=res.headers.get('set-cookie').split(';')[0]
 return res.text()
}
assert((await check('/admin/')).includes('cf-turnstile'))
await check('/admin/login/',400,{username:'admin',password})
await check('/admin/login/',303,{username:'admin',password,'cf-turnstile-response':'XXXX.DUMMY.TOKEN.XXXX'})
let inbox=await check('/admin/',200,null,true)
if(!inbox.includes('demo@example.invalid')){
 await check('/api/contact/',303,{name:'Demo • Coffee studio',email:'demo@example.invalid',brief:'Local test only. We are launching a new filter coffee blend and need a short video.'})
 inbox=await check('/admin/',200,null,true)
 assert(inbox.includes('demo@example.invalid'))
 const id=inbox.match(/name=id value="(\d+)"/)[1]
 await check('/admin/',303,{id,stage:'Contacted'},true)
 assert((await check('/admin/?stage=Contacted',200,null,true)).includes('demo@example.invalid'))
}
console.log('Inbox OK')
const paths=[...(await check('/sitemap-0.xml')).matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname)
assert(paths.length>=98)
// Worksheets are kept out of the sitemap, so find them on the sitemap page. They must still load, and must say noindex.
const worksheets=[...new Set([...(await check('/sitemap/')).matchAll(/href="(\/guides\/[^/"]+\/[^/"]+\/)"/g)].map(m=>m[1]))]
assert.equal(worksheets.length,300)
const titles=new Set()
for(let i=0;i<paths.length;i+=10)await Promise.all(paths.slice(i,i+10).map(async p=>titles.add((await check(p)).match(/<title>(.*?)<\/title>/)[1])))
assert.equal(titles.size,paths.length)
for(let i=0;i<worksheets.length;i+=10)await Promise.all(worksheets.slice(i,i+10).map(async p=>{const html=await check(p);assert(html.includes('content="noindex,follow"'),p);titles.add(html.match(/<title>(.*?)<\/title>/)[1])}))
assert.equal(titles.size,paths.length+300)
console.log(titles.size,'unique page titles,',worksheets.length,'worksheets kept out of search')
assert.equal(paths.filter(p=>p.startsWith('/guides/')).length,21)
const lookup='/admin/?q=DemoMarket'
if(!(await check(lookup,200,null,true)).includes('campaign@example.invalid')){
 await check('/api/contact/',303,{name:'Demo • Campaign',email:'campaign@example.invalid',brief:'Local attribution test',market:'DemoMarket',landing:'/guides/coffee-roasters/'})
}
assert((await check(lookup,200,null,true)).includes('Entry · /guides/coffee-roasters/'))
console.log('Entry and market search OK')

await check('/admin/logout/',303,{},true)
assert((await check('/admin/',200,null,true)).includes('cf-turnstile'))
