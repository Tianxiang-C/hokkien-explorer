import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validateDataset,findEntries} from '../src/dictionary.mjs'
const a={id:'itaigi:1',traditional:'測試',roman:'tshì',romanInput:'tshi3',meaning:'fixture',source:'itaigi-cc0',dialect:'taiwan-taigi'}
const b={...a,id:'itaigi:2',traditional:'測試詞'}
const dataset={schema:1,source:'itaigi-cc0',license:'CC0-1.0',count:2,entries:[a,b]}
test('dictionary validates metadata and duplicate IDs',()=>{assert.equal(validateDataset(dataset).count,2);assert.throws(()=>validateDataset({...dataset,entries:[a,a]}));assert.throws(()=>validateDataset({...dataset,license:'MIT'}))})
test('exact search first, accent and numbered spelling',()=>{assert.equal(findEntries([b,a],'測試')[0].id,a.id);assert.equal(findEntries([a],'tshi').length,1);assert.equal(findEntries([a],'tshi3').length,1);assert.deepEqual(findEntries([a],''),[])})

import {buildPrompt,tasks,dictionaryUrl} from '../src/core.mjs'
test('sourced prompts distinguish translation from official evidence',()=>{assert.match(buildPrompt(a,tasks[0]),/iTaigi/);assert.match(buildPrompt(a,tasks[0]),/不是|非完整释义/);assert.match(dictionaryUrl(a),/tsha=/)})
