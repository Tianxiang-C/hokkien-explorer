import {words} from './core.mjs'
const coreIds=new Set(words.map(w=>w.id))
export const validStudyId=id=>typeof id==='string'&&(coreIds.has(id)||/^itaigi:[A-Za-z0-9._-]{1,80}$/.test(id))
export const ratings=Object.freeze(['again','hard','good','easy'])
const intervals={again:0,hard:1,good:3,easy:7}
export function scheduleReview(old,rating,now=Date.now()){
 if(!ratings.includes(rating)||!Number.isFinite(now))throw Error('invalid_review')
 const previous=Number.isSafeInteger(old?.interval)&&old.interval>=0?old.interval:0
 const interval=rating==='again'?0:Math.min(365,Math.max(intervals[rating],Math.round(previous*({hard:1.2,good:2,easy:3}[rating]))))
 const reviews=(Number.isSafeInteger(old?.reviews)&&old.reviews>=0?old.reviews:0)+1
 return {interval,dueAt:now+(rating==='again'?10*60000:interval*86400000),reviews,lastReviewedAt:now,status:rating==='again'?'学习中':interval>=21?'熟练':'认识'}
}
export function dueWords(entries,records,now=Date.now()){
 return entries.filter(w=>records[w.id]&&Number.isFinite(records[w.id].dueAt)&&records[w.id].dueAt<=now).sort((a,b)=>records[a.id].dueAt-records[b.id].dueAt)
}
export function nextCore(records){return words.find(w=>!records[w.id]?.reviews)||null}
export function loadStudy(storage,key){
 try{const r=JSON.parse(storage.getItem(key)||'{}');if(!r||typeof r!=='object'||Array.isArray(r))return {};return Object.fromEntries(Object.entries(r).filter(([id,v])=>validStudyId(id)&&v&&typeof v==='object'&&!Array.isArray(v)))}catch{return {}}
}
