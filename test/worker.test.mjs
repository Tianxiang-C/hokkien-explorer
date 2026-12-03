import {test} from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/index.mjs'
import {runAI,validateAI} from '../worker/ai.mjs'
import {randomToken,hashToken,pkceChallenge,secureCookie,sameOrigin} from '../worker/security.mjs'
test('crypto helpers and cookie flags',async()=>{const t=randomToken();assert.match(t,/^[a-f0-9]{64}$/);assert.notEqual(await hashToken(t),t);assert.match(await pkceChallenge(t),/^[\w-]{43}$/);assert.match(secureCookie('__Host-test',t,60),/Secure; HttpOnly; SameSite=Lax/)})
test('fail closed without Cloudflare configuration',async()=>{const res=await worker.fetch(new Request('https://example.com/api/status'),{});assert.deepEqual(await res.json(),{login:false,ai:false,chatgptPlan:false});assert.equal((await worker.fetch(new Request('https://example.com/api/bookmarks'),{})).status,503)})
const env={DB:{},APP_ORIGIN:'https://example.com',GITHUB_CLIENT_ID:'demo',GITHUB_CLIENT_SECRET:'demo'}
test('reject cross origin mutations and unauthenticated access',async()=>{assert.equal((await worker.fetch(new Request('https://example.com/api/bookmarks',{method:'PUT',headers:{Origin:'https://other.example'}}),env)).status,403);assert.equal((await worker.fetch(new Request('https://example.com/api/bookmarks'),env)).status,401)})
test('SIWC and arbitrary providers/models rejected',()=>{for(const provider of ['chatgpt-plan','__proto__','https://evil.test'])assert.throws(()=>validateAI({provider,model:'x',key:'test-key-123',prompt:'hello'}));assert.throws(()=>validateAI({provider:'gemini',model:'../bad',key:'test-key-123',prompt:'hello'}))})
for(const [provider,model,payload,endpoint] of [
 ['deepseek','deepseek-flash',{choices:[{message:{content:'answer'}}]},'https://api.deepseek.com/chat/completions'],
 ['gemini','gemini-2.5-flash',{candidates:[{content:{parts:[{text:'answer'}]}}]},'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'],
 ['openai-api','gpt-5-mini',{output:[{type:'message',content:[{type:'output_text',text:'answer'}]}]},'https://api.openai.com/v1/responses']
])test(provider+' request and parsing',async()=>{const result=await runAI({provider,model,key:'test-key-123',prompt:'hello'},async(url,init)=>{assert.equal(url,endpoint);assert.equal(init.redirect,'error');assert.ok(!JSON.stringify(init.body).includes('test-key-123'));assert.ok(init.headers.Authorization||init.headers['x-goog-api-key']);return Response.json(payload)});assert.deepEqual(result,{provider,model,text:'answer'})})
test('upstream errors never expose provider body or keys',async()=>{await assert.rejects(runAI({provider:'deepseek',model:'deepseek-flash',key:'test-key-123',prompt:'hello'},async()=>new Response('secret',{status:429})),e=>e.code==='provider_rate_limited'&&!e.message.includes('secret'))})

test('all adapters carry user and assistant history without fake system roles',async()=>{for(const [provider,model,payload] of [['deepseek','deepseek-flash',{choices:[{message:{content:'answer'}}]}],['gemini','gemini-2.5-flash',{candidates:[{content:{parts:[{text:'answer'}]}}]}],['openai-api','gpt-5-mini',{output:[{type:'message',content:[{type:'output_text',text:'answer'}]}]}]]){await runAI({provider,model,key:'test-key-123',prompt:'new',history:[{role:'user',content:'old question'},{role:'assistant',content:'old answer'}]},async(url,init)=>{const body=JSON.parse(init.body);const turns=body.messages||body.contents||body.input;assert.equal(turns.at(-2).role,provider==='gemini'?'model':'assistant');assert.match(JSON.stringify(turns),/old answer/);return Response.json(payload)})}})

test('staging requires a tester allowlist for auth',async()=>{const res=await worker.fetch(new Request('https://example.com/api/status'),{...env,STAGING_MODE:'true'});assert.equal((await res.json()).login,false);const enabled=await worker.fetch(new Request('https://example.com/api/status'),{...env,STAGING_MODE:'true',STAGING_TESTER_IDS:'123'});assert.equal((await enabled.json()).login,true)})
