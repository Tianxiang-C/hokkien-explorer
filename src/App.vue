<script setup lang="ts">
import { computed, ref, watch, onMounted, nextTick } from 'vue'
import { words, searchWords, providers, tasks, buildPrompt, dictionaryUrl } from './core.mjs'
import {validateDataset,unifiedSearch,freeStudyPrompt} from './dictionary.mjs'
import StudyCard from './StudyCard.vue'
import {boundedHistory} from './conversation.mjs'
import {cleanRecord,sameRecord} from './record.mjs'
import {parseAIExamples,exampleAlreadySaved} from './ai-examples.mjs'
import {units,unitWords,nextInUnit} from './learning-path.mjs'
import {validStudyId,loadStudy,scheduleReview,dueWords,nextCore} from './study.mjs'
const query=ref(''), category=ref('全部'), onlySaved=ref(false)
const selected=ref(words[0]), provider=ref('chatgpt-plan'), task=ref(tasks[0]), question=ref('')
const notice=ref('')
const pages=[{id:'explore',label:'探索',hint:'查词与语境'},{id:'learn',label:'学习',hint:'进度与复习'},{id:'library',label:'我的',hint:'收藏与笔记'},{id:'ai',label:'AI',hint:'对话与解析'}]
const page=ref('explore'), detailSection=ref('examples'), reviewRevealed=ref(false)
async function navigate(id:string,anchor?:string){page.value=id;await nextTick();if(anchor)document.getElementById(anchor)?.scrollIntoView({block:'start',behavior:'smooth'})}
function exploreSelected(section='examples'){detailSection.value=section;void navigate('explore','word-detail')}
function openAI(mode='free'){if(!aiBusy.value){if(aiMode.value!==mode){turns.value=[];exampleOutput.value='';pastedExamples.value='';aiError.value='';question.value=''}aiMode.value=mode}void navigate('ai','ai-workspace')}
function askSearch(){if(aiBusy.value)return;openAI('free');freeLookup.value=query.value.trim();question.value='「'+freeLookup.value+'」用台湾闽南语怎么表达？请解释自然用法。'}
function changeMode(mode:string){if(aiBusy.value||aiMode.value===mode)return;aiMode.value=mode;turns.value=[];exampleOutput.value='';pastedExamples.value='';aiError.value='';question.value=''}
function openLibrary(tab='words'){libraryTab.value=tab;void navigate('library','my-learning')}

