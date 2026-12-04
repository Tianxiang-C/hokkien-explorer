import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validateReference,referenceIndex,searchReference,REFERENCE_URL,REFERENCE_LICENSE} from '../src/reference.mjs'
const keys=['DictWordID','PojUnicode','PojUnicodeOthers','PojInput','PojInputOthers','KipUnicode','KipUnicodeOthers','KipInput','KipInputOthers','HoaBun','EngBun','KaisoehEngbun','NounClassifier','LesuPoj','Opposite','LekuPoj','LekuEngbun','LekuHoabun','Confer','PageNumber']
const row={...Object.fromEntries(keys.map(k=>[k,''])),DictWordID:'1',KipUnicode:'tsia̍h',PojUnicode:'chia̍h',HoaBun:'學習',LekuPoj:'a/b\n原文',PageNumber:'001'}
const data={schema:1,source:'basic-vocabulary-1956',title:'台灣白話基礎語句',year:1956,license:'CC-BY-SA-4.0',licenseUrl:REFERENCE_LICENSE,url:REFERENCE_URL,revision:'b33c6a1fcc2d11a2962e76b6055d528d11677c3b',attribution:'fixture',count:1,entries:[row]}
test('historical reference search preserves raw source and separate namespace',()=>{
 const before=JSON.stringify(data),index=referenceIndex(data)
 assert.equal(index[0].id,'reference1956:1')
 for(const query of ['学习','學習','tsiah','chiah'])assert.equal(searchReference(index,query)[0],row)
 assert.deepEqual(searchReference(index,''),[])
 assert.equal(JSON.stringify(data),before)
})
test('historical reference validation rejects wrong license and malformed or duplicate records',()=>{
 assert.throws(()=>validateReference({...data,license:'CC0'}))
 assert.throws(()=>validateReference({...data,count:2,entries:[row,row]}))
 assert.throws(()=>validateReference({...data,entries:[{...row,PageNumber:1}]}))
})
