<!--
  文件说明：按省份分组的城市下拉选择。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <el-select
    v-model="value"
    filterable
    :clearable="clearable"
    :multiple="multiple"
    :disabled="disabled"
    :placeholder="placeholder"
    :size="size"
    :style="selectStyle"
  >
    <el-option-group v-for="group in CITY_GROUPS" :key="group.province" :label="group.province">
      <el-option v-for="city in group.cities" :key="city" :label="city" :value="city" />
    </el-option-group>
  </el-select>
</template>

<script setup>
import { computed } from 'vue'
import { CITY_GROUPS } from '../utils/chinaCities'

const props = defineProps({
  modelValue: { type: [String, Array], default: '' },
  placeholder: { type: String, default: '请选择城市' },
  multiple: { type: Boolean, default: false },
  clearable: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: 'default' },
  selectStyle: { type: [String, Object], default: undefined }
})
const emit = defineEmits(['update:modelValue'])

const value = computed({
  get: () => props.modelValue,
  set: (next) => emit('update:modelValue', next)
})
</script>
