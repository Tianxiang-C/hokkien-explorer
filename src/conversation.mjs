// Keep context bounded; do not persist or resend to a different provider without consent.
export function boundedHistory(turns){
 const selected=[];let size=0
 for(let i=turns.length-2;i>=0;i-=2){
  const a=turns[i],b=turns[i+1]
  if(a?.role!=='user'||b?.role!=='assistant')break
  const pair=[{role:'user',content:String(a.content).slice(0,3000)},{role:'assistant',content:String(b.content).slice(0,3000)}]
  const n=pair[0].content.length+pair[1].content.length
  if(size+n>9000||selected.length>=6)break
  selected.unshift(...pair);size+=n
 }
 return selected
}
export function validateHistory(history=[]){
 if(!Array.isArray(history)||history.length>6||history.length%2)throw Error('invalid_history')
 let size=0
 for(const [i,m] of history.entries()){
  if(!m||m.role!==(i%2?'assistant':'user')||typeof m.content!=='string'||!m.content.trim()||m.content.length>3000)throw Error('invalid_history')
  size+=m.content.length
 }
 if(size>9000)throw Error('invalid_history')
 return history.map(({role,content})=>({role,content}))
}
