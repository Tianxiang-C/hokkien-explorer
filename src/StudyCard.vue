<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {examplesFor} from './examples.mjs'
const props=defineProps<{word:any,record:any,localScope:string}>()
const emit=defineEmits(['rate','note','example-task'])
const visible=ref(true),note=ref(''),personal=ref('')
watch(()=>[props.word.id,props.localScope,props.record?.note,props.record?.personalExample],()=>{note.value=props.record?.note||'';personal.value=props.record?.personalExample||'';visible.value=true},{immediate:true})
const items=computed(()=>examplesFor(props.word))
</script>
<template>
<section class="panel">
<h2>例句与语境</h2>
<p class="muted">自编练习例句 · 尚未母语者审校 · 台罗为本调拼写，并非实际连读变调标注。</p>
<button v-if="items.length" @click="visible=!visible">{{visible?'隐藏译文（练习）':'显示译文'}}</button>
<article v-for="e in items" :key="e.id" class="example"><small>{{e.topic}} · 自编学习例句</small><p><strong>{{e.han}}</strong></p><p class="roman">{{e.roman}}</p><p v-if="visible">{{e.meaning}}</p></article>
<p v-if="!items.length">这个词暂无自编例句。可查官方有声词典，或请求 AI 生成待核查的例句。</p>
<button @click="emit('example-task')">用 AI 生成例句与解析</button>
<label for="personal-example">自己的例句 / 从资料记录的例句（请注明来源）</label><textarea id="personal-example" v-model="personal" maxlength="1000" rows="3" placeholder="闽南语、台罗、中文翻译、来源"></textarea>
<label for="study-note">个人笔记（最多 2000 字）</label><textarea id="study-note" v-model="note" maxlength="2000" rows="3"></textarea>
<button @click="emit('note',{note,personalExample:personal})">保存笔记和自己的例句</button>
<p class="muted">目前笔记、例句及复习记录仅保存在当前浏览器，登录后按账号隔离。</p>
</section>
<section class="panel"><h2>主动回忆与复习</h2><p>{{record?.status||'未学习'}} · 已复习 {{record?.reviews||0}} 次</p><p v-if="record?.dueAt">下次复习：{{new Date(record.dueAt).toLocaleString()}}</p><div class="controls"><button v-for="r in [{id:'again',label:'忘记'},{id:'hard',label:'困难'},{id:'good',label:'认识'},{id:'easy',label:'轻松'}]" :key="r.id" @click="emit('rate',r.id)">{{r.label}}</button></div><small>简易间隔重复：忘记后 10 分钟，其余根据上次间隔延长。非 FSRS。</small></section>
</template>
