<!--
  文件说明：企业 Logo 展示组件。
  关键方法：text。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="company-logo" :class="[toneClass, { big: size === 'large' }]">
    <img v-if="logoUrl" :src="logoUrl" :alt="name" />
    <span v-else>{{ initial }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, default: '企业' },
  logoUrl: { type: String, default: '' },
  size: { type: String, default: 'normal' }
})

const initial = computed(() => {
  // 方法说明：处理：text 相关页面交互。
  const text = (props.name || '企').trim()
  return text.slice(0, 1).toUpperCase()
})

const toneClass = computed(() => {
  const text = props.name || '企业'
  let hash = 0
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash + text.charCodeAt(i)) % 4
  }
  return `logo-tone-${hash + 1}`
})
</script>
