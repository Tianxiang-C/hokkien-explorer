// Explicit provider adapters. Keys may come from the encrypted vault.
import {validateHistory} from '../src/conversation.mjs'
export class ProviderError extends Error {
 constructor(code,status=502){super(code);this.code=code;this.status=status}
}
const configs={
 deepseek:{url:'https://api.deepseek.com/chat/completions',models:['deepseek-flash','deepseek-v4-pro','deepseek-chat','deepseek-reasoner'],type:'chat'},
 gemini:{url:'https://generativelanguage.googleapis.com/v1beta/models/',models:['gemini-2.5-flash','gemini-2.5-pro','gemini-2.5-flash-lite','gemini-3-flash-preview'],type:'gemini'},
 'openai-api':{url:'https://api.openai.com/v1/responses',models:['gpt-5-mini','gpt-5','gpt-4.1-mini','gpt-4.1'],type:'responses'}
}
export function validateAI({provider,model,key,prompt,history}={}){
 if(!Object.hasOwn(configs,provider))throw new ProviderError('provider_unavailable',400)
 const c=configs[provider]
 if(!c.models.includes(model))throw new ProviderError('model_not_allowlisted',400)
 if(typeof key!=='string'||key.length<8||key.length>512||/\s/.test(key))throw new ProviderError('invalid_key',400)
 if(typeof prompt!=='string'||!prompt.trim()||prompt.length>6000)throw new ProviderError('invalid_prompt',400)
 try{validateHistory(history)}catch{throw new ProviderError('invalid_history',400)}
 return c
}
const instruction='You are a Taiwanese Hokkien tutor. Explain in Simplified Chinese, consistently using 台湾闽南语 as the Chinese name of this language variety. Distinguish independently generated examples from verified dictionary evidence. Do not invent citations, frequency ranks, pronunciation or tone rules; disclose uncertainty.'
export async function runAI(input,fetcher=fetch){
 const c=validateAI(input),{model,key,prompt}=input
 const history=validateHistory(input.history),turns=[...history,{role:'user',content:prompt}]
 let url=c.url, headers={'Content-Type':'application/json'}, body
 if(c.type==='gemini'){
  url+=encodeURIComponent(model)+':generateContent';headers['x-goog-api-key']=key
  body={systemInstruction:{parts:[{text:instruction}]},contents:turns.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),generationConfig:{maxOutputTokens:1800}}
 }else{
  headers.Authorization='Bearer '+key
  body=c.type==='chat'?{model,messages:[{role:'system',content:instruction},...turns],max_tokens:1800,stream:false}:{model,instructions:instruction,input:turns,max_output_tokens:1800,store:false}
 }
 let response
 try{response=await fetcher(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(60000)})}catch{throw new ProviderError('upstream_unreachable')}
 if(!response.ok){const s=response.status;throw new ProviderError(s===401||s===403?'provider_auth_failed':s===429?'provider_rate_limited':s===402?'provider_billing_required':'provider_request_failed',s===429?429:s===401||s===403?403:s===402?402:502)}
 let data
 try{data=await response.json()}catch{throw new ProviderError('invalid_provider_response')}
 const text=c.type==='chat'?data.choices?.[0]?.message?.content:c.type==='gemini'?data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text??'').join(''):data.output?.filter(x=>x.type==='message').flatMap(x=>x.content??[]).filter(x=>x.type==='output_text').map(x=>x.text).join('')
 if(typeof text!=='string'||!text.trim())throw new ProviderError('empty_provider_response')
 return {provider:input.provider,model,text:text.slice(0,24000)}
}
