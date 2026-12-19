import {readFileSync} from 'node:fs'
export const catalogue=readFileSync('src/data/catalogue.txt','utf8').trim().split('\n').map((line,i)=>{
 const [slug,group,name,question,method,example,delivery,metric,warning,related]=line.split('|')
 if(!related)throw Error(slug)
 return {slug,group,name,question,method,example,delivery,metric,warning,related,id:i+1,url:'/services/'+slug+'/'}
})
export const groups=[...new Set(catalogue.map(c=>c.group))]
