import {unifiedSearch} from './dictionary.mjs'
export const OFFICIAL_LICENSE='https://creativecommons.org/licenses/by-nd/3.0/tw/'
export const OFFICIAL_COPYRIGHT='https://sutian.moe.edu.tw/zh-hant/piantsip/pankhuan-singbing/'
export const OFFICIAL_DOWNLOAD='https://sutian.moe.edu.tw/zh-hant/siongkuantsuguan/'
export const OFFICIAL_MIRROR='https://github.com/ChhoeTaigi/KipSutianDataMirror/tree/51f8425a76c33c3ed16049c8318bb01cda2b47e9/public/20261019-0109'
export const OFFICIAL_SHA256='0dd818433182c82962b23145f56aa411292e6731c33fa811db88209ae4502153'
const wordKeys=['詞目id','詞目類型','漢字','羅馬字','分類','羅馬字音檔檔名']
const senseKeys=['詞目id','義項id','詞性','解說']
const exampleKeys=['詞目id','義項id','例句順序','漢字','羅馬字','華語','音檔檔名']
const id=v=>typeof v==='string'&&/^[0-9]{1,12}$/.test(v)
const record=(v,keys)=>v&&Object.keys(v).length===keys.length&&keys.every(k=>typeof v[k]==='string')
export function validateOfficial(data){
 if(data?.schema!==1||data.source!=='moe-official-nd'||data.title!=='教育部《臺灣台語常用詞辭典》'||data.license!=='CC-BY-ND-3.0-TW'||data.licenseUrl!==OFFICIAL_LICENSE||data.copyrightUrl!==OFFICIAL_COPYRIGHT||data.sourceUrl!==OFFICIAL_DOWNLOAD||data.snapshot!=='20261019-0109'||data.mirrorRevision!=='51f8425a76c33c3ed16049c8318bb01cda2b47e9'||data.sha256!==OFFICIAL_SHA256||!Array.isArray(data.entries)||data.entries.length>30000||data.counts?.詞目!==data.entries.length)throw Error('invalid_official_dictionary')
 const words=new Set(),senses=new Set();let senseCount=0,exampleCount=0
 for(const item of data.entries){
  const w=item.word,k=w?.詞目id
  if(!record(w,wordKeys)||!id(k)||words.has(k)||!Array.isArray(item.senses))throw Error('invalid_official_word')
  words.add(k)
  for(const s of item.senses){
   const v=s.sense,sk=v?.義項id
   if(!record(v,senseKeys)||!id(sk)||senses.has(sk)||v.詞目id!==k||!Array.isArray(s.examples))throw Error('invalid_official_sense')
   senses.add(sk);senseCount++
   const seqs=new Set()
   for(const e of s.examples){
    if(!record(e,exampleKeys)||e.詞目id!==k||e.義項id!==sk||!id(e.例句順序)||seqs.has(e.例句順序))throw Error('invalid_official_example')
    seqs.add(e.例句順序);exampleCount++
   }
  }
 }
 if(senseCount!==data.counts.義項||exampleCount!==data.counts.例句)throw Error('invalid_official_counts')
 return data
}
// Search aliases are transient. Source cells are never replaced, merged or translated.
export function officialIndex(data){
 return validateOfficial(data).entries.map(entry=>({id:'moe:'+entry.word.詞目id,traditional:entry.word.漢字,roman:entry.word.羅馬字,meaning:entry.senses.map(s=>s.sense.解說).join('；'),source:'moe-official-nd',entry}))
}
export function searchOfficial(index,query,limit=30){
 if(!String(query||'').trim())return []
 return unifiedSearch(index,String(query).slice(0,150),{limit}).map(w=>w.entry)
}
export function officialEntryUrl(word){
 if(!id(word?.詞目id)||word.詞目類型==='近反義詞不單列詞目者')return 'https://sutian.moe.edu.tw/zh-hant/tshiau/?lui=tai_su&tsha='+encodeURIComponent(word?.漢字||word?.羅馬字||'')
 return 'https://sutian.moe.edu.tw/zh-hant/su/'+word.詞目id+'/'
}
