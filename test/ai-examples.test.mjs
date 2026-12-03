import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseAIExamples,exampleAlreadySaved,exampleReplyView,formatExampleReply} from '../src/ai-examples.mjs'
import {units,unitWords,nextInUnit} from '../src/learning-path.mjs'
import {words} from '../src/core.mjs'
const e={han:'測試',roman:'tshì',meaning:'测试',topic:'学习',grammar:'fixture',source:'official'}
test('parse bounded JSON only, never trust generated source labels',()=>{const text=JSON.stringify({examples:[e,e,{han:3,meaning:'x'}]});const x=parseAIExamples(text);assert.equal(x.length,1);assert.equal(x[0].source,'ai-generated');assert.equal(x[0].grammar,'fixture');assert.deepEqual(parseAIExamples('arbitrary '+text),[]);assert.equal(parseAIExamples(JSON.stringify({examples:Array(6).fill(e)})).length,0);assert.ok(exampleAlreadySaved(x,e))})
test('units cover the core words once, select unseen items',()=>{const ids=units.flatMap(u=>unitWords(u.id).map(w=>w.id));assert.equal(ids.length,words.length);assert.equal(new Set(ids).size,words.length);assert.equal(nextInUnit('identity',{gua:{reviews:1}}).id,'li')})

import {officialExamplesUrl,buildPrompt,tasks} from '../src/core.mjs'
import {cleanRecord} from '../src/record.mjs'
test('official example lookup uses separate verified query mode and AI requests JSON',()=>{const url=new URL(officialExamplesUrl(words[0]));assert.equal(url.origin,'https://sutian.moe.edu.tw');assert.equal(url.searchParams.get('lui'),'tai_ku');assert.equal(url.searchParams.get('tsha'),'我');assert.match(buildPrompt(words[0],tasks.at(-1)),/JSON/);assert.equal(cleanRecord({savedExamples:[{...parseAIExamples(JSON.stringify({examples:[e]}))[0],id:'ai:1'}]}).savedExamples[0].grammar,'fixture')})

test('structured replies render per original request, never by current task; invalid JSON falls back',()=>{
 const previous={role:'user',content:buildPrompt(words[0],tasks.at(-1),'补充问题')}
 const reply={role:'assistant',content:JSON.stringify({examples:[e]})}
 assert.equal(exampleReplyView(reply,previous).kind,'examples')
 assert.equal(exampleReplyView({...reply,content:'```json\n'+reply.content+'\n```'},previous).kind,'examples')
 assert.equal(exampleReplyView({...reply,content:'not JSON'},previous).kind,'invalid-examples')
 assert.equal(exampleReplyView({...reply,content:'{"examples":[]}'},previous).kind,'invalid-examples')
 assert.equal(exampleReplyView(reply,{role:'user',content:buildPrompt(words[0],tasks[0])}).kind,'markdown')
 assert.equal(exampleReplyView(reply,{role:'user',content:'请返回 JSON'}).kind,'markdown')
 const partial=exampleReplyView({...reply,content:JSON.stringify({examples:[e,e,{han:7,meaning:'x'}]})},previous)
 assert.equal(partial.partial,true);assert.equal(partial.examples.length,1)
 const formatted=formatExampleReply(partial.examples)
 assert.match(formatted,/普通话：测试/);assert.match(formatted,/AI 生成 · 待核查/);assert.ok(!formatted.includes('"examples"'))
})
test('product prompt uses 普通话 and preserves the official dictionary name',()=>{
 const word={...words[0],id:'itaigi:1',source:'itaigi-cc0'}
 const p=buildPrompt(word,tasks.at(-1))
 assert.match(p,/普通话/);assert.doesNotMatch(p,/华语/);assert.match(p,/iTaigi 华台辞典/);assert.match(p,/不要将可能的惯用语机械直译/)
})
