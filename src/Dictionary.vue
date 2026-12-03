<script setup lang="ts">
import {ref,shallowRef,computed} from 'vue'
import {validateDataset,findEntries} from './dictionary.mjs'
const emit=defineEmits(['select','loaded'])
const data=shallowRef<any>(null),query=ref(''),state=ref('idle')
const results=computed(()=>findEntries(data.value?.entries||[],query.value))
async function load(){
 if(state.value==='loading')return
 state.value='loading'
 try{const r=await fetch(import.meta.env.BASE_URL+'data/itaigi.json');if(!r.ok)throw Error('unavailable');data.value=validateDataset(await r.json());state.value='ready';emit('loaded',data.value.entries)}catch{state.value='error'}
}
</script>
<template>
<section class="panel"><h2>扩展词典</h2><p class="muted">iTaigi 华台辞典（CC0），不是词频表。点击结果可交给 AI 探索。</p>
<button v-if="state!=='ready'" @click="load" :disabled="state==='loading'">{{state==='loading'?'载入中…':'载入词典'}}</button>
<p v-if="state==='error'" role="status">词典文件尚未生成或载入失败。基础词汇仍可使用。</p>
<template v-if="state==='ready'"><p>{{data.count}} 条源记录 · 搜索最多显示 60 条</p><label for="extended-search">汉字、台罗、普通话对应词</label><input id="extended-search" v-model="query" placeholder="输入词汇开始检索"><div class="words"><button v-for="w in results" :key="w.id" class="word" @click="emit('select',w)"><strong>{{w.traditional||w.roman}}</strong><span>{{w.roman}}</span><small>{{w.meaning}}</small></button></div><p v-if="query.trim()&&!results.length">没有匹配词汇。</p></template>
<a href="https://github.com/ChhoeTaigi/ChhoeTaigiDatabase" target="_blank" rel="noopener noreferrer">数据来源与授权 ↗</a></section>
</template>
