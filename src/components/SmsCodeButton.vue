<!--
  文件说明：短信验证码发送按钮和倒计时。
  依赖接口：sendAccountSmsCode、sendSmsCode。
  关键方法：startCountdown、send。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <el-button plain round :loading="loading" :disabled="disabled || countdown > 0" @click="send">
    {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
  </el-button>
</template>

<script setup>
import { onUnmounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import * as api from '../api'

const props = defineProps({
  phone: { type: String, default: '' },
  purpose: { type: String, default: 'REGISTER' },
  scope: { type: String, default: 'public' },
  disabled: { type: Boolean, default: false }
})

const loading = ref(false)
const countdown = ref(0)
let timer = null

// 方法说明：处理：startCountdown 相关页面交互。
function startCountdown(seconds) {
  countdown.value = Number(seconds) || 60
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      countdown.value = 0
      clearInterval(timer)
      timer = null
    }
  }, 1000)
}

// 方法说明：发送/提交：send 相关页面交互。
async function send() {
  if (props.scope !== 'account' && !/^1\d{10}$/.test(props.phone || '')) {
    ElMessage.warning('请先输入正确的 11 位手机号')
    return
  }
  loading.value = true
  try {
    const result = props.scope === 'account'
      ? await api.sendAccountSmsCode(props.purpose)
      : await api.sendSmsCode(props.phone, props.purpose)
    startCountdown(result?.cooldownSeconds || 60)
    ElMessage.success(result?.devCode
      ? `验证码已发送（开发模式：${result.devCode}）`
      : '验证码已发送，请注意查收短信')
  } catch (e) {
    ElMessage.error(e.message || '验证码发送失败')
  } finally {
    loading.value = false
  }
}

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>
