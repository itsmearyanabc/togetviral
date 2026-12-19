const enc=new TextEncoder()
const bytes=hex=>Uint8Array.from(hex.match(/../g),pair=>parseInt(pair,16))
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
async function crypt(key,value,save){
 const iv=save?crypto.getRandomValues(new Uint8Array(12)):bytes(value.slice(0,24))
 const k=await crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['encrypt','decrypt'])
 const alg={name:'AES-GCM',iv}
 if(save)return hex(iv)+hex(await crypto.subtle.encrypt(alg,k,enc.encode(JSON.stringify(value))))
 return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(alg,k,bytes(value.slice(24)))))
}
async function api(token,method,data){
 const res=await fetch('https://api.telegram.org/bot'+token+'/'+method,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
  redirect:'error',signal:AbortSignal.timeout(6500)
 })
 const result=await res.json()
 if(!res.ok||!result.ok)throw Error('Telegram unavailable')
 return result.result
}
const read=env=>env.DB.prepare('SELECT config FROM telegram_settings WHERE id=1').first('config')
const send=({token,chat},text)=>api(token,'sendMessage',{chat_id:chat,text,link_preview_options:{is_disabled:true}})
export async function telegramPanel(env){
 if(!env.TELEGRAM_CONFIG_KEY)return '<p>Telegram setup requires TELEGRAM_CONFIG_KEY.</p>'
 const connected=await read(env)
 if(connected)return '<details><summary>Telegram · Connected</summary><form method="post"><button name="telegram" value="test">Send test</button><button name="telegram" value="disconnect">Disconnect bot</button></form></details>'
 const code=crypto.randomUUID().replaceAll('-','').slice(0,16)
 const proof=await crypt(env.TELEGRAM_CONFIG_KEY,{code,expires:Date.now()+600000},true)
 return `<details><summary>Telegram · Connect your bot</summary>
 <ol><li>In Telegram, open <a href="https://t.me/BotFather" target="_blank" rel="noreferrer">@BotFather</a> and use /newbot. Use a dedicated bot without a webhook.</li>
 <li>Start a private chat with your bot. Send it exactly <strong>connect ${code}</strong> within 10 minutes. Keep this page open.</li>
 <li>Paste the bot token below. We encrypt it and send a confirmation. Alerts contain a lead number and inbox link only.</li></ol>
 <form method="post" autocomplete="off"><input type="hidden" name="proof" value="${proof}"><input type="password" required name="token" aria-label="Telegram bot token" autocomplete="new-password" placeholder="Bot token"><button name="telegram" value="connect">Connect and test</button></form></details>`
}
export async function configure(env,form){
 const action=form.get('telegram'),key=env.TELEGRAM_CONFIG_KEY
 if(action==='disconnect'){
  await env.DB.prepare('DELETE FROM telegram_settings WHERE id=1').run()
  return 'disconnected'
 }
 if(action==='test'){
  await send(await crypt(key,await read(env)),'To Get Viral · Test notification')
  return 'tested'
 }
 const token=String(form.get('token')||'').trim()
 if(action!=='connect'||!/^\d{5,15}:[\w-]{25,100}$/.test(token))throw Error()
 const {code,expires}=await crypt(key,form.get('proof'))
 if(!code||!(expires>Date.now()))throw Error()
 const updates=await api(token,'getUpdates',{limit:100,timeout:0})
 const msg=updates.map(u=>u.message).find(m=>m?.chat.type==='private'&&m.text==='connect '+code&&m.date*1000>=expires-601000)
 if(!msg)throw Error()
 const config={token,chat:msg.chat.id}
 await send(config,'To Get Viral · Connected. New enquiry alerts will arrive here.')
 await env.DB.prepare('INSERT INTO telegram_settings(id,config) VALUES(1,?)').bind(await crypt(key,config,true)).run()
 return 'connected'
}
export async function notify(env,id,origin){
 let status='Failed'
 try{
  const raw=await read(env)
  if(!raw)return
  await send(await crypt(env.TELEGRAM_CONFIG_KEY,raw),'To Get Viral · New enquiry #'+id+'\n'+origin+'/admin/#lead-'+id)
  status='Sent'
 }catch{ /* Keep the saved enquiry and never log a token-bearing URL. */ }
 await env.DB.prepare('UPDATE leads SET notification=? WHERE id=?').bind(status,id).run()
}
