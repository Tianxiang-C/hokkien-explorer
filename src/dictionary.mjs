import {normalize} from './core.mjs'
export function validateDataset(data){
 if(data?.schema!==1||data.source!=='itaigi-cc0'||data.license!=='CC0-1.0'||!Array.isArray(data.entries)||data.entries.length!==data.count||data.count>100000)throw new Error('invalid_dictionary')
 const ids=new Set()
 for(const w of data.entries){
  if(!/^itaigi:[A-Za-z0-9._-]{1,80}$/.test(w.id)||ids.has(w.id)||w.source!=='itaigi-cc0'||w.dialect!=='taiwan-taigi'||!['traditional','roman','meaning','romanInput'].every(k=>typeof w[k]==='string'))throw new Error('invalid_dictionary_entry')
  ids.add(w.id)
 }
 return data
}
export function findEntries(entries,query,limit=60){
 const q=normalize(query);if(!q)return []
 const found=[]
 for(const w of entries){
  const fields=[w.traditional,w.roman,w.romanInput,w.meaning].map(normalize)
  const rank=fields.some(v=>v===q)?0:fields.some(v=>v.startsWith(q))?1:fields.some(v=>v.includes(q))?2:3
  if(rank<3)found.push({w,rank})
 }
 return found.sort((a,b)=>a.rank-b.rank).slice(0,limit).map(x=>x.w)
}
