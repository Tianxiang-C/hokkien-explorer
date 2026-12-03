import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../worker/index.mjs'
import {hashToken} from '../worker/security.mjs'

test('bookmark mutations use session identity, preserve tombstones and reject stale writes',async()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8'))
 db.exec(readFileSync(new URL('../migrations/0002_learning.sql',import.meta.url),'utf8'))
 const a='a'.repeat(64),b='b'.repeat(64),expires=Math.floor(Date.now()/1000)+3600
 for(const [id,token] of [['github:1',a],['github:2',b]]){
  db.prepare('INSERT INTO users VALUES(?,?,?)').run(id,id,0)
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(await hashToken(token),id,expires)
 }
 const DB={prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args)??null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>db.prepare(sql).run(...args)}}}}}
 const env={DB,ASSETS:{fetch:async()=>Response.json(['itaigi:123'])},APP_ORIGIN:'https://example.com',GITHUB_CLIENT_ID:'demo',GITHUB_CLIENT_SECRET:'demo',VAULT_MASTER_KEY:'ab'.repeat(32)}
 const call=(token,path='bookmarks',method='GET',body)=>worker.fetch(new Request('https://example.com/api/'+path,{method,headers:{Cookie:'__Host-hokkien-session='+token,Origin:'https://example.com',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}),env)
 const put=(token,present,revision)=>call(token,'bookmarks','PUT',{wordId:'gua',present,revision,userId:'github:2'})
 let r=await put(a,true,0);assert.equal(r.status,200);assert.equal((await r.json()).bookmark.revision,1)
 assert.deepEqual((await (await call(b)).json()).bookmarks,[])
 const stale=await worker.fetch(new Request('https://example.com/api/bookmarks',{method:'PUT',headers:{Cookie:'__Host-hokkien-session='+b,Origin:'https://example.com','Content-Type':'application/json','X-Hokkien-Account':'github:1'},body:JSON.stringify({wordId:'gua',present:true,revision:0})}),env);assert.equal(stale.status,409);assert.equal((await stale.json()).error,'account_changed');assert.deepEqual((await (await call(b)).json()).bookmarks,[])
 r=await put(a,false,1);assert.equal(r.status,200);assert.equal((await r.json()).bookmark.revision,2)
 assert.equal((await put(a,true,1)).status,409)
 assert.equal((await put(a,true,0)).status,409)
 r=await put(a,true,2);assert.equal(r.status,200)
 assert.equal((await put(b,true,0)).status,200)
 r=await call(a,'bookmarks','PUT',{wordId:'itaigi:123',present:true,revision:0});assert.equal(r.status,200)
 assert.equal((await call(a,'bookmarks','PUT',{wordId:'itaigi:unknown',present:true,revision:0})).status,400)
 assert.ok((await (await call(a)).json()).bookmarks.some(r=>r.word_id==='itaigi:123'))
 r=await call(a,'study','PUT',{wordId:'gua',record:{note:'private'},revision:0});assert.equal(r.status,200)
 assert.equal((await call(a,'study','PUT',{wordId:'gua',record:{note:'stale'},revision:0})).status,409)
 assert.deepEqual((await (await call(b,'study')).json()).records,[])
 r=await call(a,'keys','PUT',{provider:'gemini',key:'test-key-123'});assert.equal(r.status,200)
 assert.deepEqual((await (await call(a,'keys')).json()).providers,['gemini'])
 assert.deepEqual((await (await call(b,'keys')).json()).providers,[])
 assert.ok(!JSON.stringify(db.prepare('SELECT * FROM provider_keys').all()).includes('test-key-123'))
 r=await call(a,'account','DELETE');assert.equal(r.status,200)
 assert.equal((await call(a)).status,401)
 assert.equal((await (await call(b)).json()).bookmarks[0].present,1)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM provider_keys').get().n,0);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM study_records').get().n,0)
 db.close()
})
