import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseAIExamples,exampleAlreadySaved} from '../src/ai-examples.mjs'
import {units,unitWords,nextInUnit} from '../src/learning-path.mjs'
import {words} from '../src/core.mjs'
const e={han:'測試',roman:'tshì',meaning:'测试',topic:'学习',grammar:'fixture',source:'official'}
test('parse bounded JSON only, never trust generated source labels',()=>{const text=JSON.stringify({examples:[e,e,{han:3,meaning:'x'}]});const x=parseAIExamples(text);assert.equal(x.length,1);assert.equal(x[0].source,'ai-generated');assert.equal(x[0].grammar,'fixture');assert.deepEqual(parseAIExamples('arbitrary '+text),[]);assert.equal(parseAIExamples(JSON.stringify({examples:Array(6).fill(e)})).length,0);assert.ok(exampleAlreadySaved(x,e))})
test('units cover the core words once, select unseen items',()=>{const ids=units.flatMap(u=>unitWords(u.id).map(w=>w.id));assert.equal(ids.length,words.length);assert.equal(new Set(ids).size,words.length);assert.equal(nextInUnit('identity',{gua:{reviews:1}}).id,'li')})
