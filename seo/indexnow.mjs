// Tells Bing and other IndexNow search engines about our pages. Google does not use IndexNow.
// Run after a release: node seo/indexnow.mjs
const site='https://togetviral.com',key='f95200ce89d8b2a7a4f55d4c29455513'
const xml=await (await fetch(site+'/sitemap-0.xml')).text()
const all=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
const urlList=process.argv.includes('--all')?all:all.filter(u=>!u.includes('/guides/'))
const res=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host:'togetviral.com',key,keyLocation:site+'/'+key+'.txt',urlList})})
console.log(res.ok?'Sent':'Refused',urlList.length,'addresses. Status',res.status)
