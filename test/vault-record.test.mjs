import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seal,unseal} from '../worker/vault.mjs'
import {cleanRecord,sameRecord} from '../src/record.mjs'
import {boundedHistory,validateHistory} from '../src/conversation.mjs'
test('vault encrypts with unique IV and binds to account and provider',async()=>{
 const master='ab'.repeat(32),key='demo-api-key-123'
 const a=await seal(master,'u1','gemini',key),b=await seal(master,'u1','gemini',key)
 assert.notEqual(a.iv,b.iv);assert.ok(!JSON.stringify(a).includes(key));assert.equal(await unseal(master,'u1','gemini',a),key)
 await assert.rejects(unseal(master,'u2','gemini',a));await assert.rejects(unseal(master,'u1','deepseek',a));await assert.rejects(unseal('cd'.repeat(32),'u1','gemini',a))
})
test('study record canonicalizes fields and validates example labels',()=>{
 assert.deepEqual(cleanRecord({note:'note',untrusted:'x'}),{note:'note'});assert.ok(sameRecord({reviews:1,note:'x'},{note:'x',reviews:1}))
 assert.throws(()=>cleanRecord({note:'x'.repeat(2001)}))
 assert.throws(()=>cleanRecord({savedExamples:[{id:'1',han:'a',roman:'a',meaning:'a',source:'official'}]}))
 assert.equal(cleanRecord({savedExamples:[{id:'1',han:'a',roman:'a',meaning:'a',source:'ai-generated'}]}).savedExamples.length,1)
})
test('conversation keeps recent complete pairs and rejects invalid history',()=>{
 const pair=[{role:'user',content:'q'},{role:'assistant',content:'a'}]
 assert.equal(boundedHistory(Array.from({length:8},()=>pair).flat()).length,6)
 assert.deepEqual(validateHistory(pair),pair);assert.throws(()=>validateHistory([{role:'system',content:'bad'}]));assert.throws(()=>validateHistory([{role:'user',content:'q'}]))
})
