export const networks={Instagram:'instagram.com',LinkedIn:'linkedin.com',YouTube:'youtube.com',Facebook:'facebook.com',X:'x.com',Threads:'threads.com',Pinterest:'pinterest.com',Behance:'behance.net',GitHub:'github.com'}
export const readSettings=async env=>JSON.parse(await env.DB.prepare('SELECT settings FROM site_links WHERE id=1').first('settings')||'{}')
export async function saveSettings(env,form){
 const links={}
 for(const [label,host] of Object.entries(networks)){
  const value=form.get(label)?.trim()
  if(!value)continue
  const url=URL.canParse(value)&&new URL(value)
  if(!url||url.protocol!=='https:'||url.username||url.password||url.port||![host,'www.'+host].includes(url.hostname)||value.length>500)return 'Check the '+label+' address. Use https://'+host+'/your-profile.'
  links[label]=url.href
 }
 let whatsapp=form.get('whatsapp')?.trim()||''
 if(whatsapp){
  const digits=whatsapp.replace(/[ ()+-]/g,'')
  if(/^[1-9]\d{7,14}$/.test(digits))whatsapp='https://wa.me/'+digits
  else if(!/^https:\/\/(wa\.me\/(?:[1-9]\d{7,14}|message\/[a-z0-9]+)|api\.whatsapp\.com\/send\?phone=[1-9]\d{7,14})(?:[?&]text=[^\s]*)?$/i.test(whatsapp)||whatsapp.length>500)return 'Use a WhatsApp number with country code or a wa.me link.'
 }
 const enabled=form.has('enabled')
 if(enabled&&!whatsapp)return 'Add a WhatsApp number before enabling chat.'
 await env.DB.prepare('INSERT OR REPLACE INTO site_links VALUES(1,?)').bind(JSON.stringify({links,enabled,whatsapp})).run()
}
export async function publicSite(req,env,ctx){
 const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex'}
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||Number(req.headers.get('content-length')??Infinity)>1024||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return new Response(null,{status:403,headers})
 const form=await req.formData(),id=form.get('session'),path=form.get('path')
 if(/^[a-f0-9-]{36}$/.test(id)&&/^\/(?:[a-z0-9-]+\/){0,4}$/.test(path)&&path.length<180&&!/^\/(admin|api)\//.test(path)&&!/(bot|crawler|spider|preview)/i.test(req.headers.get('User-Agent')||'')){
  const location=[req.cf?.city,req.cf?.region,req.cf?.country].filter(Boolean).join(', ')||'Unknown'
  ctx.waitUntil(env.DB.batch([
   env.DB.prepare("INSERT INTO visits(day,visitor,location,entry) VALUES(date('now','+330 minutes'),?,?,?) ON CONFLICT(day,visitor) DO UPDATE SET views=views+1").bind(id,location,path),
   env.DB.prepare("DELETE FROM visits WHERE day<date('now','+330 minutes','-29 days')")
  ]).catch(()=>console.error('Visit recording unavailable')))
 }
 const {links,enabled,whatsapp}=await readSettings(env)
 return Response.json({links,whatsapp:enabled?whatsapp:null},{headers})
}
