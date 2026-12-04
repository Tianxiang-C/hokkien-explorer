<script setup>
import {computed,ref,shallowRef} from 'vue'
import {validateReference,referenceIndex,searchReference,REFERENCE_URL,REFERENCE_LICENSE} from './reference.mjs'
const props=defineProps({word:{type:Object,required:true},query:{type:String,default:''}})
const opened=ref(false),phase=ref('idle'),search=ref(''),index=shallowRef([]),metadata=shallowRef(null)
const results=computed(()=>searchReference(index.value,search.value))
async function load(){
 if(phase.value==='loading'||phase.value==='ready')return
 phase.value='loading'
 try{
  const r=await fetch(new URL('data/basic-vocabulary-1956.json',document.baseURI),{redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!r.ok||!r.headers.get('Content-Type')?.includes('json'))throw Error('unavailable')
  const data=validateReference(await r.json())
  index.value=referenceIndex(data);metadata.value={count:data.count,attribution:data.attribution};phase.value='ready'
 }catch{phase.value='error'}
}
function toggle(){opened.value=!opened.value;if(opened.value){if(!search.value)search.value=props.query||props.word.roman||props.word.traditional||'';void load()}}
function useWord(){search.value=props.word.roman||props.word.traditional||''}
const fields=[['KipUnicodeOthers','其他台罗读法'],['PojUnicodeOthers','其他白话字读法'],['EngBun','英文对应'],['KaisoehEngbun','英文说明'],['NounClassifier','量词'],['LesuPoj','例词（白话字）'],['Opposite','反义词'],['LekuPoj','原始例句（白话字）'],['LekuHoabun','原始普通话译文'],['LekuEngbun','原始英文译文'],['Confer','参照']]
</script>
<template>
<section class="panel detail-fold">
<button class="fold-heading" @click="toggle" :aria-expanded="opened" aria-controls="historical-reference"><span>历史教材参考 <small>1956 · CC BY-SA 4.0</small></span><span aria-hidden="true">{{opened?'−':'+'}}</span></button>
<div id="historical-reference" v-if="opened" class="fold-content">
<p><strong>《台灣白話基礎語句》</strong>（1956）</p>
<p class="muted">独立历史教学资料，并非现代官方规范词典。保留原始白话字、台罗、译文和例句；可能包含时代用语、异读或过时语境。检索命中不等同于当前词条已核实。原始例句和译文分别展示，不自行拆分或配对。</p>
<div class="controls"><a :href="REFERENCE_URL" target="_blank" rel="noopener noreferrer">原始数据 ↗</a><a :href="REFERENCE_LICENSE" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0 ↗</a></div>
<p v-if="metadata" class="muted">{{metadata.attribution}} CSV 转 JSON，原文未改写；共 {{metadata.count}} 条。本站非原出版者或官方服务。</p>
<label for="historical-query">查历史教材（普通话、台罗、白话字）</label><input id="historical-query" v-model="search" maxlength="150" placeholder="例如：知道 / tsai-iann">
<div class="controls"><button @click="useWord">查当前词读音</button><button v-if="query.trim()" @click="search=query">查探索输入</button><button v-if="phase==='error'" @click="load">重试载入</button></div>
<p v-if="phase==='loading'" role="status">正在载入独立教材…</p><p v-else-if="phase==='error'" role="status">教材暂不可用，原词典和学习记录不受影响。</p>
<template v-else-if="phase==='ready'"><p class="muted">{{search.trim()?('显示 '+results.length+' 条（最多 20 条）'):'输入关键词开始查询。'}} 本区仅供阅读，不自动收藏或发送给 AI。</p>
<article v-for="r in results" :key="r.DictWordID" class="example">
<small>历史教材 · 原条目 {{r.DictWordID}}<template v-if="r.PageNumber"> · 原册页码 {{r.PageNumber}}</template> · CC BY-SA 4.0</small>
<p><strong class="roman">{{r.KipUnicode||r.PojUnicode}}</strong></p><p v-if="r.PojUnicode">白话字：{{r.PojUnicode}}</p><p v-if="r.HoaBun" class="preserve">普通话对应：{{r.HoaBun}}</p>
<template v-for="[key,label] in fields" :key="key"><div v-if="r[key]"><small>{{label}}</small><p class="preserve">{{r[key]}}</p></div></template>
</article><p v-if="search.trim()&&!results.length">没有匹配的历史教材条目，不代表现代闽南语没有该表达。</p></template>
</div></section>
</template>
