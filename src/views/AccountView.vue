<!--
  文件说明：账号安全页：修改密码、短信验证、注销账号、个人数据导出。
  依赖接口：changePassword、exportAccount、deleteAccount。
  关键方法：validPassword、changePassword、exportData、deleteAccount。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page account-page">
    <div class="page-head">
      <div>
        <div class="eyebrow"><el-icon><Setting /></el-icon> 账号与安全</div>
        <h2 class="page-title">账号安全</h2>
        <div class="muted">管理登录密码、个人数据导出和账号注销。</div>
      </div>
    </div>

    <div class="account-grid">
      <div class="account-main">
        <el-card shadow="never" class="account-card">
          <template #header>
            <div class="card-head">
              <b>登录账号</b>
              <span class="muted">当前角色：{{ roleLabel }}</span>
            </div>
          </template>
          <div class="account-info">
            <div class="info-item"><span>手机号</span><b>{{ auth.user?.phone || '—' }}</b></div>
            <div class="info-item"><span>昵称</span><b>{{ auth.user?.nickname || '—' }}</b></div>
            <div class="info-item"><span>账号状态</span><b>正常使用</b></div>
          </div>
        </el-card>

        <el-card shadow="never" class="account-card">
          <template #header>
            <div class="card-head">
              <b>修改密码</b>
              <span class="muted">修改成功后，其他已登录会话会失效</span>
            </div>
          </template>
          <el-form :model="passwordForm" label-position="top">
            <el-form-item label="原密码">
              <el-input v-model="passwordForm.oldPassword" type="password" show-password placeholder="请输入原密码" />
            </el-form-item>
            <el-form-item label="新密码">
              <el-input v-model="passwordForm.newPassword" type="password" show-password
                        placeholder="至少 8 位，包含字母和数字" />
            </el-form-item>
            <el-form-item label="确认新密码">
              <el-input v-model="passwordForm.confirmPassword" type="password" show-password placeholder="再次输入新密码" />
            </el-form-item>
            <el-button type="primary" round :loading="changing" @click="changePassword">修改密码</el-button>
          </el-form>
        </el-card>

        <template v-if="auth.role === 'CANDIDATE'">
          <el-card shadow="never" class="account-card">
            <template #header>
              <div class="card-head">
                <b>个人数据</b>
                <span class="muted">导出个人账号、简历、偏好、投递和沟通数据</span>
              </div>
            </template>
            <div class="data-row">
              <div>
                <b>导出我的数据</b>
                <div class="muted">下载 JSON 文件，包含账号基础信息、在线简历、简历版本、附件信息、偏好、投递、面试、会话、通知和举报记录。</div>
              </div>
              <el-button round :loading="exporting" @click="exportData">导出数据</el-button>
            </div>
          </el-card>
        </template>

        <el-card shadow="never" class="account-card danger-card">
            <template #header>
              <div class="card-head">
                <b>注销账号</b>
                <span class="muted">注销后无法恢复</span>
              </div>
            </template>
            <div class="muted danger-tip">{{ deleteTip }}</div>
            <el-form :model="deleteForm" label-position="top" class="delete-form">
              <el-form-item label="登录密码">
                <el-input v-model="deleteForm.password" type="password" show-password placeholder="请输入当前登录密码" />
              </el-form-item>
              <el-form-item label="短信验证码">
                <div class="code-row">
                  <el-input v-model="deleteForm.smsCode" maxlength="6" placeholder="6 位验证码" />
                  <SmsCodeButton scope="account" purpose="DELETE_ACCOUNT" />
                </div>
              </el-form-item>
              <el-button type="danger" round :loading="deleting" @click="deleteAccount">确认注销账号</el-button>
            </el-form>
          </el-card>
      </div>

      <aside class="account-side">
        <el-card shadow="never" class="account-card">
          <template #header><b>法律与隐私</b></template>
          <div class="legal-links">
            <router-link to="/terms">用户协议</router-link>
            <router-link to="/privacy">隐私政策</router-link>
          </div>
          <div class="muted">请定期查看协议和隐私政策更新。</div>
        </el-card>
        <el-card shadow="never" class="account-card">
          <template #header><b>安全提示</b></template>
          <ul class="security-tips">
            <li>不要把短信验证码告诉任何人。</li>
            <li>不要与其他网站使用相同密码。</li>
            <li>发现异常登录及时修改密码。</li>
            <li>注销前建议先导出个人数据。</li>
          </ul>
        </el-card>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Setting } from '@element-plus/icons-vue'
import { useAuthStore } from '../stores/auth'
import SmsCodeButton from '../components/SmsCodeButton.vue'
import * as api from '../api'

const auth = useAuthStore()
const router = useRouter()
const changing = ref(false)
const exporting = ref(false)
const deleting = ref(false)
const passwordForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })
const deleteForm = reactive({ password: '', smsCode: '' })