const account=ref<{id:string,login:string}|null>(null), loginEnabled=ref(false), aiEnabled=ref(false)
const cloudRows=ref<Record<string,{present:number,revision:number}>>({})
const busy=ref(false), cloudReady=ref(false), aiBusy=ref(false), answer=ref(''), aiError=ref(''), apiKey=ref(''), model=ref('')
const modelOptions:Record<string,string[]>={deepseek:['deepseek-flash','deepseek-v4-pro','deepseek-chat','deepseek-reasoner'],gemini:['gemini-2.5-flash','gemini-2.5-pro','gemini-2.5-flash-lite','gemini-3-flash-preview'],'openai-api':['gpt-5-mini','gpt-5','gpt-4.1-mini','gpt-4.1']}
const exampleOutput=ref(''), pastedExamples=ref(''), exampleCandidates=computed(()=>parseAIExamples(exampleOutput.value||pastedExamples.value))
const turns=ref<any[]>([]), vaultEnabled=ref(false), savedProviders=ref<string[]>([])
const providerReady=computed(()=>savedProviders.value.includes(provider.value))
async function loadKeys(){const d=await api('keys');vaultEnabled.value=d.enabled;savedProviders.value=d.providers}
async function storeKey(){if(!vaultEnabled.value||!apiKey.value||aiBusy.value)return;aiBusy.value=true;try{await api('keys','PUT',{provider:provider.value,key:apiKey.value});await loadKeys();notice.value='密钥已加密保存。';apiKey.value=''}catch{notice.value='密钥保存失败。'}finally{aiBusy.value=false}}
async function removeKey(){if(aiBusy.value)return;aiBusy.value=true;try{await api('keys','DELETE',{provider:provider.value});await loadKeys();notice.value='已移除云端密钥。'}catch{notice.value='移除失败。'}finally{aiBusy.value=false}}
watch(provider,p=>{model.value=modelOptions[p]?.[0]||'';apiKey.value='';answer.value='';aiError.value='';turns.value=[];exampleOutput.value='';pastedExamples.value=''})
async function api(path:string,method='GET',body?:unknown){
 const r=await fetch('/api/'+path,{method,credentials:'same-origin',cache:'no-store',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)})
 const data=await r.json();if(!r.ok)throw new Error(data.error||'request_failed');return data
}
async function refreshCloud(){
 cloudReady.value=false
 const d=await api('bookmarks')
 cloudRows.value=Object.fromEntries(d.bookmarks.map((r:any)=>[r.word_id,{present:r.present,revision:r.revision}]))
 cloudReady.value=true
}
onMounted(async()=>{try{const status=await api('status');loginEnabled.value=status.login;aiEnabled.value=status.ai;if(status.login){const me=await api('me');account.value=me.user;if(account.value){await refreshCloud();await syncStudy();await loadKeys()}}}catch{notice.value='云端暂不可用；游客记录保留。'}})
async function logout(){try{await api('logout','POST');location.reload()}catch{notice.value='退出失败，请重试。'}}
async function setCloud(id:string,present:boolean){
 const d=await api('bookmarks','PUT',{wordId:id,present,revision:cloudRows.value[id]?.revision||0})
 cloudRows.value={...cloudRows.value,[id]:d.bookmark}
}
async function mergeGuest(){if(!account.value||!cloudReady.value||busy.value)return;busy.value=true;try{await refreshCloud();for(const id of saved.value){if(!cloudRows.value[id]?.present)await setCloud(id,true)}notice.value='已将当前浏览器的收藏合并到云端。'}catch{notice.value='合并未全部完成，请刷新云端收藏后重试。';try{await refreshCloud()}catch{}}finally{busy.value=false}}
async function submitAI(){if(!account.value||!aiEnabled.value||(!apiKey.value&&!providerReady.value)||aiBusy.value||!model.value||(aiMode.value==='free'&&!question.value.trim()))return;aiBusy.value=true;answer.value='';aiError.value='';const isExample=aiMode.value==='word'&&task.value==='生成例句与逐句解析';exampleOutput.value='';pastedExamples.value='';const userText=question.value.trim()||(aiMode.value==='word'?task.value:'');const request={provider:provider.value,model:model.value,key:apiKey.value,useSavedKey:!apiKey.value,prompt:prompt.value,history:boundedHistory(turns.value)};try{const d=await api('ai','POST',request);answer.value=d.provider+' / '+d.model+'\n\n'+d.text;turns.value=[...turns.value,{role:'user',content:request.prompt,display:userText},{role:'assistant',content:d.text,model:d.model}].slice(-20);if(isExample)exampleOutput.value=d.text;question.value=''}catch(e){aiError.value=e instanceof Error?e.message:'request_failed'}finally{apiKey.value='';aiBusy.value=false}}

