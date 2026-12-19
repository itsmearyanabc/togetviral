import {telegramPanel,configure,notify} from './telegram.js'
const stages=['New','Contacted','Qualified','Won','Closed']
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const hash=s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
export default {async fetch(req,env,ctx){
 const url=new URL(req.url),admin=url.pathname==='/admin/'
 if(/^\/(packages|pricing)\/?$/.test(url.pathname))return Response.redirect(url.origin+'/#brief',301)
 if(url.pathname==='/admin')return Response.redirect(url.origin+'/admin/',308)
 if(!admin&&url.pathname!=='/api/contact/')return env.ASSETS.fetch(req)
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
 const stage=f.get('stage')
 if(!stages.includes(stage))return error(400,'Invalid stage')
 await sql('UPDATE leads SET stage=? WHERE id=?').bind(stage,Number(f.get('id'))).run()
 }else{
 const [name,email,brief]=['name','email','brief'].map(k=>String(f.get(k)||'').trim())
 if(f.get('website')||!name||name.length>100||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!brief||brief.length>1500)return error(400,'Check your name, email and brief. Go back to edit.')
 const market=String(f.get('market')||'').trim().slice(0,80)
 const entry=String(f.get('landing')||'')
 const landing=entry.length<180&&/^\/(?:(?:guides|services|about|packages|privacy)\/(?:[a-z0-9-]+\/){0,2})?$/.test(entry)?entry:null
 const saved=await sql('INSERT INTO leads(name,email,brief,market,landing) VALUES(?,?,?,?,?)').bind(name,email,brief,market||null,landing).run()
 ctx.waitUntil(notify(env,saved.meta.last_row_id,url.origin))
 }
 return Response.redirect(url.origin+(admin?url.pathname+url.search:'/?sent=1#brief'),303)
 }
 if(!admin)return error(405,'POST required')
 const q=(url.searchParams.get('q')||'').slice(0,100),stage=url.searchParams.get('stage')||'',page=Math.max(1,parseInt(url.searchParams.get('page'))||1)
 const {results}=await sql("SELECT * FROM leads WHERE (name LIKE ? OR email LIKE ? OR market LIKE ? OR landing LIKE ?) AND (?='' OR stage=?) ORDER BY id DESC LIMIT 51 OFFSET ?").bind(...Array(4).fill('%'+q+'%'),stage,stage,(page-1)*50).all()
 const counts=(await sql('SELECT stage,count(*) n FROM leads GROUP BY stage').all()).results
 const options=s=>stages.map(v=>'<option '+(v===s?'selected':'')+'>'+v+'</option>').join('')
 const link=p=>' ?'+new URLSearchParams({q,stage,page:p})
 headers['Content-Type']='text/html;charset=utf-8'
 const notice=new Map([['failed','Could not connect. Check the bot token and send the new code below in a private chat.'],['connected','Telegram connected.'],['tested','Test sent.'],['disconnected','Bot disconnected.']]).get(url.searchParams.get('bot'))||''
 return new Response(`<!doctype html><html lang=en><meta name=viewport content="width=device-width"><title>Lead inbox • To Get Viral</title>
<style>details{background:white;padding:20px;border-radius:15px;margin-bottom:24px}summary{cursor:pointer;font-weight:bold}li{line-height:1.6;margin-bottom:8px}article:target{outline:3px solid #ff633c}body{background:#f7f5eb;font:17px Arial;margin:5% auto;width:min(92%,980px)}h1{font-size:clamp(40px,7vw,84px);letter-spacing:-.07em;margin:30px 0}nav,form{display:flex;gap:8px;flex-wrap:wrap}nav a{flex:1;background:#d4fb51;padding:16px;text-decoration:none;color:black;border-radius:12px}b{display:block;font-size:34px}article{background:white;border-radius:16px;padding:24px;margin:16px 0;overflow-wrap:anywhere}input,button,select{font:inherit;padding:12px;border:1px solid;border-radius:9px}button{background:#191919;color:white;cursor:pointer}p{white-space:pre-wrap}form{margin-top:24px}</style>
<a href="/">To Get Viral ↗</a><h1>Lead inbox</h1>
<p>${notice}</p>${await telegramPanel(env).catch(()=>"<p>Telegram unavailable</p>")}<nav>${stages.map(s=>'<a href="?stage='+s+'">'+s+'<b>'+(counts.find(c=>c.stage===s)?.n||0)+'</b></a>').join('')}</nav>
<form><input name=q placeholder="Name, email, city or path" value="${escape(q)}"><select name=stage aria-label="Filter"><option value="">All stages</option>${options(stage)}</select><button>Search</button></form>
${results.slice(0,50).map(r=>`<article id="lead-${r.id}"><small>#${r.id} · ${r.created} UTC · Telegram ${escape(r.notification||"—")}</small><h2>${escape(r.name)}</h2>${escape(r.email)}<p>Market · ${escape(r.market||"Unspecified")}<br>Entry · ${escape(r.landing||"Unspecified")}</p><p>${escape(r.brief)}</p><form method=post><input type=hidden name=id value="${r.id}"><select aria-label="Stage" name=stage>${options(r.stage)}</select><button>Update</button></form></article>`).join('')||'<p>No matching enquiries.</p>'}
${page>1?'<a href="'+link(page-1)+'">Newer </a>':''}${results.length>50?'<a href="'+link(page+1)+'">Older</a>':''}</html>`,{headers})
}}
