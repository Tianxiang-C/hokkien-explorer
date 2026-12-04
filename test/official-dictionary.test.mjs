import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validateOfficial,officialIndex,searchOfficial,officialEntryUrl,OFFICIAL_LICENSE,OFFICIAL_COPYRIGHT,OFFICIAL_DOWNLOAD,OFFICIAL_SHA256} from '../src/official-dictionary.mjs'
const word={詞目id:'1',詞目類型:'主詞目',漢字:'學校',羅馬字:'ha̍k-hāu',分類:'',羅馬字音檔檔名:'1(1)'}
const sense={詞目id:'1',義項id:'9',詞性:'名詞',解說:'原始釋義'}
const example={詞目id:'1',義項id:'9',例句順序:'1',漢字:'原始例句',羅馬字:'原始讀音',華語:'原始譯文',音檔檔名:'1-9-1'}
const entry={word,senses:[{sense,examples:[example]}]}
const data={schema:1,source:'moe-official-nd',title:'教育部《臺灣台語常用詞辭典》',license:'CC-BY-ND-3.0-TW',licenseUrl:OFFICIAL_LICENSE,copyrightUrl:OFFICIAL_COPYRIGHT,sourceUrl:OFFICIAL_DOWNLOAD,snapshot:'2026-12-04',downloadUrl:'https://sutian.moe.edu.tw/media/senn/ods/kautian.ods',sha256:OFFICIAL_SHA256,counts:{詞目:1,義項:1,例句:1},entries:[entry]}
test('official search returns original record, including correct example and sense IDs',()=>{
 const before=JSON.stringify(data),index=officialIndex(data)
 for(const q of ['学校','學校','hak-hau','原始释义'])assert.equal(searchOfficial(index,q)[0],entry)
 assert.equal(JSON.stringify(data),before)
 assert.deepEqual(searchOfficial(index,''),[])
 assert.equal(officialEntryUrl(word),'https://sutian.moe.edu.tw/zh-hant/su/1/')
 assert.match(officialEntryUrl({...word,詞目類型:'近反義詞不單列詞目者'}),/tshiau/)
})
test('official data rejects changed source hash, counts and cross-sense example links',()=>{
 assert.throws(()=>validateOfficial({...data,sha256:'bad'}))
 assert.throws(()=>validateOfficial({...data,counts:{詞目:1,義項:1,例句:2}}))
 assert.throws(()=>validateOfficial({...data,entries:[{word,senses:[{sense,examples:[{...example,義項id:'8'}]}]}]}))
})
