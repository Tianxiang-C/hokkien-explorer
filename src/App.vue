<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { words, searchWords, providers, tasks, buildPrompt, dictionaryUrl } from './core.mjs'
import {validateDataset,unifiedSearch,freeStudyPrompt,questionEvidence} from './dictionary.mjs'
import StudyCard from './StudyCard.vue'
import ReferencePanel from './ReferencePanel.vue'
import OfficialDictionaryPanel from './OfficialDictionaryPanel.vue'
import MarkdownAnswer from './MarkdownAnswer.vue'
import TranslationAnswer from './TranslationAnswer.vue'
import {isTranslationTurn,translationPrompt} from './translation.mjs'
import GroundingAnswer from './GroundingAnswer.vue'
import {mergeChatTimeline,sendMode,MAX_WEB_ROUNDS,deepSeekContext} from './chat-timeline.mjs'
import {supportsWebSearch,DEFAULT_SEARCH_PROVIDER,DEFAULT_SEARCH_MODEL,SEARCH_MODELS} from './web-search.mjs'
import {boundedHistory} from './conversation.mjs'
import {MAX_TURNS} from './conversation-store.mjs'
import {makeDraft,storeDraft,removeDraft,loadDrafts,canAppend,uploadDraft} from './chat-sync.mjs'
import {cleanRecord,sameRecord} from './record.mjs'
import {cleanLocalRecord,parseStudyState,parseBookmarkState,writeGuarded,visibleBookmarks,queueBookmark,reconcileStudy,reconcileBookmarks,resolveStudyChoice,resolveBookmarkChoice,createSyncScheduler,retryable} from './study-sync.mjs'
import {parseAIExamples,exampleAlreadySaved,exampleReplyView,formatExampleReply} from './ai-examples.mjs'
import ExampleCards from './ExampleCards.vue'
import {units,unitWords,nextInUnit} from './learning-path.mjs'
import {validStudyId,loadStudy,scheduleReview,dueWords,nextCore} from './study.mjs'
const query=ref(''), category=ref('全部'), onlySaved=ref(false)
const selected=ref(words[0]), provider=ref('deepseek'), task=ref(tasks[0]), question=ref('')
const notice=ref('')
const pages=[{id:'explore',label:'探索',hint:'查词与语境'},{id:'learn',label:'学习',hint:'进度与复习'},{id:'library',label:'我的',hint:'收藏与笔记'},{id:'ai',label:'AI',hint:'对话与解析'}]
const page=ref('explore'), detailSection=ref('examples'), reviewRevealed=ref(false)
async function navigate(id:string,anchor?:string){if(id!=='ai')searchKey.value='';page.value=id;await nextTick();if(anchor)document.getElementById(anchor)?.scrollIntoView({block:'start',behavior:'smooth'})}
function exploreSelected(section='examples'){detailSection.value=section;void navigate('explore','word-detail')}
function openAI(mode=aiMode.value){if(aiBusy.value)return false;if(aiMode.value!==mode){if(!resetConversation())return false;aiMode.value=mode}void navigate('ai','ai-workspace');return true}
function askSearch(){if(aiBusy.value||!openAI('free'))return;freeLookup.value=query.value.trim();question.value='「'+freeLookup.value+'」用台湾闽南语怎么表达？请解释自然用法。'}
function changeMode(mode:string){if(aiBusy.value||aiMode.value===mode||!resetConversation())return;aiMode.value=mode}
function openLibrary(tab='words'){libraryTab.value=tab;void navigate('library','my-learning')}

