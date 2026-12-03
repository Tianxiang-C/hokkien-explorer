import {MAX_GROUNDING_BYTES} from './saved-grounding.mjs'
import {cleanConversation,validConversationId,MAX_TURNS,MAX_CONVERSATION_BYTES} from './conversation-store.mjs'
const prefix=account=>'hokkien-chat-draft:v1:'+encodeURIComponent(account)+':'
export function snapshot(c){
 const {title,provider,mode,wordId,turns,revision}=cleanConversation({title:c.title,provider:c.provider,mode:c.mode,wordId:c.wordId,turns:c.turns,revision:c.revision})
 return {title,provider,mode,wordId,turns,revision}
}
export function makeDraft(id,conversation,draftId=crypto.randomUUID()){
 if(!validConversationId(id)||!validConversationId(draftId))throw Error('invalid_conversation_id')
 return {id,draftId,updatedAt:Date.now(),body:snapshot(conversation)}
}
export function storeDraft(storage,account,d){
 if(!validConversationId(d.draftId)||!validConversationId(d.id))throw Error('invalid_conversation_id')
 storage.setItem(prefix(account)+d.draftId,JSON.stringify({...d,body:snapshot(d.body)}))
}
export function removeDraft(storage,account,id){if(!validConversationId(id))throw Error('invalid_conversation_id');storage.removeItem(prefix(account)+id)}
export function loadDrafts(storage,account){
 const p=prefix(account),drafts=[];let invalid=0
 for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!k?.startsWith(p))continue
  try{const d=JSON.parse(storage.getItem(k));if(k!==p+d.draftId||!validConversationId(d.id)||!validConversationId(d.draftId))throw Error('invalid_draft');drafts.push({...d,body:snapshot(d.body)})}catch{invalid++}
 }
 return {drafts:drafts.sort((a,b)=>b.updatedAt-a.updatedAt),invalid}
}
export function sameSnapshot(a,b){try{const x=snapshot(a),y=snapshot(b);delete x.revision;delete y.revision;return JSON.stringify(x)===JSON.stringify(y)}catch{return false}}
export function canAppend(turns,prompt,display,{web=false}={}){
 if(turns.length+2>MAX_TURNS||typeof prompt!=='string'||!prompt.trim()||prompt.length>6000||typeof display!=='string'||!display.trim()||display.length>2000)return false
 // Reserve worst-case JSON escaping for the maximum assistant reply and model name.
 const estimate=new TextEncoder().encode(JSON.stringify([...turns,{role:'user',content:prompt,display}])).length+24000*6+1024+(web?MAX_GROUNDING_BYTES:0)
 return estimate<=MAX_CONVERSATION_BYTES
}
export async function uploadDraft(api,d){
 try{return (await api('conversations/'+d.id,'PUT',d.body)).conversation}
 catch(e){
  if(e?.message!=='revision_conflict')throw e
  // Acknowledgement may have been lost after a successful PUT. Compare exact content.
  let remote
  try{remote=(await api('conversations/'+d.id)).conversation}catch{throw e}
  if(remote.revision>d.body.revision&&sameSnapshot(remote,d.body))return remote
  throw e
 }
}
