<!--
  文件说明：登录页。
  关键方法：fill、handleLogin。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <AuthShell>
    <div class="form-head">
      <span class="eyebrow">WELCOME BACK</span>
      <h2>登录真聘</h2>
      <p>回到真实、透明、值得回复的招聘现场。</p>
    </div>

    <el-form :model="form" label-position="top" @submit.prevent="handleLogin">
      <el-form-item label="手机号">
        <el-input v-model="form.phone" size="large" maxlength="11" placeholder="请输入手机号" :prefix-icon="Phone" @keyup.enter="handleLogin" />
      </el-form-item>
      <el-form-item label="密码">
        <el-input v-model="form.password" size="large" type="password" show-password placeholder="请输入密码" :prefix-icon="Lock" @keyup.enter="handleLogin" />
      </el-form-item>
      <div class="forgot-line">
        <router-link to="/forgot-password">忘记密码？</router-link>
      </div>
      <el-button class="login-btn" type="primary" size="large" :loading="loading" @click="handleLogin">登录</el-button>
    </el-form>

    <div class="switch-line">
      还没有账号？
      <router-link to="/register">立即注册</router-link>
    </div>

    <div class="demo-box">
      <div class="demo-title"><b>演示账号</b>（密码均为 123456）</div>
      <div>求职者：13800000001（求职者A）/ 13800000006（求职者B）</div>
      <div>招聘者：13800000002（账号名：星河科技，管理员）/ 13800000004（账号名：星河HR，普通成员）/ 13800000003（账号名：云帆人力，管理员）</div>
      <div>平台管理员：13800000000</div>
      <div class="demo-actions">
        <el-button size="small" round @click="fill('13800000001')">填求职者A</el-button>
        <el-button size="small" round @click="fill('13800000006')">填求职者B</el-button>
        <el-button size="small" round @click="fill('13800000002')">填星河管理员</el-button>
        <el-button size="small" round @click="fill('13800000004')">填星河HR</el-button>
        <el-button size="small" round @click="fill('13800000003')">填云帆管理员</el-button>
        <el-button size="small" round @click="fill('13800000000')">填管理员</el-button>
      </div>
    </div>
  </AuthShell>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Phone, Lock } from '@element-plus/icons-vue'
import AuthShell from '../components/AuthShell.vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const loading = ref(false)
const form = reactive({ phone: String(route.query.phone || ''), password: '' })

// 方法说明：处理：fill 相关页面交互。
function fill(phone) {
  form.phone = phone
  form.password = '123456'
}

// 方法说明：保存/处理：handleLogin 相关页面交互。
async function handleLogin() {
  if (!form.phone || !form.password) {
    ElMessage.warning('请输入手机号和密码')
    return
  }
  loading.value = true
  try {
    await auth.login(form.phone, form.password)
    ElMessage.success('登录成功')
    const redirect = route.query.redirect
    if (redirect && typeof redirect === 'string' && redirect.startsWith('/')) {
      router.push(redirect)
    } else {
      router.push(auth.homePath)
    }
  } catch (e) {
    ElMessage.error(e.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.form-head {
  margin-bottom: 26px;
}
.form-head h2 {
  margin: 7px 0 6px;
  font-size: 28px;
  letter-spacing: -0.03em;
  color: #1e1b4b;
}
.form-head p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}
.forgot-line {
  text-align: right;
  margin: -6px 0 12px;
  font-size: 12px;
}
.forgot-line a,
.switch-line a {
  color: var(--brand);
  text-decoration: none;
}
.login-btn {
  width: 100%;
  height: 46px;
  margin-top: 4px;
  font-size: 15px;
  letter-spacing: 0.02em;
}
.switch-line {
  text-align: center;
  margin-top: 16px;
  font-size: 13px;
  color: var(--muted);
}
.demo-title {
  margin-bottom: 4px;
  color: #475569;
}
</style>
