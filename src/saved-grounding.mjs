import {safeSourceUrl} from './web-search.mjs'
export const MAX_GROUNDING_BYTES=64000
const fields=(v,allowed)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>allowed.includes(k))
const size=v=>new TextEncoder().encode(JSON.stringify(v)).length
export function cleanSavedGrounding(g,text){
 if(!fields(g,['status','sources','citations','limited'])||!['sources-returned','no-sources','unconfirmed'].includes(g.status)||!Array.isArray(g.sources)||g.sources.length>40||!Array.isArray(g.citations)||g.citations.length>200||typeof g.limited!=='boolean')throw Error('invalid_conversation')
 const seen=new Set(),sources=g.sources.map(s=>{
  if(!fields(s,['url','title'])||!safeSourceUrl(s.url)||seen.has(s.url)||typeof s.title!=='string'||!s.title.trim()||s.title.length>1024)throw Error('invalid_conversation')
  seen.add(s.url);return {url:s.url,title:s.title}
 })
 if((g.status==='sources-returned')!==Boolean(sources.length))throw Error('invalid_conversation')
 const length=[...text].length
 const citations=g.citations.map(c=>{
  if(!fields(c,['end','index'])||!Number.isInteger(c.end)||c.end<1||c.end>length||!Number.isInteger(c.index)||c.index<1||c.index>sources.length)throw Error('invalid_conversation')
  return {end:c.end,index:c.index}
 })
 const out={status:g.status,sources,citations,limited:g.limited}
 if(size(out)>MAX_GROUNDING_BYTES)throw Error('invalid_conversation')
 return out
}
export function compactDeepSeekGrounding(g,text){
 const out={status:g.status,sources:g.sources.slice(),citations:g.citations.slice(),limited:false}
 while(size(out)>MAX_GROUNDING_BYTES&&out.sources.length){out.sources.pop();out.citations=out.citations.filter(c=>c.index<=out.sources.length);out.limited=true}
 if(out.status==='sources-returned'&&!out.sources.length)out.status='no-sources'
 return cleanSavedGrounding(out,text)
}
