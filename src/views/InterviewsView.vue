<!--
  文件说明：面试列表：候选人确认/拒绝/改期，招聘者创建、修改和完成面试。
  依赖接口：requestInterviewReschedule、resolveInterviewReschedule、updateInterview、getInterviews、respondInterview。
  关键方法：statusKey、statusLabel、statusType、statusHint、locationLabel、locationCaption、locationIcon、otherPerson、dateParts、toLocalDateTime、openCandidateReschedule、submitCandidateReschedule、resolveReschedule、openReschedule、submitReschedule、load 等。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <div class="eyebrow"><el-icon><Calendar /></el-icon> 面试日程</div>
        <h2 class="page-title">面试</h2>
        <div class="muted">
          {{ auth.role === 'CANDIDATE' ? '招聘者发起约面后，你可以在这里确认或拒绝。' : '管理你发起的面试：候选人确认后可标记完成、未到场或取消。' }}
        </div>
      </div>
      <el-button round @click="load">
        <el-icon style="margin-right: 4px"><Refresh /></el-icon>刷新
      </el-button>
    </div>

    <el-skeleton v-if="loading" :rows="5" animated />
    <div v-else-if="!items.length" class="empty-interview">
      <div class="empty-icon"><el-icon><Calendar /></el-icon></div>
      <b>还没有面试安排</b>
      <span>{{ auth.role === 'CANDIDATE' ? '招聘者邀约面试后会显示在这里，也可以在消息中心和招聘者沟通时间。' : '在“招聘工作台 - 投递管理”里点击“约面”，即可发起面试邀请。' }}</span>
    </div>
    <div v-else class="interview-grid">
      <article v-for="item in items" :key="item.interviewId" class="interview-card">
        <div class="interview-main">
          <div class="date-block" :class="'date-' + statusKey(item)">
            <div class="date-month">{{ dateParts(item.scheduledAt).month }}</div>
            <div class="date-day">{{ dateParts(item.scheduledAt).day }}</div>
            <div class="date-week">{{ dateParts(item.scheduledAt).weekday }}</div>
          </div>
          <div class="interview-info">
            <div class="interview-title-row">
              <h3>{{ item.jobTitle }}</h3>
              <el-tag :type="statusType(item.status)" effect="light">{{ statusLabel(item.status) }}</el-tag>
            </div>
            <div class="interview-company">
              {{ item.companyName }}
              <span v-if="item.roundNo && item.roundNo > 1" class="round-no">第 {{ item.roundNo }} 轮</span>
            </div>
            <div class="interview-meta">
              <span><el-icon><Clock /></el-icon>{{ dateParts(item.scheduledAt).full }}</span>
              <span><el-icon><Timer /></el-icon>{{ item.durationMin || 60 }} 分钟</span>
              <span>
                <el-icon><component :is="locationIcon(item.locationType)" /></el-icon>
                {{ locationLabel(item.locationType) }}
              </span>
            </div>
            <div v-if="otherPerson(item)" class="interview-person">
              <el-icon><User /></el-icon>
              {{ auth.role === 'CANDIDATE' ? '面试官' : '候选人' }}：{{ otherPerson(item) }}
            </div>
            <div v-if="item.location" class="interview-location">
              <el-icon><Location /></el-icon>{{ locationCaption(item) }}{{ item.location }}
            </div>
            <div v-if="item.note" class="interview-note">{{ item.note }}</div>
          </div>
        </div>

        <div v-if="item.rescheduleId" class="reschedule-request">
          <div class="reschedule-request-title">候选人申请改期至 {{ dateParts(item.rescheduleProposedAt).full }}</div>
          <div v-if="item.rescheduleReason" class="reschedule-request-reason">原因：{{ item.rescheduleReason }}</div>
          <div v-if="auth.role === 'RECRUITER'" class="reschedule-request-actions">
            <el-button type="success" size="small" round @click="resolveReschedule(item, 'ACCEPT')">同意改期</el-button>
            <el-button type="danger" plain size="small" round @click="resolveReschedule(item, 'REJECT')">拒绝改期</el-button>
          </div>
          <div v-else class="muted">等待招聘者处理</div>
        </div>

        <div class="interview-actions">
          <template v-if="auth.role === 'CANDIDATE' && item.status === 'PROPOSED'">
            <el-button type="primary" round @click="respond(item, 'CONFIRM')">
              <el-icon style="margin-right: 4px"><CircleCheck /></el-icon>确认参加
            </el-button>
            <el-button plain round @click="respond(item, 'DECLINE')">拒绝</el-button>
          </template>
          <template v-else-if="auth.role === 'CANDIDATE' && item.status === 'CONFIRMED'">
            <span v-if="item.rescheduleId" class="closed-hint">改期申请已提交，等待招聘者处理</span>
            <el-button v-else plain round @click="openCandidateReschedule(item)">申请改期</el-button>
          </template>
          <template v-else-if="auth.role === 'RECRUITER' && ['PROPOSED', 'CONFIRMED'].includes(item.status)">
            <el-button type="success" plain round @click="update(item, 'COMPLETED')">完成面试</el-button>
            <el-button type="warning" plain round @click="update(item, 'NO_SHOW')">未到场</el-button>
            <el-button plain round @click="openReschedule(item)">改期</el-button>
            <el-button link @click="update(item, 'CANCELED')">取消面试</el-button>
          </template>
          <template v-else>
            <span class="closed-hint">{{ statusHint(item.status) }}</span>
          </template>
        </div>
      </article>
    </div>

    <el-dialog v-model="rescheduleVisible" title="面试改期" width="540px">
      <div v-if="rescheduleTarget" style="margin-bottom: 14px; padding: 12px 14px; border-radius: 14px; background: #f8fafc; border: 1px solid #eef2f8">
        <div style="font-weight: 700; color: #1f2937">{{ rescheduleTarget.candidateName || rescheduleTarget.candidateNickname || '候选人' }}</div>
        <div class="muted">{{ rescheduleTarget.jobTitle }} · 原定 {{ dateParts(rescheduleTarget.scheduledAt).full }}</div>
      </div>
      <el-form :model="rescheduleForm" label-position="top">
        <el-form-item label="新的面试时间">
          <el-date-picker
            v-model="rescheduleForm.scheduledAt"
            type="datetime"
            value-format="YYYY-MM-DDTHH:mm:ss"
            format="YYYY-MM-DD HH:mm"
            placeholder="选择新的面试时间"
            style="width: 100%"
          />
        </el-form-item>
        <div style="display: grid; grid-template-columns: 160px 1fr; gap: 14px">
          <el-form-item label="时长（分钟）">
            <el-input-number v-model="rescheduleForm.durationMin" :min="15" :max="480" :step="15" style="width: 100%" />
          </el-form-item>
          <el-form-item label="面试方式">
            <el-select v-model="rescheduleForm.locationType" style="width: 100%">
              <el-option label="线上面试" value="ONLINE" />
              <el-option label="现场面试" value="ONSITE" />
              <el-option label="电话面试" value="PHONE" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item :label="rescheduleForm.locationType === 'ONLINE' ? '会议链接/平台' : rescheduleForm.locationType === 'PHONE' ? '联系电话' : '面试地址'">
          <el-input v-model="rescheduleForm.location" :placeholder="rescheduleForm.locationType === 'ONLINE' ? '腾讯会议/飞书/Zoom 链接或说明' : rescheduleForm.locationType === 'PHONE' ? '面试官联系电话' : '详细地址'" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="rescheduleForm.note" type="textarea" :rows="3" placeholder="给候选人的补充说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rescheduleVisible = false">取消</el-button>
        <el-button type="primary" :loading="rescheduleSubmitting" @click="submitReschedule">确认改期</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="candidateRescheduleVisible" title="申请面试改期" width="520px">
      <div v-if="candidateRescheduleTarget" style="margin-bottom: 14px; padding: 12px 14px; border-radius: 14px; background: #f8fafc; border: 1px solid #eef2f8">
        <div style="font-weight: 700; color: #1f2937">{{ candidateRescheduleTarget.jobTitle }}</div>
        <div class="muted">{{ candidateRescheduleTarget.companyName }} · 原定 {{ dateParts(candidateRescheduleTarget.scheduledAt).full }}</div>
      </div>
      <el-form :model="candidateRescheduleForm" label-position="top">
        <el-form-item label="希望调整到">
          <el-date-picker
            v-model="candidateRescheduleForm.proposedAt"
            type="datetime"
            value-format="YYYY-MM-DDTHH:mm:ss"
            format="YYYY-MM-DD HH:mm"
            placeholder="选择新的面试时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="改期原因">
          <el-input v-model="candidateRescheduleForm.reason" type="textarea" :rows="3" maxlength="500"
                    show-word-limit placeholder="例如：临时出差、身体不适、时间冲突等" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="candidateRescheduleVisible = false">取消</el-button>
        <el-button type="primary" :loading="candidateRescheduleSubmitting" @click="submitCandidateReschedule">
          提交改期申请
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Calendar,
  CircleCheck,
  Clock,
  Location,
  Phone,
  Refresh,
  Timer,
  User,
  VideoCamera
} from '@element-plus/icons-vue'
import * as api from '../api'
import { useAuthStore } from '../stores/auth'
import {
  INTERVIEW_LOCATION_LABELS,
  INTERVIEW_STATUS_LABELS
} from '../utils/labels'

