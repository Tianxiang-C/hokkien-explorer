import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runAI} from '../worker/ai.mjs'
const request={provider:'gemini',model:'gemini-3.5-flash-lite',key:'fake-test-key-not-real',prompt:'test'}
test('Gemini transport works with manual redirect policy on Workers',async()=>{
 const out=await runAI(request,async(url,init)=>{
 assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent')
 assert.equal(init.redirect,'manual')
 assert.equal(init.headers['x-goog-api-key'],request.key)
 return Response.json({candidates:[{content:{parts:[{text:'ok'}]}}]})
 })
 assert.equal(out.text,'ok')
})
test('redirects fail closed without a second request',async()=>{
 let calls=0
 await assert.rejects(runAI(request,async()=>{calls++;return new Response(null,{status:302,headers:{Location:'https://example.invalid'}})}),{code:'provider_redirect_blocked'})
 assert.equal(calls,1)
})
test('classifies upstream status without exposing provider body',async()=>{
 for(const [status,code] of [[404,'provider_model_unavailable'],[429,'provider_rate_limited'],[503,'provider_temporarily_unavailable'],[403,'provider_auth_failed']]){
 await assert.rejects(runAI(request,async()=>new Response('private response',{status})),{code})
 }
 await assert.rejects(runAI(request,async()=>Response.json({error:{details:[{reason:'API_KEY_INVALID'}]}},{status:400})),{code:'provider_auth_failed'})
})
test('Gemini current alternative is allowed',async()=>{
 const out=await runAI({...request,model:'gemini-3.8-flash'},async()=>Response.json({candidates:[{content:{parts:[{text:'ok'}]}}]}));assert.equal(out.text,'ok')
})
