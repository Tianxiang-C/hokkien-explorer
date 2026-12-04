import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runAI,validateAI} from '../worker/ai.mjs'
import {readGrounding,safeSourceUrl,safeSuggestionUrl} from '../src/web-search.mjs'
import {questionEvidence,questionTerms,freeStudyPrompt} from '../src/dictionary.mjs'
import {CONTENT_POLICY} from '../src/content-policy.mjs'
const request={provider:'gemini',model:'gemini-3.5-flash-lite',key:'test-key-123',prompt:'请核查词汇',history:[]}
test('web search is opt-in and only supported models; Gemini rejects history',async()=>{
 const ordinary=await runAI(request,async(url,init)=>{assert.equal(JSON.parse(init.body).tools,undefined);return Response.json({candidates:[{content:{parts:[{text:'answer'}]}}]})})
 assert.equal(ordinary.grounding,undefined)
 assert.throws(()=>validateAI({...request,webSearch:'true'}),/invalid_search_option/)
 assert.throws(()=>validateAI({...request,provider:'deepseek',model:'deepseek-v4-pro',webSearch:true}),/search_requires_supported_model/)
 assert.throws(()=>validateAI({...request,webSearch:true,history:[{role:'user',content:'old'},{role:'assistant',content:'old'}]}),/search_requires_supported_model/)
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

import {readDeepSeekGrounding,citationSegments,DEFAULT_SEARCH_PROVIDER,DEFAULT_SEARCH_MODEL} from '../src/web-search.mjs'
test('DeepSeek defaults, native server search, and actual citation metadata',async()=>{
 assert.equal(DEFAULT_SEARCH_PROVIDER,'deepseek');assert.equal(DEFAULT_SEARCH_MODEL,'deepseek-flash')
 const url='https://sutian.moe.edu.tw/'
 const msg={content:'𠮷詞。',annotations:[{type:'url_citation',url_citation:{url,title:'詞典',start_index:0,end_index:2}}],server_tool_calls:[{index:0,calls:[{type:'deepseek_web_search',kind:'search',status:'completed',sources:[{type:'url',url,title:'詞典'},{type:'url',url:'javascript:bad',title:'bad'}]}]}]}
 const out=await runAI({...request,provider:'deepseek',model:'deepseek-flash',webSearch:true},async(u,init)=>{assert.equal(u,'https://api.deepseek.com/chat/completions');const b=JSON.parse(init.body);assert.deepEqual(b.tools,[{type:'deepseek_web_search'}]);assert.deepEqual(b.thinking,{type:'disabled'});assert.equal(b.messages.length,2);assert.ok(b.messages[0].content.includes(CONTENT_POLICY));assert.match(b.messages[0].content,/sutian.moe.edu.tw/);return Response.json({choices:[{message:msg}]})})
 assert.equal(out.grounding.status,'sources-returned');assert.deepEqual(out.grounding.sources,[{url,title:'詞典'}]);assert.deepEqual(citationSegments(out.text,out.grounding.citations),[{text:'𠮷詞',refs:[1]},{text:'。',refs:[]}])
})
test('DeepSeek does not infer actual search from response text, ignores failed results and invalid offsets',()=>{
 assert.equal(readDeepSeekGrounding({content:'https://example.com'}).status,'unconfirmed')
 const failed={content:'词',server_tool_calls:[{calls:[{type:'deepseek_web_search',kind:'search',status:'failed',sources:[{type:'url',url:'https://example.com'}]}]}],annotations:[{type:'url_citation',url_citation:{url:'https://example.com',start_index:0,end_index:999}}]}
 assert.equal(readDeepSeekGrounding(failed).status,'no-sources');assert.deepEqual(readDeepSeekGrounding(failed).sources,[])
})

import {boundedHistory} from '../src/conversation.mjs'
import {deepSeekContext,mergeChatTimeline} from '../src/chat-timeline.mjs'
import {compactDeepSeekGrounding,MAX_GROUNDING_BYTES} from '../src/saved-grounding.mjs'
test('DeepSeek follow-up receives same-provider answer text only; Gemini stays isolated',async()=>{
 const turns=[{role:'user',content:'旧问题',display:'旧问题'},{role:'assistant',content:'旧回答',model:'deepseek-flash',grounding:{status:'sources-returned',sources:[{url:'https://example.com/',title:'source'}],citations:[],limited:false}}]
 const history=boundedHistory(deepSeekContext('deepseek',turns));assert.deepEqual(history,[{role:'user',content:'旧问题'},{role:'assistant',content:'旧回答'}])
 assert.deepEqual(deepSeekContext('gemini',turns),[])
 for(const webSearch of [true,false]){
  await runAI({...request,provider:'deepseek',model:'deepseek-flash',history,webSearch},async(url,init)=>{const b=JSON.parse(init.body);assert.deepEqual(b.messages.slice(1,3),history);assert.equal(Boolean(b.tools),webSearch);assert.ok(!JSON.stringify(b).includes('https://example.com/'));return Response.json({choices:[{message:{content:'追问回答'}}]})})
 }
 const display=mergeChatTimeline(turns,[]);assert.ok(display[0].web);assert.ok(display[1].persistent);assert.deepEqual(display[1].groundingReply.grounding,turns[1].grounding)
})
test('saved search metadata bounded without leaking upstream tool blocks',()=>{
 const g={status:'sources-returned',sources:Array.from({length:40},(_,i)=>({url:'https://example.com/'+i+'/'+ 'x'.repeat(3000),title:'词'.repeat(1000)})),citations:Array.from({length:40},(_,i)=>({end:1,index:i+1}))}
 const out=compactDeepSeekGrounding(g,'词')
 assert.ok(out.limited);assert.ok(new TextEncoder().encode(JSON.stringify(out)).length<=MAX_GROUNDING_BYTES)
 assert.ok(out.citations.every(c=>c.index<=out.sources.length))
})


test('question evidence joins adjacent Han segments and records provenance without mutating entries',()=>{
 const phrase={id:'phrase',traditional:'車站',roman:'tshia-tsām',meaning:'公共汽车站',source:'itaigi-cc0'}
 const part={id:'part',traditional:'公車',roman:'kong-tshia',meaning:'公共汽车',source:'itaigi-cc0'}
 const result=questionEvidence([part,phrase],'请问公共汽车站怎么说？')
 assert.equal(result[0]?.id,'phrase')
 assert.equal(result[0]?.evidenceMatch.kind,'对照释义精确匹配')
 assert.equal(result[0]?.evidenceMatch.term,'公共汽车站')
 assert.equal(phrase.evidenceMatch,undefined)
 assert.match(freeStudyPrompt('公共汽车站',result),/对照释义精确匹配/)
 assert.ok(!questionTerms('公共汽车，站').some(t=>t.key==='公共汽车站'&&t.rank===2))
})


test('question evidence labels script aliases rather than claiming literal or semantic equivalence',()=>{
 const a={id:'a',traditional:'冊',meaning:'書籍',roman:'tsheh',source:'itaigi-cc0'}
 const b={id:'b',traditional:'書籍',meaning:'书籍',roman:'',source:'itaigi-cc0'}
 const hits=questionEvidence([a,b],'「书籍」怎么说？')
 assert.equal(hits[0]?.id,'b')
 assert.equal(hits[1]?.evidenceMatch.kind,'对照释义简繁匹配')
 assert.equal(hits[1]?.evidenceMatch.term,'书籍')
 assert.equal(hits[1]?.meaning,'書籍')
 assert.match(freeStudyPrompt('书籍',hits),/简繁匹配只是搜索别名/)
})
