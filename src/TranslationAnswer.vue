<script setup>
import {computed,onMounted,onUnmounted,ref} from 'vue'
import {localHokkienVoice,parseTranslation} from './translation.mjs'
import MarkdownAnswer from './MarkdownAnswer.vue'

const props = defineProps({content:{type:String,required:true}})
const result = computed(() => parseTranslation(props.content))
const speech = window.speechSynthesis
const voice = ref(null)
const status = ref('')
let utterance
const playing = ref(false)
function updateVoices() {
 voice.value = localHokkienVoice(speech?.getVoices() ?? []) ?? null
}
function stop() {
 if (!utterance) return
 utterance.onend = utterance.onerror = null
 utterance = null
 speech.cancel()
 playing.value = false
 status.value = ''
}
function play() {
 updateVoices()
 if (!voice.value || !result.value) return
 stop()
 const next = new SpeechSynthesisUtterance(result.value.tailo)
 next.voice = voice.value
 next.lang = voice.value.lang
 utterance = next
 playing.value = true
 next.onend = () => {utterance = null; playing.value = false; status.value = ''}
 next.onerror = () => {utterance = null; playing.value = false; status.value = '本机语音播放失败。'}
 status.value = '正在播放整句…'
 speech.speak(next)
}
onMounted(() => {
 updateVoices()
 speech?.addEventListener('voiceschanged',updateVoices)
})
onUnmounted(() => {
 stop()
 speech?.removeEventListener('voiceschanged',updateVoices)
})
</script>

<template>
 <div v-if="result">
  <p class="preserve"><strong>{{result.hanji}}</strong></p>
  <p class="roman preserve" lang="nan-Latn">{{result.tailo}}</p>
  <small>台罗采用词典本调，AI 译文及读音待核查。</small>
  <div v-if="voice" class="controls">
   <button type="button" @click="play">播放整句 · 本机合成</button>
   <button v-if="playing" type="button" @click="stop">停止</button>
  </div>
  <p v-else class="muted">本机浏览器未提供台湾闽南语语音。可手动复制台罗，到 <a href="https://taigi.anatomind.com/convert/" target="_blank" rel="noopener noreferrer">写台文试听（非商业用途） ↗</a>。</p>
  <p v-if="status" role="status">{{status}}</p>
 </div>
 <template v-else>
  <p role="status">本次未收到可解析的台湾闽南语译文与台罗。</p>
  <MarkdownAnswer :content="content" />
 </template>
</template>
