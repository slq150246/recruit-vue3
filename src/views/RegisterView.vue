<!--
  文件说明：注册页：求职者、企业管理员和招聘 HR 分流。
  依赖接口：register。
  关键方法：handleRegister。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <AuthShell>
    <div class="form-head">
      <span class="eyebrow">JOIN US</span>
      <h2>创建真聘账号</h2>
      <p>求职者或招聘者都可以免费注册。</p>
    </div>

    <el-form :model="form" label-position="top">
      <el-form-item label="注册身份">
        <el-radio-group v-model="form.userType" class="role-switch">
          <el-radio-button value="CANDIDATE">我是求职者</el-radio-button>
          <el-radio-button value="RECRUITER">我是招聘者</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="手机号">
        <el-input v-model="form.phone" size="large" maxlength="11" placeholder="11 位手机号" :prefix-icon="Phone" />
      </el-form-item>
      <el-form-item label="短信验证码">
        <div class="code-row">
          <el-input v-model="form.smsCode" size="large" maxlength="6" placeholder="6 位验证码" />
          <SmsCodeButton :phone="form.phone" purpose="REGISTER" />
        </div>
      </el-form-item>
      <el-form-item label="昵称">
        <el-input v-model="form.nickname" size="large" placeholder="用于展示的昵称" :prefix-icon="User" />
      </el-form-item>
      <template v-if="form.userType === 'RECRUITER'">
        <el-form-item label="招聘者类型">
          <el-radio-group v-model="form.companyMode" class="role-switch">
            <el-radio-button value="ADMIN">企业管理员</el-radio-button>
            <el-radio-button value="HR">招聘 HR</el-radio-button>
          </el-radio-group>
          <div class="muted" style="font-size: 12px; margin-top: 4px">
            企业管理员负责创建公司和企业认证；招聘 HR 必须使用公司邀请码加入已有公司。
          </div>
        </el-form-item>
        <el-form-item v-if="form.companyMode === 'ADMIN'" label="公司名称（创建新公司）">
          <el-input v-model="form.companyName" size="large" placeholder="填写你的公司名称" :prefix-icon="OfficeBuilding" />
        </el-form-item>
        <el-form-item v-else label="公司邀请码（加入已有公司）">
          <el-input v-model="form.inviteCode" size="large" maxlength="32" placeholder="向公司企业管理员获取邀请码" />
          <div class="muted" style="font-size: 12px; margin-top: 4px">
            提交后由企业管理员激活账号，激活后才能发布岗位、沟通候选人和发起面试。
          </div>
        </el-form-item>
      </template>
      <el-form-item label="密码">
        <el-input v-model="form.password" size="large" type="password" show-password
                  placeholder="至少 8 位，包含字母和数字" :prefix-icon="Lock" />
      </el-form-item>
      <el-form-item label="确认密码">
        <el-input v-model="form.confirmPassword" size="large" type="password" show-password placeholder="再次输入密码" :prefix-icon="Lock" />
      </el-form-item>
      <el-form-item>
        <el-checkbox v-model="form.agreed">
          我已阅读并同意
          <router-link to="/terms" target="_blank">《用户协议》</router-link>
          和
          <router-link to="/privacy" target="_blank">《隐私政策》</router-link>
        </el-checkbox>
      </el-form-item>
      <el-button class="register-btn" type="primary" size="large" :loading="loading" @click="handleRegister">注册</el-button>
    </el-form>

    <div class="switch-line">
      已有账号？
      <router-link to="/login">去登录</router-link>
    </div>
  </AuthShell>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Phone, User, Lock, OfficeBuilding } from '@element-plus/icons-vue'
import AuthShell from '../components/AuthShell.vue'
import SmsCodeButton from '../components/SmsCodeButton.vue'
import * as api from '../api'

const router = useRouter()
const loading = ref(false)
const form = reactive({
  phone: '',
  smsCode: '',
  nickname: '',
  password: '',
  confirmPassword: '',
  agreed: false,
  userType: 'CANDIDATE',
  companyName: '',
  inviteCode: '',
  companyMode: 'ADMIN'
})

// 方法说明：保存/处理：handleRegister 相关页面交互。
async function handleRegister() {
  if (!/^1\d{10}$/.test(form.phone)) {
    ElMessage.warning('请输入正确的 11 位手机号')
    return
  }
  if (!/^\d{6}$/.test(form.smsCode)) {
    ElMessage.warning('请输入 6 位短信验证码')
    return
  }
  if (!form.password || form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
    ElMessage.warning('密码至少 8 位，且必须同时包含字母和数字')
    return
  }
  if (form.password !== form.confirmPassword) {
    ElMessage.warning('两次输入的密码不一致')
    return
  }
  if (!form.agreed) {
    ElMessage.warning('请先阅读并同意用户协议和隐私政策')
    return
  }
  if (form.userType === 'RECRUITER') {
    if (form.companyMode === 'ADMIN' && !form.companyName.trim()) {
      ElMessage.warning('企业管理员注册请填写公司名称')
      return
    }
    if (form.companyMode === 'HR' && !form.inviteCode.trim()) {
      ElMessage.warning('招聘 HR 注册请填写公司邀请码')
      return
    }
  }
  loading.value = true
  try {
    const registered = await api.register({
      phone: form.phone,
      nickname: form.nickname,
      password: form.password,
      userType: form.userType,
      companyName: form.userType === 'RECRUITER' && form.companyMode === 'ADMIN' ? form.companyName : '',
      inviteCode: form.userType === 'RECRUITER' && form.companyMode === 'HR' ? form.inviteCode : '',
      companyMode: form.userType === 'RECRUITER' ? form.companyMode : '',
      smsCode: form.smsCode,
      agreed: form.agreed
    })
    if (registered.status === 'PENDING') {
      ElMessage.success('已提交加入公司申请，等待企业管理员激活后再登录')
    } else {
      ElMessage.success('注册成功，请登录')
    }
    router.push({ path: '/login', query: { phone: form.phone } })
  } catch (e) {
    ElMessage.error(e.message || '注册失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.form-head {
  margin-bottom: 22px;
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
.code-row {
  display: flex;
  gap: 10px;
  width: 100%;
}
.code-row :deep(.el-input) {
  flex: 1;
}
.role-switch {
  width: 100%;
}
.role-switch :deep(.el-radio-button) {
  flex: 1;
  width: 50%;
}
.role-switch :deep(.el-radio-button__inner) {
  width: 100%;
  height: 40px;
  line-height: 20px;
  border-radius: 12px 0 0 12px;
}
.role-switch :deep(.el-radio-button:last-child .el-radio-button__inner) {
  border-radius: 0 12px 12px 0;
}
.register-btn {
  width: 100%;
  height: 46px;
  margin-top: 4px;
  font-size: 15px;
}
.switch-line {
  text-align: center;
  margin-top: 16px;
  font-size: 13px;
  color: var(--muted);
}
</style>
