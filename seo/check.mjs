import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=process.argv[2]||'dist'
const xml=readFileSync(root+'/sitemap-0.xml','utf8')
const urls=new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]))
const seen=new Set(),queue=[new URL('/',[...urls][0]).href]
const titles=new Set(),hidden=new Set()
while(queue.length){
 const url=queue.pop()
 if(seen.has(url))continue
 seen.add(url)
 const html=readFileSync(root+new URL(url).pathname+'index.html','utf8')
 // A page is either in the sitemap or marked noindex, never both and never neither.
 const noindex=html.includes('<meta name="robots" content="noindex,follow">')
 assert.notEqual(urls.has(url),noindex,url)
 if(noindex)hidden.add(url)
 assert(html.includes('rel="canonical" href="'+url+'"'),url)
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1,url)
 const title=html.match(/<title>(.*?)<\/title>/)?.[1]
 assert(title&&!titles.has(title),url)
 titles.add(title)
 for(const [,path] of html.matchAll(/<a [^>]*href="(\/[^"?#]*)/g))if(path!=="/sitemap-index.xml")queue.push(new URL(path,url).href)
}
assert.deepEqual(new Set([...seen].filter(u=>!hidden.has(u))),urls)
assert([...hidden].every(u=>/\/guides\/[^/]+\/[^/]+\/$/.test(u)),'Only worksheets may be hidden from search')
console.log(urls.size,'pages for search,',hidden.size,'worksheets kept out;',seen.size,'reachable pages with matching canonicals, unique titles and one H1')
