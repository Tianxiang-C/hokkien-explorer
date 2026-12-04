import {test} from 'node:test'
import assert from 'node:assert/strict'
import {words} from '../src/core.mjs'
import {unifiedSearch,freeStudyPrompt} from '../src/dictionary.mjs'
const greeting={id:'itaigi:fixture',traditional:'你好',roman:'lí hó',meaning:'你好',source:'itaigi-cc0',category:'未分级'}
const related={...greeting,id:'itaigi:related',traditional:'你好嗎',roman:'lí hó--bô',meaning:'你好嗎'}
const data=[...words,related,greeting]
test('search searches core and extended in the same result list, ranks exact first',()=>{assert.equal(unifiedSearch(data,'你好')[0].id,greeting.id);assert.ok(unifiedSearch(data,'你').some(x=>x.id===greeting.id));assert.equal(unifiedSearch(data,'lí-hó')[0].id,greeting.id);assert.equal(unifiedSearch(data,'你好！')[0].id,greeting.id)})
test('default view and saved filter remain useful',()=>{assert.equal(unifiedSearch(data,'').length,18);assert.deepEqual(unifiedSearch(data,'',{savedIds:[greeting.id]}),[greeting]);assert.deepEqual(unifiedSearch(data,'没有此词'),[])})
test('free prompt is not tied to a fixed word and distinguishes evidence',()=>{const p=freeStudyPrompt('你好怎么说？',[greeting]);assert.match(p,/你好怎么说/);assert.match(p,/itaigi:fixture/);assert.match(p,/不要假装/);assert.throws(()=>freeStudyPrompt('x'.repeat(2001)))})


test('simplified and traditional search aliases preserve exact spelling priority and source records',()=>{
 const a={id:'a',traditional:'學校',meaning:'學校',roman:'ha̍k-hāu',source:'itaigi-cc0'}
 const b={id:'b',traditional:'学校',meaning:'学校',roman:'',source:'itaigi-cc0'}
 const c={id:'c',traditional:'學校門口',meaning:'學校門口',roman:'',source:'itaigi-cc0'}
 const input=[c,a,b],before=JSON.stringify(input)
 assert.deepEqual(unifiedSearch(input,'学校').map(w=>w.id),['b','a','c'])
 assert.deepEqual(unifiedSearch(input,'學校').map(w=>w.id),['a','b','c'])
 assert.equal(unifiedSearch(input,'hak-hau')[0],a)
 assert.equal(JSON.stringify(input),before)
 assert.equal(unifiedSearch(input,'学校',{savedIds:['a']})[0],a)
})
test('search normalization cache follows changed fixture text and does not replace regional vocabulary',()=>{
 const w={id:'x',traditional:'腳踏車',meaning:'腳踏車',roman:''}
 assert.equal(unifiedSearch([w],'脚踏车')[0],w)
 assert.deepEqual(unifiedSearch([w],'自行车'),[])
 w.meaning='學校';assert.equal(unifiedSearch([w],'学校')[0],w)
})
