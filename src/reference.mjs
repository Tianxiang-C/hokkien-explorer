import {unifiedSearch} from './dictionary.mjs'
export const REFERENCE_URL='https://github.com/ChhoeTaigi/ChhoeTaigiDatabase/blob/b33c6a1fcc2d11a2962e76b6055d528d11677c3b/ChhoeTaigiDatabase/ChhoeTaigi_TaioanPehoeKichhooGiku.csv'
export const REFERENCE_LICENSE='https://creativecommons.org/licenses/by-sa/4.0/'
const FIELDS=['DictWordID','PojUnicode','PojUnicodeOthers','PojInput','PojInputOthers','KipUnicode','KipUnicodeOthers','KipInput','KipInputOthers','HoaBun','EngBun','KaisoehEngbun','NounClassifier','LesuPoj','Opposite','LekuPoj','LekuEngbun','LekuHoabun','Confer','PageNumber']
export function validateReference(data){
 if(data?.schema!==1||data.source!=='basic-vocabulary-1956'||data.title!=='台灣白話基礎語句'||data.year!==1956||data.license!=='CC-BY-SA-4.0'||data.licenseUrl!==REFERENCE_LICENSE||data.url!==REFERENCE_URL||data.revision!=='b33c6a1fcc2d11a2962e76b6055d528d11677c3b'||typeof data.attribution!=='string'||!Array.isArray(data.entries)||data.count!==data.entries.length||data.count>6000)throw Error('invalid_reference')
 const ids=new Set()
 for(const r of data.entries){if(!r||Object.keys(r).length!==FIELDS.length||!FIELDS.every(k=>typeof r[k]==='string')||! /^[A-Za-z0-9._-]{1,80}$/.test(r.DictWordID)||ids.has(r.DictWordID))throw Error('invalid_reference_row');ids.add(r.DictWordID)}
 return data
}
// A separate read-only search projection, never used as a study/AI dictionary ID.
export function referenceIndex(data){
 return validateReference(data).entries.map(row=>({id:'reference1956:'+row.DictWordID,traditional:row.PojUnicode,simplified:row.KipUnicodeOthers,roman:row.KipUnicode,romanInput:row.KipInput,meaning:row.HoaBun,source:'basic-vocabulary-1956',row}))
}
export function searchReference(index,query,limit=20){
 if(!String(query||'').trim())return []
 return unifiedSearch(index,String(query).slice(0,150),{limit}).map(w=>w.row)
}
