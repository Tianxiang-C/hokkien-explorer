import {cleanSavedGrounding} from './saved-grounding.mjs'
// Conversation storage is separate from provider calls and the encrypted key vault.
export const MAX_CONVERSATIONS=50
export const MAX_TURNS=80
export const MAX_CONVERSATION_BYTES=750000
export const validConversationId=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)
const fields=(v,allowed)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>allowed.includes(k))
const string=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max
export function cleanConversation(b){
 if(!fields(b,['title','provider','mode','wordId','turns','revision'])||!string(b.title,100)||!['deepseek','gemini','openai-api'].includes(b.provider)||!['free','word'].includes(b.mode)||!Number.isSafeInteger(b.revision)||b.revision<0||b.revision>=Number.MAX_SAFE_INTEGER)throw Error('invalid_conversation')
 if(b.mode==='free'?b.wordId!==null:!string(b.wordId,120))throw Error('invalid_conversation')
 if(!Array.isArray(b.turns)||b.turns.length%2||b.turns.length>MAX_TURNS)throw Error('invalid_conversation')
 const turns=b.turns.map((m,i)=>{
  if(i%2){
   if(!fields(m,['role','content','model','grounding'])||m.role!=='assistant'||!string(m.content,24000)||!string(m.model,100))throw Error('invalid_conversation')
   const out={role:'assistant',content:m.content,model:m.model}
   if(Object.hasOwn(m,'grounding')){
    if(b.provider!=='deepseek'||b.mode!=='free'||m.model!=='deepseek-flash')throw Error('invalid_conversation')
    out.grounding=cleanSavedGrounding(m.grounding,m.content)
   }
   return out
  }
  if(!fields(m,['role','content','display'])||m.role!=='user'||!string(m.content,6000)||!string(m.display,2000))throw Error('invalid_conversation')
  return {role:'user',content:m.content,display:m.display}
 })
 const payload=JSON.stringify(turns)
 if(new TextEncoder().encode(payload).length>MAX_CONVERSATION_BYTES)throw Error('conversation_too_large')
 return {title:b.title.trim(),provider:b.provider,mode:b.mode,wordId:b.wordId,turns,revision:b.revision,payload}
}
