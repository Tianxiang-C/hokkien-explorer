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

test('main-reading URL requires matching official ID and primary audio filename',async()=>{
 const {officialWordAudioUrl}=await import('../src/official-dictionary.mjs')
 assert.equal(officialWordAudioUrl({詞目id:'4408',羅馬字音檔檔名:'4408(1)'}),
  'https://sutian.moe.edu.tw/media/senn/mp3/imtong/subak/4/4408.mp3')
 assert.equal(officialWordAudioUrl({詞目id:'4408',羅馬字音檔檔名:'4408(2)'}),null)
 assert.equal(officialWordAudioUrl({詞目id:'4408',羅馬字音檔檔名:'1(1)'}),null)
})

test('official example audio requires a unique text and pronunciation match',async()=>{
 const {officialExampleAudioUrl}=await import('../src/official-audio.mjs')
 const example={詞目id:'4408',例句順序:'1',音檔檔名:'4408-1-1',漢字:'你敢知影？',羅馬字:'Lí kám tsai-iánn?'}
 const clip={hanji:example.漢字,tailo:example.羅馬字.normalize('NFD'),path:'/media/senn/mp3/imtong/leku/50/50301.mp3'}
 assert.equal(officialExampleAudioUrl(example,[clip]),'https://sutian.moe.edu.tw'+clip.path)
 assert.equal(officialExampleAudioUrl(example,[clip,clip]),null)
 assert.equal(officialExampleAudioUrl(example,[{...clip,tailo:'Ta̍k-ke hó!'}]),null)
 assert.equal(officialExampleAudioUrl(example,[{...clip,path:'//example.org/50301.mp3'}]),null)
 assert.equal(officialExampleAudioUrl({...example,音檔檔名:''},[clip]),null)
})
