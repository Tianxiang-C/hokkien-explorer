import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseStudyState,parseBookmarkState,writeGuarded,visibleBookmarks,queueBookmark,studyDecision,bookmarkDecision,reconcileStudy,reconcileBookmarks,resolveStudyChoice,resolveBookmarkChoice,createSyncScheduler} from '../src/study-sync.mjs'
const local={note:'local'},old={note:'old'},remote={note:'remote'}
const base={revision:1,record:old}
test('study decision preserves divergent local and cloud edits and does not silently resurrect absent remote',()=>{
 assert.equal(studyDecision(local,base,{revision:1,record:old}),'push')
 assert.equal(studyDecision(old,base,{revision:2,record:remote}),'pull')
 assert.equal(studyDecision(local,base,{revision:2,record:remote}),'conflict')
 assert.equal(studyDecision(local,base,null),'conflict')
 assert.equal(studyDecision(local,undefined,{revision:1,record:local}),'ack')
 assert.equal(studyDecision(local,undefined,{revision:1,record:remote}),'conflict')
})
test('bookmark pending intents are local first, reversible and revision protected',()=>{
 let s={ready:true,rows:{gua:{present:0,revision:2}},pending:{}}
 s=queueBookmark(s,'gua',true);assert.deepEqual(visibleBookmarks(s.rows,s.pending),['gua'])
 assert.deepEqual(parseBookmarkState(JSON.stringify(s)),s)
 assert.deepEqual(queueBookmark(s,'gua',false).pending,{})
 assert.equal(bookmarkDecision(s.pending.gua,{present:0,revision:3}),'conflict')
 assert.equal(bookmarkDecision(s.pending.gua,{present:1,revision:3}),'ack')
 assert.equal(bookmarkDecision(s.pending.gua,{present:0,revision:2}),'push')
})
test('guarded cache write refuses another tab revision and preserves old format on migration',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
 const s=parseStudyState(null,{gua:local},{gua:base})
 const raw=writeGuarded(storage,'account:a',null,s)
 assert.deepEqual(parseStudyState(raw),s)
 assert.throws(()=>writeGuarded(storage,'account:a',null,{records:{},base:{}}),/local_cache_changed/)
 assert.equal(storage.getItem('account:a'),raw);assert.equal(storage.getItem('account:b'),null)
})
test('study sync persists each acknowledgement and recovers lost reply without repeating write',async()=>{
 const s={records:{gua:local},base:{gua:base}}, commits=[];let n=0
 const api=async(path,method)=>{if(method==='PUT'){n++;throw Error('revision_conflict')}return {records:[{wordId:'gua',revision:n?2:1,record:n?local:old}]}}
 const result=await reconcileStudy(s,api,v=>commits.push(v))
 assert.equal(n,1);assert.equal(result.conflicts.length,0);assert.equal(commits.at(-1).base.gua.revision,2)
})
test('study conflict and missing remote require explicit revision-checked resolution',async()=>{
 const s={records:{gua:local},base:{gua:base}},writes=[]
 const api=async(path,method,b)=>{if(method==='PUT'){writes.push(b);return {revision:3,record:b.record}}return {records:[{wordId:'gua',revision:2,record:remote}]}}
 const result=await reconcileStudy(s,api,()=>{});assert.equal(writes.length,0);assert.equal(result.conflicts.length,1)
 const next=await resolveStudyChoice(s,result.conflicts[0],true,api,()=>{});assert.equal(writes[0].revision,2);assert.deepEqual(next.records.gua,local)
 await assert.rejects(resolveStudyChoice(s,{...result.conflicts[0],revision:1},true,api,()=>{}),/revision_conflict/)
})
test('bookmark sync retains offline queue, reports divergence and resolves with current revision',async()=>{
 const s={ready:true,rows:{gua:{present:0,revision:1}},pending:{gua:{present:true,revision:1}}}
 const api=async(path,method,b)=>{if(method==='PUT'){assert.equal(b.revision,2);return {bookmark:{word_id:'gua',present:1,revision:3}}}return {bookmarks:[{word_id:'gua',present:0,revision:2}]}}
 const r=await reconcileBookmarks(s,api,()=>{});assert.equal(r.conflicts.length,1);assert.equal(r.state.pending.gua.present,true)
 const next=await resolveBookmarkChoice(r.state,r.conflicts[0],true,api,()=>{});assert.deepEqual(next.pending,{});assert.deepEqual(visibleBookmarks(next.rows,next.pending),['gua'])
 const failed=await reconcileBookmarks(s,async(path,method)=>{if(method==='PUT')throw Error('offline');return {bookmarks:[{word_id:'gua',present:0,revision:1}]}},()=>{})
 assert.deepEqual(failed.state.pending,s.pending);assert.equal(failed.errors[0].retry,true)
})
test('scheduler debounces requests and uses bounded backoff',async()=>{
 let id=0,calls=0;const jobs=new Map()
 const scheduler=createSyncScheduler(async()=>{calls++;return true},{set:(fn,ms)=>{jobs.set(++id,{fn,ms});return id},clear:id=>jobs.delete(id),debounce:10,delays:[20,40]})
 const fire=async ms=>{const [key,job]=[...jobs][0];assert.equal(job.ms,ms);jobs.delete(key);job.fn();await Promise.resolve();await Promise.resolve()}
 scheduler.request();scheduler.request();assert.equal(jobs.size,1)
 await fire(10);await fire(20);await fire(40);assert.equal(calls,3);assert.equal(jobs.size,0);scheduler.stop()
})
