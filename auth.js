import {layout} from './dashboard.js'
const digest=async value=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))
const tokenHash=async token=>Array.from(await digest(token),n=>n.toString(16).padStart(2,'0')).join('')
const same=async(a,b)=>crypto.subtle.timingSafeEqual(await digest(a),await digest(b))
export async function authenticate(req,env,headers){
 const url=new URL(req.url)
 const local=['localhost','127.0.0.1'].includes(url.hostname)&&!env.TURNSTILE_SITE_KEY&&!env.TURNSTILE_SECRET
 const site=local?'1x00000000000000000000AA':env.TURNSTILE_SITE_KEY
 const secret=local?'1x0000000000000000000000000000000AA':env.TURNSTILE_SECRET
 const cookie=local?'tgv_local':'__Host-tgv'
 const attributes='; Path=/; SameSite=Strict; HttpOnly'+(local?'':'; Secure')
 const sql=s=>env.DB.prepare(s)
 const redirect=(value,age)=>new Response(null,{status:303,headers:{...headers,Location:'/admin/','Set-Cookie':cookie+'='+value+'; Max-Age='+age+attributes}})
 const post=req.method==='POST'
 if(post&&req.headers.get('Origin')!==url.origin)return new Response('Invalid origin',{status:403,headers})
 if(!['POST','GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers})
 const token=req.headers.get('cookie')?.split(/; */).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1)
 if(token){
  const id=await tokenHash(token)
  if(post&&url.pathname==='/admin/logout/'){
   await sql('DELETE FROM admin_sessions WHERE token=?').bind(id).run()
   return redirect('',0)
  }
  if(await sql('SELECT 1 FROM admin_sessions WHERE token=? AND expires>unixepoch()').bind(id).first())
   return url.pathname==='/admin/'?null:new Response(null,{status:303,headers:{...headers,Location:'/admin/'}})
 }
 const login=(message='',status=200,locked=false)=>new Response(layout('Sign in',`
 <main class="login"><div class="brand"><img src="/brand.svg" width="42" alt=""> To Get Viral</div>
 <small>PRIVATE WORKSPACE</small><h1>${locked?'Sign-in paused':'Welcome back'}</h1>
 ${message?'<p role="alert">'+message+'</p>':''}
 ${locked?'':`<form method="post" action="/admin/login/">
 <label>Admin ID<input name="username" autocomplete="username" required maxlength="100"></label>
 <label>Password<input type="password" name="password" autocomplete="current-password" required maxlength="512"></label>
 <div class="cf-turnstile" data-sitekey="${site}" data-action="admin_login" data-size="flexible"></div>
 <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
 <button>Open dashboard ↗</button></form>`}
 <a href="/">← Back to website</a></main>`),{status,headers})
 if(!site||!secret||!env.ADMIN_PASSWORD||env.ADMIN_PASSWORD.length<12)return login('Sign-in is unavailable.',503,true)
 async function blocked(){
  const state=await sql('SELECT failures,until_time-unixepoch() wait FROM login_state WHERE id=1').first()
  if(state.failures>=7)return login('Account locked. The owner must reset the lock in Cloudflare D1.',423,true)
  if(state.wait>0){
   headers['Retry-After']=String(state.wait)
   headers.Refresh=state.wait+'; url=/admin/'
   return login('Try again in '+state.wait+' seconds. This page will refresh automatically.',429,true)
  }
 }
 const lock=await blocked()
 if(lock)return lock
 if(!post)return login()
 if(url.pathname!=='/admin/login/')return login('Please sign in again.',401)
 if(!req.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')||Number(req.headers.get('Content-Length')??Infinity)>8192)return login('Invalid request.',400)
 const data=await req.formData()
 const response=data.get('cf-turnstile-response')
 const user=data.get('username'),password=data.get('password')
 if(!user||!password||!response||response.length>2048)return login('Complete all fields and the security check.',400)
 try{
  const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret,response}),signal:AbortSignal.timeout(6000)}).then(r=>r.json())
  if(!check.success||(!local&&(check.hostname!==url.hostname||check.action!=='admin_login')))return login('Security check expired or failed. Try again.',403)
 }catch{return login('Security check unavailable. Try again shortly.',503)}
 const known=await same(user,env.ADMIN_USERNAME||'admin')
 const correct=await same(password,env.ADMIN_PASSWORD)
 if(!known||!correct){
  if(known)await sql(`UPDATE login_state SET failures=failures+1,until_time=unixepoch()+CASE failures WHEN 2 THEN 15 WHEN 3 THEN 60 WHEN 4 THEN 300 WHEN 5 THEN 900 ELSE 0 END WHERE id=1 AND failures<7 AND until_time<=unixepoch()`).run()
  return await blocked()||login('Check your admin ID and password.',401)
 }
 const fresh=crypto.randomUUID()+crypto.randomUUID()
 const [,insert]=await env.DB.batch([
  sql('DELETE FROM admin_sessions WHERE expires<=unixepoch()'),
  sql('INSERT INTO admin_sessions SELECT ?,unixepoch()+28800 FROM login_state WHERE id=1 AND failures<7 AND until_time<=unixepoch()').bind(await tokenHash(fresh)),
  sql('UPDATE login_state SET failures=0,until_time=0 WHERE id=1 AND failures<7 AND until_time<=unixepoch()')
 ])
 if(!insert.meta.changes)return await blocked()||login('Please try again.',409)
 return redirect(fresh,28800)
}