const account=ref<{id:string,login:string}|null>(null), loginEnabled=ref(false), aiEnabled=ref(false)
const busy=ref(false), cloudReady=ref(false), aiBusy=ref(false), answer=ref(''), aiError=ref(''), apiKey=ref(''), model=ref('deepseek-flash'), settingsOpen=ref(false)
const modelOptions:Record<string,string[]>={deepseek:['deepseek-flash','deepseek-v4-pro','deepseek-chat','deepseek-reasoner'],gemini:['gemini-3.5-flash-lite','gemini-3.8-flash'],'openai-api':['gpt-5-mini','gpt-5','gpt-4.1-mini','gpt-4.1']}
const pastedExamples=ref(''), pastedCandidates=computed(()=>parseAIExamples(pastedExamples.value))
const turns=ref<any[]>([]), vaultEnabled=ref(false), savedProviders=ref<string[]>([])
const replyViews=computed(()=>turns.value.map((turn,i)=>exampleReplyView(turn,turns.value[i-1])))
const providerReady=computed(()=>savedProviders.value.includes(provider.value))
const chatList=ref<any[]>([]), chatDrafts=ref<any[]>([]), chatId=ref(''), chatRevision=ref(0), chatTitle=ref(''), pendingChat=ref<any>(null), pendingDurable=ref(true), chatStatus=ref(''), chatListError=ref(''), historyOpen=ref(true)
const webRounds=ref<any[]>([]), webEnabled=ref(false), searchBusy=ref(false)
const displayTurns=computed(()=>mergeChatTimeline(turns.value,webRounds.value))
const searchProvider=ref(DEFAULT_SEARCH_PROVIDER), searchModel=ref(DEFAULT_SEARCH_MODEL), searchKey=ref('')
const searchProviderReady=computed(()=>savedProviders.value.includes(searchProvider.value))
watch(searchProvider,p=>{searchModel.value=p==='deepseek'?DEFAULT_SEARCH_MODEL:SEARCH_MODELS[0];searchKey.value=''})
const canWebSearch=computed(()=>!!account.value&&aiEnabled.value&&supportsWebSearch(searchProvider.value,searchModel.value)&&!!(searchKey.value||searchProviderReady.value)&&!aiBusy.value&&aiMode.value==='free'&&!!question.value.trim()&&(searchProvider.value==='deepseek'?pendingDurable.value&&!pendingChat.value&&(provider.value!=='deepseek'||turns.value.length<MAX_TURNS):webRounds.value.length<MAX_WEB_ROUNDS))
const normalReady=computed(()=>pendingDurable.value&&!pendingChat.value&&turns.value.length<MAX_TURNS&&!!account.value&&aiEnabled.value&&!!model.value&&(!!apiKey.value||providerReady.value)&&!aiBusy.value&&(aiMode.value==='word'||!!question.value.trim()))
const activeSendMode=computed(()=>sendMode({webEnabled:webEnabled.value,mode:aiMode.value,normalReady:normalReady.value,webReady:canWebSearch.value}))
const canSend=computed(()=>!!activeSendMode.value)
const aiErrorText=computed(()=>({provider_auth_failed:'API Key 无效或无权访问所选模型，请检查服务设置。',provider_rate_limited:'供应商限额已达，请稍后重试。Gemini 联网可能需要已启用计费的 API 项目。',search_requires_supported_model:'联网核查需要支持搜索工具的 DeepSeek Flash 或 Gemini 模型；Gemini 联网暂不携带历史。',invalid_search_option:'联网选项无效。',grounding_response_too_large:'联网返回超过安全显示限制，请缩短问题。',provider_billing_required:'供应商余额或计费状态异常。',provider_request_failed:'供应商拒绝请求，请检查模型可用性。',upstream_unreachable:'无法连接模型服务，请重试。',upstream_timeout:'模型服务响应超时，请稍后重试。',provider_redirect_blocked:'供应商返回了重定向，本站为保护密钥已阻止请求转发。',provider_model_unavailable:'当前模型不存在或此 API 项目无权访问，请选择其他可用模型。',provider_region_unavailable:'供应商不支持当前服务出口地区，请手动切换供应商。',provider_temporarily_unavailable:'模型服务暂时不可用，请稍后重试。',key_decryption_failed:'已存密钥无法解密，请重新配置。',key_not_saved:'请先配置 API Key。',app_rate_limited:'已达到本站每小时 20 次请求上限。',empty_provider_response:'模型没有返回有效文本，请重试。',invalid_key:'API Key 格式不正确。'} as Record<string,string>)[aiError.value]|| (aiError.value?'AI 请求失败（'+aiError.value+'）':''))
function mayLeaveChat(){if(aiBusy.value)return false;if(!pendingDurable.value){notice.value='当前回答尚未保存到本机或云端，请先重试保存或导出。';return false}if(webRounds.value.length&&!window.confirm('Gemini 临时联网问答切换会话后不会保存。确定继续？'))return false;return !question.value.trim()||window.confirm('当前未发送的问题尚未保存，确定切换会话？')}
function clearChat(){webRounds.value=[];webEnabled.value=false;translating.value=false;searchKey.value='';chatId.value='';chatRevision.value=0;chatTitle.value='';pendingChat.value=null;pendingDurable.value=true;chatStatus.value='';turns.value=[];answer.value='';pastedExamples.value='';aiError.value='';question.value='';freeLookup.value=''}
function resetConversation(){if(!mayLeaveChat())return false;clearChat();return true}
function changeProvider(event:Event){const el=event.target as HTMLSelectElement;const p=el.value;if(p===provider.value)return;if(!resetConversation()){el.value=provider.value;return}provider.value=p}
function readChatDrafts(){if(!account.value)return;try{const d=loadDrafts(localStorage,account.value.id);chatDrafts.value=d.drafts;if(d.invalid)chatListError.value='部分本地草稿无法读取，原始记录未删除。'}catch{chatListError.value='无法读取本地草稿。'}}
async function refreshChatList(){if(!account.value)return;chatListError.value='';readChatDrafts();try{const d=await api('conversations');chatList.value=d.conversations}catch{chatListError.value='云端历史暂不可用，已载入记录及本地草稿保留。'}}
async function reloadChatList(){if(aiBusy.value)return;aiBusy.value=true;try{await refreshChatList()}finally{aiBusy.value=false}}
function savePendingLocally(d:any){try{storeDraft(localStorage,account.value!.id,d);pendingDurable.value=true;readChatDrafts()}catch{pendingDurable.value=false;chatStatus.value='本地存储失败；请保持页面打开，重试云端保存或导出。'}}
async function flushPending(){
 const d=pendingChat.value;if(!d||!account.value)return
 if(!pendingDurable.value)savePendingLocally(d)
 try{const row=await uploadDraft(api,d);chatId.value=row.id;chatRevision.value=row.revision;chatTitle.value=row.title;chatList.value=[row,...chatList.value.filter(x=>x.id!==row.id)].sort((a,b)=>b.updatedAt-a.updatedAt);pendingChat.value=null;pendingDurable.value=true;chatStatus.value='已同步云端';try{removeDraft(localStorage,account.value.id,d.draftId);readChatDrafts()}catch{chatListError.value='云端已保存，但本地草稿清理失败，可手动重试或丢弃副本。'}}
 catch(e){const code=e instanceof Error?e.message:'';chatStatus.value=code==='revision_conflict'?'云端版本已变更，本地草稿未覆盖远端；请另存新会话。':code==='conversation_limit'?'云端已达 50 个会话上限，请删除不需要的会话后重试。':'云端保存失败，请重试。';if(!pendingDurable.value)chatStatus.value+=' 本地存储也失败，请勿关闭页面，可先导出。'}
}
async function queueSave(){const id=chatId.value||crypto.randomUUID();const d=makeDraft(id,{title:chatTitle.value,provider:provider.value,mode:aiMode.value,wordId:aiMode.value==='word'?selected.value.id:null,turns:turns.value,revision:chatRevision.value});chatId.value=id;pendingChat.value=d;pendingDurable.value=false;savePendingLocally(d);await flushPending()}
async function retryChat(){if(aiBusy.value||(!pendingChat.value&&pendingDurable.value))return;aiBusy.value=true;try{if(pendingChat.value)await flushPending();else await queueSave()}catch{chatStatus.value='保存失败，请导出当前对话。'}finally{aiBusy.value=false}}
async function forkChat(){if(aiBusy.value||!pendingChat.value||!account.value)return;const old=pendingChat.value;const title=(old.body.title.slice(0,88)+'（本地副本）');const d=makeDraft(crypto.randomUUID(),{...old.body,title,revision:0});try{storeDraft(localStorage,account.value.id,d)}catch{chatStatus.value='无法保存新副本；原草稿保留，请导出或重试。';return}pendingChat.value=d;pendingDurable.value=true;chatId.value=d.id;chatRevision.value=0;chatTitle.value=title;try{removeDraft(localStorage,account.value.id,old.draftId)}catch{}readChatDrafts();await retryChat()}
async function restoreChat(c:any,draft:any=null){
 let w:any=null;if(c.mode==='word'){if(!wordIndex.value.has(c.wordId))await loadDictionary();w=wordIndex.value.get(c.wordId);if(!w){chatStatus.value='关联词条暂未载入，无法安全恢复该会话；请重试词典加载。';return}}
 clearChat();provider.value=c.provider;const last=c.turns.at(-1)?.model;if(modelOptions[c.provider]?.includes(last))model.value=last;if(w)selected.value=w;aiMode.value=c.mode;turns.value=c.turns;chatId.value=c.id;chatRevision.value=c.revision;chatTitle.value=c.title;pendingChat.value=draft;pendingDurable.value=true;chatStatus.value=draft?'本地草稿 · 未同步':'已加载云端历史';void scrollChat()
}
async function openCloudChat(id:string){if(!mayLeaveChat())return;aiBusy.value=true;try{const d=await api('conversations/'+id);await restoreChat(d.conversation)}catch{chatStatus.value='会话加载失败，当前内容保留。'}finally{aiBusy.value=false}}
async function openDraftChat(d:any){if(!mayLeaveChat())return;aiBusy.value=true;try{await restoreChat({...d.body,id:d.id},d)}finally{aiBusy.value=false}}
async function renameChat(){if(aiBusy.value||!chatId.value||pendingChat.value)return;const t=window.prompt('会话名称（最多 100 字）',chatTitle.value)?.trim();if(!t||t===chatTitle.value||t.length>100)return;chatTitle.value=t;aiBusy.value=true;try{await queueSave()}catch{chatStatus.value='会话改名未保存，请重试。'}finally{aiBusy.value=false}}
async function deleteChat(c:any){if(aiBusy.value||!account.value)return;if(pendingChat.value?.id===c.id||chatDrafts.value.some(d=>d.id===c.id)){chatStatus.value='该会话有未同步草稿，请先同步或另存副本。';return}if(chatId.value===c.id&&!mayLeaveChat())return;if(!window.confirm('删除云端会话「'+c.title+'」？此操作不可撤销。'))return;aiBusy.value=true;try{await api('conversations/'+c.id,'DELETE',{revision:c.revision});chatList.value=chatList.value.filter(x=>x.id!==c.id);if(chatId.value===c.id)clearChat()}catch{chatStatus.value='删除失败或云端版本已变化，已刷新列表；请核对后重试。';await refreshChatList()}finally{aiBusy.value=false}}
function discardDraft(d:any){if(aiBusy.value||!account.value||!window.confirm('丢弃这份本地草稿？云端会话不会被删除。'))return;if(pendingChat.value?.draftId===d.draftId&&question.value.trim()&&!window.confirm('当前未发送问题也将清空，确定？'))return;try{removeDraft(localStorage,account.value.id,d.draftId);if(pendingChat.value?.draftId===d.draftId)clearChat();readChatDrafts()}catch{chatStatus.value='本地草稿删除失败。'}}
function exportChat(){const d=pendingChat.value?.body||{title:chatTitle.value,provider:provider.value,mode:aiMode.value,wordId:aiMode.value==='word'?selected.value.id:null,turns:turns.value,revision:chatRevision.value};const url=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='hokkien-conversation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

function saveAIToNote(content:string){if(studySyncBusy.value||studyCacheBlocked.value||aiMode.value!=='word')return;const existing=selectedRecord.value?.note||'';const next=[existing,'【AI 解析 · 待核查】\n'+content].filter(Boolean).join('\n\n');if(next.length>2000){notice.value='笔记超过 2000 字，请先在词条笔记中整理内容。原笔记未修改。';return}saveStudy({note:next})}
const readingExpanded=ref(false)
async function scrollChat(){await nextTick();if(page.value!=='ai')return;const el=document.getElementById('chat-thread');if(!el)return;const replies=el.querySelectorAll('.chat-turn.assistant');const last=replies[replies.length-1];if(!last)return;if(readingExpanded.value){last.scrollIntoView({block:'start',behavior:'smooth'});return}el.scrollTop+=last.getBoundingClientRect().top-el.getBoundingClientRect().top-8}
async function copyReply(text:string){try{await navigator.clipboard.writeText(text);notice.value='已复制 AI 回答。'}catch{notice.value='复制失败，请手动选择回答内容。'}}

async function loadKeys(){const d=await api('keys');vaultEnabled.value=d.enabled;savedProviders.value=d.providers}
async function storeKey(){if(!vaultEnabled.value||!apiKey.value||aiBusy.value)return;aiBusy.value=true;try{await api('keys','PUT',{provider:provider.value,key:apiKey.value});await loadKeys();notice.value='密钥已加密保存。';apiKey.value=''}catch{notice.value='密钥保存失败。'}finally{aiBusy.value=false}}
async function removeKey(){if(aiBusy.value)return;aiBusy.value=true;try{await api('keys','DELETE',{provider:provider.value});await loadKeys();notice.value='已移除云端密钥。'}catch{notice.value='移除失败。'}finally{aiBusy.value=false}}
watch(provider,p=>{model.value=modelOptions[p]?.[0]||'';apiKey.value=''},{flush:'sync'})
async function api(path:string,method='GET',body?:unknown){
 const r=await fetch('/api/'+path,{method,credentials:'same-origin',cache:'no-store',headers:{...(account.value?{'X-Hokkien-Account':account.value.id}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)})
 const data=await r.json();if(!r.ok)throw new Error(data.error||'request_failed');return data
}
onMounted(async()=>{try{const status=await api('status');loginEnabled.value=status.login;aiEnabled.value=status.ai;if(status.login){const me=await api('me');account.value=me.user;if(account.value){await nextTick();syncAll();await Promise.allSettled([loadKeys(),refreshChatList()])}}}catch{notice.value='云端暂不可用；游客记录保留。'}})
async function logout(){if(studySyncBusy.value||busy.value||!mayLeaveChat())return;if((studyPhase.value!=='synced'||bookmarkPhase.value!=='synced')&&!window.confirm('尚可能有待同步的学习记录，已保存在本机账号缓存中。确定退出？'))return;try{await api('logout','POST');location.reload()}catch{notice.value='退出失败，请重试。'}}
async function submitAI(){
 const route=activeSendMode.value;if(!route)return
 if(route==='web'){await submitWebSearch();return}
 const userText=question.value.trim()||(aiMode.value==='word'?task.value:'')
 const request={provider:provider.value,model:model.value,key:apiKey.value,useSavedKey:!apiKey.value,prompt:prompt.value,history:boundedHistory(turns.value)}
 if(!canAppend(turns.value,request.prompt,userText)){chatStatus.value='当前会话容量或问题长度已达限制，请新建会话或缩短问题。';return}
 aiBusy.value=true;answer.value='';aiError.value='';pastedExamples.value=''
 try{const d=await api('ai','POST',request);answer.value=d.text;turns.value=[...turns.value,{role:'user',content:request.prompt,display:userText},{role:'assistant',content:d.text,model:d.model}];if(!chatTitle.value)chatTitle.value=(aiMode.value==='word'?(selected.value.traditional||selected.value.roman)+' · ':'')+userText;chatTitle.value=chatTitle.value.slice(0,100).trim()||'学习对话';question.value='';freeLookup.value='';void scrollChat();try{await queueSave()}catch{chatStatus.value='回答已收到，但保存失败，请导出当前对话；不要直接关闭页面。';pendingDurable.value=false}}
 catch(e){aiError.value=e instanceof Error?e.message:'request_failed'}finally{apiKey.value='';aiBusy.value=false}
}

async function submitWebSearch(){
 if(!canWebSearch.value)return
 const persistent=searchProvider.value==='deepseek',switchProvider=persistent&&provider.value!=='deepseek'
 if(switchProvider&&(turns.value.length||webRounds.value.length||chatId.value)&&!window.confirm('联网将使用 DeepSeek 并新建独立会话。原普通会话保留，Gemini 临时问答不会保存；不会向 DeepSeek 发送其他供应商的历史。继续？'))return
 const q=question.value.trim(),previous=persistent?deepSeekContext(provider.value,turns.value):[]
 const request={provider:searchProvider.value,model:searchModel.value,key:searchKey.value,useSavedKey:!searchKey.value,prompt:freeStudyPrompt(q,questionEvidence(allWords.value,q,freeLookup.value)),history:persistent?boundedHistory(previous):[],webSearch:true}
 if(persistent&&!canAppend(previous,request.prompt,q,{web:true})){chatStatus.value='当前会话容量或问题长度已达限制，请新建会话或缩短问题。';return}
 aiBusy.value=true;searchBusy.value=true;aiError.value=''
 try{
  const d=await api('ai','POST',request);if(!d.grounding)throw Error('invalid_provider_response')
  if(persistent){
   if(switchProvider){clearChat();provider.value='deepseek';model.value=DEFAULT_SEARCH_MODEL;webEnabled.value=true}
   turns.value=[...turns.value,{role:'user',content:request.prompt,display:q},{role:'assistant',content:d.text,model:d.model,grounding:d.grounding}]
   if(!chatTitle.value)chatTitle.value=q.slice(0,100).trim()||'学习对话'
   question.value='';freeLookup.value='';void scrollChat()
   try{await queueSave()}catch{chatStatus.value='联网回答已收到，但保存失败，请重试同步或导出；不要直接关闭页面。';pendingDurable.value=false}
  }else{webRounds.value=[...webRounds.value,{id:crypto.randomUUID(),after:turns.value.length,question:q,reply:d}];question.value='';freeLookup.value='';void scrollChat()}
 }catch(e){aiError.value=e instanceof Error?e.message:'request_failed'}finally{searchKey.value='';searchBusy.value=false;aiBusy.value=false}
}

const extended=ref<any[]>([]), dictionaryState=ref('idle'), aiMode=ref('free'), freeLookup=ref('')
let dictionaryLoad:Promise<void>|null=null
async function loadDictionary(){if(dictionaryState.value==='ready')return;if(dictionaryLoad)return dictionaryLoad;dictionaryState.value='loading';dictionaryLoad=(async()=>{try{const r=await fetch(import.meta.env.BASE_URL+'data/itaigi.json');if(!r.ok)throw Error('unavailable');extended.value=validateDataset(await r.json()).entries;dictionaryState.value='ready'}catch{dictionaryState.value='error'}finally{dictionaryLoad=null}})();return dictionaryLoad}
onMounted(()=>{void loadDictionary()})
const studyScope=computed(()=>account.value?'hokkien-study:v1:'+account.value.id:'hokkien-study:v1:guest')
const study=ref<Record<string,any>>({})
watch(studyScope,key=>{try{const p=localStorage.getItem(key+':provider');provider.value=p&&modelOptions[p] ? p : 'deepseek';const m=localStorage.getItem(key+':model');model.value=m&&modelOptions[provider.value]?.includes(m)?m:modelOptions[provider.value][0]}catch{provider.value='deepseek';model.value='deepseek-flash'}},{immediate:true})
function rememberProvider(){try{localStorage.setItem(studyScope.value+':provider',provider.value);localStorage.setItem(studyScope.value+':model',model.value);notice.value='已记住当前设备的默认 AI 服务和模型。'}catch{notice.value='保存默认服务失败。'}}
const studyBase=ref<Record<string,any>>({}), bookmarkState=ref<any>({ready:false,rows:{},pending:{}})
const studySyncBusy=ref(false),syncConflicts=ref<any[]>([]),bookmarkConflicts=ref<any[]>([])
const studyCacheBlocked=ref(false),bookmarkCacheBlocked=ref(false)
const studyPhase=ref('idle'),bookmarkPhase=ref('idle'),studyError=ref(''),bookmarkError=ref('')
const studyCacheKey=computed(()=>studyScope.value+':sync-v2'),bookmarkCacheKey=computed(()=>studyScope.value+':bookmarks-v2')
let studyRaw:string|null=null,bookmarkRaw:string|null=null
const stateStudy=()=>({records:study.value,base:studyBase.value})
function cacheFailure(kind:string,e:any){
 const msg=e?.message==='local_cache_changed'?'另一标签页修改了本地缓存，请刷新页面后继续。':e?.message==='account_changed'||e?.message==='login_required'?'登录状态已变化，请刷新并重新登录。':'本地缓存无法读取或写入，原记录保留；请导出或检查浏览器存储后刷新。'
 if(kind==='study'){studyCacheBlocked.value=true;studyPhase.value='error';studyError.value=msg}
 else{bookmarkCacheBlocked.value=true;bookmarkPhase.value='error';bookmarkError.value=msg}
}
function assertCurrent(kind:string){
 const key=kind==='study'?studyCacheKey.value:bookmarkCacheKey.value,raw=kind==='study'?studyRaw:bookmarkRaw
 if(localStorage.getItem(key)!==raw){cacheFailure(kind,Error('local_cache_changed'));throw Error('local_cache_changed')}
}
function persistStudy(next:any){try{studyRaw=writeGuarded(localStorage,studyCacheKey.value,studyRaw,next);study.value=next.records;studyBase.value=next.base}catch(e){cacheFailure('study',e);throw e}}
function persistBookmarks(next:any){try{bookmarkRaw=writeGuarded(localStorage,bookmarkCacheKey.value,bookmarkRaw,next);bookmarkState.value=next;cloudReady.value=next.ready}catch(e){cacheFailure('bookmark',e);throw e}}
const syncAPI=(kind:string)=>async(path:string,method='GET',body?:unknown)=>{assertCurrent(kind);return api(path,method,body)}
watch(studyScope,key=>{
 study.value=loadStudy(localStorage,key);studyBase.value={};bookmarkState.value={ready:false,rows:{},pending:{}};cloudReady.value=false
 studyCacheBlocked.value=false;bookmarkCacheBlocked.value=false;syncConflicts.value=[];bookmarkConflicts.value=[];studyPhase.value='idle';bookmarkPhase.value='idle';studyError.value='';bookmarkError.value=''
 if(!account.value)return
 try{
  studyRaw=localStorage.getItem(key+':sync-v2')
  const legacy=studyRaw===null?JSON.parse(localStorage.getItem(key)||'{}'):{}
  const base=studyRaw===null?JSON.parse(localStorage.getItem(key+':sync-base')||'{}'):{}
  const s=parseStudyState(studyRaw,legacy,base);study.value=s.records;studyBase.value=s.base
 }catch(e){cacheFailure('study',e)}
 try{bookmarkRaw=localStorage.getItem(key+':bookmarks-v2');bookmarkState.value=parseBookmarkState(bookmarkRaw);cloudReady.value=bookmarkState.value.ready}catch(e){cacheFailure('bookmark',e)}
},{immediate:true,flush:'sync'})
const phaseLabel:Record<string,string>={idle:'待同步',pending:'等待同步',syncing:'同步中…',synced:'已同步',conflict:'有冲突',error:'同步未完成'}
const syncSummary=computed(()=>!account.value?'游客 · 本机保存':studyCacheBlocked.value||bookmarkCacheBlocked.value?'本地缓存需处理':syncConflicts.value.length||bookmarkConflicts.value.length?'存在同步冲突':studyPhase.value==='syncing'||bookmarkPhase.value==='syncing'?'学习资料同步中…':studyPhase.value==='error'||bookmarkPhase.value==='error'?'同步未完成 · 本机记录保留':studyPhase.value==='synced'&&bookmarkPhase.value==='synced'?'学习资料已同步':'学习资料待同步')
const studyScheduler=createSyncScheduler(()=>syncStudy()),bookmarkScheduler=createSyncScheduler(()=>refreshCloud())
function syncAll(){if(!account.value)return;if(!studyCacheBlocked.value)studyScheduler.request(true);if(!bookmarkCacheBlocked.value)bookmarkScheduler.request(true)}
async function syncStudy(){
 if(!account.value||studySyncBusy.value||studyCacheBlocked.value)return false
 studySyncBusy.value=true;studyPhase.value='syncing';studyError.value=''
 try{
  // Migrate atomically; the legacy keys are kept intact for recovery.
  if(studyRaw===null)persistStudy(stateStudy());else assertCurrent('study')
  const r=await reconcileStudy(stateStudy(),syncAPI('study'),persistStudy)
  assertCurrent('study');syncConflicts.value=r.conflicts;studyPhase.value=r.errors.length?'error':r.conflicts.length?'conflict':'synced'
  if(r.errors.length)studyError.value=r.errors.length+' 条学习记录未上传；原记录保留。可手动重试。'
  return r.errors.some((x:any)=>x.retry)
 }catch(e:any){if(e?.message==='login_required'||e?.message==='account_changed')cacheFailure('study',e);else if(!studyCacheBlocked.value){studyPhase.value='error';studyError.value='学习记录同步未完成，本地记录保留。'}return !studyCacheBlocked.value&&retryable(e)}finally{studySyncBusy.value=false}
}
async function refreshCloud(){
 if(!account.value||busy.value||bookmarkCacheBlocked.value)return false
 busy.value=true;bookmarkPhase.value='syncing';bookmarkError.value=''
 try{
  assertCurrent('bookmark')
  const r=await reconcileBookmarks(bookmarkState.value,syncAPI('bookmark'),persistBookmarks)
  assertCurrent('bookmark');bookmarkConflicts.value=r.conflicts;bookmarkPhase.value=r.errors.length?'error':r.conflicts.length?'conflict':'synced'
  if(r.errors.length)bookmarkError.value=r.errors.length+' 条收藏未上传，待同步操作保留。'
  return r.errors.some((x:any)=>x.retry)
 }catch(e:any){if(e?.message==='login_required'||e?.message==='account_changed')cacheFailure('bookmark',e);else if(!bookmarkCacheBlocked.value){bookmarkPhase.value='error';bookmarkError.value='收藏同步未完成，本机缓存及待同步操作保留。'}return !bookmarkCacheBlocked.value&&retryable(e)}finally{busy.value=false}
}
async function resolveStudy(c:any,keepLocal:boolean){
 if(studySyncBusy.value||!account.value||studyCacheBlocked.value)return
 if(!window.confirm(keepLocal?'使用当前本地记录覆盖所显示的云端版本？':'采用云端版本并放弃此词条的本地修改？'))return
 studySyncBusy.value=true
 try{await resolveStudyChoice(stateStudy(),c,keepLocal,syncAPI('study'),persistStudy);syncConflicts.value=syncConflicts.value.filter(x=>x.id!==c.id);studyPhase.value='pending'}
 catch(e:any){studyError.value=e?.message==='revision_conflict'?'云端版本再次变化，重新同步后请核对。':'冲突处理未完成，本地记录保留。'}
 finally{studySyncBusy.value=false;studyScheduler.request(true)}
}
async function resolveBookmark(c:any,keepLocal:boolean){
 if(busy.value||!account.value||bookmarkCacheBlocked.value)return
 if(!window.confirm(keepLocal?'将本地收藏状态应用到所显示的云端版本？':'放弃本地操作，使用云端收藏状态？'))return
 busy.value=true
 try{await resolveBookmarkChoice(bookmarkState.value,c,keepLocal,syncAPI('bookmark'),persistBookmarks);bookmarkConflicts.value=bookmarkConflicts.value.filter(x=>x.id!==c.id);bookmarkPhase.value='pending'}
 catch(e:any){bookmarkError.value=e?.message==='revision_conflict'?'云端版本再次变化，重新同步后请核对。':'收藏冲突处理未完成。'}
 finally{busy.value=false;bookmarkScheduler.request(true)}
}
function mergeGuest(){
 if(!account.value||!cloudReady.value||busy.value||bookmarkCacheBlocked.value)return
 if(!window.confirm('将本机游客收藏合并到当前账号？不会自动合并游客笔记。'))return
 try{let next=bookmarkState.value;const existing=new Set(visibleBookmarks(next.rows,next.pending));for(const id of saved.value)if(!existing.has(id))next=queueBookmark(next,id,true);persistBookmarks(next);bookmarkPhase.value='pending';bookmarkScheduler.request();notice.value='游客收藏已加入本机账号缓存，将自动同步。'}catch{notice.value='合并未完成，游客收藏保留。'}
}
function reloadPage(){window.location.reload()}
let lastRefresh=0
const onSyncOnline=()=>{lastRefresh=Date.now();syncAll()}
const onSyncFocus=()=>{if(document.visibilityState==='visible'&&Date.now()-lastRefresh>30000){lastRefresh=Date.now();syncAll()}}
const onSyncStorage=(e:StorageEvent)=>{if(!account.value||e.storageArea!==localStorage)return;if((e.key===studyCacheKey.value||e.key===null)&&localStorage.getItem(studyCacheKey.value)!==studyRaw)cacheFailure('study',Error('local_cache_changed'));if((e.key===bookmarkCacheKey.value||e.key===null)&&localStorage.getItem(bookmarkCacheKey.value)!==bookmarkRaw)cacheFailure('bookmark',Error('local_cache_changed'))}
onMounted(()=>{window.addEventListener('online',onSyncOnline);window.addEventListener('focus',onSyncFocus);document.addEventListener('visibilitychange',onSyncFocus);window.addEventListener('storage',onSyncStorage)})
onUnmounted(()=>{studyScheduler.stop();bookmarkScheduler.stop();window.removeEventListener('online',onSyncOnline);window.removeEventListener('focus',onSyncFocus);document.removeEventListener('visibilitychange',onSyncFocus);window.removeEventListener('storage',onSyncStorage)})

const allWords=computed(()=>[...words,...extended.value])
const selectedRecord=computed(()=>study.value[selected.value.id])
const reviewTime=ref(Date.now())
const due=computed(()=>dueWords(allWords.value,study.value,reviewTime.value))
const unit=ref('all')
const next=computed(()=>unit.value==='all'?nextCore(study.value):nextInUnit(unit.value,study.value))
const pathWords=computed(()=>unit.value==='all'?words:unitWords(unit.value))
const wordIndex=computed(()=>new Map(allWords.value.map(w=>[w.id,w])))
const libraryTab=ref('words'), librarySearch=ref('')
const libraryWords=computed(()=>activeSaved.value.map(id=>({id,word:wordIndex.value.get(id)})))
const libraryRecords=computed(()=>Object.entries(study.value).map(([id,record])=>({id,word:wordIndex.value.get(id),record})))
const libraryExamples=computed(()=>libraryRecords.value.flatMap(r=>(r.record.savedExamples||[]).map((example:any)=>({...r,example}))))
const libraryNotes=computed(()=>libraryRecords.value.filter(r=>r.record.note?.trim()||r.record.personalExample?.trim()))
function libraryMatch(row:any){const q=librarySearch.value.trim().toLowerCase();return !q||[row.id,row.word?.traditional,row.word?.roman,row.word?.meaning,row.example?.han,row.example?.roman,row.example?.meaning,row.record?.note,row.record?.personalExample].some(x=>typeof x==='string'&&x.toLowerCase().includes(q))}
async function openLibraryWord(id:string,section='examples'){if(aiBusy.value)return;if(!wordIndex.value.has(id))await loadDictionary();const word=wordIndex.value.get(id);if(word){choose(word);exploreSelected(section)}else{await navigate('explore');notice.value='暂未找到该词条；请重试载入完整词典。'}}
function deleteLibraryExample(id:string,exampleId:string){if(studySyncBusy.value||!study.value[id])return;saveRecord(id,{savedExamples:(study.value[id].savedExamples||[]).filter((e:any)=>e.id!==exampleId)})}

const reviewedCount=computed(()=>Object.values(study.value).filter(r=>r.reviews>0).length)
function choose(w:any){if(aiBusy.value)return;if(aiMode.value==='word'&&selected.value.id!==w.id&&!resetConversation())return;selected.value=w;reviewRevealed.value=false;notice.value=''}
function saveStudy(patch:any){saveRecord(selected.value.id,patch)}
function saveRecord(id:string,patch:any){
 if(studySyncBusy.value||studyCacheBlocked.value||!validStudyId(id))return
 try{
  const changed={...study.value,[id]:cleanLocalRecord({...study.value[id],...patch})}
  if(account.value){persistStudy({records:changed,base:studyBase.value});syncConflicts.value=syncConflicts.value.map(c=>c.id===id?{...c,local:changed[id]}:c);studyPhase.value='pending';studyScheduler.request();notice.value='学习记录已保存在本机，将自动同步。'}
  else{localStorage.setItem(studyScope.value,JSON.stringify(changed));study.value=changed;notice.value='已保存在当前浏览器。'}
 }catch(e:any){notice.value=e?.message==='record_too_large'?'该词条记录超出云端容量，请减少例句或笔记；本次修改未保存。':'学习记录保存失败，本次修改未保存。'}
}
function collectGenerated(e:any){
 const list=selectedRecord.value?.savedExamples||[]
 if(list.length>=30||exampleAlreadySaved(list,e)||studySyncBusy.value||studyCacheBlocked.value)return
 saveStudy({savedExamples:[...list,{id:'ai:'+crypto.randomUUID(),...e}]})
}
function rate(r:string){saveStudy(scheduleReview(selectedRecord.value,r));reviewTime.value=Date.now()}
function selectDue(){reviewTime.value=Date.now();if(due.value.length){choose(due.value[0]);void navigate('learn','review-card')}else notice.value='当前已载入词汇没有到期复习。'}
function selectNext(){if(next.value){choose(next.value);void navigate('learn','review-card')}}
function exampleTask(){if(openAI('word'))task.value='生成例句与逐句解析'}
function exportStudy(){const blob=new Blob([JSON.stringify({version:1,study:study.value},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='hokkien-study.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const storageKey='hokkien-explorer:bookmarks:v1'
function readSaved():string[]{try {const v=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(v)?v.filter(x=>validStudyId(x)):[]}catch{return []}}
const saved=ref<string[]>(readSaved())
watch(saved,v=>{try{localStorage.setItem(storageKey,JSON.stringify(v))}catch{notice.value='本地存储不可用，请导出收藏。'}},{deep:true})
const categories=['全部','基础词汇','未分级',...new Set(words.map(w=>w.category))]
const activeSaved=computed(()=>account.value?visibleBookmarks(bookmarkState.value.rows,bookmarkState.value.pending):saved.value)
const results=computed(()=>unifiedSearch(allWords.value,query.value,{category:category.value,savedIds:onlySaved.value?activeSaved.value:null}))
const translating=ref(false)
const localEvidence=computed(()=>aiMode.value==='free'?questionEvidence(allWords.value,question.value,freeLookup.value):[])
const prompt=computed(()=>aiMode.value==='free'?(translating.value?translationPrompt(question.value):freeStudyPrompt(question.value,localEvidence.value)):buildPrompt(selected.value,task.value,question.value))
const currentProvider=computed(()=>providers.find(p=>p.id===provider.value))
function toggle(){
 const id=selected.value.id
 if(!account.value){saved.value=saved.value.includes(id)?saved.value.filter(x=>x!==id):[...saved.value,id];return}
 if(busy.value||!cloudReady.value||bookmarkCacheBlocked.value)return
 try{const next=queueBookmark(bookmarkState.value,id,!activeSaved.value.includes(id));persistBookmarks(next);bookmarkConflicts.value=bookmarkConflicts.value.filter(c=>c.id!==id);bookmarkPhase.value='pending';bookmarkScheduler.request();notice.value='收藏已保存在本机，将自动同步。'}catch{notice.value='收藏修改未保存，请检查本机存储。'}
}
function random(){const pool=results.value.filter(w=>w.id!==selected.value.id);if(pool.length)choose(pool[Math.floor(Math.random()*pool.length)])}
async function copy(){try{await navigator.clipboard.writeText(prompt.value);notice.value='已复制学习提示。'}catch{notice.value='复制失败，请手动选择下方提示。'}}
function exportSaved(){const blob=new Blob([JSON.stringify({version:1,bookmarks:activeSaved.value},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='hokkien-bookmarks.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
onMounted(()=>{window.addEventListener('beforeunload',e=>{if(aiBusy.value||!pendingDurable.value||question.value.trim()||webRounds.value.length){e.preventDefault();e.returnValue=''}})})
</script>
<template>
<header><div><small>HOKKIEN EXPLORER · v0.9.2 开发预览</small><h1>闽南语探索</h1><p>从一个词开始，理解一种语言。</p></div><div class="account"><template v-if="account"><strong>{{account.login}}</strong><br><small>{{syncSummary}}</small><br><button @click="logout" :disabled="aiBusy||busy||studySyncBusy">退出</button></template><template v-else>游客模式<br><a v-if="loginEnabled" href="/api/auth/start">GitHub 登录</a><small v-else>云端登录未配置</small></template></div></header>
<main>
<nav class="workspace-nav" aria-label="学习工作台"><button v-for="p in pages" :key="p.id" :class="{active:page===p.id}" :aria-current="page===p.id?'page':undefined" @click="navigate(p.id)"><strong>{{p.label}}</strong><small>{{p.hint}}</small></button></nav>
<div class="workspace-intro"><p>台湾闽南语 · 词典与学习工作台</p><div class="quick-actions"><button @click="selectNext" :disabled="!next||aiBusy">继续学习</button><button @click="navigate('explore');random()" :disabled="aiBusy||results.length<2">随机探索</button><button @click="openLibrary()">我的收藏</button><button @click="openAI()">AI 帮我学</button></div></div>
<div v-if="account" class="learning-sync-bar" role="status"><div><strong>{{syncSummary}}</strong><small>词汇收藏：{{phaseLabel[bookmarkPhase]}}<template v-if="Object.keys(bookmarkState.pending).length">（{{Object.keys(bookmarkState.pending).length}} 项待处理）</template> · 学习记录：{{phaseLabel[studyPhase]}}</small><small v-if="bookmarkError||studyError" class="ai-error">{{[bookmarkError,studyError].filter(Boolean).join('；')}}</small></div><button class="text-button" @click="syncAll" :disabled="busy||studySyncBusy||(studyCacheBlocked&&bookmarkCacheBlocked)">立即同步</button><button v-if="studyCacheBlocked||bookmarkCacheBlocked" class="text-button" @click="reloadPage">刷新页面</button></div>
<p v-if="notice" class="workspace-notice" role="status">{{notice}}</p>
<section v-if="bookmarkConflicts.length" class="panel conflict-panel"><h2>收藏同步冲突（{{bookmarkConflicts.length}}）</h2><article v-for="c in bookmarkConflicts" :key="c.id" class="example"><strong>{{wordIndex.get(c.id)?.traditional||c.id}}</strong><p>本机：{{c.local?'已收藏':'未收藏'}} · 云端：{{c.remote?'已收藏':'未收藏'}}</p><div class="controls"><button @click="resolveBookmark(c,true)" :disabled="busy||bookmarkCacheBlocked">保留本地</button><button @click="resolveBookmark(c,false)" :disabled="busy||bookmarkCacheBlocked">保留云端</button></div></article></section>
<section v-if="syncConflicts.length" class="panel conflict-panel"><h2>学习记录同步冲突（{{syncConflicts.length}}）</h2><article v-for="c in syncConflicts" :key="c.id" class="example"><strong>同步冲突：{{c.id}}</strong><details><summary>查看本地与云端内容</summary><pre class="preserve">{{JSON.stringify(c.local,null,2)}}\n云端：{{JSON.stringify(c.remote,null,2)}}</pre></details><div class="controls"><button @click="resolveStudy(c,true)" :disabled="studySyncBusy||studyCacheBlocked">保留本地</button><button @click="resolveStudy(c,false)" :disabled="studySyncBusy||studyCacheBlocked">保留云端</button></div></article></section>
<div v-show="page==='learn'" class="workspace learning-workspace">
<section class="panel"><div class="eyebrow">DAILY STUDY</div><h2>今日学习</h2><div class="study-metrics"><div><strong>{{reviewedCount}}</strong><small>已复习词汇</small></div><div><strong>{{due.length}}</strong><small>已载入到期词汇</small></div><div><strong>{{pathWords.filter(w=>study[w.id]?.reviews).length}} / {{pathWords.length}}</strong><small>基础学习进度</small></div></div><label for="unit">基础主题（教学顺序，非词频或正式等级）</label><select id="unit" v-model="unit"><option value="all">全部基础词</option><option v-for="u in units" :key="u.id" :value="u.id">{{u.title}}（{{u.ids.length}}）</option></select><div class="controls actions"><button class="primary" @click="selectNext" :disabled="!next||aiBusy">下一个基础词</button><button @click="selectDue" :disabled="aiBusy">开始到期复习</button></div><details class="disclosure"><summary>学习记录管理</summary><div class="controls actions"><button v-if="account" @click="syncAll" :disabled="studySyncBusy||studyCacheBlocked">同步学习记录</button><button @click="exportStudy">导出学习记录</button></div><small>登录后及保存修改后自动同步；网络恢复时补传。扩展词条需先载入词典才会进入复习队列。</small></details></section>
<section class="panel review-card" id="review-card"><div class="eyebrow">ACTIVE RECALL</div><h2>主动回忆</h2><small>先回忆释义及发音，再查看答案。</small><h3 class="headword">{{selected.traditional||selected.roman}}</h3><button @click="reviewRevealed=!reviewRevealed">{{reviewRevealed?'隐藏答案':'查看答案'}}</button><div v-if="reviewRevealed" class="review-answer"><p class="roman">{{selected.roman}}</p><p>{{selected.meaning}}</p></div><p class="muted">{{selectedRecord?.status||'未学习'}} · 已复习 {{selectedRecord?.reviews||0}} 次</p><p v-if="selectedRecord?.dueAt">下次复习：{{new Date(selectedRecord.dueAt).toLocaleString()}}</p><div class="controls actions"><button v-for="r in [{id:'again',label:'忘记'},{id:'hard',label:'困难'},{id:'good',label:'认识'},{id:'easy',label:'轻松'}]" :key="r.id" @click="rate(r.id);reviewRevealed=true" :disabled="studySyncBusy||studyCacheBlocked">{{r.label}}</button></div><button class="text-button" @click="exploreSelected()">查看词条与例句 →</button></section></div>
<section v-show="page==='library'" class="panel library workspace" id="my-learning"><div class="controls"><h2>我的学习</h2><button v-if="account" @click="syncAll" :disabled="studySyncBusy||studyCacheBlocked">{{studySyncBusy?'同步中…':'同步学习记录'}}</button></div>
<div class="library-tabs" role="group" aria-label="个人学习资料"><button v-for="tab in [{id:'words',label:'收藏词汇',count:libraryWords.length},{id:'examples',label:'收藏例句',count:libraryExamples.length},{id:'notes',label:'个人笔记',count:libraryNotes.length}]" :key="tab.id" :aria-pressed="libraryTab===tab.id" :class="{active:libraryTab===tab.id}" @click="libraryTab=tab.id">{{tab.label}}（{{tab.count}}）</button></div>
<label for="library-search">搜索当前收藏或笔记</label><input id="library-search" v-model="librarySearch" placeholder="汉字、台罗、释义或笔记">
<p class="muted">{{account?'云端资料 · 本地修改自动同步。':'游客资料保存在当前浏览器。'}}</p><details class="disclosure"><summary>收藏与数据管理</summary><div class="controls actions"><button @click="exportSaved" :disabled="!!account&&!cloudReady">导出收藏 JSON</button><button @click="exportStudy">导出学习记录</button><template v-if="account"><button @click="syncAll" :disabled="busy">刷新云端收藏</button><button @click="mergeGuest" :disabled="busy||bookmarkCacheBlocked||!cloudReady||!saved.length">合并游客收藏</button></template></div><small>扩展词条未载入时仍保留记录。</small></details>
<template v-if="libraryTab==='words'"><p v-if="!libraryWords.filter(libraryMatch).length">暂无匹配的收藏词汇。</p><article v-for="r in libraryWords.filter(libraryMatch)" :key="r.id" class="example"><strong>{{r.word?.traditional||r.word?.roman||r.id}}</strong> <span class="roman">{{r.word?.roman}}</span><p>{{r.word?.meaning||'扩展词条尚未载入'}}</p><button @click="openLibraryWord(r.id)">查看词条</button></article></template>
<template v-else-if="libraryTab==='examples'"><p v-if="!libraryExamples.filter(libraryMatch).length">暂无匹配的收藏例句。</p><article v-for="r in libraryExamples.filter(libraryMatch)" :key="r.id+':'+r.example.id" class="example"><small>关联词汇：{{r.word?.traditional||r.word?.roman||r.id}} · {{r.example.source==='ai-generated'?'AI 生成 · 待核查':r.example.source==='personal'?'个人记录 · 待核查':'自编练习 · 待审校'}}</small><p><strong>{{r.example.han}}</strong></p><p class="roman">{{r.example.roman}}</p><p>{{r.example.meaning}}</p><p v-if="r.example.topic">场景：{{r.example.topic}}</p><p v-if="r.example.grammar">语法：{{r.example.grammar}}</p><div class="controls"><button @click="openLibraryWord(r.id)">查看关联词条</button><button @click="deleteLibraryExample(r.id,r.example.id)" :disabled="studySyncBusy||studyCacheBlocked">移除收藏</button></div></article></template>
<template v-else><p v-if="!libraryNotes.filter(libraryMatch).length">暂无匹配的笔记。</p><article v-for="r in libraryNotes.filter(libraryMatch)" :key="r.id" class="example"><strong>{{r.word?.traditional||r.word?.roman||r.id}}</strong><p v-if="r.record.note" class="preserve">{{r.record.note}}</p><template v-if="r.record.personalExample"><small>自己的例句 / 资料记录</small><p class="preserve">{{r.record.personalExample}}</p></template><button @click="openLibraryWord(r.id,'notes')">查看词条及编辑笔记</button></article></template></section><div v-show="page==='explore'" class="layout workspace">
<section class="panel search-panel"><div class="eyebrow">DICTIONARY</div><h2>词汇探索</h2><label for="q">搜索词语、短语、台罗或普通话释义</label><input id="q" v-model="query" maxlength="150" placeholder="例如：你好 / 知影 / tsai-iann" @input="category='全部'" /><small v-if="dictionaryState==='ready'">完整词典 {{extended.length.toLocaleString()}} 条 + 基础示例 {{words.length}} 条 · 默认展示基础词，输入后搜索全部 · 支持简繁匹配，保留原字形</small><small v-else-if="dictionaryState==='loading'">正在载入完整词典…</small><div v-else-if="dictionaryState==='error'"><small>完整词典暂未载入，目前仅查基础词。</small><button @click="loadDictionary">重试</button></div>
<div class="controls"><select v-model="category" aria-label="词汇类别"><option v-for="c in categories" :key="c">{{c}}</option></select><button @click="random" :disabled="results.length<2">随机探索</button></div>
<label class="inline"><input type="checkbox" v-model="onlySaved"> 只看收藏（{{activeSaved.length}}）</label>
<p v-if="!results.length">{{dictionaryState==='loading'?'正在搜索完整词典…':'没有匹配的词典词条。'}}</p><small v-if="query.trim()&&results.length">显示最多 100 条匹配结果，精确匹配优先。</small>
<div class="words"><button v-for="w in results" :key="w.id" class="word" :class="{active:selected.id===w.id}" :aria-pressed="selected.id===w.id" @click="choose(w)"><strong>{{w.traditional||w.roman}}</strong><span>{{w.roman}}</span><small>{{w.meaning}} · {{w.source==='itaigi-cc0'?'iTaigi 词典':'基础示例'}}</small></button></div>
<div v-if="query.trim()" class="search-ai"><small>没有找到想要的表达？可直接查询整句话。</small><button @click="askSearch" :disabled="aiBusy">用 AI 解释「{{query.trim()}}」 →</button></div><details class="disclosure"><summary>词典数据来源</summary><p class="muted">iTaigi 华台辞典（CC0）是普通话对照词数据，并非权威完整释义或词频表。</p><a href="https://github.com/ChhoeTaigi/ChhoeTaigiDatabase" target="_blank" rel="noopener noreferrer">数据来源与授权 ↗</a></details><details class="disclosure"><summary>更多操作</summary><div class="controls actions"><button @click="openLibrary()">查看收藏</button><button @click="exportSaved" :disabled="!!account&&!cloudReady">导出收藏 JSON</button><template v-if="account"><button @click="syncAll" :disabled="busy">刷新云端收藏</button><button @click="mergeGuest" :disabled="busy||bookmarkCacheBlocked||!cloudReady||!saved.length">合并游客收藏</button></template></div></details></section>
<div class="right"><section class="panel word-hero" id="word-detail"><div class="controls"><small>{{selected.category}} · 台湾闽南语</small><button @click="toggle" :disabled="busy||bookmarkCacheBlocked|| (!!account&&!cloudReady)">{{activeSaved.includes(selected.id)?'取消收藏':'收藏词汇'}}</button></div><h2 class="headword">{{selected.traditional}}</h2><p class="roman">{{selected.roman}}</p><p>{{selected.meaning}}</p><p v-if="selected.source==='itaigi-cc0'" class="muted">来源：iTaigi 华台辞典 · CC0 · {{selected.id}}</p><a :href="dictionaryUrl(selected)" target="_blank" rel="noopener noreferrer">官方有声词典 ↗</a><div class="controls actions"><button class="primary" @click="openAI('word')">用 AI 深入学习</button><button @click="navigate('learn','review-card')">复习此词</button></div></section>
<OfficialDictionaryPanel :word="selected" :query="query" />
<ReferencePanel :word="selected" :query="query" />
<StudyCard :notice="notice" v-model:section="detailSection" :word="selected" :record="selectedRecord" :local-scope="studyScope" :disabled="studySyncBusy||studyCacheBlocked" @rate="rate" @note="saveStudy" @example-task="exampleTask" /></div></div>
<section v-show="page==='ai'" class="panel workspace ai-workspace" id="ai-workspace">
<div class="ai-header"><div><div class="eyebrow">AI LEARNING</div><h2>AI 学习助手</h2><small>{{currentProvider?.label}} · {{model||'请选择模型'}} · {{providerReady?'已保存密钥':apiKey?'本次使用临时密钥':'未配置密钥'}}</small></div><button @click="settingsOpen=!settingsOpen" :aria-expanded="settingsOpen" aria-controls="ai-settings" :disabled="aiBusy">模型设置 {{settingsOpen?'−':'+'}}</button></div>
<div v-if="account" class="conversation-history">
 <div class="controls"><strong>历史会话</strong><div class="chat-actions"><button @click="resetConversation" :disabled="aiBusy">＋ 新对话</button><button @click="historyOpen=!historyOpen" :aria-expanded="historyOpen">{{historyOpen?'收起':'展开'}}</button><button @click="reloadChatList" :disabled="aiBusy">刷新</button></div></div>
 <div v-show="historyOpen" class="history-items">
  <p v-if="chatListError" class="ai-error" role="status">{{chatListError}}</p>
  <p v-if="!chatList.length&&!chatDrafts.length" class="muted">暂无历史会话。</p>
  <article v-for="d in chatDrafts" :key="d.draftId" class="history-row"><button class="history-title" @click="openDraftChat(d)" :disabled="aiBusy" :aria-pressed="pendingChat?.draftId===d.draftId"><strong>{{d.body.title}}</strong><small>本地草稿 · {{d.body.provider}}</small></button><button class="text-button" @click="discardDraft(d)" :disabled="aiBusy">丢弃草稿</button></article>
  <article v-for="c in chatList" :key="c.id" class="history-row"><button class="history-title" @click="openCloudChat(c.id)" :disabled="aiBusy" :aria-pressed="chatId===c.id&&!pendingChat"><strong>{{c.title}}</strong><small>{{c.provider}} · {{c.mode==='word'?'词条学习':'自由提问'}} · {{new Date(c.updatedAt).toLocaleString()}}</small></button><button class="text-button" @click="deleteChat(c)" :disabled="aiBusy">删除</button></article>
 </div>
 <small>登录后历史保存在云端；同步失败的已完成问答暂存当前浏览器（按账号区分）。不要在对话中输入密钥或敏感个人信息。共享设备请清理本站数据。未发送问题不保存。</small>
</div>
<div v-show="settingsOpen" id="ai-settings" class="ai-settings"><label for="provider">AI 服务</label><select id="provider" :value="provider" @change="changeProvider" :disabled="aiBusy"><option v-for="p in providers.filter(p=>p.id!=='chatgpt-plan')" :key="p.id" :value="p.id">{{p.label}} · {{p.billing}}</option></select><label for="model">模型</label><select id="model" v-model="model" :disabled="aiBusy"><option v-for="m in modelOptions[provider]" :key="m">{{m}}</option></select><button @click="rememberProvider" :disabled="aiBusy">记住当前设备的默认模型</button>
<template v-if="account&&aiEnabled"><label for="key">API Key</label><input id="key" type="password" v-model="apiKey" autocomplete="off" spellcheck="false" :disabled="aiBusy" placeholder="输入供应商 API Key"><small v-if="providerReady">已加密保存；不填写也可发送。</small><small v-else>未保存密钥。可临时使用一次，或启用加密保存。</small><div class="controls actions" v-if="vaultEnabled"><button @click="storeKey" :disabled="aiBusy||!apiKey">加密保存密钥</button><button v-if="providerReady" @click="removeKey" :disabled="aiBusy">移除密钥</button></div><p class="muted" v-else>云端密钥保险库尚未启用；本次密钥仅保留在页面内，发送结束后清空。</p></template><p v-else class="muted">登录且 AI 服务启用后可使用 API Key。</p><small>实际模型和额度以供应商为准，不会自动切换或调用模型。</small>
<details class="disclosure search-settings" :open="webEnabled&&!searchProviderReady"><summary>联网设置</summary><label for="search-provider">联网服务</label><select id="search-provider" v-model="searchProvider" :disabled="aiBusy"><option value="deepseek">DeepSeek Flash（默认）</option><option value="gemini">Gemini · Google Search</option></select><label v-if="searchProvider==='gemini'" for="search-model">Gemini 联网模型</label><select v-if="searchProvider==='gemini'" id="search-model" v-model="searchModel" :disabled="aiBusy"><option v-for="m in SEARCH_MODELS" :key="m">{{m}}</option></select><p v-if="searchProvider==='deepseek'" class="muted">服务端搜索与抓取不单独计费，检索内容计入模型 Token 用量。</p><p v-else class="muted">Gemini 联网可能产生额外费用，Google 可能保留请求及输出 30 天。</p><small v-if="searchProviderReady">已配置此供应商的加密密钥。</small><template v-else><label for="search-key">临时联网 API Key</label><input id="search-key" type="password" v-model="searchKey" autocomplete="off" spellcheck="false" :disabled="aiBusy" placeholder="输入所选联网供应商的 API Key"></template><div class="controls actions"><a :href="searchProvider==='deepseek'?'https://api-docs.deepseek.com/zh-cn/quick_start/pricing/':'https://ai.google.dev/gemini-api/docs/pricing'" target="_blank" rel="noopener noreferrer">官方计费说明 ↗</a><a href="https://sutian.moe.edu.tw/" target="_blank" rel="noopener noreferrer">官方词典 ↗</a></div><small>DeepSeek 联网问答与同供应商普通问答一起保存、同步和导出，携带近期正文；Gemini 联网仍为临时问答，不同步、不导出、不携带历史。</small></details></div>
<div class="library-tabs" role="group" aria-label="AI 学习模式"><button :class="{active:aiMode==='free'}" :aria-pressed="aiMode==='free'" @click="changeMode('free')" :disabled="aiBusy">自由提问</button><button :class="{active:aiMode==='word'}" :aria-pressed="aiMode==='word'" @click="changeMode('word')" :disabled="aiBusy">词条学习</button></div>
<div v-if="aiMode==='word'" class="context-card"><div><small>当前学习词汇</small><h3>{{selected.traditional||selected.roman}} <span class="roman">{{selected.roman}}</span></h3><p>{{selected.meaning}}</p></div><button @click="navigate('explore')" :disabled="aiBusy">更换词汇</button></div>
<div v-if="!account||!aiEnabled||(webEnabled&&aiMode==='free'?(!searchProviderReady&&!searchKey):(!providerReady&&!apiKey))" class="ai-setup"><p>{{!account?'登录后可使用站内 AI 对话。':!aiEnabled?'站内 AI 暂未启用。':'请配置当前发送模式所需的 API Key。'}}</p><a v-if="!account&&loginEnabled" href="/api/auth/start">GitHub 登录 ↗</a><button v-else-if="account&&aiEnabled" @click="settingsOpen=true">配置 API Key</button></div>
<div class="chat-toolbar"><small>{{chatTitle||'新对话'}} · {{turns.length/2}}/40 轮云端会话{{webRounds.length?' · '+webRounds.length+' 轮临时联网':''}}</small><div v-if="displayTurns.length" class="chat-actions"><button class="text-button" @click="readingExpanded=!readingExpanded">{{readingExpanded?'恢复紧凑':'展开阅读'}}</button><button v-if="!readingExpanded" class="text-button" @click="scrollChat">最新回答</button><button v-if="chatId&&!pendingChat" class="text-button" @click="renameChat" :disabled="aiBusy">重命名</button><button v-if="turns.length" class="text-button" @click="exportChat" :disabled="aiBusy">导出会话</button></div></div>
<div v-if="chatStatus||pendingChat" class="chat-save-status" role="status"><small>{{chatStatus||'正在保存对话…'}}</small><div v-if="pendingChat||!pendingDurable" class="chat-actions"><button @click="retryChat" :disabled="aiBusy">重试同步</button><button v-if="pendingChat" @click="forkChat" :disabled="aiBusy">另存为新会话</button></div></div>
<div class="chat-thread" :class="{expanded:readingExpanded}" id="chat-thread" aria-label="当前对话" tabindex="0">
<div v-if="!displayTurns.length" class="chat-empty"><h3>{{aiMode==='free'?'今天想学什么？':'深入理解这个词汇'}}</h3><p class="muted">可用中文直接提问，AI 将结合可找到的词典资料辅助解释。</p><div v-if="aiMode==='free'" class="quick-actions"><button v-for="q in ['日常见面如何打招呼？','如何用台湾闽南语介绍自己？','台罗的声调怎么读？']" :key="q" @click="question=q;freeLookup=''" :disabled="aiBusy">{{q}}</button></div></div>
<div v-for="turn in displayTurns" :key="turn.key" class="chat-turn" :class="turn.role"><small>{{turn.role==='user'?(turn.web?'你 · 联网':'你'):turn.model+' · AI 生成，待核查'}}</small><p v-if="turn.role==='user'" class="preserve">{{turn.display||turn.content}}</p><GroundingAnswer v-else-if="turn.groundingReply" :reply="turn.groundingReply" :persistent="!!turn.persistent" /><template v-else>
<TranslationAnswer v-if="isTranslationTurn(turns[turn.normalIndex-1])" :content="turn.content" />
<template v-else-if="replyViews[turn.normalIndex].kind==='examples'">
 <ExampleCards :examples="replyViews[turn.normalIndex].examples" :saved="selectedRecord?.savedExamples||[]" :disabled="studySyncBusy||studyCacheBlocked||aiBusy||aiMode!=='word'" @collect="collectGenerated" />
 <p v-if="replyViews[turn.normalIndex].partial" class="muted">部分例句未通过格式校验或重复，未显示；可展开原始返回核对。</p>
 <details class="disclosure raw-example"><summary>查看原始结构化返回</summary><pre class="preserve">{{turn.content}}</pre><button class="text-button" @click="copyReply(turn.content)">复制原始 JSON</button></details>
</template>
<template v-else>
 <p v-if="replyViews[turn.normalIndex].kind==='invalid-examples'" class="ai-error" role="status">本次未识别到有效的结构化例句。保留原始回答供阅读和核查；可重新发送。</p>
 <MarkdownAnswer :content="turn.content" />
</template>
<div class="reply-actions"><button class="text-button" @click="copyReply(replyViews[turn.normalIndex].kind==='examples'?formatExampleReply(replyViews[turn.normalIndex].examples):turn.content)">复制回答</button><button v-if="aiMode==='word'" class="text-button" @click="saveAIToNote(replyViews[turn.normalIndex].kind==='examples'?formatExampleReply(replyViews[turn.normalIndex].examples):turn.content)" :disabled="studySyncBusy||studyCacheBlocked||aiBusy">加入词条笔记</button></div>
</template></div>
<p v-if="aiBusy" class="muted" role="status">{{searchBusy?'联网检索中…':'处理中…'}}</p><p v-if="turns.length>=MAX_TURNS" class="muted">普通会话已达上限，请新建会话继续。</p><p v-if="webRounds.length>=MAX_WEB_ROUNDS" class="muted">临时联网问答已达上限，请新建会话。</p></div>
<div class="chat-composer"><template v-if="aiMode==='word'"><label for="task">学习任务</label><select id="task" v-model="task" :disabled="aiBusy"><option v-for="t in tasks" :key="t">{{t}}</option></select></template><label for="question">{{translating?'输入要翻译的普通话句子':aiMode==='free'?'输入问题':'补充问题（可选）'}}</label><textarea id="question" v-model="question" @input="freeLookup=''" @keydown.ctrl.enter.prevent="submitAI" @keydown.meta.enter.prevent="submitAI" maxlength="2000" rows="3" placeholder="输入问题，继续学习…" :disabled="aiBusy"></textarea><div class="composer-actions"><div class="composer-mode"><button v-if="aiMode==='free'" type="button" class="web-toggle" :class="{active:translating}" :aria-pressed="translating" :disabled="aiBusy" @click="translating=!translating;if(translating)webEnabled=false">整句翻译</button><button v-if="aiMode==='free'" type="button" class="web-toggle" :class="{active:webEnabled}" :aria-pressed="webEnabled" :disabled="aiBusy" @click="webEnabled=!webEnabled;if(webEnabled)translating=false;aiError=''"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>联网</button><small v-if="aiMode==='free'&&webEnabled">{{searchProvider==='deepseek'?'DeepSeek Flash':searchModel}}</small></div><button class="primary" @click="submitAI" :disabled="!canSend">{{searchBusy?'联网中…':aiBusy?'请求中…':'发送 ↑'}}</button></div><small class="composer-hint">{{webEnabled&&aiMode==='free'?(searchProvider==='deepseek'?(provider==='deepseek'?'DeepSeek 联网与普通对话共享近期上下文，自动保存，可能计费。':'将新建 DeepSeek 会话，不传其他供应商历史，可能计费。'):'Gemini 临时联网问答仅本页保留，不携带历史，可能计费。'):'发送问题、词典资料及同供应商近期对话，可能产生 API 费用。'}}</small><template v-if="aiMode==='free'">
 <details v-if="localEvidence.length" class="disclosure local-evidence"><summary>本地词典候选（{{localEvidence.length}}）</summary><p class="muted">关键词、连续短语匹配及简繁匹配，仅供模型参考，不等同已核实释义。</p><article v-for="w in localEvidence" :key="w.id" class="example"><strong>{{w.traditional||w.roman}}</strong> <span class="roman">{{w.roman}}</span><p>{{w.meaning}}</p><small>{{w.source==='itaigi-cc0'?'iTaigi · CC0 对照词':'独立基础示例'}}<template v-if="w.evidenceMatch"> · {{w.evidenceMatch.kind}}：{{w.evidenceMatch.term}}</template></small><br><a :href="dictionaryUrl(w)" target="_blank" rel="noopener noreferrer">官方词典核查入口（未自动查阅） ↗</a></article></details>

</template>
<p v-if="aiErrorText" role="alert" class="ai-error">{{aiErrorText}}</p></div>

<details class="disclosure external-tools"><summary>备用工具 · 外部 ChatGPT</summary><p class="muted">仅在需要时手动使用，不属于站内模型对话。ChatGPT 订阅直接授权尚未实现。</p><label for="prompt">完整学习提示</label><textarea id="prompt" :value="prompt" readonly rows="6"></textarea><div class="controls actions"><button @click="copy" :disabled="aiMode==='free'&&!question.trim()">复制提示</button><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">打开 ChatGPT ↗</a></div><template v-if="aiMode==='word'&&task==='生成例句与逐句解析'"><label for="paste-examples">导入外部 AI 返回的例句 JSON</label><textarea id="paste-examples" v-model="pastedExamples" maxlength="24000" rows="3" :disabled="aiBusy"></textarea><p v-if="pastedExamples&&!pastedCandidates.length">没有识别到有效例句，请检查 JSON 格式。</p><ExampleCards v-if="pastedCandidates.length" :examples="pastedCandidates" :saved="selectedRecord?.savedExamples||[]" :disabled="studySyncBusy||studyCacheBlocked||aiBusy" @collect="collectGenerated" /></template></details></section></main><footer><details class="disclosure"><summary>关于本工具与数据说明</summary><p>台湾闽南语核心示例词与独立扩展词典；暂无真实词频排序。真人录音可通过官方词典查阅。支持 PWA 安装；离线重开默认游客模式。游客资料保存在当前浏览器，登录后可同步；AI Key 可选择加密保存（服务启用时）。</p></details><small>闽南语探索 · 开源开发预览 v0.9.2</small></footer>
</template>
