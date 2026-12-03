// Model output is untrusted: only parse one explicit JSON object, never execute it.
export function parseAIExamples(text){
 if(typeof text!=='string'||text.length>24000)return []
 const trimmed=text.trim()
 const fenced=trimmed.match(/^\x60\x60\x60(?:json)?\s*([\s\S]*?)\s*\x60\x60\x60$/i)
 let data;try{data=JSON.parse(fenced?fenced[1]:trimmed)}catch{return []}
 if(!data||!Array.isArray(data.examples)||data.examples.length>5)return []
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
