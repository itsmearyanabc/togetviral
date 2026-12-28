import {authenticate} from './auth.js'
import {layout,escape,overview,settings} from './dashboard.js'
import {publicSite,saveSettings} from './site.js'
import {telegramPanel,configure,notify} from './telegram.js'
const stages=['New','Contacted','Qualified','Booked','Attended','Proposal','Won','Closed']
export default {async fetch(req,env,ctx){
 const url=new URL(req.url),admin=url.pathname.startsWith('/admin/')
 if(['www.togetviral.com','togetviral.armedias007.workers.dev'].includes(url.hostname)||(url.hostname==='togetviral.com'&&url.protocol==='http:')){
  return Response.redirect('https://togetviral.com'+url.pathname+url.search,308)
 }
 if(url.pathname==='/api/site/')return publicSite(req,env,ctx)
 if(/^\/(packages|pricing)\/?$/.test(url.pathname))return Response.redirect(url.origin+'/#brief',301)
 if(url.pathname==='/admin')return new Response(null,{status:308,headers:{Location:'/admin/','Cache-Control':'no-store','X-Robots-Tag':'noindex'}})
 if(!admin&&url.pathname!=='/api/contact/'){
 const asset=await env.ASSETS.fetch(req)
 if(asset.status!==404||req.method!=='GET'||!req.headers.get('accept')?.includes('text/html'))return asset
 const missing=await env.ASSETS.fetch(new URL('/404',url.origin))
 return missing.ok?new Response(missing.body,{status:404,headers:{'Content-Type':'text/html;charset=utf-8','X-Robots-Tag':'noindex'}}):asset
 }
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}
 const error=(status,msg)=>new Response(msg,{status,headers})
 if(admin){
 headers['Content-Type']='text/html;charset=utf-8'
 headers['Referrer-Policy']='same-origin'
 headers['Content-Security-Policy']+="; base-uri 'none'; img-src 'self'; style-src-elem 'self'; script-src https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; connect-src https://challenges.cloudflare.com"
 const gate=await authenticate(req,env,headers)
 if(gate)return gate
 }
 const sql=s=>env.DB.prepare(s)
 if(req.method==='POST'){
 if(req.headers.get('origin')!==url.origin)return error(403,'Invalid origin')
 if(!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||Number(req.headers.get('content-length')??Infinity)>20000)return error(400,'Invalid form')
 const f=await req.formData()
 if(admin){
 if(f.has('publish')){
  const failure=await saveSettings(env,f)
  if(failure)return error(400,layout('Check settings','<main class="login"><h2>'+escape(failure)+'</h2><p>Go back to edit your settings.</p><a href="/admin/#settings">Return to settings</a></main>'))
  return Response.redirect(url.origin+'/admin/?saved=1#settings',303)
 }
 if(f.has('telegram')){
  const result=await configure(env,f).catch(()=>'failed')
  return Response.redirect(url.origin+'/admin/?bot='+result+'#alerts',303)
 }
 const id=Number(f.get('id'))
 if(f.get('resend')==='1'){
  const task=await sql("UPDATE leads SET notification='Retrying' WHERE id=? AND notification='Failed'").bind(id).run()
  if(task.meta.changes)await notify(env,id,url.origin)
  return Response.redirect(url.href,303)
 }
 const stage=f.get('stage')
 if(!stages.includes(stage))return error(400,'Invalid stage')
 const field=(k,n=80)=>String(f.get(k)||'').trim().slice(0,n)
 const date=k=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(field(k))?field(k):null
 const amount=Number(f.get('revenue'))
 if(!Number.isSafeInteger(amount)||amount<0)return error(400,'Invalid amount')
 if(!f.has('owner'))await sql('UPDATE leads SET stage=? WHERE id=?').bind(stage,id).run()
 else await sql("UPDATE leads SET stage=?,owner=?,due=?,notes=?,appointment=?,lost_reason=?,revenue=?,first_reply=CASE WHEN ? THEN COALESCE(first_reply,CURRENT_TIMESTAMP) ELSE first_reply END WHERE id=?").bind(stage,field('owner')||'Inbox',date('due'),field('notes',2000),date('appointment'),field('lost_reason',250),amount,f.has('replied')?1:0,id).run()
 }else{
 const [name,email,brief]=['name','email','brief'].map(k=>String(f.get(k)||'').trim())
 if(f.get('website')||!name||name.length>100||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!brief||brief.length>1500)return error(400,'Check your name, email and brief. Go back to edit.')
 const market=String(f.get('market')||'').trim().slice(0,80)
 const entry=String(f.get('landing')||'')
 const landing=entry.length<180&&/^\/(?:(?:guides|services|cost|leads|answers|worldwide|about|work|founders|privacy)\/(?:[a-z0-9-]+\/){0,2})?$/.test(entry)?entry:null
 const interest=String(f.get('interest')||'').slice(0,60)
 const request=String(f.get('request_id')||'')
 const requestId=/^[a-f0-9-]{36}$/.test(request)?request:null
 const source=landing?String(f.get('source')||'').replace(/[^a-zA-Z0-9_ .|:-]/g,'').slice(0,160):null
 const queue=/^(crm-implementation|whatsapp-automation|lead-follow-up|api-integrations|appointment-reminders|client-onboarding|email-marketing|ai-support|analytics|workflow-automation)$/.test(interest)?'Automation':interest?'Marketing':'Inbox'
 const saved=await sql("INSERT INTO leads(name,email,brief,market,landing,interest,request_id,owner,due,source) VALUES(?,?,?,?,?,?,?,?,strftime('%Y-%m-%dT%H:%M','now','+1 day','+330 minutes'),?) ON CONFLICT(request_id) DO NOTHING").bind(name,email,brief,market||null,landing,interest,requestId,queue,source).run()
 if(saved.meta.changes!==0)ctx.waitUntil(notify(env,saved.meta.last_row_id,url.origin))
 if(req.headers.get('accept')==='application/json')return Response.json({received:true,reference:requestId?.slice(0,8)},{headers})

 }
 return Response.redirect(url.origin+(admin?url.pathname+url.search+'#lead-'+Number(f.get('id')):'/?sent=1#brief'),303)
 }
 if(!admin)return error(405,'POST required')
 const q=(url.searchParams.get('q')||'').slice(0,100),stage=url.searchParams.get('stage')||'',page=Math.max(1,parseInt(url.searchParams.get('page'))||1)
 const overdue=url.searchParams.get('overdue')==='1'
 const now=new Date(Date.now()+19800000).toISOString().slice(0,16)
 const {results}=await sql(`SELECT leads.*,(SELECT group_concat(event,' | ') FROM (SELECT created||' UTC · '||stage||' · '||owner AS event FROM lead_events WHERE lead=leads.id ORDER BY id DESC LIMIT 8)) AS history FROM leads
 WHERE (name LIKE ? OR email LIKE ? OR market LIKE ? OR landing LIKE ? OR owner LIKE ? OR interest LIKE ? OR request_id LIKE ? OR source LIKE ?) AND (?='' OR stage=?) AND (?=0 OR (due<=? AND stage NOT IN ('Closed','Won'))) ORDER BY id DESC LIMIT 51 OFFSET ?`).bind(...Array(8).fill('%'+q+'%'),stage,stage,overdue?1:0,now,(page-1)*50).all()
 const counts=(await sql("SELECT stage,count(*) n,sum(CASE WHEN due<=? AND stage NOT IN ('Won','Closed') THEN 1 ELSE 0 END) late,sum(revenue) total FROM leads GROUP BY stage").bind(now).all()).results
 const field=(r,k,label,type='text')=>`<label>${label}<input type="${type}" name="${k}" value="${escape(r[k]??'')}"></label>`
 const options=s=>stages.map(v=>'<option '+(v===s?'selected':'')+'>'+v+'</option>').join('')
 const link=p=>'?'+new URLSearchParams({q,stage,page:p,overdue:overdue?'1':'0'})+'#inbox'
 headers['Content-Type']='text/html;charset=utf-8'
 const notice=new Map([['failed','Could not connect. Check the bot token and send the new code below in a private chat.'],['connected','Telegram connected.'],['tested','Test sent.'],['disconnected','Bot disconnected.']]).get(url.searchParams.get('bot'))||''
 return new Response(layout('Dashboard',`
 <header><div class="brand"><img width="32" src="/brand.svg" alt="">To Get Viral</div><nav><a href="#traffic">Analytics</a><a href="#inbox">Leads</a><a href="#settings">Website</a><a href="#alerts">Telegram</a><a href="/" target="_blank">View site ↗</a></nav><form method="post" action="/admin/logout/"><button>Sign out</button></form></header>
 <main><small>AGENCY WORKSPACE &nbsp; / &nbsp; INDIA</small><h1>Overview<span>.</span></h1>
 ${await overview(env,url,counts,stages)}
 <section id="inbox"><div class="row"><h2>Lead inbox</h2><nav><a href="/admin/#inbox">All enquiries</a><a href="?overdue=1#inbox">Overdue (${counts.reduce((n,r)=>n+r.late,0)})</a></nav></div>
 <form action="/admin/#inbox" class="search"><input aria-label="Search" name=q placeholder="Contact, owner, ref, source" value="${escape(q)}"><select name=stage aria-label="Filter"><option value="">All stages</option>${options(stage)}</select>${overdue?'<input type="hidden" name="overdue" value="1">':''}<button>Search</button></form>
 ${results.slice(0,50).map(r=>`<article id="lead-${r.id}"><details><summary><strong>${escape(r.name)}</strong> · ${escape(r.stage)} · ${escape(r.owner)} ${r.due&&r.due<=now&&!['Won','Closed'].includes(r.stage)?'<span class="late">Overdue</span>':''}</summary><small>#${r.id} · ${r.created} UTC · Telegram ${escape(r.notification||"—")}</small><h2>${escape(r.name)}</h2>${escape(r.email)}<p>Reference · ${escape(r.request_id?.slice(0,8)||r.id)} · ${escape(r.interest||'General')}<br>Source · ${escape(r.source||'Unspecified')}<br>Market · ${escape(r.market||"Unspecified")}<br>Entry · ${escape(r.landing||"Unspecified")}</p><p>${escape(r.brief)}</p><form method=post class="grid"><input type=hidden name=id value="${r.id}"><label>Stage<select aria-label="Stage" name=stage>${options(r.stage)}</select></label>
${field(r,'owner','Assigned to')}${field(r,'due','Follow up · IST','datetime-local')}${field(r,'appointment','Meeting · IST','datetime-local')}
${field(r,'lost_reason','Reason lost')}${field(r,'revenue','Won amount · INR','number')}
<textarea aria-label="Next action and notes" maxlength=2000 rows=3 name=notes placeholder="Next action and notes">${escape(r.notes||'')}</textarea>
${r.first_reply?'First reply '+escape(r.first_reply)+' UTC':'<label><input type=checkbox name=replied>Mark first human reply now</label>'}
<button>Update</button></form>
${r.due&&r.due<=now&&!['Won','Closed'].includes(r.stage)?'<p class="late">Follow-up overdue</p>':''}
${r.history?'<details><summary>Stage and owner history</summary>'+escape(r.history)+'</details>':''}
${r.notification==='Failed'?'<form method=post class="grid"><input type=hidden name=id value="'+r.id+'"><button name=resend value=1>Retry Telegram</button></form>':''}</details></article>`).join('')||'<p>No matching enquiries.</p>'}
${page>1?'<a href="'+link(page-1)+'">Newer </a>':''}${results.length>50?'<a href="'+link(page+1)+'">Older</a>':''}</section>
 ${url.searchParams.has('saved')?'<p role="status">Website settings published.</p>':''}
 ${await settings(env)}
 <section id="alerts"><h2>Lead notifications</h2><p>${notice}</p>${await telegramPanel(env).catch(()=>"<p>Telegram unavailable</p>")}</section></main>`),{headers})
}}
