import {networks,readSettings} from './site.js'
export const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const layout=(title,body)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · To Get Viral</title><link rel="icon" href="/brand.svg"><link rel="stylesheet" href="/workspace.css"></head><body>${body}</body></html>`
const number=value=>value.toLocaleString('en-IN')
function breakdown(title,rows){
 return `<section><h2>${title}</h2>${rows.map(({label,n})=>`<div class="rank"><span>${escape(label)}</span><strong>${number(n)}</strong><meter min="0" max="${rows[0].n}" value="${n}"></meter></div>`).join('')||'<p>No visits recorded for this period.</p>'}</section>`
}
export async function overview(env,url,counts,stages){
 const days=url.searchParams.get('days')==='30'?30:7
 const now=Date.now()+19800000
 const dates=Array.from({length:days},(_,i)=>new Date(now-(days-1-i)*86400000).toISOString().slice(0,10))
 const query=s=>env.DB.prepare(s).bind(dates[0])
 const [traffic,places,entries]=await env.DB.batch([
  query('SELECT day,count(*) n,sum(views) views FROM visits WHERE day>=? GROUP BY day'),
  ...['location','entry'].map(key=>query('SELECT '+key+' label,count(*) n FROM visits WHERE day>=? GROUP BY '+key+' ORDER BY n DESC LIMIT 6'))
 ])
 const series=dates.map(day=>traffic.results.find(t=>t.day===day)||{day,n:0,views:0})
 const peak=Math.max(1,...series.map(t=>t.views))
 const sum=(list,key)=>list.reduce((n,t)=>n+t[key],0)
 const total=sum(counts,'n'),late=sum(counts,'late')
 const cards=[['Visitor sessions',number(sum(series,'n')),'Last '+days+' days','#traffic'],['Page views',number(sum(series,'views')),'Last '+days+' days','#traffic'],['Enquiries',number(total),late+' overdue · all time','#inbox'],['Won revenue','₹'+number(counts.find(c=>c.stage==='Won')?.total||0),'All time','?stage=Won#inbox']]
 return `<div class="metrics">${cards.map(([label,n,caption,href])=>`<a href="${href}">${label} ↗<b>${n}</b>${caption}</a>`).join('')}</div>
 <div class="split"><section id="traffic"><div class="row"><h2>Website traffic</h2><nav>${[7,30].map(n=>`<a class="${days===n?'active':''}" href="?days=${n}#traffic">${n}D</a>`).join('')}</nav></div>
 <p><i></i> Sessions &nbsp; <i class="purple"></i> Page views · IST</p>
 <div class="chart">${series.map(({day,n,views},i)=>`<button type="button" aria-label="${day}, ${n} sessions, ${views} views" style="--height:${100*views/peak}%;--fill:${100*n/(views||1)}%;--offset:${i<days*.25?'0%':i>=days*.75?'-100%':'-50%'}"><span>${day.slice(5)}<br>${n} sessions<br>${views} views</span><em>${days===7||i%5===0||i===29?day.slice(8):''}</em></button>`).join('')}</div>
 <p>${dates[0]} — ${dates.at(-1)} · One session per browser tab per day. Locations are approximate. Blockers can reduce counts.</p></section>
 <section><h2>Lead pipeline</h2><p>All time · Select a stage to filter</p>${stages.map(s=>{const n=counts.find(c=>c.stage===s)?.n||0;return `<a class="stage" href="?stage=${s}#inbox">${s}<meter value="${n}" max="${total||1}"></meter><strong>${n}</strong></a>`}).join('')}</section></div>
 <div class="split equal">${breakdown('Top locations · sessions',places.results)}${breakdown('Entry pages · sessions',entries.results)}</div>`
}
export async function settings(env){
 const {links,enabled,whatsapp}=await readSettings(env)
 return `<section id="settings"><small>PUBLIC WEBSITE</small><h2>Social profiles & WhatsApp</h2>
 <p>Use full profile URLs. Leave fields empty to hide them in the footer.</p>
 <form method="post" class="grid" action="/admin/">
 ${Object.entries(networks).map(([key,domain])=>`<label>${key}<input type="url" name="${key}" placeholder="https://${domain}/…" value="${escape(links?.[key]||'')}" maxlength="500"></label>`).join('')}
 <label>WhatsApp · include country code<input name="whatsapp" maxlength="500" value="${escape(whatsapp||'')}" placeholder="+91… or https://wa.me/…"></label>
 <label class="toggle"><input type="checkbox" name="enabled" ${enabled?'checked':''}>Show floating WhatsApp button</label>
 <button name="publish" value="1">Save & publish ↗</button></form></section>`
}
