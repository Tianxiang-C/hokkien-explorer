<script setup lang="ts">
import {ref,onMounted,watch,nextTick,computed} from 'vue'
import {renderSearchSuggestions} from './search-suggestions.mjs'
import {safeSourceUrl} from './web-search.mjs'
import MarkdownAnswer from './MarkdownAnswer.vue'
const props=defineProps<{reply:any,persistent?:boolean}>()
const host=ref<HTMLElement|null>(null),failed=ref(false),ready=ref(false)
const providerLabel=computed(()=>props.reply?.provider==='deepseek'?'DeepSeek':'Gemini')
const sources=computed(()=>(props.reply?.grounding?.sources||[]).filter((s:any)=>safeSourceUrl(s.url)))
async function render(){
 ready.value=false;failed.value=false
 await nextTick()
 if(!props.reply?.grounding?.suggestionHtml){ready.value=true;return}
 try{if(!host.value)throw Error('missing_host');renderSearchSuggestions(host.value,props.reply.grounding.suggestionHtml);ready.value=true}catch{failed.value=true}
}
onMounted(render);watch(()=>props.reply,render)
</script>
<template>
<section class="grounding-result" aria-label="联网核查结果">
 <div class="grounding-label"><strong>{{providerLabel}} · 联网核查</strong><small>{{reply.grounding.status==='sources-returned'?'收到检索来源 · 不代表每项结论已证实':reply.grounding.status==='no-sources'?'检测到检索信号，但未返回可核查来源':'未返回检索证据，无法确认实际联网'}}</small></div>
 <p v-if="failed" class="ai-error" role="alert">本次 Google 搜索建议未能安全展示，未显示检索回答。请重试或使用词典核查入口。</p>
 <template v-if="!failed">
  <MarkdownAnswer v-if="ready&&reply.provider==='deepseek'" :content="reply.text" :citations="reply.grounding.citations||[]" :sources="reply.grounding.sources||[]" /><div v-else-if="ready" class="grounding-text preserve">{{reply.text}}</div>
  <details v-if="ready&&sources.length" class="grounding-sources" open><summary>{{reply.provider==='deepseek'?'DeepSeek 返回的检索来源':'Google 返回的检索来源'}}（{{sources.length}}）</summary><p class="muted">这些是供应商实际返回的来源，并非从 AI 正文提取的链接。请打开原资料核对。</p><ol><li v-for="s in sources" :key="s.url"><a :href="s.url" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">{{s.title}}</a></li></ol></details>
  <div v-if="reply.grounding.suggestionHtml" ref="host" class="google-suggestion-host" aria-label="Google 搜索建议"></div>
 </template>
 <p v-if="reply.grounding.limited" class="muted">部分来源超出保存容量，未保留。</p><p class="muted">{{persistent?'联网问答 · 同供应商历史的一部分':'临时联网问答 · 不保存、不携带上下文。'}}</p>
</section>
</template>
