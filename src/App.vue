<!--
  文件说明：前端模块：App.vue。负责对应页面或公共能力。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <router-view />
</template>

<script setup>
import { onMounted } from 'vue'
import { useDictionaryStore } from './stores/dictionary'

const dictionary = useDictionaryStore()
onMounted(() => dictionary.load())
</script>
