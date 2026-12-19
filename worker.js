import {telegramPanel,configure,notify} from './telegram.js'
const stages=['New','Contacted','Qualified','Booked','Attended','Proposal','Won','Closed']
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const hash=s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
export default {async fetch(req,env,ctx){
 const url=new URL(req.url),admin=url.pathname==='/admin/'
 if(/^\/(packages|pricing)\/?$/.test(url.pathname))return Response.redirect(url.origin+'/#brief',301)
 if(url.pathname==='/admin')return Response.redirect(url.origin+'/admin/',308)
 if(!admin&&url.pathname!=='/api/contact/'){
 const asset=await env.ASSETS.fetch(req)
 if(asset.status!==404||req.method!=='GET'||!req.headers.get('accept')?.includes('text/html'))return asset
 const missing=await env.ASSETS.fetch(new URL('/404',url.origin))
 return missing.ok?new Response(missing.body,{status:404,headers:{'Content-Type':'text/html;charset=utf-8','X-Robots-Tag':'noindex'}}):asset
 }
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}
 const error=(status,msg)=>new Response(msg,{status,headers})
 if(admin){
 const key=env.ADMIN_PASSWORD
 if(!key||key.length<12||!crypto.subtle.timingSafeEqual(await hash(req.headers.get('authorization')||''),await hash('Basic '+btoa((env.ADMIN_USERNAME||'admin')+':'+key)))){
 headers['WWW-Authenticate']='Basic realm="To Get Viral"'
 return error(401,'Sign in to see enquiries.')
 }}
 const sql=s=>env.DB.prepare(s)
 if(req.method==='POST'){
 if(req.headers.get('origin')!==url.origin)return error(403,'Invalid origin')
 if(!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||Number(req.headers.get('content-length')??Infinity)>20000)return error(400,'Invalid form')
 const f=await req.formData()
 if(admin){
 if(f.has('telegram')){
  const result=await configure(env,f).catch(()=>'failed')
  return Response.redirect(url.origin+'/admin/?bot='+result,303)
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
 const landing=entry.length<180&&/^\/(?:(?:guides|services|about|work|founders|privacy)\/(?:[a-z0-9-]+\/){0,2})?$/.test(entry)?entry:null
 const interest=String(f.get('interest')||'').slice(0,60)
 const request=String(f.get('request_id')||'')
 const requestId=/^[a-f0-9-]{36}$/.test(request)?request:null
 const source=landing?String(f.get('source')||'').replace(/[^a-zA-Z0-9_ .|:-]/g,'').slice(0,160):null
 const queue=/^(crm-implementation|whatsapp-automation|lead-follow-up|api-integrations|appointment-reminders|client-onboarding|email-marketing|ai-support|analytics|workflow-automation)$/.test(interest)?'Automation':interest?'Marketing':'Inbox'
 const saved=await sql("INSERT INTO leads(name,email,brief,market,landing,interest,request_id,owner,due,source) VALUES(?,?,?,?,?,?,?,?,strftime('%Y-%m-%dT%H:%M','now','+1 day','+330 minutes'),?) ON CONFLICT(request_id) DO NOTHING").bind(name,email,brief,market||null,landing,interest,requestId,queue,source).run()
 if(saved.meta.changes!==0)ctx.waitUntil(notify(env,saved.meta.last_row_id,url.origin))
 if(req.headers.get('accept')==='application/json')return Response.json({received:true,reference:requestId?.slice(0,8)},{headers})

 }
 return Response.redirect(url.origin+(admin?url.pathname+url.search:'/?sent=1#brief'),303)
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
 const link=p=>' ?'+new URLSearchParams({q,stage,page:p,overdue:overdue?'1':'0'})
 headers['Content-Type']='text/html;charset=utf-8'
 const notice=new Map([['failed','Could not connect. Check the bot token and send the new code below in a private chat.'],['connected','Telegram connected.'],['tested','Test sent.'],['disconnected','Bot disconnected.']]).get(url.searchParams.get('bot'))||''
 return new Response(`<!doctype html><html lang=en><meta name=viewport content="width=device-width"><title>Lead inbox • To Get Viral</title>
<style>label{display:grid;gap:5px}input,textarea,select{max-width:100%;min-width:0}textarea{width:100%;font:inherit;padding:12px}form>*{max-width:100%}nav{margin-bottom:16px}.late{color:#ac250a}details{background:white;padding:20px;border-radius:15px;margin-bottom:24px}summary{cursor:pointer;font-weight:bold}li{line-height:1.6;margin-bottom:8px}article:target{outline:3px solid #ff633c}body{background:#f7f5eb;font:17px Arial;margin:5% auto;width:min(92%,980px)}h1{font-size:clamp(40px,7vw,84px);letter-spacing:-.07em;margin:30px 0}nav,form{display:flex;gap:8px;flex-wrap:wrap}nav a{flex:1;background:#d4fb51;padding:16px;text-decoration:none;color:black;border-radius:12px}b{display:block;font-size:34px}article{background:white;border-radius:16px;padding:24px;margin:16px 0;overflow-wrap:anywhere}input,button,select{font:inherit;padding:12px;border:1px solid;border-radius:9px}button{background:#191919;color:white;cursor:pointer}p{white-space:pre-wrap}form{margin-top:24px}</style>
<a href="/">To Get Viral ↗</a><h1>Lead inbox</h1>
<p>${notice}</p>${await telegramPanel(env).catch(()=>"<p>Telegram unavailable</p>")}<nav>${stages.map(s=>'<a href="?stage='+s+'">'+s+'<b>'+(counts.find(c=>c.stage===s)?.n||0)+'</b></a>').join('')}</nav>
<a href="/admin/">All enquiries</a> · <a href="?overdue=1">Overdue (${counts.reduce((n,r)=>n+r.late,0)})</a> · Won revenue ₹${(counts.find(c=>c.stage==='Won')?.total||0).toLocaleString('en-IN')}
<form><input name=q placeholder="Contact, owner, ref, source" value="${escape(q)}"><select name=stage aria-label="Filter"><option value="">All stages</option>${options(stage)}</select><button>Search</button></form>
${results.slice(0,50).map(r=>`<article id="lead-${r.id}"><small>#${r.id} · ${r.created} UTC · Telegram ${escape(r.notification||"—")}</small><h2>${escape(r.name)}</h2>${escape(r.email)}<p>Reference · ${escape(r.request_id?.slice(0,8)||r.id)} · ${escape(r.interest||'General')}<br>Source · ${escape(r.source||'Unspecified')}<br>Market · ${escape(r.market||"Unspecified")}<br>Entry · ${escape(r.landing||"Unspecified")}</p><p>${escape(r.brief)}</p><form method=post><input type=hidden name=id value="${r.id}"><label>Stage<select aria-label="Stage" name=stage>${options(r.stage)}</select></label>
${field(r,'owner','Assigned to')}${field(r,'due','Follow up · IST','datetime-local')}${field(r,'appointment','Meeting · IST','datetime-local')}
${field(r,'lost_reason','Reason lost')}${field(r,'revenue','Won amount · INR','number')}
<textarea aria-label="Next action and notes" maxlength=2000 rows=3 name=notes placeholder="Next action and notes">${escape(r.notes||'')}</textarea>
${r.first_reply?'First reply '+escape(r.first_reply)+' UTC':'<label><input type=checkbox name=replied>Mark first human reply now</label>'}
<button>Update</button></form>
${r.due&&r.due<=now&&!['Won','Closed'].includes(r.stage)?'<p class="late">Follow-up overdue</p>':''}
${r.history?'<details><summary>Stage and owner history</summary>'+escape(r.history)+'</details>':''}
${r.notification==='Failed'?'<form method=post><input type=hidden name=id value="'+r.id+'"><button name=resend value=1>Retry Telegram</button></form>':''}</article>`).join('')||'<p>No matching enquiries.</p>'}
${page>1?'<a href="'+link(page-1)+'">Newer </a>':''}${results.length>50?'<a href="'+link(page+1)+'">Older</a>':''}</html>`,{headers})
}}
