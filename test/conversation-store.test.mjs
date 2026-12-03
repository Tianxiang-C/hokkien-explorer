import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {cleanConversation,MAX_CONVERSATIONS} from '../src/conversation-store.mjs'
import worker from '../worker/index.mjs'
import {hashToken} from '../worker/security.mjs'
const id='10000000-0000-4000-8000-000000000001'
const body={title:'台罗学习',provider:'gemini',mode:'free',wordId:null,revision:0,turns:[{role:'user',content:'prompt',display:'question'},{role:'assistant',content:'answer',model:'gemini-3.5-flash-lite'}]}
const origin='https://example.com'
async function fixture(){
 const sql=new DatabaseSync(':memory:')
 sql.exec(readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8'))
 sql.exec(readFileSync(new URL('../migrations/0002_learning.sql',import.meta.url),'utf8'))
 const migration=readFileSync(new URL('../migrations/0003_ai_conversations.sql',import.meta.url),'utf8')
 sql.exec(migration);sql.exec(migration)
 const tokens=['a'.repeat(64),'b'.repeat(64)]
 for(let i=0;i<2;i++){
  sql.prepare('INSERT INTO users VALUES(?,?,?)').run('github:'+(i+1),'tester',0)
  sql.prepare('INSERT INTO sessions VALUES(?,?,?)').run(await hashToken(tokens[i]),'github:'+(i+1),Math.floor(Date.now()/1000)+600)
 }
 const DB={prepare(q){return {bind(...args){const s=sql.prepare(q);return {first:async()=>s.get(...args)??null,all:async()=>({results:s.all(...args)}),run:async()=>s.run(...args)}}}}}
 const env={DB,APP_ORIGIN:origin,GITHUB_CLIENT_ID:'test',GITHUB_CLIENT_SECRET:'test'}
 const req=(who,method='GET',data,route='/api/conversations/'+id,from=origin)=>worker.fetch(new Request(origin+route,{method,headers:{Origin:from,'Content-Type':'application/json',...(who===null?{}:{Cookie:'__Host-hokkien-session='+tokens[who]})},body:data===undefined?undefined:JSON.stringify(data)}),env)
 return {sql,req}
}
test('conversation validation rejects secret fields, invalid roles and oversized content',()=>{
 assert.equal(cleanConversation(body).turns.length,2)
 for(const b of [{...body,key:'secret'},{...body,revision:-1},{...body,wordId:'x'},{...body,provider:'unknown'},{...body,turns:[body.turns[0]]},{...body,turns:[{...body.turns[0],key:'secret'},body.turns[1]]},{...body,turns:[body.turns[0],{...body.turns[1],content:'x'.repeat(24001)}]}])assert.throws(()=>cleanConversation(b))
 assert.throws(()=>cleanConversation({...body,turns:Array.from({length:20},()=>[body.turns[0],{...body.turns[1],content:'台'.repeat(24000)}]).flat()}),/conversation_too_large/)
})
test('real SQLite CRUD, account isolation, no-store, optimistic conflict and cascade deletion',async()=>{
 const {sql,req}=await fixture()
 try{
  assert.equal((await req(null)).status,401)
  assert.equal((await req(0,'PUT',body,undefined,'https://foreign.test')).status,403)
  const create=await req(0,'PUT',body);assert.equal(create.status,200);assert.equal((await create.json()).conversation.revision,1)
  const list=await req(0,'GET',undefined,'/api/conversations');assert.equal(list.headers.get('cache-control'),'no-store');const rows=(await list.json()).conversations;assert.equal(rows.length,1);assert.equal(Object.hasOwn(rows[0],'turns'),false)
  assert.equal((await req(1)).status,404)
  assert.deepEqual((await (await req(1,'GET',undefined,'/api/conversations')).json()).conversations,[])
  assert.equal((await req(1,'PUT',{...body,revision:1})).status,409)
  assert.equal((await req(1,'DELETE',{revision:1})).status,409)
  assert.deepEqual((await (await req(0)).json()).conversation.turns,body.turns)
  assert.equal((await req(0,'PUT',body)).status,409)
  assert.equal((await req(0,'PUT',{...body,revision:1,provider:'deepseek'})).status,409)
  assert.equal((await req(0,'PUT',{...body,revision:1,title:'新标题'})).status,200)
  assert.equal((await req(0,'DELETE',{revision:1})).status,409)
  assert.equal((await req(0,'DELETE',{revision:2})).status,200)
  assert.equal((await req(0,'PUT',{...body,revision:2})).status,409)
  assert.equal((await req(1,'PUT',body)).status,200)
  assert.equal((await req(1,'DELETE',undefined,'/api/account')).status,200)
  assert.equal(sql.prepare('SELECT count(*) AS n FROM ai_conversations').get().n,0)
 }finally{sql.close()}
})
test('conversation capacity, invalid word and malformed id',async()=>{
 const {sql,req}=await fixture()
 try{
  assert.equal((await req(0,'PUT',{...body,mode:'word',wordId:'unknown'})).status,400)
  assert.equal((await req(0,'GET',undefined,'/api/conversations/bad')).status,400)
  for(let i=0;i<MAX_CONVERSATIONS;i++){
   const key='10000000-0000-4000-8000-'+String(i).padStart(12,'0')
   assert.equal((await req(0,'PUT',body,'/api/conversations/'+key)).status,200)
  }
  const r=await req(0,'PUT',body,'/api/conversations/20000000-0000-4000-8000-000000000001')
  assert.equal(r.status,409);assert.equal((await r.json()).error,'conversation_limit')
  assert.equal((await req(1,'PUT',body)).status,200)
 }finally{sql.close()}
})

test('DeepSeek grounding round trips through SQLite and remains account isolated',async()=>{
 const {sql,req}=await fixture()
 const grounding={status:'sources-returned',sources:[{url:'https://example.com/dict',title:'词典'}],citations:[{end:2,index:1}],limited:false}
 const web={...body,provider:'deepseek',turns:[body.turns[0],{role:'assistant',content:'词典说明',model:'deepseek-flash',grounding},body.turns[0],{role:'assistant',content:'补充说明',model:'deepseek-flash'}]}
 try{
  assert.equal((await req(0,'PUT',web)).status,200)
  assert.deepEqual((await (await req(0)).json()).conversation.turns,web.turns)
  assert.equal((await req(1)).status,404)
  assert.equal((await req(0,'PUT',{...web,revision:1,title:'新标题'})).status,200)
  assert.equal((await req(0,'PUT',{...web,revision:1})).status,409)
  assert.deepEqual((await (await req(0)).json()).conversation.turns,web.turns)
  for(const bad of [{...grounding,signature:'secret'},{...grounding,sources:[{url:'javascript:bad',title:'bad'}]},{...grounding,citations:[{end:999,index:1}]},{...grounding,suggestionHtml:'<script>'}])assert.throws(()=>cleanConversation({...web,turns:[body.turns[0],{...web.turns[1],grounding:bad}]}))
  assert.throws(()=>cleanConversation({...web,provider:'gemini'}))
  assert.throws(()=>cleanConversation({...web,mode:'word',wordId:'x'}))
 }finally{sql.close()}
})
