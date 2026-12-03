<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {examplesFor} from './examples.mjs'
import {officialExamplesUrl} from './core.mjs'
const props=defineProps<{word:any,record:any,localScope:string,disabled?:boolean,notice?:string,section?:string}>()
const emit=defineEmits(['rate','note','example-task','update:section'])
const visible=ref(true),note=ref(''),personal=ref('')
const opened=ref('examples')
watch(()=>props.section,section=>{if(section!==undefined)opened.value=section},{immediate:true})
function toggleSection(id:string){opened.value=opened.value===id?'':id;emit('update:section',opened.value)}
const noteBase=ref(''),personalBase=ref(''),noteConflict=ref(false),personalConflict=ref(false)
watch(()=>[props.word.id,props.localScope],()=>{noteBase.value=note.value=props.record?.note||'';personalBase.value=personal.value=props.record?.personalExample||'';noteConflict.value=false;personalConflict.value=false;visible.value=true},{immediate:true})
watch(()=>[props.record?.note,props.record?.personalExample],()=>{
 const n=props.record?.note||'',p=props.record?.personalExample||''
 if(note.value===noteBase.value||note.value===n){note.value=n;noteConflict.value=false}else if(n!==noteBase.value)noteConflict.value=true
 if(personal.value===personalBase.value||personal.value===p){personal.value=p;personalConflict.value=false}else if(p!==personalBase.value)personalConflict.value=true
 noteBase.value=n;personalBase.value=p
})
function saveNotes(){
 if(props.disabled)return
 const patch:Record<string,string>={}
 if(note.value!==noteBase.value)patch.note=note.value
 if(personal.value!==personalBase.value)patch.personalExample=personal.value
 if(!Object.keys(patch).length)return
 if((noteConflict.value&&'note'in patch||personalConflict.value&&'personalExample'in patch)&&!window.confirm('编辑期间记录发生更新。确定使用当前输入的内容保存？'))return
 emit('note',patch)
}
const items=computed(()=>examplesFor(props.word))
const collected=computed(()=>props.record?.savedExamples||[])
const han=ref(''),roman=ref(''),meaning=ref(''),source=ref('ai-generated')
const practice=ref<any>(null),revealed=ref(false)
watch(()=>[props.word.id,props.localScope],()=>{han.value='';roman.value='';meaning.value='';practice.value=null;revealed.value=false})
function add(e:any){if(props.disabled||collected.value.length>=30||collected.value.some((x:any)=>x.id===e.id))return;emit('note',{savedExamples:[...collected.value,{id:e.id,han:e.han,roman:e.roman,meaning:e.meaning,source:e.source}]})}
function remove(id:string){if(!props.disabled)emit('note',{savedExamples:collected.value.filter((e:any)=>e.id!==id)})}
function addOwn(){if(!han.value.trim()||!meaning.value.trim())return;add({id:'user:'+crypto.randomUUID(),han:han.value.trim(),roman:roman.value.trim(),meaning:meaning.value.trim(),source:source.value});han.value='';roman.value='';meaning.value=''}
function startPractice(){if(!collected.value.length)return;practice.value=collected.value[Math.floor(Math.random()*collected.value.length)];revealed.value=false}

