// Shared validation for local and remote learning records.
export function cleanRecord(r){
 if(!r||typeof r!=='object'||Array.isArray(r))throw Error('invalid_study_record')
 const result={}
 for(const [key,max] of [['note',2000],['personalExample',1000]]){
  if(r[key]!==undefined){if(typeof r[key]!=='string'||r[key].length>max)throw Error('invalid_study_record');result[key]=r[key]}
 }
 for(const [key,max] of [['interval',365],['reviews',1000000],['dueAt',8640000000000000],['lastReviewedAt',8640000000000000]]){
  if(r[key]!==undefined){if(!Number.isSafeInteger(r[key])||r[key]<0||r[key]>max)throw Error('invalid_study_record');result[key]=r[key]}
 }
 if(r.status!==undefined){if(!['学习中','认识','熟练'].includes(r.status))throw Error('invalid_study_record');result.status=r.status}
 if(r.savedExamples!==undefined){
  if(!Array.isArray(r.savedExamples)||r.savedExamples.length>30)throw Error('invalid_study_record')
  result.savedExamples=r.savedExamples.map(e=>{
   if(!e||typeof e!=='object'||!['authored-practice','ai-generated','personal'].includes(e.source))throw Error('invalid_study_record')
   for(const [k,max] of [['id',100],['han',300],['roman',400],['meaning',500]])if(typeof e[k]!=='string'||e[k].length>max||(!e[k].trim()&&k!=='roman'))throw Error('invalid_study_record')
   const optional={};for(const [k,max] of [['topic',80],['grammar',400]])if(e[k]!==undefined){if(typeof e[k]!=='string'||e[k].length>max)throw Error('invalid_study_record');optional[k]=e[k]}
   return {id:e.id,han:e.han,roman:e.roman,meaning:e.meaning,source:e.source,...optional}
  })
  if(new Set(result.savedExamples.map(e=>e.id)).size!==result.savedExamples.length)throw Error('invalid_study_record')
 }
 return result
}
export function sameRecord(a,b){try{return JSON.stringify(cleanRecord(a||{}))===JSON.stringify(cleanRecord(b||{}))}catch{return false}}
