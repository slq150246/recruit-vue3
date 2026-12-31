<!--
  文件说明：忘记密码流程。
  依赖接口：resetPassword。
  关键方法：submit。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <AuthShell>
    <div class="form-head">
      <span class="eyebrow">SECURITY</span>
      <h2>找回账号密码</h2>
      <p>通过绑定手机号验证身份后重置密码。重置成功后，原有登录会话会失效。</p>
    </div>
    <el-form :model="form" label-position="top">
      <el-form-item label="手机号">
        <el-input v-model="form.phone" size="large" maxlength="11" placeholder="11 位手机号" :prefix-icon="Phone" />
      </el-form-item>
      <el-form-item label="短信验证码">
        <div class="code-row">
          <el-input v-model="form.smsCode" size="large" maxlength="6" placeholder="6 位验证码" />
          <SmsCodeButton :phone="form.phone" purpose="RESET_PASSWORD" />
        </div>
      </el-form-item>
      <el-form-item label="新密码">
        <el-input v-model="form.newPassword" size="large" type="password" show-password
                  placeholder="至少 8 位，包含字母和数字" :prefix-icon="Lock" />
      </el-form-item>
      <el-form-item label="确认新密码">
        <el-input v-model="form.confirmPassword" size="large" type="password" show-password
                  placeholder="再次输入新密码" :prefix-icon="Lock" />
      </el-form-item>
      <el-button class="submit-btn" type="primary" size="large" :loading="loading" @click="submit">重置密码</el-button>
    </el-form>
    <div class="switch-line">
      记起来了？
      <router-link to="/login">返回登录</router-link>
    </div>
  </AuthShell>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Lock, Phone } from '@element-plus/icons-vue'
import AuthShell from '../components/AuthShell.vue'
import SmsCodeButton from '../components/SmsCodeButton.vue'
import * as api from '../api'

const router = useRouter()
const loading = ref(false)
const form = reactive({ phone: '', smsCode: '', newPassword: '', confirmPassword: '' })

// 方法说明：发送/提交：submit 相关页面交互。
async function submit() {
  if (!/^1\d{10}$/.test(form.phone)) return ElMessage.warning('请输入正确的 11 位手机号')
  if (!/^\d{6}$/.test(form.smsCode)) return ElMessage.warning('请输入 6 位短信验证码')
  if (!form.newPassword || form.newPassword.length < 8 || !/[A-Za-z]/.test(form.newPassword) || !/\d/.test(form.newPassword)) {
    return ElMessage.warning('密码至少 8 位，且必须同时包含字母和数字')
  }
  if (form.newPassword !== form.confirmPassword) return ElMessage.warning('两次输入的新密码不一致')
  loading.value = true
  try {
    await api.resetPassword({ phone: form.phone, smsCode: form.smsCode, newPassword: form.newPassword })
    ElMessage.success('密码已重置，请使用新密码登录')
    router.push({ path: '/login', query: { phone: form.phone } })
  } catch (e) {
    ElMessage.error(e.message || '重置密码失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.form-head { margin-bottom: 22px; }
.form-head h2 { margin: 7px 0 6px; font-size: 28px; letter-spacing: -0.03em; color: #1e1b4b; }
.form-head p { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.7; }
.code-row { display: flex; gap: 10px; width: 100%; }
.code-row :deep(.el-input) { flex: 1; }
.submit-btn { width: 100%; height: 46px; margin-top: 4px; font-size: 15px; }
.switch-line { text-align: center; margin-top: 16px; font-size: 13px; color: var(--muted); }
.switch-line a { color: var(--brand); text-decoration: none; }
</style>
