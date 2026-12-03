import {json,readBody} from './security.mjs'
import {cleanConversation,validConversationId,MAX_CONVERSATIONS,MAX_CONVERSATION_BYTES} from '../src/conversation-store.mjs'
const metadata='id,title,provider,mode,word_id,revision,created_at,updated_at'
const info=r=>({id:r.id,title:r.title,provider:r.provider,mode:r.mode,wordId:r.word_id,revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at})
export async function conversationRoute(req,db,userId,knownWordId){
 const path=new URL(req.url).pathname,method=req.method
 if(path==='/api/conversations'){
  if(method!=='GET')return json({error:'not_found'},404)
  const rows=await db.prepare('SELECT '+metadata+' FROM ai_conversations WHERE user_id=? ORDER BY updated_at DESC,id LIMIT ?').bind(userId,MAX_CONVERSATIONS).all()
  return json({conversations:rows.results.map(info)})
 }
 const id=path.slice('/api/conversations/'.length)
 if(!validConversationId(id))return json({error:'invalid_conversation_id'},400)
 if(method==='GET'){
  const r=await db.prepare('SELECT '+metadata+',payload FROM ai_conversations WHERE user_id=? AND id=?').bind(userId,id).first()
  return r?json({conversation:{...info(r),turns:JSON.parse(r.payload)}}):json({error:'not_found'},404)
 }
 if(method==='PUT'){
  const b=await readBody(req,MAX_CONVERSATION_BYTES+4096)
  let c
  try{c=cleanConversation(b)}catch(e){return json({error:e.message==='conversation_too_large'?e.message:'invalid_conversation'},400)}
  if(c.mode==='word'&&!(await knownWordId(c.wordId)))return json({error:'invalid_conversation_word'},400)
  const t=Date.now()
  // Creation and capacity check in one statement; updates cannot change context or provider.
  const row=c.revision===0?await db.prepare('INSERT INTO ai_conversations(user_id,id,title,provider,mode,word_id,payload,revision,created_at,updated_at) SELECT ?,?,?,?,?,?,?,1,?,? WHERE (SELECT COUNT(*) FROM ai_conversations WHERE user_id=?)<? ON CONFLICT DO NOTHING RETURNING '+metadata).bind(userId,id,c.title,c.provider,c.mode,c.wordId,c.payload,t,t,userId,MAX_CONVERSATIONS).first():await db.prepare('UPDATE ai_conversations SET title=?,payload=?,revision=revision+1,updated_at=? WHERE user_id=? AND id=? AND revision=? AND provider=? AND mode=? AND word_id IS ? RETURNING '+metadata).bind(c.title,c.payload,t,userId,id,c.revision,c.provider,c.mode,c.wordId).first()
  if(row)return json({conversation:info(row)})
  if(c.revision===0){const existing=await db.prepare('SELECT id FROM ai_conversations WHERE user_id=? AND id=?').bind(userId,id).first();if(!existing)return json({error:'conversation_limit'},409)}
  return json({error:'revision_conflict'},409)
 }
 if(method==='DELETE'){
  const b=await readBody(req)
  if(Object.keys(b).length!==1||!Number.isSafeInteger(b.revision)||b.revision<1)return json({error:'invalid_conversation'},400)
  const r=await db.prepare('DELETE FROM ai_conversations WHERE user_id=? AND id=? AND revision=? RETURNING id').bind(userId,id,b.revision).first()
  return r?json({ok:true}):json({error:'revision_conflict'},409)
 }
 return json({error:'not_found'},404)
}
