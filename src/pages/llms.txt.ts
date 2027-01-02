// A short plain-text summary for AI assistants. Google ignores it; other tools may read it. Built from the same facts as the About page.
import {facts} from '../data/entity'
import {pillars,extras} from '../data/pillars'
import {hubs,pages,pathOf} from '../data/pages'
export function GET({site}){
 const link=(name:string,path:string,note='')=>`- [${name}](${new URL(path,site)})${note&&': '+note}`
 const services=[...pillars,...extras].map(p=>link(p.name,'/services/'+p.slug+'/',p.intro))
 const sections=Object.entries(hubs).map(([k,h])=>`## ${h.name}\n\n${[link('Overview',`/${k}/`,h.description),...pages.filter(p=>p.hub===k).map(p=>link(p.name,pathOf(p),p.description))].join('\n')}`)
 return new Response(`# To Get Viral

> To Get Viral is a digital marketing agency based in India that works with clients worldwide. It builds lead funnels, qualified leads and booked meetings for B2B companies, real estate firms, builders, channel partners and manufacturers.

## Facts

${facts.map(([k,v,href])=>`- ${k}: ${v}${href?` (${new URL(href,site)})`:''}`).join('\n')}

## Main pages

${[link('Home','/'),link('About','/about/'),link('Founders','/founders/'),link('All services','/services/'),link('Start a project','/#brief')].join('\n')}

## Services

${services.join('\n')}

${sections.join('\n\n')}
`,{headers:{'Content-Type':'text/plain; charset=utf-8'}})
}
