import {validStudyId} from './study.mjs'
import {cleanRecord,sameRecord} from './record.mjs'
const validRevision=n=>Number.isSafeInteger(n)&&n>=0
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)
const bytes=v=>new TextEncoder().encode(JSON.stringify(v)).length
export function cleanLocalRecord(record){
 const r=cleanRecord(record)
 if(bytes(r)>36000)throw Error('record_too_large')
 return r
}
export function parseStudyState(raw,legacyRecords={},legacyBase={}){
 const v=raw===null?{records:legacyRecords,base:legacyBase}:JSON.parse(raw)
 if(!object(v)||!object(v.records)||!object(v.base))throw Error('invalid_study_cache')
 // Preserve invalid legacy records rather than silently dropping or replacing them.
 for(const [id,r] of Object.entries(v.records)){if(!validStudyId(id))throw Error('invalid_study_cache');cleanRecord(r)}
 for(const [id,b] of Object.entries(v.base)){if(!validStudyId(id)||!object(b)||!validRevision(b.revision)||b.revision<1)throw Error('invalid_study_cache');cleanRecord(b.record)}
 return v
}
export function parseBookmarkState(raw){
 if(raw===null)return {ready:false,rows:{},pending:{}}
 const v=JSON.parse(raw)
 if(!object(v)||typeof v.ready!=='boolean'||!object(v.rows)||!object(v.pending))throw Error('invalid_bookmark_cache')
 for(const [id,r] of Object.entries(v.rows)){if(!validStudyId(id)||!object(r)||![0,1].includes(r.present)||!validRevision(r.revision)||r.revision<1)throw Error('invalid_bookmark_cache')}
 for(const [id,p] of Object.entries(v.pending)){if(!validStudyId(id)||!object(p)||typeof p.present!=='boolean'||!validRevision(p.revision))throw Error('invalid_bookmark_cache')}
 return v
}
export function writeGuarded(storage,key,expected,value){
 if(storage.getItem(key)!==expected)throw Error('local_cache_changed')
 const raw=JSON.stringify(value);storage.setItem(key,raw);return raw
}
export function visibleBookmarks(rows,pending){
 return [...new Set([...Object.keys(rows),...Object.keys(pending)])].filter(id=>Object.hasOwn(pending,id)?pending[id].present:rows[id]?.present===1)
}
export function queueBookmark(state,id,present){
 if(!validStudyId(id)||typeof present!=='boolean'||!state.ready)throw Error('bookmark_not_ready')
 const pending={...state.pending},old=pending[id],row=state.rows[id]
 // Reversing a queued change is safe only when the cloud revision is unchanged.
 if(Boolean(row?.present)===present&&(!old||old.revision===(row?.revision||0)))delete pending[id]
 else pending[id]={present,revision:old?.revision??row?.revision??0}
 return {...state,pending}
}
export function studyDecision(local,base,remote){
 if(!local)return remote?'pull':'none'
 if(remote&&sameRecord(local,remote.record))return 'ack'
 if(remote&&base&&sameRecord(local,base.record))return 'pull'
 if(!remote&&!base||remote&&base&&remote.revision===base.revision&&sameRecord(base.record,remote.record))return 'push'
 return 'conflict'
}
export function bookmarkDecision(p,remote){
 if(p.present===Boolean(remote?.present))return 'ack'
 return p.revision===(remote?.revision||0)?'push':'conflict'
}
const permanent=new Set(['invalid_study_record','record_too_large','invalid_bookmark','invalid_body','body_too_large','login_required','account_changed','origin_rejected','local_cache_changed','invalid_study_cache','invalid_bookmark_cache'])
export const retryable=e=>!permanent.has(e?.message)
const studyRows=d=>Object.fromEntries(d.records.map(r=>[r.wordId,r]))
const bookmarkRows=d=>Object.fromEntries(d.bookmarks.map(r=>[r.word_id,{present:r.present,revision:r.revision}]))
const studyConflict=(id,local,r)=>({id,local,remote:r?.record??null,revision:r?.revision??0})
const bookmarkConflict=(id,p,r)=>({id,local:p.present,remote:Boolean(r?.present),revision:r?.revision??0})
export async function reconcileStudy(initial,api,commit){
 let state=initial,rows=studyRows(await api('study')),conflicts=[],errors=[]
 const update=(id,record,revision)=>{const next={records:{...state.records,[id]:record},base:{...state.base,[id]:{record,revision}}};commit(next);state=next}
 for(const id of new Set([...Object.keys(state.records),...Object.keys(rows)])){
  const local=state.records[id],base=state.base[id];let r=rows[id]
  const action=studyDecision(local,base,r)
  if(action==='none')continue
  if(action==='pull'||action==='ack'){if(!local||!base||base.revision!==r.revision||!sameRecord(local,r.record))update(id,r.record,r.revision);continue}
  if(action==='conflict'){conflicts.push(studyConflict(id,local,r));continue}
  try{const d=await api('study','PUT',{wordId:id,record:cleanLocalRecord(local),revision:r?.revision??0});update(id,d.record,d.revision)}
  catch(e){
   if(e?.message==='revision_conflict'){
    r=studyRows(await api('study'))[id]
    if(r&&sameRecord(local,r.record))update(id,r.record,r.revision)
    else conflicts.push(studyConflict(id,local,r))
   }else if(e?.message==='local_cache_changed'||e?.message==='account_changed'||e?.message==='login_required')throw e
   else errors.push({id,code:e?.message||'request_failed',retry:retryable(e)})
  }
 }
 return {state,conflicts,errors}
}
export async function reconcileBookmarks(initial,api,commit){
 let state={...initial,ready:true,rows:bookmarkRows(await api('bookmarks'))},conflicts=[],errors=[]
 commit(state)
 const update=(id,r)=>{const pending={...state.pending};delete pending[id];const next={...state,pending,rows:{...state.rows}};if(r)next.rows[id]=r;else delete next.rows[id];commit(next);state=next}
 for(const [id,p] of Object.entries(state.pending)){
  let r=state.rows[id];const action=bookmarkDecision(p,r)
  if(action==='ack'){update(id,r);continue}
  if(action==='conflict'){conflicts.push(bookmarkConflict(id,p,r));continue}
  try{const d=await api('bookmarks','PUT',{wordId:id,present:p.present,revision:p.revision});update(id,{present:d.bookmark.present,revision:d.bookmark.revision})}
  catch(e){
   if(e?.message==='revision_conflict'){
    r=bookmarkRows(await api('bookmarks'))[id]
    if(p.present===Boolean(r?.present))update(id,r)
    else{const rows={...state.rows};if(r)rows[id]=r;else delete rows[id];const next={...state,rows};commit(next);state=next;conflicts.push(bookmarkConflict(id,p,r))}
   }else if(e?.message==='local_cache_changed'||e?.message==='account_changed'||e?.message==='login_required')throw e
   else errors.push({id,code:e?.message||'request_failed',retry:retryable(e)})
  }
 }
 return {state,conflicts,errors}
}
export async function resolveStudyChoice(state,c,keepLocal,api,commit){
 const r=studyRows(await api('study'))[c.id]
 if((r?.revision??0)!==c.revision||!sameRecord(r?.record,c.remote))throw Error('revision_conflict')
 const d=keepLocal?await api('study','PUT',{wordId:c.id,record:cleanLocalRecord(state.records[c.id]),revision:c.revision}):r
 const next={records:{...state.records},base:{...state.base}}
 if(d){next.records[c.id]=d.record;next.base[c.id]={record:d.record,revision:d.revision}}
 else{delete next.records[c.id];delete next.base[c.id]}
 commit(next);return next
}
export async function resolveBookmarkChoice(state,c,keepLocal,api,commit){
 let r=bookmarkRows(await api('bookmarks'))[c.id]
 if((r?.revision??0)!==c.revision||Boolean(r?.present)!==c.remote)throw Error('revision_conflict')
 if(keepLocal){const d=await api('bookmarks','PUT',{wordId:c.id,present:state.pending[c.id].present,revision:c.revision});r={present:d.bookmark.present,revision:d.bookmark.revision}}
 const next={...state,rows:{...state.rows},pending:{...state.pending}};delete next.pending[c.id]
 if(r)next.rows[c.id]=r;else delete next.rows[c.id]
 commit(next);return next
}
// Browser-only debounce + bounded retry. Scheduling never initiates AI calls.
export function createSyncScheduler(run,{set=setTimeout,clear=clearTimeout,debounce=800,delays=[5000,15000,60000,120000]}={}){
 let timer=null,running=false,requested=false,attempt=0,stopped=false
 function cancel(){if(timer!==null){clear(timer);timer=null}}
 function schedule(ms){cancel();timer=set(()=>{timer=null;void execute()},ms)}
 async function execute(){
  if(stopped)return
  if(running){requested=true;return}
  running=true;let retry=false
  try{retry=await run()===true}catch(e){retry=retryable(e)}finally{running=false;if(!stopped){if(requested){requested=false;attempt=0;schedule(debounce)}else if(retry&&attempt<delays.length)schedule(delays[attempt++]);else if(!retry)attempt=0}}
 }
 return {request(immediate=false){if(stopped)return;attempt=0;if(running){requested=true;return}schedule(immediate?0:debounce)},stop(){stopped=true;requested=false;cancel()}}
}
