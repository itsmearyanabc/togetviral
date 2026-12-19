async function connect(){
 const body=new URLSearchParams({path:location.pathname})
 try{
  if(navigator.doNotTrack!=='1'&&!navigator.globalPrivacyControl){
   const session=sessionStorage.getItem('tgv-visit')||crypto.randomUUID()
   sessionStorage.setItem('tgv-visit',session)
   body.set('session',session)
  }
 }catch{}
 const response=await fetch('/api/site/',{method:'POST',body,credentials:'omit',referrerPolicy:'origin'})
 if(!response.ok)return
 const {links,whatsapp}=await response.json()
 const link=(name,url)=>{
  const anchor=document.createElement('a')
  anchor.href=url
  anchor.target='_blank'
  anchor.rel='noopener noreferrer'
  anchor.textContent=name
  return anchor
 }
 const footer=document.querySelector('footer > div')
 for(const [name,url] of Object.entries(links||{}))footer.append(link(name+' ↗',url))
 if(whatsapp){
  const chat=link('WhatsApp ↗',whatsapp)
  chat.className='tgv-chat'
  chat.setAttribute('aria-label','Chat with To Get Viral on WhatsApp')
  document.body.append(chat)
 }
}
connect().catch(()=>{})