</script>
<template>
<section class="panel detail-fold"><button class="fold-heading" @click="toggleSection('examples')" :aria-expanded="opened==='examples'" aria-controls="examples-content"><span>例句与语境 <small>{{items.length}} 条示例</small></span><span aria-hidden="true">{{opened==='examples'?'−':'+'}}</span></button><div id="examples-content" v-show="opened==='examples'" class="fold-content"><div class="controls"><a :href="officialExamplesUrl(word)" target="_blank" rel="noopener noreferrer">官方词典例句与录音 ↗</a><a href="https://tggl.naer.edu.tw/corpora" target="_blank" rel="noopener noreferrer">真实语料检索 ↗</a></div><details class="disclosure"><summary>例句与发音说明</summary><p class="muted">官方原文与录音在来源网站查阅；语料库需要自行输入词汇。自编例句尚未母语者审校；台罗为本调拼写，并非实际连读变调标注。</p></details>
<button v-if="items.length" @click="visible=!visible">{{visible?'隐藏译文（练习）':'显示译文'}}</button>
<article v-for="e in items" :key="e.id" class="example"><small>{{e.topic}} · 自编学习例句</small><p><strong>{{e.han}}</strong></p><p class="roman">{{e.roman}}</p><p v-if="visible">{{e.meaning}}</p><button @click="add(e)" :disabled="disabled||collected.length>=30||collected.some(x=>x.id===e.id)">{{collected.some(x=>x.id===e.id)?'已收藏':'收藏例句'}}</button></article>
<p v-if="!items.length">这个词暂无自编例句。可查官方有声词典，或请求 AI 生成待核查的例句。</p>
<button @click="emit('example-task')">用 AI 生成例句与解析</button>
</div></section><section class="panel detail-fold"><button class="fold-heading" @click="toggleSection('notes')" :aria-expanded="opened==='notes'" aria-controls="notes-content"><span>笔记与个人例句 <small>{{record?.note||record?.personalExample?'已有记录':'未记录'}}</small></span><span aria-hidden="true">{{opened==='notes'?'−':'+'}}</span></button><div id="notes-content" v-show="opened==='notes'" class="fold-content"><label for="personal-example">自己的例句 / 从资料记录的例句（请注明来源）</label><textarea id="personal-example" v-model="personal" maxlength="1000" rows="3" placeholder="闽南语、台罗、普通话翻译、来源"></textarea>
<label for="study-note">个人笔记（最多 2000 字）</label><textarea id="study-note" v-model="note" maxlength="2000" rows="3"></textarea>
<button :disabled="disabled" @click="saveNotes">保存笔记和自己的例句</button>
<p v-if="noteConflict||personalConflict" class="ai-error">编辑期间记录发生更新，未保存输入保留；保存前请核对。</p><p class="muted">按词条保存，可在「我的学习 → 个人笔记」统一查看。登录后保存即自动同步。</p><p role="status" v-if="notice">{{notice}}</p>
</div></section><section class="panel detail-fold"><button class="fold-heading" @click="toggleSection('saved')" :aria-expanded="opened==='saved'" aria-controls="saved-content"><span>本词例句收藏 <small>{{collected.length}} / 30</small></span><span aria-hidden="true">{{opened==='saved'?'−':'+'}}</span></button><div id="saved-content" v-show="opened==='saved'" class="fold-content">
<article v-for="e in collected" :key="e.id" class="example"><small>{{e.source==='ai-generated'?'AI 生成 · 待核查':e.source==='personal'?'个人例句 · 待核查':'自编学习例句 · 待审校'}}</small><p>{{e.han}}</p><p>{{e.roman}}</p><p>{{e.meaning}}</p><p v-if="e.topic">场景：{{e.topic}}</p><p v-if="e.grammar">语法：{{e.grammar}}</p><button @click="remove(e.id)" :disabled="disabled">移除</button></article>
<details class="disclosure"><summary>手动新增例句</summary><label for="example-source">新增例句来源</label><select id="example-source" v-model="source"><option value="ai-generated">AI 生成（待核查）</option><option value="personal">个人记录（待核查）</option></select>
<label for="example-han">闽南语例句</label><input id="example-han" v-model="han" maxlength="300">
<label for="example-roman">台罗（可选）</label><input id="example-roman" v-model="roman" maxlength="400">
<label for="example-meaning">普通话译文</label><input id="example-meaning" v-model="meaning" maxlength="500">
<button @click="addOwn" :disabled="disabled||!han.trim()||!meaning.trim()||collected.length>=30">加入例句收藏</button></details>
<button @click="startPractice" :disabled="!collected.length">随机翻译练习</button>
<article v-if="practice" class="example"><small>先试着说出闽南语，再查看参考答案。</small><p>{{practice.meaning}}</p><button @click="revealed=!revealed">{{revealed?'隐藏答案':'查看参考答案'}}</button><template v-if="revealed"><p>{{practice.han}}</p><p>{{practice.roman}}</p><small>参考句不代表唯一正确答案。</small></template></article>
</div></section>
<section class="panel detail-fold"><button class="fold-heading" @click="toggleSection('review')" :aria-expanded="opened==='review'" aria-controls="review-content"><span>主动回忆与复习 <small>{{record?.status||'未学习'}}</small></span><span aria-hidden="true">{{opened==='review'?'−':'+'}}</span></button><div id="review-content" v-show="opened==='review'" class="fold-content"><p>{{record?.status||'未学习'}} · 已复习 {{record?.reviews||0}} 次</p><p v-if="record?.dueAt">下次复习：{{new Date(record.dueAt).toLocaleString()}}</p><div class="controls"><button v-for="r in [{id:'again',label:'忘记'},{id:'hard',label:'困难'},{id:'good',label:'认识'},{id:'easy',label:'轻松'}]" :key="r.id" @click="emit('rate',r.id)" :disabled="disabled">{{r.label}}</button></div><small>简易间隔重复：忘记后 10 分钟，其余根据上次间隔延长。非 FSRS。</small></div></section>
</template>
