<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { words, searchWords, providers, tasks, buildPrompt } from './core.mjs'
const query=ref(''), category=ref('全部'), onlySaved=ref(false)
const selected=ref(words[0]), provider=ref('chatgpt-plan'), task=ref(tasks[0]), question=ref('')
const notice=ref('')
const storageKey='hokkien-explorer:bookmarks:v1'
function readSaved():string[]{try {const v=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'&&words.some(w=>w.id===x)):[]}catch{return []}}
const saved=ref<string[]>(readSaved())
watch(saved,v=>{try{localStorage.setItem(storageKey,JSON.stringify(v))}catch{notice.value='本地存储不可用，请导出收藏。'}},{deep:true})
const categories=['全部',...new Set(words.map(w=>w.category))]
const results=computed(()=>searchWords(query.value,category.value).filter(w=>!onlySaved.value||saved.value.includes(w.id)))
const prompt=computed(()=>buildPrompt(selected.value,task.value,question.value))
const currentProvider=computed(()=>providers.find(p=>p.id===provider.value))
function toggle(){const id=selected.value.id;saved.value=saved.value.includes(id)?saved.value.filter(x=>x!==id):[...saved.value,id]}
function random(){const pool=results.value.filter(w=>w.id!==selected.value.id);if(pool.length)selected.value=pool[Math.floor(Math.random()*pool.length)]}
async function copy(){try{await navigator.clipboard.writeText(prompt.value);notice.value='已复制学习提示。'}catch{notice.value='复制失败，请手动选择下方提示。'}}
function exportSaved(){const blob=new Blob([JSON.stringify({version:1,bookmarks:saved.value},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='hokkien-bookmarks.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
</script>
<template>
<header><div><small>HOKKIEN EXPLORER · v0.1 开发预览</small><h1>闽南语探索</h1><p>从一个词开始，理解一种语言。</p></div><div class="account">游客模式<br><small>账号登录与云同步尚未启用</small></div></header>
<main>
<section class="banner">台湾台语 · 独立编写的 18 个示例词，非正式词频表。完整词典、真人音频和云同步待接入。</section>
<div class="layout">
<section class="panel"><h2>词汇探索</h2><label for="q">搜索汉字、台罗或释义</label><input id="q" v-model="query" placeholder="例如：知影 / tsai-iann" />
<div class="controls"><select v-model="category" aria-label="词汇类别"><option v-for="c in categories" :key="c">{{c}}</option></select><button @click="random" :disabled="results.length<2">随机探索</button></div>
<label class="inline"><input type="checkbox" v-model="onlySaved"> 只看收藏（{{saved.length}}）</label>
<p v-if="!results.length">没有匹配词汇。</p>
<div class="words"><button v-for="w in results" :key="w.id" class="word" :class="{active:selected.id===w.id}" :aria-pressed="selected.id===w.id" @click="selected=w;notice=''"><strong>{{w.traditional}}</strong><span>{{w.roman}}</span><small>{{w.meaning}}</small></button></div>
<button @click="exportSaved">导出收藏 JSON</button></section>
<div class="right"><section class="panel"><div class="controls"><small>{{selected.category}} · 台湾台语</small><button @click="toggle">{{saved.includes(selected.id)?'取消收藏':'收藏词汇'}}</button></div><h2 class="headword">{{selected.traditional}}</h2><p class="roman">{{selected.roman}}</p><p>{{selected.meaning}}</p><a href="https://sutian.moe.edu.tw/zh-hant/" target="_blank" rel="noopener noreferrer">前往官方有声词典核查发音和用法 ↗</a></section>
<section class="panel"><h2>AI 学习助手</h2><p class="muted">直接模型调用尚未开放。可复制带有当前词条的提示，手动交给自己的 ChatGPT 或其他 AI。</p>
<label for="provider">计划接入的 AI 服务</label><select id="provider" v-model="provider"><option v-for="p in providers" :key="p.id" :value="p.id">{{p.label}} · {{p.billing}}</option></select><small>{{currentProvider?.status==='experimental'?'订阅授权待验证，不代表已经连接。':'API 接入尚未完成。'}}</small>
<label for="task">学习任务</label><select id="task" v-model="task"><option v-for="t in tasks" :key="t">{{t}}</option></select>
<label for="question">补充问题（可选）</label><textarea id="question" v-model="question" maxlength="2000" rows="2"></textarea>
<label for="prompt">生成的学习提示</label><textarea id="prompt" :value="prompt" readonly rows="7"></textarea>
<div class="controls"><button class="primary" @click="copy">复制提示</button><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">打开 ChatGPT ↗</a></div><p role="status">{{notice}}</p></section></div>
</div></main><footer>开源开发预览 · 学习记录保存在当前浏览器 · 不收集 API Key</footer>
</template>
