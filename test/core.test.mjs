import { test } from 'node:test'
import assert from 'node:assert/strict'
import { words, searchWords, providers, tasks, buildPrompt } from '../src/core.mjs'
test('unique stable IDs and source labels',()=>{assert.equal(new Set(words.map(w=>w.id)).size,words.length);assert.ok(words.every(w=>w.source==='independent-demo'))})
test('search supports diacritics, traditional and simplified forms',()=>{assert.equal(searchWords('tsai-iann')[0].id,'tsai-iann');assert.equal(searchWords('講')[0].id,'kong');assert.equal(searchWords('讲')[0].id,'kong')})
test('category and empty search',()=>{assert.equal(searchWords('').length,18);assert.ok(searchWords('','代词').every(w=>w.category==='代词'));assert.deepEqual(searchWords('不存在的单词'),[])})
test('prompt distinguishes evidence from generated text',()=>{const p=buildPrompt(words[0],tasks[0]);assert.match(p,/不是已经核验/);assert.match(p,/guá/);assert.throws(()=>buildPrompt(words[0],'unknown'));assert.throws(()=>buildPrompt(words[0],tasks[0],'x'.repeat(2001)))})
test('no AI provider represented as connected',()=>{assert.equal(providers.length,4);assert.ok(providers.every(p=>['planned','experimental'].includes(p.status)))})

test('Chinese tutoring terminology is Taiwanese Hokkien',()=>{for(const task of tasks){assert.match(buildPrompt(words[0],task),/台湾闽南语/);assert.ok(!buildPrompt(words[0],task).includes('台湾'+'台语'))}})
