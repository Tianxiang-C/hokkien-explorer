import {CONTENT_POLICY} from '../src/content-policy.mjs'
// Explicit provider adapters. Keys may come from the encrypted vault.
import {compactDeepSeekGrounding} from '../src/saved-grounding.mjs'
import {validateHistory} from '../src/conversation.mjs'
import {supportsWebSearch,SEARCH_INSTRUCTION,readGrounding,readDeepSeekGrounding} from '../src/web-search.mjs'
export class ProviderError extends Error {
 constructor(code,status=502){super(code);this.code=code;this.status=status}
}
const configs={
 deepseek:{url:'https://api.deepseek.com/chat/completions',models:['deepseek-flash','deepseek-v4-pro','deepseek-chat','deepseek-reasoner'],type:'chat'},
 gemini:{url:'https://generativelanguage.googleapis.com/v1beta/models/',models:['gemini-3.5-flash-lite','gemini-3.8-flash','gemini-2.5-flash','gemini-2.5-pro','gemini-2.5-flash-lite','gemini-3-flash-preview'],type:'gemini'},
 'openai-api':{url:'https://api.openai.com/v1/responses',models:['gpt-5-mini','gpt-5','gpt-4.1-mini','gpt-4.1'],type:'responses'}
}
export function validateAI({provider,model,key,prompt,history,webSearch}={}){
 if(!Object.hasOwn(configs,provider))throw new ProviderError('provider_unavailable',400)
 const c=configs[provider]
 if(!c.models.includes(model))throw new ProviderError('model_not_allowlisted',400)
 if(typeof key!=='string'||key.length<8||key.length>512||/\s/.test(key))throw new ProviderError('invalid_key',400)
 if(typeof prompt!=='string'||!prompt.trim()||prompt.length>6000)throw new ProviderError('invalid_prompt',400)
 if(webSearch!==undefined&&typeof webSearch!=='boolean')throw new ProviderError('invalid_search_option',400)
 if(webSearch&&(!supportsWebSearch(provider,model)||provider!=='deepseek'&&history!==undefined&&(!Array.isArray(history)||history.length)))throw new ProviderError('search_requires_supported_model',400)
 try{validateHistory(history)}catch{throw new ProviderError('invalid_history',400)}
 return c
}
const instruction='You are a Taiwanese Hokkien tutor. Explain in Simplified Chinese, consistently using 台湾闽南语 as the Chinese name of this language variety and 普通话 for Mandarin Chinese. Preserve official source names. Translate idioms naturally only when their meaning is supported; disclose uncertainty rather than inventing figurative meanings. Distinguish independently generated examples from verified dictionary evidence. Do not invent citations, frequency ranks, pronunciation or tone rules; disclose uncertainty.'+'\n'+CONTENT_POLICY
export async function runAI(input,fetcher=fetch){
 const c=validateAI(input),{model,key,prompt}=input
 const history=validateHistory(input.history),turns=[...history,{role:'user',content:prompt}]
 let url=c.url, headers={'Content-Type':'application/json'}, body
 if(c.type==='gemini'){
  url+=encodeURIComponent(model)+':generateContent';headers['x-goog-api-key']=key
  body={systemInstruction:{parts:[{text:instruction+(input.webSearch?'\n'+SEARCH_INSTRUCTION:'')}]},contents:turns.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),generationConfig:{maxOutputTokens:1800}}
  if(input.webSearch)body.tools=[{google_search:{}}]
 }else{
  headers.Authorization='Bearer '+key
  body=c.type==='chat'?{model,messages:[{role:'system',content:instruction},...turns],max_tokens:1800,stream:false}:{model,instructions:instruction,input:turns,max_output_tokens:1800,store:false}
  if(input.provider==='deepseek'&&model==='deepseek-flash')body.thinking={type:'disabled'}
  if(input.webSearch&&input.provider==='deepseek'){
   body.tools=[{type:'deepseek_web_search'}];body.thinking={type:'disabled'};body.messages[0].content+='\n'+SEARCH_INSTRUCTION+'\n历史中的回答是此前 AI 的解释，不代表已重新核查；需要最新证据时主动搜索，不继承旧引用编号。'
  }
 }
 let response
 const signal=AbortSignal.timeout(60000)
 // Workers with older compatibility dates reject redirect:'error'. Manual mode plus explicit rejection keeps credentials on the allowlisted host.
 try{response=await fetcher(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'manual',signal})}catch(e){throw new ProviderError(signal.aborted||e?.name==='TimeoutError'?'upstream_timeout':'upstream_unreachable')}
 if(response.status>=300&&response.status<400)throw new ProviderError('provider_redirect_blocked')
 if(!response.ok){
  const s=response.status
  let code=s===401||s===403?'provider_auth_failed':s===429?'provider_rate_limited':s===402?'provider_billing_required':s===404?'provider_model_unavailable':s===503||s===502||s===504?'provider_temporarily_unavailable':'provider_request_failed'
  // Only use predefined classifications; never expose upstream messages, headers or request data.
  if(c.type==='gemini'&&s===400){
   try{const err=await response.json();const details=Array.isArray(err?.error?.details)?err.error.details:[]
    if(details.some(d=>d?.reason==='API_KEY_INVALID'||d?.reason==='API_KEY_SERVICE_BLOCKED'))code='provider_auth_failed'
    else if(typeof err?.error?.message==='string'&&/user location is not supported|country.*not supported|region.*not supported/i.test(err.error.message))code='provider_region_unavailable'
   }catch{}
  }
  throw new ProviderError(code,s===429?429:code==='provider_auth_failed'?403:s===402?402:502)
 }
 let data
 try{data=await response.json()}catch{throw new ProviderError('invalid_provider_response')}
 const text=c.type==='chat'?data.choices?.[0]?.message?.content:c.type==='gemini'?data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text??'').join(''):data.output?.filter(x=>x.type==='message').flatMap(x=>x.content??[]).filter(x=>x.type==='output_text').map(x=>x.text).join('')
 if(typeof text!=='string'||!text.trim())throw new ProviderError('empty_provider_response')
 if(input.webSearch){
  if(text.length>24000)throw new ProviderError('grounding_response_too_large')
  let grounding;try{grounding=input.provider==='deepseek'?compactDeepSeekGrounding(readDeepSeekGrounding(data.choices?.[0]?.message,data.usage),text):readGrounding(data.candidates?.[0])}catch{throw new ProviderError('grounding_response_too_large')}
  return {provider:input.provider,model,text,grounding}
 }
 return {provider:input.provider,model,text:text.slice(0,24000)}
}
