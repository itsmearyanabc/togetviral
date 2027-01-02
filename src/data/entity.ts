import {pillars} from './pillars'
import entries from './founders.json'
const founders=entries as {name:string,links:string[][]}[]
// One set of facts for the About page and structured data, so search engines and AI tools always read the same thing.
const profiles=['https://www.instagram.com/togetviral/','https://x.com/togetviral']
export const facts:[string,string,string?][]=[
 ['Name','To Get Viral (TGV)'],
 ['What it is','A digital marketing agency'],
 ['Founded','2024'],
 ['Founders',founders.map(f=>f.name).join(' and '),'/founders/'],
 ['Serves','Clients in India and worldwide, working remotely'],
 ['Core services','Lead generation, lead funnels and booked meetings, personal branding, video editing, Meta Ads, Google Ads, website design and development'],
 ['Also offers','SEO, content production, CRM setup, WhatsApp and workflow automation'],
 ['Best suited to','B2B companies, real estate firms, builders and developers, channel partners and manufacturers. Also founders, clinics, coaches and online stores'],
 ['Projects delivered','More than 250'],
 ['Pricing','Private quote after a short brief','/#brief'],
 ['Contact','Project form on this website','/#brief'],
 ['Instagram','@togetviral',profiles[0]]
]
const names=['TGV','ToGetViral','togetviral.com']
// Tells Google which name to show above our results.
export const website=(site:string)=>({'@context':'https://schema.org','@type':'WebSite','@id':site+'#website',name:'To Get Viral',alternateName:names,url:site,publisher:{'@id':site+'#organization'}})
export const organisation=(site:string)=>({
 '@context':'https://schema.org','@type':'Organization','@id':site+'#organization',
 name:'To Get Viral',alternateName:names,url:site,logo:new URL('/to-get-viral.png',site).href,
 description:'To Get Viral is a digital marketing agency based in India that works with clients worldwide. It builds lead funnels, qualified leads and booked meetings for B2B companies, real estate firms, builders, channel partners and manufacturers, supported by personal branding, video editing, Meta Ads, Google Ads and websites.',
 foundingDate:'2024',...(founders.length?{founder:founders.map(f=>({'@type':'Person',name:f.name,url:site+'founders/',sameAs:f.links.map(l=>l[1])}))}:{}),areaServed:['India','United States','United Kingdom','United Arab Emirates','Saudi Arabia','Qatar','Kuwait','Canada','Australia','New Zealand','Singapore'].map(name=>({'@type':'Country',name})),sameAs:profiles,
 knowsAbout:['B2B lead generation','Real estate lead generation','Lead funnels','Appointment setting','Personal branding','Video editing','Meta Ads','Google Ads','Lead generation','Web design','Marketing automation'],
 hasOfferCatalog:{'@type':'OfferCatalog',name:'Core services',itemListElement:pillars.map(p=>({'@type':'Offer',itemOffered:{'@type':'Service',name:p.heading,description:p.intro,url:new URL('/services/'+p.slug+'/',site).href}}))}
})
export function breadcrumbs(path:string,title:string,site:string,trail?:[string,string][]){
 const parts=path.split('/').filter(Boolean)
 if(!trail&&(parts[0]!=='services'||parts.length<2))return
 return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['Home','/'],...(trail??[['Services','/services/'],[title,path]])].map(([name,href],i)=>({'@type':'ListItem',position:i+1,name,item:new URL(href,site).href}))}
}