const auth = useAuthStore()
const items = ref([])
const loading = ref(false)
const rescheduleVisible = ref(false)
const rescheduleSubmitting = ref(false)
const rescheduleTarget = ref(null)
const candidateRescheduleVisible = ref(false)
const candidateRescheduleSubmitting = ref(false)
const candidateRescheduleTarget = ref(null)
const candidateRescheduleForm = reactive({
  proposedAt: '',
  reason: ''
})
const rescheduleForm = reactive({
  scheduledAt: '',
  durationMin: 60,
  locationType: 'ONLINE',
  location: '',
  note: ''
})

// 方法说明：处理：statusKey 相关页面交互。
function statusKey(item) {
  return String(item.status || 'proposed').toLowerCase()
}

// 方法说明：处理：statusLabel 相关页面交互。
function statusLabel(status) {
  return INTERVIEW_STATUS_LABELS[status] || status
}

// 方法说明：处理：statusType 相关页面交互。
function statusType(status) {
  if (status === 'CONFIRMED' || status === 'COMPLETED') return 'success'
  if (status === 'DECLINED' || status === 'NO_SHOW') return 'danger'
  if (status === 'CANCELED') return 'info'
  return 'warning'
}

// 方法说明：处理：statusHint 相关页面交互。
function statusHint(status) {
  if (status === 'CONFIRMED') return '已确认，等待面试'
  if (status === 'DECLINED') return '候选人已拒绝'
  if (status === 'CANCELED') return '面试已取消'
  if (status === 'COMPLETED') return '面试已完成'
  if (status === 'NO_SHOW') return '标记为未到场'
  return ''
}

