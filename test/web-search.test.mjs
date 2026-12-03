import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runAI,validateAI} from '../worker/ai.mjs'
import {readGrounding,safeSourceUrl,safeSuggestionUrl} from '../src/web-search.mjs'
import {questionEvidence,questionTerms,freeStudyPrompt} from '../src/dictionary.mjs'
import {CONTENT_POLICY} from '../src/content-policy.mjs'
const request={provider:'gemini',model:'gemini-3.5-flash-lite',key:'test-key-123',prompt:'请核查词汇',history:[]}
test('web search is opt-in and only supported Gemini with no history',async()=>{
 const ordinary=await runAI(request,async(url,init)=>{assert.equal(JSON.parse(init.body).tools,undefined);return Response.json({candidates:[{content:{parts:[{text:'answer'}]}}]})})
 assert.equal(ordinary.grounding,undefined)
 assert.throws(()=>validateAI({...request,webSearch:'true'}),/invalid_search_option/)
 assert.throws(()=>validateAI({...request,provider:'deepseek',model:'deepseek-flash',webSearch:true}),/search_requires_supported_gemini/)
 assert.throws(()=>validateAI({...request,webSearch:true,history:[{role:'user',content:'old'},{role:'assistant',content:'old'}]}),/search_requires_supported_gemini/)
})
test('Gemini search sends actual tool and shared policy, preserves text and provider sources',async()=>{
 const raw='核查结果\n原文保持不变',suggestionHtml='<div><a href="https://www.google.com/search?q=test">test</a></div>'
 const response=await runAI({...request,webSearch:true},async(url,init)=>{
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');assert.equal(init.redirect,'manual')
  const b=JSON.parse(init.body);assert.deepEqual(b.tools,[{google_search:{}}]);assert.equal(b.contents.length,1);assert.ok(b.systemInstruction.parts[0].text.includes(CONTENT_POLICY));assert.match(b.systemInstruction.parts[0].text,/sutian.moe.edu.tw/)
  return Response.json({candidates:[{content:{parts:[{text:raw}]},groundingMetadata:{groundingChunks:[{web:{uri:'https://sutian.moe.edu.tw/',title:'词典'}},{web:{uri:'javascript:alert(1)',title:'bad'}},{web:{uri:'https://sutian.moe.edu.tw/',title:'duplicate'}}],searchEntryPoint:{renderedContent:suggestionHtml}}}]})
 })
 assert.equal(response.text,raw);assert.equal(response.grounding.status,'sources-returned');assert.deepEqual(response.grounding.sources,[{url:'https://sutian.moe.edu.tw/',title:'词典'}]);assert.equal(response.grounding.suggestionHtml,suggestionHtml)
})
test('missing grounding metadata never invents sources or confirms search',()=>{
 assert.equal(readGrounding({}).status,'unconfirmed');assert.equal(readGrounding({groundingMetadata:{webSearchQueries:['词']}}).status,'no-sources')
 assert.equal(safeSourceUrl('https://user:pass@example.com/'),null);assert.equal(safeSourceUrl('http://example.com'),null)
 assert.equal(safeSuggestionUrl('https://www.google.com/search?q=x'),'https://www.google.com/search?q=x')
 assert.equal(safeSuggestionUrl('https://www.google.com.evil.test/search?q=x'),null);assert.equal(safeSuggestionUrl('https://example.com/search'),null)
})
test('natural questions retrieve exact segmented or quoted terms, not whole-sentence-only or unrelated guesses',()=>{
 const entries=[{id:'1',traditional:'思念',roman:'su-liām',meaning:'思念',source:'itaigi-cc0'},{id:'2',traditional:'知影',roman:'tsai-iánn',meaning:'知道',source:'itaigi-cc0'},{id:'3',traditional:'普通話',roman:'',meaning:'普通话',source:'itaigi-cc0'}]
 assert.equal(questionEvidence(entries,'如何表达对一个人的思念？')[0]?.id,'1')
 assert.equal(questionEvidence(entries,'「知影」和普通话怎么对应？')[0]?.id,'2')
 assert.deepEqual(questionEvidence(entries,'台湾闽南语如何学习？'),[])
 assert.equal(questionEvidence(entries,'这个词怎么说','知影')[0]?.id,'2')
 assert.match(freeStudyPrompt('思念',entries.slice(0,1)),/词典候选/)
})
