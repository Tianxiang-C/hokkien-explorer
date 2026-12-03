// Ephemeral search turns are display-only. Stored turns and model history
// keep their original provider-specific schema; never serialize this view.
export const MAX_WEB_ROUNDS=40
export function mergeChatTimeline(turns,rounds){
 const out=[],byAfter=new Map()
 for(const round of rounds){
  if(!Number.isInteger(round.after)||round.after<0||round.after>turns.length||round.after%2)continue
  if(!byAfter.has(round.after))byAfter.set(round.after,[])
  byAfter.get(round.after).push(round)
 }
 for(let i=0;i<=turns.length;i++){
  for(const r of byAfter.get(i)||[]){
   out.push({key:'web-user:'+r.id,role:'user',display:r.question,web:true})
   out.push({key:'web-answer:'+r.id,role:'assistant',model:r.reply.model,groundingReply:r.reply,web:true})
  }
  if(i<turns.length){
   const t=turns[i],g=t.role==='assistant'?t.grounding:turns[i+1]?.grounding
   out.push({...t,key:'normal:'+i,normalIndex:i,...(g?{web:true}:{}),...(t.role==='assistant'&&g?{groundingReply:{provider:'deepseek',model:t.model,text:t.content,grounding:g},persistent:true}:{})})
  }
 }
 return out
}
export function sendMode({webEnabled,mode,normalReady,webReady}){
 return webEnabled&&mode==='free'?(webReady?'web':null):(normalReady?'normal':null)
}

export function deepSeekContext(provider,turns){return provider==='deepseek'?turns:[]}
