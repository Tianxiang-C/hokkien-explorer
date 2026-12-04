<script setup>
import {computed,ref,shallowRef,watch} from 'vue'
import {validateOfficial,officialIndex,searchOfficial,officialEntryUrl,OFFICIAL_LICENSE,OFFICIAL_COPYRIGHT,OFFICIAL_DOWNLOAD,OFFICIAL_ODS} from './official-dictionary.mjs'
const props=defineProps({word:{type:Object,required:true},query:{type:String,default:''}})
const opened=ref(false),phase=ref('idle'),search=ref(''),index=shallowRef([]),metadata=shallowRef(null),chosen=ref('')
const results=computed(()=>searchOfficial(index.value,search.value))
const detail=computed(()=>results.value.find(x=>x.word.詞目id===chosen.value)||results.value[0])
watch(search,()=>{chosen.value=''})
async function load(){
 if(phase.value==='loading'||phase.value==='ready')return
 phase.value='loading'
 try{
  const r=await fetch(new URL('data/official-dictionary.json',document.baseURI),{redirect:'error',signal:AbortSignal.timeout(30000)})
  if(!r.ok||!r.headers.get('Content-Type')?.includes('json'))throw Error('unavailable')
  const data=validateOfficial(await r.json())
  index.value=officialIndex(data);metadata.value={counts:data.counts,snapshot:data.snapshot};phase.value='ready'
 }catch{phase.value='error'}
}
function useWord(){search.value=props.word.roman||props.word.traditional||''}
function toggle(){opened.value=!opened.value;if(opened.value){if(!search.value)useWord();void load()}}
watch(()=>props.word.id,()=>{if(opened.value)useWord()})
</script>
<template>
<section class="panel detail-fold">
<button class="fold-heading" @click="toggle" :aria-expanded="opened" aria-controls="official-dictionary"><span>官方词典原文 <small>释义 · 词性 · 例句</small></span><span aria-hidden="true">{{opened?'−':'+'}}</span></button>
<div id="official-dictionary" v-if="opened" class="fold-content">
<p><strong>教育部《臺灣台語常用詞辭典》</strong></p>
<p class="muted">原始文字按词目 ID、义项 ID 与例句顺序关联。仅格式转换；保留繁体、台罗、原始译文与编号。检索结果是候选，不自动认定为当前学习词条的相同读音或义项。本区只读，不自动发给 AI，不暗示官方认可本站。</p>
<div class="controls"><a :href="OFFICIAL_COPYRIGHT" target="_blank" rel="noopener noreferrer">版权声明 ↗</a><a :href="OFFICIAL_LICENSE" target="_blank" rel="noopener noreferrer">CC BY-ND 3.0 TW ↗</a><a :href="OFFICIAL_DOWNLOAD" target="_blank" rel="noopener noreferrer">官方原始下载 ↗</a><a :href="OFFICIAL_ODS" target="_blank" rel="noopener noreferrer">原始 ODS 文件 ↗</a></div>
<p v-if="metadata" class="muted">2026-12-04 获取的原始 ODS 快照 · {{metadata.counts.詞目.toLocaleString()}} 词目 · {{metadata.counts.義項.toLocaleString()}} 义项 · {{metadata.counts.例句.toLocaleString()}} 例句记录。暂未导入其他辅助表与录音。</p>
<label for="official-query">查官方原文（汉字、台罗、释义）</label><input id="official-query" v-model="search" maxlength="150" placeholder="例如：知影 / tsai-iann / 知道">
<div class="controls"><button @click="useWord">查当前词读音</button><button v-if="query.trim()" @click="search=query">查探索输入</button><button v-if="phase==='error'" @click="load">重试载入</button></div>
<p v-if="phase==='loading'" role="status">正在载入官方原文…</p><p v-else-if="phase==='error'" role="status">官方原文暂不可用，请使用官方查询入口。原词典及学习记录不受影响。</p>
<template v-else-if="phase==='ready'"><p class="muted">{{search.trim()?('显示 '+results.length+' 个候选（最多 30 条）'):'输入关键词开始查询。'}}</p>
<div v-if="results.length" class="words"><button v-for="item in results" :key="item.word.詞目id" class="word" :class="{active:detail?.word.詞目id===item.word.詞目id}" :aria-pressed="detail?.word.詞目id===item.word.詞目id" @click="chosen=item.word.詞目id"><strong>{{item.word.漢字||item.word.羅馬字}}</strong><span class="roman">{{item.word.羅馬字}}</span><small>{{item.word.詞目類型}} · #{{item.word.詞目id}}</small></button></div>
<article v-if="detail" class="example"><small>官方原文 · 词目 ID {{detail.word.詞目id}} · CC BY-ND 3.0 TW</small><h3>{{detail.word.漢字||detail.word.羅馬字}}</h3><p class="roman">{{detail.word.羅馬字}}</p><p v-if="detail.word.分類">{{detail.word.分類}}</p><a :href="officialEntryUrl(detail.word)" target="_blank" rel="noopener noreferrer">官方词条与真人录音 ↗</a>
<p v-if="!detail.senses.length" class="muted">原始词目没有关联义项，请到官方词典核查。</p>
<section v-for="(s,i) in detail.senses" :key="s.sense.義項id" class="example"><small>义项 {{i+1}} · ID {{s.sense.義項id}}<template v-if="s.sense.詞性"> · {{s.sense.詞性}}</template></small><p class="preserve">{{s.sense.解說}}</p>
<div v-for="e in s.examples" :key="e.例句順序" class="example"><small>官方例句 · {{e.例句順序}}</small><p class="preserve"><strong>{{e.漢字}}</strong></p><p class="roman preserve">{{e.羅馬字}}</p><p class="preserve">{{e.華語}}</p></div></section>
</article><p v-if="search.trim()&&!results.length">未找到匹配的官方词条，可更换读音、汉字或释义关键词。</p></template>
</div></section>
</template>