// 方法说明：处理：locationLabel 相关页面交互。
function locationLabel(type) {
  return INTERVIEW_LOCATION_LABELS[type] || type || '线上面试'
}

// 方法说明：处理：locationCaption 相关页面交互。
function locationCaption(item) {
  if (item.locationType === 'PHONE') return '联系电话：'
  if (item.locationType === 'ONSITE') return '面试地址：'
  return '会议方式：'
}

// 方法说明：处理：locationIcon 相关页面交互。
function locationIcon(type) {
  if (type === 'PHONE') return Phone
  if (type === 'ONSITE') return Location
  return VideoCamera
}

// 方法说明：处理：otherPerson 相关页面交互。
function otherPerson(item) {
  if (auth.role === 'CANDIDATE') {
    return item.recruiterName || ''
  }
  return item.candidateName || item.candidateNickname || ''
}

// 方法说明：处理：dateParts 相关页面交互。
function dateParts(value) {
  const date = value ? new Date(value) : new Date()
  const parts = {
    month: `${date.getMonth() + 1}月`,
    day: String(date.getDate()).padStart(2, '0'),
    weekday: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()],
    full: date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  }
  return parts
}

// 方法说明：处理：toLocalDateTime 相关页面交互。
function toLocalDateTime(value) {
  const date = value ? new Date(value) : new Date()
  // 方法说明：处理：pad 相关页面交互。
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`
}

// 方法说明：打开/切换：openCandidateReschedule 相关页面交互。
function openCandidateReschedule(item) {
  candidateRescheduleTarget.value = item
  candidateRescheduleForm.proposedAt = toLocalDateTime(item.scheduledAt)
  candidateRescheduleForm.reason = ''
  candidateRescheduleVisible.value = true
}

// 方法说明：发送/提交：submitCandidateReschedule 相关页面交互。
async function submitCandidateReschedule() {
  if (!candidateRescheduleForm.proposedAt) return ElMessage.warning('请选择希望调整到的时间')
  if (new Date(candidateRescheduleForm.proposedAt).getTime() <= Date.now()) {
    return ElMessage.warning('改期时间必须晚于当前时间')
  }
  candidateRescheduleSubmitting.value = true
  try {
    await api.requestInterviewReschedule(candidateRescheduleTarget.value.interviewId, {
      proposedAt: candidateRescheduleForm.proposedAt,
      reason: candidateRescheduleForm.reason
    })
    ElMessage.success('改期申请已提交，等待招聘者处理')
    candidateRescheduleVisible.value = false
    await load()
  } catch (e) {
    ElMessage.error(e.message || '提交改期申请失败')
  } finally {
    candidateRescheduleSubmitting.value = false
  }
}

// 方法说明：保存/处理：resolveReschedule 相关页面交互。
async function resolveReschedule(item, decision) {
  try {
    const label = decision === 'ACCEPT' ? '同意' : '拒绝'
    await ElMessageBox.confirm(`确认${label}候选人的改期申请吗？`, '面试改期', { type: 'warning' })
    await api.resolveInterviewReschedule(item.rescheduleId, decision)
    ElMessage.success(decision === 'ACCEPT' ? '已同意改期' : '已拒绝改期')
    await load()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '处理改期申请失败')
    }
  }
}

// 方法说明：打开/切换：openReschedule 相关页面交互。
function openReschedule(item) {
  rescheduleTarget.value = item
  rescheduleForm.scheduledAt = toLocalDateTime(item.scheduledAt)
  rescheduleForm.durationMin = item.durationMin || 60
  rescheduleForm.locationType = item.locationType || 'ONLINE'
  rescheduleForm.location = item.location || ''
  rescheduleForm.note = item.note || ''
  rescheduleVisible.value = true
}

// 方法说明：发送/提交：submitReschedule 相关页面交互。
async function submitReschedule() {
  if (!rescheduleForm.scheduledAt) return ElMessage.warning('请选择新的面试时间')
  if (!rescheduleForm.locationType) return ElMessage.warning('请选择面试方式')
  if (rescheduleForm.locationType !== 'ONLINE' && !rescheduleForm.location.trim()) {
    return ElMessage.warning(rescheduleForm.locationType === 'PHONE' ? '请填写面试联系电话' : '请填写面试地址')
  }
  if (new Date(rescheduleForm.scheduledAt).getTime() <= Date.now()) {
    return ElMessage.warning('改期时间必须晚于当前时间')
  }
  rescheduleSubmitting.value = true
  try {
    await api.updateInterview(rescheduleTarget.value.interviewId, {
      scheduledAt: rescheduleForm.scheduledAt,
      durationMin: rescheduleForm.durationMin,
      locationType: rescheduleForm.locationType,
      location: rescheduleForm.location,
      note: rescheduleForm.note
    })
    ElMessage.success('面试已改期，等待候选人重新确认')
    rescheduleVisible.value = false
    await load()
  } catch (e) {
    ElMessage.error(e.message || '改期失败')
  } finally {
    rescheduleSubmitting.value = false
  }
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load() {
  loading.value = true
  try {
    items.value = await api.getInterviews()
  } catch (e) {
    ElMessage.error(e.message || '加载面试失败')
  } finally {
    loading.value = false
  }
}

// 方法说明：处理：respond 相关页面交互。
async function respond(item, decision) {
  try {
    if (decision === 'DECLINE') {
      await ElMessageBox.confirm('确认拒绝这次面试邀请吗？', '拒绝面试', { type: 'warning' })
    }
    await api.respondInterview(item.interviewId, decision)
    ElMessage.success(decision === 'CONFIRM' ? '已确认参加' : '已拒绝面试')
    await load()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '操作失败')
    }
  }
}

// 方法说明：保存/处理：update 相关页面交互。
async function update(item, status) {
  try {
    if (status === 'CANCELED') {
      await ElMessageBox.confirm('确认取消这次面试吗？', '取消面试', { type: 'warning' })
    } else if (status === 'NO_SHOW') {
      await ElMessageBox.confirm('确认标记候选人未到场吗？', '未到场', { type: 'warning' })
    }
    await api.updateInterview(item.interviewId, { status })
    ElMessage.success('面试状态已更新')
    await load()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '操作失败')
    }
  }
}

onMounted(load)
</script>

<style scoped>
.empty-interview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 80px 30px;
  background: #fff;
  border: 1px dashed #dbe3ef;
  border-radius: 22px;
  color: var(--muted);
  text-align: center;
}
.empty-interview b {
  color: #475569;
  font-size: 15px;
}
.empty-interview span {
  max-width: 420px;
  font-size: 13px;
  line-height: 1.8;
}
.empty-icon {
  width: 52px;
  height: 52px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--brand);
  background: #eef2ff;
  font-size: 25px;
  margin-bottom: 6px;
}
.interview-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.reschedule-request {
  padding: 12px 14px;
  border-radius: 14px;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  color: #9a3412;
}
.reschedule-request-title {
  font-weight: 600;
  margin-bottom: 4px;
}
.reschedule-request-reason {
  font-size: 13px;
  line-height: 1.6;
  color: #c2410c;
}
.reschedule-request-actions {
  margin-top: 10px;
  display: flex;
  gap: 8px;
}
.interview-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 22px;
  box-shadow: var(--shadow-sm);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.interview-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
.interview-main {
  display: flex;
  gap: 14px;
}
.date-block {
  width: 64px;
  height: 74px;
  border-radius: 16px;
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(150deg, #eef2ff, #f5f3ff);
  color: var(--brand);
  border: 1px solid #e0e7ff;
}
.date-block.date-confirmed,
.date-block.date-completed {
  background: linear-gradient(150deg, #ecfdf5, #f0fdf4);
  color: #059669;
  border-color: #d1fae5;
}
.date-block.date-declined,
.date-block.date-no_show {
  background: linear-gradient(150deg, #fff1f2, #fff5f5);
  color: #dc2626;
  border-color: #ffe4e6;
}
.date-block.date-canceled {
  background: #f8fafc;
  color: #94a3b8;
  border-color: #e2e8f0;
}
.date-month {
  font-size: 11px;
  font-weight: 600;
  opacity: 0.8;
}
.date-day {
  font-size: 25px;
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.04em;
}
.date-week {
  font-size: 10px;
  opacity: 0.75;
  margin-top: 2px;
}
.interview-info {
  min-width: 0;
  flex: 1;
}
.interview-title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}
.interview-title-row h3 {
  margin: 0;
  font-size: 16px;
  line-height: 1.4;
  color: #1f2937;
}
.interview-company {
  color: var(--muted);
  font-size: 12px;
  margin-top: 4px;
}
.round-no {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 7px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
}
.interview-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 12px;
  color: #475569;
  font-size: 12px;
}
.interview-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.interview-person,
.interview-location {
  display: flex;
  align-items: center;
  gap: 5px;
}
.interview-meta .el-icon,
.interview-person .el-icon,
.interview-location .el-icon {
  color: #94a3b8;
}
.interview-person {
  margin-top: 10px;
  color: #475569;
  font-size: 12px;
}
.interview-location {
  margin-top: 8px;
  color: #64748b;
  font-size: 12px;
}
.interview-note {
  margin-top: 10px;
  padding: 9px 11px;
  border-radius: 12px;
  background: #f8fafc;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
}
.interview-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 13px;
  border-top: 1px dashed var(--line);
  min-height: 44px;
}
.closed-hint {
  color: #94a3b8;
  font-size: 12px;
}
@media (max-width: 1100px) {
  .interview-grid {
    grid-template-columns: 1fr;
  }
}
</style>
