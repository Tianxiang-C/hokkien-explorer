// Parse provider HTML in an inert template, then copy only known inert elements into
// an isolated shadow root. No v-html, script, event handlers, remote assets or tracking.
import {safeSuggestionUrl} from './web-search.mjs'
const htmlTags=new Set(['div','span','style','a','p','strong','b','em','i','ul','ol','li','small','section','br'])
const svgTags=new Set(['svg','g','path','circle','rect','line','polyline','polygon','title','defs','linearGradient','stop'])
const attrs=new Set(['class','dir','lang','title','role','aria-label','aria-hidden','style'])
const svgAttrs=new Set(['viewBox','width','height','d','fill','fill-rule','stroke','stroke-width','stroke-linecap','stroke-linejoin','clip-rule','x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','points','transform','opacity','offset','stop-color','stop-opacity','id','xmlns'])
function safeCss(s){return typeof s==='string'&&s.length<=50000&&!/url\s*\(|@import|@font-face|:host|\\|expression\s*\(|position\s*:\s*(fixed|sticky)|behavior\s*:|<\/style/i.test(s)}
export function renderSearchSuggestions(root,html,doc=document){
 if(typeof html!=='string'||!html||html.length>100000)throw Error('invalid_search_suggestions')
 const t=doc.createElement('template');t.innerHTML=html
 const fragment=doc.createDocumentFragment();let nodes=0,links=0
 function copy(n,parent){
  if(++nodes>3000)throw Error('invalid_search_suggestions')
  if(n.nodeType===3){parent.appendChild(doc.createTextNode(n.textContent||''));return}
  if(n.nodeType===8)return
  if(n.nodeType!==1)throw Error('invalid_search_suggestions')
  const svg=n.namespaceURI==='http://www.w3.org/2000/svg',tag=svg?n.localName:n.localName.toLowerCase()
  if(!(svg?svgTags:htmlTags).has(tag))throw Error('invalid_search_suggestions')
  const el=svg?doc.createElementNS('http://www.w3.org/2000/svg',tag):doc.createElement(tag)
  for(const a of n.attributes){
   if(tag==='a'&&a.name==='href')continue
   if(!attrs.has(a.name)&&!(svg&&svgAttrs.has(a.name)))continue
   if(a.name==='style'&&!safeCss(a.value))throw Error('invalid_search_suggestions')
   if(svg&&/url\s*\(/i.test(a.value))throw Error('invalid_search_suggestions')
   el.setAttribute(a.name,a.value)
  }
  if(tag==='a'){const href=safeSuggestionUrl(n.getAttribute('href'));if(!href||++links>5)throw Error('invalid_search_suggestions');el.setAttribute('href',href);el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer');el.setAttribute('referrerpolicy','no-referrer')}
  if(tag==='style'){if(!safeCss(n.textContent))throw Error('invalid_search_suggestions');el.textContent=n.textContent}else for(const child of n.childNodes)copy(child,el)
  parent.appendChild(el)
 }
 for(const n of t.content.childNodes)copy(n,fragment)
 if(!links)throw Error('invalid_search_suggestions')
 const shadow=root.shadowRoot||root.attachShadow({mode:'open'})
 shadow.replaceChildren(fragment)
}
