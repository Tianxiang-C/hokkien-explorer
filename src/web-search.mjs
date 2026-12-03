// Google Search grounding is opt-in, one-shot and independent of stored chat history.
export const SEARCH_MODELS=Object.freeze(['gemini-3.5-flash-lite','gemini-3.8-flash'])
export const DEFAULT_SEARCH_PROVIDER='deepseek'
export const DEFAULT_SEARCH_MODEL='deepseek-flash'
export const supportsWebSearch=(provider,model)=>provider==='deepseek'?model===DEFAULT_SEARCH_MODEL:provider==='gemini'&&SEARCH_MODELS.includes(model)
export const SEARCH_INSTRUCTION='本次为联网语言核查。主动使用当前供应商的联网搜索工具核对问题中的词、短语、读音、语法和使用语境，优先查找台湾闽南语教育部门词典（sutian.moe.edu.tw）、语言研究机构、学术出版物及合法语料。若找不到可靠资料，明确说明未核实；区分词典对照词、已检索资料与 AI 自编或推断。遵循项目内容规范，尊重原始引文与正式来源名称。不要虚构链接、引用、语音或例句来源。使用自然简体中文纯文本回答，避免 Markdown 链接。'
export function safeSourceUrl(value){
 if(typeof value!=='string'||value.length>4096||/[\x00-\x20\x7f]/.test(value))return null
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname?value:null}catch{return null}
}
export function safeSuggestionUrl(value){
 const safe=safeSourceUrl(value);if(!safe)return null
 const u=new URL(safe)
 return ((u.hostname==='www.google.com'||u.hostname==='google.com')&&u.pathname==='/search'||u.hostname==='vertexaisearch.cloud.google.com'&&u.pathname.startsWith('/grounding-api-redirect/'))&&!u.port?safe:null
}
export function readGrounding(candidate){
 const m=candidate?.groundingMetadata
 const sources=[],seen=new Set()
 for(const chunk of Array.isArray(m?.groundingChunks)?m.groundingChunks:[]){
  const w=chunk?.web,url=safeSourceUrl(w?.uri)
  if(!url||seen.has(url))continue
  if(typeof w.title!=='string'||!w.title.trim()||w.title.length>1024)continue
  seen.add(url);sources.push({url,title:w.title})
  if(sources.length>=40)break
 }
 const suggestionHtml=typeof m?.searchEntryPoint?.renderedContent==='string'?m.searchEntryPoint.renderedContent:''
 if(suggestionHtml.length>100000)throw Error('grounding_response_too_large')
 const ran=Boolean(suggestionHtml||sources.length||Array.isArray(m?.webSearchQueries)&&m.webSearchQueries.some(q=>typeof q==='string'&&q.trim()))
 return {status:sources.length?'sources-returned':ran?'no-sources':'unconfirmed',sources,suggestionHtml}
}

// Chat Completions API: only completed server-side tool results and provider
// citation annotations count as evidence. Never promote URLs from answer prose.
export function readDeepSeekGrounding(message,usage){
 const sources=[],byUrl=new Map(),citations=[]
 let ran=Number.isInteger(usage?.server_tool_use?.tool_search)&&usage.server_tool_use.tool_search>0
 function add(w){
  const url=safeSourceUrl(w?.url);if(!url)return null
  if(byUrl.has(url))return byUrl.get(url)
  if(sources.length>=40)return null
  const title=typeof w.title==='string'&&w.title.trim()?w.title.slice(0,1024):url
  const s={url,title};sources.push(s);byUrl.set(url,sources.length);return sources.length
 }
 const calls=(Array.isArray(message?.server_tool_calls)?message.server_tool_calls:[]).flatMap(s=>Array.isArray(s?.calls)?s.calls:[])
 for(const c of calls){
  if(c?.type!=='deepseek_web_search'||!['search','deep_search'].includes(c.kind))continue
  ran=true
  if(c.status!=='completed')continue
  for(const w of Array.isArray(c.sources)?c.sources:[])if(w?.type==='url')add(w)
  if(c.page)add(c.page)
 }
 const length=[...String(message?.content||'')].length
 for(const a of Array.isArray(message?.annotations)?message.annotations:[]){
  if(a?.type!=='url_citation')continue
  const w=a.url_citation
  const start=w?.start_index,end=w?.end_index
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>length)continue
  const index=add(w)
  if(index!==null&&citations.length<200)citations.push({end,index})
 }
 return {status:sources.length?'sources-returned':ran?'no-sources':'unconfirmed',sources,citations,suggestionHtml:''}
}
export function citationSegments(text,citations=[]){
 const chars=[...String(text||'')],at=new Map()
 for(const c of Array.isArray(citations)?citations:[]){
  if(!Number.isInteger(c?.end)||c.end<1||c.end>chars.length||!Number.isInteger(c.index)||c.index<1||c.index>40)continue
  if(!at.has(c.end))at.set(c.end,new Set())
  at.get(c.end).add(c.index)
 }
 const out=[];let start=0
 for(const [end,ids] of [...at.entries()].sort((a,b)=>a[0]-b[0])){out.push({text:chars.slice(start,end).join(''),refs:[...ids]});start=end}
 out.push({text:chars.slice(start).join(''),refs:[]});return out
}
