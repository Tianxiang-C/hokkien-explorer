// Model output is untrusted: only parse one explicit JSON object, never execute it.
function parseExampleObject(text){
 if(typeof text!=='string'||text.length>24000)return null
 const trimmed=text.trim()
 const fenced=trimmed.match(/^\x60\x60\x60(?:json)?\s*([\s\S]*?)\s*\x60\x60\x60$/i)
 let data;try{data=JSON.parse(fenced?fenced[1]:trimmed)}catch{return null}
 if(!data||!Array.isArray(data.examples)||data.examples.length>5)return null
 return data
}
export function parseAIExamples(text){
 const data=parseExampleObject(text)
 if(!data)return []
 const out=[],seen=new Set()
 for(const e of data.examples){
  if(!e||typeof e!=='object'||Array.isArray(e))continue
  const fields={}
  let valid=true
  for(const [k,max,required] of [['han',300,true],['roman',400,false],['meaning',500,true],['topic',80,false],['grammar',400,false]]){
   const v=e[k]??''
   if(typeof v!=='string'||v.length>max||(required&&!v.trim())){valid=false;break}
   fields[k]=v.trim()
  }
  if(!valid)continue
  const key=fields.han+'\u0000'+fields.roman+'\u0000'+fields.meaning
  if(seen.has(key))continue
  seen.add(key)
  out.push({...fields,source:'ai-generated'})
 }
 return out
}
export function exampleAlreadySaved(list,e){return list.some(x=>x.han===e.han&&x.roman===e.roman&&x.meaning===e.meaning)}

// Identify each reply by its original generated request, not the active UI task.
// Existing prompt text is already part of the saved conversation schema.
export function exampleReplyView(turn,previous){
 const prompt=previous?.content
 if(turn?.role!=='assistant'||previous?.role!=='user'||typeof prompt!=='string'||!prompt.startsWith('你是一名台湾闽南语学习助手。')||!prompt.includes('\n任务：生成例句与逐句解析\n请生成5个短句，'))return {kind:'markdown',examples:[],partial:false}
 const examples=parseAIExamples(turn.content)
 if(!examples.length)return {kind:'invalid-examples',examples:[],partial:false}
 return {kind:'examples',examples,partial:examples.length!==parseExampleObject(turn.content).examples.length}
}
export function formatExampleReply(examples){
 return examples.map((e,i)=>[String(i+1)+'. '+e.han,e.roman,'普通话：'+e.meaning,e.topic?'场景：'+e.topic:'',e.grammar?'语法：'+e.grammar:'','AI 生成 · 待核查'].filter(Boolean).join('\n')).join('\n\n')
}