const roleLabel = auth.role === 'CANDIDATE' ? '求职者'
  : auth.role === 'RECRUITER' ? '招聘者'
    : auth.role === 'AUDITOR' ? '平台审核员' : '平台管理员'

const deleteTip = computed(() => {
  if (auth.role === 'RECRUITER') {
    return '注销后账号无法恢复。系统会先把你负责的岗位、面试和会话交接给企业其他启用成员；如果企业没有其他启用成员，公司全部岗位会下架、企业邀请会失效。企业历史招聘数据会保留用于流程和审计。'
  }
  if (auth.role === 'ADMIN' || auth.role === 'AUDITOR') {
    return '注销后账号无法恢复。平台至少保留一个启用中的管理员；你的操作记录保留用于审计，账号信息会被匿名化。'
  }
  return '注销后，你的在线简历、简历版本、附件、偏好、收藏、会话、通知等个人数据会被删除或匿名化。投递和面试记录可能保留用于招聘流程和合规审计，但不再关联可识别的个人资料。'
})

// 方法说明：处理：validPassword 相关页面交互。
function validPassword(value) {
  return Boolean(value) && value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)
}

// 方法说明：处理：changePassword 相关页面交互。
async function changePassword() {
  if (!passwordForm.oldPassword) return ElMessage.warning('请输入原密码')
  if (!validPassword(passwordForm.newPassword)) return ElMessage.warning('新密码至少 8 位，且必须同时包含字母和数字')
  if (passwordForm.newPassword !== passwordForm.confirmPassword) return ElMessage.warning('两次输入的新密码不一致')
  changing.value = true
  try {
    await api.changePassword({ oldPassword: passwordForm.oldPassword, newPassword: passwordForm.newPassword })
    ElMessage.success('密码已修改，请重新登录')
    auth.logout()
    router.push('/login')
  } catch (e) {
    ElMessage.error(e.message || '修改密码失败')
  } finally {
    changing.value = false
  }
}

// 方法说明：处理：exportData 相关页面交互。
async function exportData() {
  exporting.value = true
  try {
    const data = await api.exportAccount()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `真聘个人数据-${auth.user?.phone || 'account'}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    ElMessage.success('个人数据已导出')
  } catch (e) {
    ElMessage.error(e.message || '导出数据失败')
  } finally {
    exporting.value = false
  }
}

// 方法说明：处理：deleteAccount 相关页面交互。
async function deleteAccount() {
  if (!deleteForm.password) return ElMessage.warning('请输入登录密码')
  if (!/^\d{6}$/.test(deleteForm.smsCode)) return ElMessage.warning('请输入 6 位短信验证码')
  try {
    const confirmText = auth.role === 'RECRUITER'
      ? '注销后账号无法恢复，企业若没有其他启用成员将关闭全部岗位并撤销邀请。确认继续吗？'
      : auth.role === 'ADMIN' || auth.role === 'AUDITOR'
        ? '注销后账号无法恢复，平台账号信息会匿名化。确认继续吗？'
        : '注销后账号无法恢复，在线简历、附件、偏好、收藏、会话和通知会被删除或匿名化。确认继续吗？'
    await ElMessageBox.confirm(
      confirmText,
      '注销账号',
      { type: 'warning', confirmButtonText: '确认注销', cancelButtonText: '取消' }
    )
    deleting.value = true
    await api.deleteAccount({ password: deleteForm.password, smsCode: deleteForm.smsCode })
    ElMessage.success('账号已注销')
    auth.logout()
    router.push('/login')
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '注销账号失败')
    }
  } finally {
    deleting.value = false
  }
}
</script>

<style scoped>
.account-page { padding-bottom: 40px; }
.account-grid { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 18px; align-items: start; }
.account-main, .account-side { display: flex; flex-direction: column; gap: 16px; }
.account-card { border-radius: 16px; }
.card-head { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
.card-head .muted { font-size: 12px; }
.account-info { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.info-item { display: flex; flex-direction: column; gap: 5px; padding: 12px; border-radius: 12px; background: #f7f9fd; border: 1px solid #edf1f8; }
.info-item span { color: #94a3b8; font-size: 12px; }
.info-item b { font-size: 14px; color: #334155; }
.data-row { display: flex; justify-content: space-between; align-items: center; gap: 18px; }
.data-row .muted { margin-top: 6px; line-height: 1.7; }
.danger-card { border-color: #fee2e2; }
.danger-tip { line-height: 1.8; margin-bottom: 14px; }
.delete-form { max-width: 520px; }
.code-row { display: flex; gap: 10px; width: 100%; }
.code-row :deep(.el-input) { flex: 1; }
.legal-links { display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; }
.legal-links a { color: var(--brand); text-decoration: none; }
.security-tips { margin: 0; padding-left: 18px; color: #64748b; line-height: 1.9; font-size: 13px; }
@media (max-width: 900px) {
  .account-grid { grid-template-columns: 1fr; }
  .account-info { grid-template-columns: 1fr; }
  .data-row { flex-direction: column; align-items: flex-start; }
}
</style>
