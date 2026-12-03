import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeDraft,storeDraft,removeDraft,loadDrafts,canAppend,uploadDraft} from '../src/chat-sync.mjs'
import {CONTENT_POLICY} from '../src/content-policy.mjs'
import {buildPrompt,words,tasks} from '../src/core.mjs'
import {freeStudyPrompt} from '../src/dictionary.mjs'
import {runAI} from '../worker/ai.mjs'
const id='10000000-0000-4000-8000-000000000001'
const draftId='10000000-0000-4000-8000-000000000002'
const body={title:'学习',provider:'gemini',mode:'free',wordId:null,revision:0,turns:[{role:'user',content:'question',display:'question'},{role:'assistant',content:'answer',model:'gemini-3.5-flash-lite'}]}
function storage(){const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
test('account scoped drafts survive reload, different tabs do not overwrite, no key stored',()=>{
 const s=storage(),d=makeDraft(id,{...body,key:'not stored'},draftId),other=makeDraft(id,{...body,title:'other'},'10000000-0000-4000-8000-000000000003')
 storeDraft(s,'github:1',d);storeDraft(s,'github:1',other);storeDraft(s,'github:2',d)
 assert.equal(loadDrafts(s,'github:1').drafts.length,2);assert.equal(loadDrafts(s,'github:2').drafts.length,1);assert.equal(loadDrafts(s,'github:3').drafts.length,0)
 assert.ok(!JSON.stringify(loadDrafts(s,'github:1')).includes('not stored'))
 removeDraft(s,'github:1',draftId);assert.equal(loadDrafts(s,'github:1').drafts.length,1);assert.equal(loadDrafts(s,'github:2').drafts.length,1)
})
test('lost acknowledgement reconciles exact remote snapshot but not conflicting or deleted records',async()=>{
 const d=makeDraft(id,body,draftId)
 const api=remote=>async(path,method)=>{if(method==='PUT')throw Error('revision_conflict');if(!remote)throw Error('not_found');return {conversation:remote}}
 assert.equal((await uploadDraft(api({...body,id,revision:1}),d)).revision,1)
 await assert.rejects(uploadDraft(api({...body,title:'different',id,revision:2}),d),/revision_conflict/)
 await assert.rejects(uploadDraft(api(null),d),/revision_conflict/)
})
test('capacity preflight reserves a full reply and never silently drops previous turns',()=>{
 assert.ok(canAppend(body.turns,'prompt','question'));assert.ok(!canAppend(Array.from({length:80},(_,i)=>body.turns[i%2]),'prompt','question'))
 assert.ok(!canAppend(Array.from({length:60},(_,i)=>i%2?{...body.turns[1],content:'台'.repeat(12000)}:body.turns[0]),'prompt','question'))
 assert.ok(!canAppend([],'a'.repeat(6001),'question'))
})
test('all prompt paths and provider system instructions share editorial convention',async()=>{
 assert.ok(buildPrompt(words[0],tasks.at(-1)).includes(CONTENT_POLICY));assert.ok(freeStudyPrompt('你好').includes(CONTENT_POLICY))
 for(const [provider,model,payload] of [['deepseek','deepseek-flash',{choices:[{message:{content:'answer'}}]}],['gemini','gemini-3.5-flash-lite',{candidates:[{content:{parts:[{text:'answer'}]}}]}],['openai-api','gpt-5-mini',{output:[{type:'message',content:[{type:'output_text',text:'answer'}]}]}]]){
  await runAI({provider,model,key:'test-key-123',prompt:'test'},async(url,init)=>{const b=JSON.parse(init.body);assert.ok((b.messages?.[0]?.content||b.systemInstruction?.parts[0]?.text||b.instructions).includes(CONTENT_POLICY));return Response.json(payload)})
 }
})

test('DeepSeek grounding survives account-scoped pending draft and snapshot equality',()=>{
 const grounding={status:'sources-returned',sources:[{url:'https://example.com/',title:'词典'}],citations:[{end:1,index:1}],limited:false}
 const b={...body,provider:'deepseek',turns:[body.turns[0],{...body.turns[1],model:'deepseek-flash',grounding}]}
 const s=storage();storeDraft(s,'github:1',makeDraft(id,b,draftId))
 assert.deepEqual(loadDrafts(s,'github:1').drafts[0].body,b)
 assert.equal(loadDrafts(s,'github:2').drafts.length,0)
})