const extended=ref<any[]>([]), dictionaryState=ref('idle'), aiMode=ref('free'), freeLookup=ref('')
async function loadDictionary(){if(dictionaryState.value==='ready'||dictionaryState.value==='loading')return;dictionaryState.value='loading';try{const r=await fetch(import.meta.env.BASE_URL+'data/itaigi.json');if(!r.ok)throw Error('unavailable');extended.value=validateDataset(await r.json()).entries;dictionaryState.value='ready'}catch{dictionaryState.value='error'}}
onMounted(()=>{void loadDictionary()})
const studyScope=computed(()=>account.value?'hokkien-study:v1:'+account.value.id:'hokkien-study:v1:guest')
const study=ref<Record<string,any>>({})
watch(studyScope,key=>{try{const p=localStorage.getItem(key+':provider');if(p&&providers.some(x=>x.id===p))provider.value=p;else provider.value='chatgpt-plan'}catch{provider.value='chatgpt-plan'}},{immediate:true})
function rememberProvider(){try{localStorage.setItem(studyScope.value+':provider',provider.value);notice.value='已记住当前设备的默认 AI 服务。'}catch{notice.value='保存默认服务失败。'}}
watch(studyScope,key=>{study.value=loadStudy(localStorage,key)},{immediate:true})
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
function choose(w:any){if(aiBusy.value)return;selected.value=w;reviewRevealed.value=false;notice.value='';answer.value='';aiError.value='';turns.value=[];question.value='';exampleOutput.value='';pastedExamples.value=''}
function saveStudy(patch:any){saveRecord(selected.value.id,patch)}
function saveRecord(id:string,patch:any){if(studySyncBusy.value)return;if(!validStudyId(id))return;try{const changed={...study.value,[id]:cleanRecord({...study.value[id],...patch})};localStorage.setItem(studyScope.value,JSON.stringify(changed));study.value=changed;notice.value=account.value?'已保存在当前浏览器；点击同步学习记录上传云端。':'已保存在当前浏览器。'}catch{notice.value='学习记录保存失败。'}}
const studySyncBusy=ref(false), syncConflicts=ref<any[]>([])
const revisionScope=computed(()=>studyScope.value+':sync-base')
function readBase(){try{return JSON.parse(localStorage.getItem(revisionScope.value)||'{}')}catch{return {}}}
async function syncStudy(){
 if(!account.value||studySyncBusy.value)return
 studySyncBusy.value=true;syncConflicts.value=[]
 try{
 const base=readBase(), local={...study.value}, remote=await api('study'), rows=Object.fromEntries(remote.records.map((r:any)=>[r.wordId,r])) as Record<string,any>
 const conflicts:any[]=[]
 for(const id of new Set([...Object.keys(local),...Object.keys(rows)])){
  const l=local[id],r=rows[id],b=base[id]
  if(!l&&r){local[id]=r.record;base[id]={revision:r.revision,record:r.record};continue}
  if(r&&sameRecord(l,r.record)){base[id]={revision:r.revision,record:r.record};continue}
  if(r&&b&&sameRecord(l,b.record)){local[id]=r.record;base[id]={revision:r.revision,record:r.record};continue}
  if(!r||b&&r.revision===b.revision){try{const d=await api('study','PUT',{wordId:id,record:cleanRecord(l),revision:r?.revision||0});base[id]={revision:d.revision,record:d.record};continue}catch(e){if(!(e instanceof Error)||e.message!=='revision_conflict')throw e;conflicts.push({id,local:l,remote:null});continue}}
  conflicts.push({id,local:l,remote:r.record,revision:r.revision})
 }
 localStorage.setItem(studyScope.value,JSON.stringify(local));study.value=local;localStorage.setItem(revisionScope.value,JSON.stringify(base));syncConflicts.value=conflicts
 notice.value=conflicts.length?'存在冲突：请保留本地或云端版本。':'学习记录同步完成。'
 }catch{notice.value='学习记录同步未完成，请重试；本地记录保留。'}finally{studySyncBusy.value=false}
}
async function resolveStudy(c:any,keepLocal:boolean){
 if(studySyncBusy.value||!account.value)return;studySyncBusy.value=true
 try{const remote=await api('study');const row=remote.records.find((r:any)=>r.wordId===c.id)
 if(!row||!c.revision||row.revision!==c.revision){notice.value='云端版本已变化，请重新同步。';return}
 const record=keepLocal?(await api('study','PUT',{wordId:c.id,record:cleanRecord(study.value[c.id]),revision:row.revision})):row
 const base=readBase();base[c.id]={revision:record.revision,record:record.record}
 const local={...study.value,[c.id]:record.record};localStorage.setItem(studyScope.value,JSON.stringify(local));study.value=local;localStorage.setItem(revisionScope.value,JSON.stringify(base));syncConflicts.value=syncConflicts.value.filter(x=>x.id!==c.id)
 }catch{notice.value='冲突处理失败，请重新同步。'}finally{studySyncBusy.value=false}
}
function collectGenerated(e:any){
 const list=selectedRecord.value?.savedExamples||[]
 if(list.length>=30||exampleAlreadySaved(list,e)||studySyncBusy.value)return
 saveStudy({savedExamples:[...list,{id:'ai:'+crypto.randomUUID(),...e}]})
}
function rate(r:string){saveStudy(scheduleReview(selectedRecord.value,r));reviewTime.value=Date.now()}
function selectDue(){reviewTime.value=Date.now();if(due.value.length){choose(due.value[0]);void navigate('learn','review-card')}else notice.value='当前已载入词汇没有到期复习。'}
function selectNext(){if(next.value){choose(next.value);void navigate('learn','review-card')}}
function exampleTask(){task.value='生成例句与逐句解析';openAI('word')}
function exportStudy(){const blob=new Blob([JSON.stringify({version:1,study:study.value},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='hokkien-study.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const storageKey='hokkien-explorer:bookmarks:v1'
function readSaved():string[]{try {const v=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(v)?v.filter(x=>validStudyId(x)):[]}catch{return []}}
const saved=ref<string[]>(readSaved())
watch(saved,v=>{try{localStorage.setItem(storageKey,JSON.stringify(v))}catch{notice.value='本地存储不可用，请导出收藏。'}},{deep:true})
const categories=['全部','基础词汇','未分级',...new Set(words.map(w=>w.category))]
const activeSaved=computed(()=>account.value?Object.entries(cloudRows.value).filter(([,r])=>r.present===1).map(([id])=>id):saved.value)
const results=computed(()=>unifiedSearch(allWords.value,query.value,{category:category.value,savedIds:onlySaved.value?activeSaved.value:null}))
const prompt=computed(()=>aiMode.value==='free'?freeStudyPrompt(question.value,unifiedSearch(allWords.value,freeLookup.value||question.value,{limit:6})):buildPrompt(selected.value,task.value,question.value))
const currentProvider=computed(()=>providers.find(p=>p.id===provider.value))
async function toggle(){const id=selected.value.id;if(!account.value){saved.value=saved.value.includes(id)?saved.value.filter(x=>x!==id):[...saved.value,id];return}if(busy.value||!cloudReady.value)return;busy.value=true;try{await setCloud(id,!activeSaved.value.includes(id))}catch{notice.value='同步失败或发生版本冲突，请重试。';try{await refreshCloud()}catch{}}finally{busy.value=false}}
function random(){const pool=results.value.filter(w=>w.id!==selected.value.id);if(pool.length)choose(pool[Math.floor(Math.random()*pool.length)])}
async function copy(){try{await navigator.clipboard.writeText(prompt.value);notice.value='已复制学习提示。'}catch{notice.value='复制失败，请手动选择下方提示。'}}
function exportSaved(){const blob=new Blob([JSON.stringify({version:1,bookmarks:activeSaved.value},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='hokkien-bookmarks.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
</script>
<template>
<header><div><small>HOKKIEN EXPLORER · v0.7.0 开发预览</small><h1>闽南语探索</h1><p>从一个词开始，理解一种语言。</p></div><div class="account"><template v-if="account"><strong>{{account.login}}</strong><br><small>{{cloudReady?'云端收藏':'云端收藏未加载'}}</small><br><button @click="logout">退出</button></template><template v-else>游客模式<br><a v-if="loginEnabled" href="/api/auth/start">GitHub 登录</a><small v-else>云端登录未配置</small></template></div></header>
<main>
<nav class="workspace-nav" aria-label="学习工作台"><button v-for="p in pages" :key="p.id" :class="{active:page===p.id}" :aria-current="page===p.id?'page':undefined" @click="navigate(p.id)"><strong>{{p.label}}</strong><small>{{p.hint}}</small></button></nav>
<div class="workspace-intro"><p>台湾闽南语 · 词典与学习工作台</p><div class="quick-actions"><button @click="selectNext" :disabled="!next||aiBusy">继续学习</button><button @click="navigate('explore');random()" :disabled="aiBusy||results.length<2">随机探索</button><button @click="openLibrary()">我的收藏</button><button @click="openAI()">AI 帮我学</button></div></div>
<p v-if="notice" class="workspace-notice" role="status">{{notice}}</p>
<section v-if="syncConflicts.length" class="panel conflict-panel"><h2>学习记录同步冲突（{{syncConflicts.length}}）</h2><article v-for="c in syncConflicts" :key="c.id" class="example"><strong>同步冲突：{{c.id}}</strong><details><summary>查看本地与云端内容</summary><pre class="preserve">{{JSON.stringify(c.local,null,2)}}\n云端：{{JSON.stringify(c.remote,null,2)}}</pre></details><div class="controls"><button @click="resolveStudy(c,true)" :disabled="studySyncBusy||!c.revision">保留本地</button><button @click="resolveStudy(c,false)" :disabled="studySyncBusy||!c.revision">保留云端</button></div></article></section>
<div v-show="page==='learn'" class="workspace learning-workspace">
<section class="panel"><div class="eyebrow">DAILY STUDY</div><h2>今日学习</h2><div class="study-metrics"><div><strong>{{reviewedCount}}</strong><small>已复习词汇</small></div><div><strong>{{due.length}}</strong><small>已载入到期词汇</small></div><div><strong>{{pathWords.filter(w=>study[w.id]?.reviews).length}} / {{pathWords.length}}</strong><small>基础学习进度</small></div></div><label for="unit">基础主题（教学顺序，非词频或正式等级）</label><select id="unit" v-model="unit"><option value="all">全部基础词</option><option v-for="u in units" :key="u.id" :value="u.id">{{u.title}}（{{u.ids.length}}）</option></select><div class="controls actions"><button class="primary" @click="selectNext" :disabled="!next||aiBusy">下一个基础词</button><button @click="selectDue" :disabled="aiBusy">开始到期复习</button></div><details class="disclosure"><summary>学习记录管理</summary><div class="controls actions"><button v-if="account" @click="syncStudy" :disabled="studySyncBusy">同步学习记录</button><button @click="exportStudy">导出学习记录</button></div><small>登录后自动尝试同步；编辑后请手动同步。扩展词条需先载入词典才会进入复习队列。</small></details></section>
<section class="panel review-card" id="review-card"><div class="eyebrow">ACTIVE RECALL</div><h2>主动回忆</h2><small>先回忆释义及发音，再查看答案。</small><h3 class="headword">{{selected.traditional||selected.roman}}</h3><button @click="reviewRevealed=!reviewRevealed">{{reviewRevealed?'隐藏答案':'查看答案'}}</button><div v-if="reviewRevealed" class="review-answer"><p class="roman">{{selected.roman}}</p><p>{{selected.meaning}}</p></div><p class="muted">{{selectedRecord?.status||'未学习'}} · 已复习 {{selectedRecord?.reviews||0}} 次</p><p v-if="selectedRecord?.dueAt">下次复习：{{new Date(selectedRecord.dueAt).toLocaleString()}}</p><div class="controls actions"><button v-for="r in [{id:'again',label:'忘记'},{id:'hard',label:'困难'},{id:'good',label:'认识'},{id:'easy',label:'轻松'}]" :key="r.id" @click="rate(r.id);reviewRevealed=true" :disabled="studySyncBusy">{{r.label}}</button></div><button class="text-button" @click="exploreSelected()">查看词条与例句 →</button></section></div>
<section v-show="page==='library'" class="panel library workspace" id="my-learning"><div class="controls"><h2>我的学习</h2><button v-if="account" @click="syncStudy" :disabled="studySyncBusy">{{studySyncBusy?'同步中…':'同步学习记录'}}</button></div>
<div class="library-tabs" role="group" aria-label="个人学习资料"><button v-for="tab in [{id:'words',label:'收藏词汇',count:libraryWords.length},{id:'examples',label:'收藏例句',count:libraryExamples.length},{id:'notes',label:'个人笔记',count:libraryNotes.length}]" :key="tab.id" :aria-pressed="libraryTab===tab.id" :class="{active:libraryTab===tab.id}" @click="libraryTab=tab.id">{{tab.label}}（{{tab.count}}）</button></div>
<label for="library-search">搜索当前收藏或笔记</label><input id="library-search" v-model="librarySearch" placeholder="汉字、台罗、释义或笔记">
<p class="muted">{{account?'云端资料 · 本地编辑后请同步。':'游客资料保存在当前浏览器。'}}</p><details class="disclosure"><summary>收藏与数据管理</summary><div class="controls actions"><button @click="exportSaved" :disabled="!!account&&!cloudReady">导出收藏 JSON</button><button @click="exportStudy">导出学习记录</button><template v-if="account"><button @click="refreshCloud().catch(()=>notice='刷新失败')" :disabled="busy">刷新云端收藏</button><button @click="mergeGuest" :disabled="busy||!cloudReady||!saved.length">合并游客收藏</button></template></div><small>扩展词条未载入时仍保留记录。</small></details>
<template v-if="libraryTab==='words'"><p v-if="!libraryWords.filter(libraryMatch).length">暂无匹配的收藏词汇。</p><article v-for="r in libraryWords.filter(libraryMatch)" :key="r.id" class="example"><strong>{{r.word?.traditional||r.word?.roman||r.id}}</strong> <span class="roman">{{r.word?.roman}}</span><p>{{r.word?.meaning||'扩展词条尚未载入'}}</p><button @click="openLibraryWord(r.id)">查看词条</button></article></template>
<template v-else-if="libraryTab==='examples'"><p v-if="!libraryExamples.filter(libraryMatch).length">暂无匹配的收藏例句。</p><article v-for="r in libraryExamples.filter(libraryMatch)" :key="r.id+':'+r.example.id" class="example"><small>关联词汇：{{r.word?.traditional||r.word?.roman||r.id}} · {{r.example.source==='ai-generated'?'AI 生成 · 待核查':r.example.source==='personal'?'个人记录 · 待核查':'自编练习 · 待审校'}}</small><p><strong>{{r.example.han}}</strong></p><p class="roman">{{r.example.roman}}</p><p>{{r.example.meaning}}</p><p v-if="r.example.topic">场景：{{r.example.topic}}</p><p v-if="r.example.grammar">语法：{{r.example.grammar}}</p><div class="controls"><button @click="openLibraryWord(r.id)">查看关联词条</button><button @click="deleteLibraryExample(r.id,r.example.id)" :disabled="studySyncBusy">移除收藏</button></div></article></template>
<template v-else><p v-if="!libraryNotes.filter(libraryMatch).length">暂无匹配的笔记。</p><article v-for="r in libraryNotes.filter(libraryMatch)" :key="r.id" class="example"><strong>{{r.word?.traditional||r.word?.roman||r.id}}</strong><p v-if="r.record.note" class="preserve">{{r.record.note}}</p><template v-if="r.record.personalExample"><small>自己的例句 / 资料记录</small><p class="preserve">{{r.record.personalExample}}</p></template><button @click="openLibraryWord(r.id,'notes')">查看词条及编辑笔记</button></article></template></section><div v-show="page==='explore'" class="layout workspace">
<section class="panel search-panel"><div class="eyebrow">DICTIONARY</div><h2>词汇探索</h2><label for="q">搜索词语、短语、台罗或华语释义</label><input id="q" v-model="query" maxlength="150" placeholder="例如：你好 / 知影 / tsai-iann" @input="category='全部'" /><small v-if="dictionaryState==='ready'">完整词典 {{extended.length.toLocaleString()}} 条 + 基础示例 {{words.length}} 条 · 默认展示基础词，输入后搜索全部</small><small v-else-if="dictionaryState==='loading'">正在载入完整词典…</small><div v-else-if="dictionaryState==='error'"><small>完整词典暂未载入，目前仅查基础词。</small><button @click="loadDictionary">重试</button></div>
<div class="controls"><select v-model="category" aria-label="词汇类别"><option v-for="c in categories" :key="c">{{c}}</option></select><button @click="random" :disabled="results.length<2">随机探索</button></div>
<label class="inline"><input type="checkbox" v-model="onlySaved"> 只看收藏（{{activeSaved.length}}）</label>
<p v-if="!results.length">{{dictionaryState==='loading'?'正在搜索完整词典…':'没有匹配的词典词条。'}}</p><small v-if="query.trim()&&results.length">显示最多 100 条匹配结果，精确匹配优先。</small>
<div class="words"><button v-for="w in results" :key="w.id" class="word" :class="{active:selected.id===w.id}" :aria-pressed="selected.id===w.id" @click="choose(w)"><strong>{{w.traditional||w.roman}}</strong><span>{{w.roman}}</span><small>{{w.meaning}} · {{w.source==='itaigi-cc0'?'iTaigi 词典':'基础示例'}}</small></button></div>
<div v-if="query.trim()" class="search-ai"><small>没有找到想要的表达？可直接查询整句话。</small><button @click="askSearch" :disabled="aiBusy">用 AI 解释「{{query.trim()}}」 →</button></div><details class="disclosure"><summary>词典数据来源</summary><p class="muted">iTaigi 华台辞典（CC0）是华语对照词数据，并非权威完整释义或词频表。</p><a href="https://github.com/ChhoeTaigi/ChhoeTaigiDatabase" target="_blank" rel="noopener noreferrer">数据来源与授权 ↗</a></details><details class="disclosure"><summary>更多操作</summary><div class="controls actions"><button @click="openLibrary()">查看收藏</button><button @click="exportSaved" :disabled="!!account&&!cloudReady">导出收藏 JSON</button><template v-if="account"><button @click="refreshCloud().catch(()=>notice='刷新失败')" :disabled="busy">刷新云端收藏</button><button @click="mergeGuest" :disabled="busy||!cloudReady||!saved.length">合并游客收藏</button></template></div></details></section>
<div class="right"><section class="panel word-hero" id="word-detail"><div class="controls"><small>{{selected.category}} · 台湾闽南语</small><button @click="toggle" :disabled="busy|| (!!account&&!cloudReady)">{{activeSaved.includes(selected.id)?'取消收藏':'收藏词汇'}}</button></div><h2 class="headword">{{selected.traditional}}</h2><p class="roman">{{selected.roman}}</p><p>{{selected.meaning}}</p><p v-if="selected.source==='itaigi-cc0'" class="muted">来源：iTaigi 华台辞典 · CC0 · {{selected.id}}</p><a :href="dictionaryUrl(selected)" target="_blank" rel="noopener noreferrer">官方有声词典 ↗</a><div class="controls actions"><button class="primary" @click="openAI('word')">用 AI 深入学习</button><button @click="navigate('learn','review-card')">复习此词</button></div></section>
<StudyCard :notice="notice" v-model:section="detailSection" :word="selected" :record="selectedRecord" :local-scope="studyScope" :disabled="studySyncBusy" @rate="rate" @note="saveStudy" @example-task="exampleTask" /></div></div>
<section v-show="page==='ai'" class="panel workspace ai-workspace" id="ai-workspace"><div class="eyebrow">AI LEARNING</div><h2>AI 学习助手</h2><div class="library-tabs" role="group" aria-label="AI 学习模式"><button :class="{active:aiMode==='free'}" :aria-pressed="aiMode==='free'" @click="changeMode('free')" :disabled="aiBusy">自由提问</button><button :class="{active:aiMode==='word'}" :aria-pressed="aiMode==='word'" @click="changeMode('word')" :disabled="aiBusy">词条学习</button></div><div v-if="aiMode==='word'" class="context-card"><div><small>当前学习词汇</small><h3>{{selected.traditional||selected.roman}} <span class="roman">{{selected.roman}}</span></h3><p>{{selected.meaning}}</p></div><button @click="navigate('explore')" :disabled="aiBusy">更换词汇</button></div><p class="muted">生成学习提示，或使用已启用的模型进行对话。</p>
<details class="disclosure"><summary>AI 服务设置 · {{currentProvider?.label}}</summary><label for="provider">AI 服务</label><select id="provider" v-model="provider" :disabled="aiBusy"><option v-for="p in providers" :key="p.id" :value="p.id">{{p.label}} · {{p.billing}}</option></select><small>{{currentProvider?.status==='experimental'?'网页订阅授权需官方接入申请，尚未连接；可复制提示到 ChatGPT。':'使用自己的 API Key；实际模型可用性以供应商为准。'}}</small>
<button @click="rememberProvider" :disabled="aiBusy">设为当前设备默认服务</button><template v-if="account&&aiEnabled&&modelOptions[provider]"><label for="model">模型</label><select id="model" v-model="model" :disabled="aiBusy"><option v-for="m in modelOptions[provider]" :key="m">{{m}}</option></select><label for="key">API Key（可选加密保存）</label><input id="key" type="password" v-model="apiKey" autocomplete="off" :disabled="aiBusy"><p v-if="providerReady">此服务已有加密保存的密钥。</p><div class="controls actions" v-if="vaultEnabled"><button @click="storeKey" :disabled="aiBusy||!apiKey">加密保存密钥</button><button v-if="providerReady" @click="removeKey" :disabled="aiBusy">移除已保存密钥</button></div></template></details><template v-if="aiMode==='word'"><label for="task">学习任务</label><select id="task" v-model="task" :disabled="aiBusy"><option v-for="t in tasks" :key="t">{{t}}</option></select></template>
<label for="question">{{aiMode==='free'?'你想学习什么？':'补充问题（可选）'}}</label><textarea id="question" v-model="question" @input="freeLookup=''" maxlength="2000" rows="3" placeholder="例如：台湾闽南语如何打招呼？" :disabled="aiBusy"></textarea>
<details class="disclosure"><summary>查看完整学习提示</summary><label for="prompt">生成的学习提示</label><textarea id="prompt" :value="prompt" readonly rows="7"></textarea></details>
<div class="controls"><button class="primary" @click="copy" :disabled="aiMode==='free'&&!question.trim()">复制提示</button><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">打开 ChatGPT ↗</a></div><template v-if="account&&aiEnabled&&modelOptions[provider]"><p class="muted">发送问题、相关词典资料及近期对话给所选供应商，可能产生费用。切换供应商或词条会清空当前对话；不会自动切换模型。</p><button @click="turns=[];answer='';exampleOutput='';pastedExamples=''" :disabled="aiBusy">清空对话</button><button class="primary" @click="submitAI" :disabled="aiBusy||(!apiKey&&!providerReady)||(aiMode==='free'&&!question.trim())">{{aiBusy?'请求中…':'同意并发送'}}</button><p role="alert">{{aiError}}</p><div v-for="(turn,i) in turns" :key="i" class="chat-turn" :class="turn.role"><small>{{turn.role==='user'?'学习问题':turn.model+' · AI 生成，待核查'}}</small><template v-if="turn.role==='user'"><p class="preserve">{{turn.display||turn.content}}</p><details><summary>查看完整提示</summary><pre class="preserve">{{turn.content}}</pre></details></template><pre v-else style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit">{{turn.content}}</pre></div></template>
<template v-if="aiMode==='word'&&(task==='生成例句与逐句解析'||exampleCandidates.length)">
<details class="disclosure" :open="exampleCandidates.length>0||undefined"><summary>AI 例句卡片（{{exampleCandidates.length}}）</summary><p class="muted">模型生成的内容尚未审校。可将外部 ChatGPT 按提示返回的 JSON 粘贴到这里，解析后逐条收藏；不会自动发送给外部服务。</p>
<label for="paste-examples">粘贴 AI 返回的 JSON</label><textarea id="paste-examples" v-model="pastedExamples" @input="exampleOutput=''" maxlength="24000" rows="3" :disabled="aiBusy"></textarea>
<p v-if="(exampleOutput||pastedExamples)&&!exampleCandidates.length">没有识别到有效例句，仍可手动复制到个人例句。</p>
<article v-for="(e,i) in exampleCandidates" :key="i" class="example"><small>AI 生成 · 待核查</small><p><strong>{{e.han}}</strong></p><p class="roman">{{e.roman}}</p><p>{{e.meaning}}</p><p v-if="e.topic">场景：{{e.topic}}</p><p v-if="e.grammar">语法：{{e.grammar}}</p><button @click="collectGenerated(e)" :disabled="studySyncBusy||aiBusy||(selectedRecord?.savedExamples?.length||0)>=30||exampleAlreadySaved(selectedRecord?.savedExamples||[],e)">{{exampleAlreadySaved(selectedRecord?.savedExamples||[],e)?'已收藏':'收藏例句'}}</button></article>
</details></template></section></main><footer><details class="disclosure"><summary>关于本工具与数据说明</summary><p>台湾闽南语核心示例词与独立扩展词典；暂无真实词频排序。真人录音可通过官方词典查阅。支持 PWA 安装；离线重开默认游客模式。游客资料保存在当前浏览器，登录后可同步；AI Key 可选择加密保存（服务启用时）。</p></details><small>闽南语探索 · 开源开发预览 v0.7.0</small></footer>
</template>
