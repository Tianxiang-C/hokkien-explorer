<script setup>
import {ref} from 'vue'

defineProps({src:{type:String,required:true},label:{type:String,required:true}})
const failed = ref(false)
</script>

<template>
 <div class="controls">
  <audio :src="src" :aria-label="label" preload="none" controls @error="failed=true"></audio>
  <small v-if="failed" role="status">录音暂未能播放，可到官方词条听取。</small>
 </div>
</template>
