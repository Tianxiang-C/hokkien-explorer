<script setup lang="ts">
import {exampleAlreadySaved} from './ai-examples.mjs'
defineProps<{examples:any[],saved:any[],disabled:boolean}>()
const emit=defineEmits(['collect'])
</script>
<template>
<div class="ai-example-results">
 <h3>可收藏的例句（{{examples.length}}）</h3>
 <p class="muted">AI 生成，尚未审校。请核查用法及台罗读音。</p>
 <article v-for="(e,i) in examples" :key="i" class="example">
  <small>例句 {{i+1}} · AI 生成 · 待核查</small>
  <p><strong>{{e.han}}</strong></p>
  <p v-if="e.roman" class="roman">{{e.roman}}</p>
  <p><small>普通话：</small>{{e.meaning}}</p>
  <p v-if="e.topic">场景：{{e.topic}}</p>
  <p v-if="e.grammar">语法：{{e.grammar}}</p>
  <button @click="emit('collect',e)" :disabled="disabled||saved.length>=30||exampleAlreadySaved(saved,e)">{{exampleAlreadySaved(saved,e)?'已收藏':'收藏例句'}}</button>
 </article>
</div>
</template>
