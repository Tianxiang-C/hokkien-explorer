import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mergeChatTimeline,sendMode,MAX_WEB_ROUNDS} from '../src/chat-timeline.mjs'
const normal=[{role:'user',display:'normal 1'},{role:'assistant',content:'answer 1'},{role:'user',display:'normal 2'},{role:'assistant',content:'answer 2'}]
const web=[{id:'1',after:0,question:'web 1',reply:{model:'deepseek-flash',text:'answer web 1'}},{id:'2',after:2,question:'web 2',reply:{model:'gemini',text:'answer web 2'}},{id:'3',after:2,question:'web 3',reply:{model:'deepseek-flash',text:'answer web 3'}}]
test('normal and ephemeral web turns are interleaved in send order without altering stored turns',()=>{
 const before=JSON.stringify(normal),out=mergeChatTimeline(normal,web)
 assert.deepEqual(out.filter(x=>x.role==='user').map(x=>x.display),['web 1','normal 1','web 2','web 3','normal 2'])
 assert.deepEqual(out.filter(x=>!x.web).map(x=>x.normalIndex),[0,1,2,3])
 assert.equal(new Set(out.map(x=>x.key)).size,out.length);assert.equal(JSON.stringify(normal),before)
 assert.equal(mergeChatTimeline([],[]).length,0);assert.equal(MAX_WEB_ROUNDS,40)
})
test('single send action respects explicit web choice and never falls back silently',()=>{
 assert.equal(sendMode({webEnabled:false,mode:'free',normalReady:true,webReady:true}),'normal')
 assert.equal(sendMode({webEnabled:true,mode:'free',normalReady:true,webReady:true}),'web')
 assert.equal(sendMode({webEnabled:true,mode:'free',normalReady:true,webReady:false}),null)
 assert.equal(sendMode({webEnabled:false,mode:'free',normalReady:false,webReady:true}),null)
 assert.equal(sendMode({webEnabled:true,mode:'word',normalReady:true,webReady:true}),'normal')
})
