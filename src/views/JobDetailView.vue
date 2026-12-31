<!--
  文件说明：岗位详情：JD、企业、活跃度、投递/收藏/举报；招聘者只读查看也复用此页面。
  依赖接口：getJob、getFavoriteIds、getCandidateReadiness、unfavoriteJob、favoriteJob、getResumeVersions、applyJob、feedbackJob、uploadFile、createReport。
  关键方法：recruiterStatusLabel、employmentLabel、activityLabel、workModeLabel、workSiteLabel、declarationLabel、moderationLabel、load、toggleFavorite、goLogin、openApplyDialog、confirmApply、notInterested、openReport、uploadEvidence、onExceed 等。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div :class="embedded ? 'job-detail-embedded' : 'page'">
    <el-result v-if="notFound" icon="warning" title="岗位不存在或已下架" sub-title="可能已经关闭或被平台处理">
      <template #extra><el-button type="primary" round @click="$router.push('/jobs')">返回岗位列表</el-button></template>
    </el-result>

    <template v-else-if="job">
      <el-alert v-if="companyWarning" :title="companyWarning" type="warning" show-icon :closable="false" style="margin-bottom: 12px" />
      <el-alert v-if="warning" :title="warning" type="warning" show-icon :closable="false" style="margin-bottom: 16px" />
      <el-alert v-if="isRecruiter && job.lifecycleStatus !== 'PUBLISHED'"
                :title="`当前岗位状态：${recruiterStatusLabel(job)}`"
                type="warning" show-icon :closable="false" style="margin-bottom: 16px"
                description="该岗位当前不会在求职者端展示；招聘者可查看完整岗位信息，但不能在详情页修改。" />
      <el-alert v-if="!embedded && auth.isLoggedIn && auth.role === 'CANDIDATE' && readiness && !readiness.ready"
                type="warning" :closable="false" show-icon style="margin-bottom: 16px"
                title="完善资料后才能投递简历"
                :description="readiness.message">
        <template #default>
          <div style="margin-top: 8px; display: flex; gap: 12px; flex-wrap: wrap">
            <router-link to="/profile">完善个人资料</router-link>
            <router-link to="/resume">完善在线简历</router-link>
            <router-link to="/preferences">设置求职偏好</router-link>
          </div>
        </template>
      </el-alert>

      <section class="detail-hero">
        <div class="detail-hero-main">
          <CompanyLogo :name="company ? company.name : '企业'" :logo-url="company ? company.logoUrl : ''" size="large" />
          <div style="min-width: 0">
            <div class="eyebrow"><el-icon><Briefcase /></el-icon> 岗位详情</div>
            <h1 class="detail-title">{{ job.title }}</h1>
            <div class="detail-company">
              <span>{{ company ? company.name : '企业' }}</span>
              <span v-if="company && company.verifiedStatus === 'VERIFIED'" class="verified-mark">
                <el-icon><CircleCheckFilled /></el-icon>已认证
              </span>
              <span v-else-if="company && company.verifiedStatus === 'EXPIRED'" class="unverified-mark">认证已过期</span>
              <span v-else class="unverified-mark">企业未认证</span>
              <span v-if="company && company.companyType === 'HR_SERVICE'" style="color: #b45309">人力资源服务公司</span>
              <span>{{ job.city }}<template v-if="job.district"> · {{ job.district }}</template></span>
            </div>
            <div class="tag-row" style="margin-top: 13px">
              <el-tag :type="employmentTagType(job.employmentType)" effect="light">{{ employmentLabel(job.employmentType) }}</el-tag>
              <el-tag :type="activityTagType(job.activityLevel)" effect="light">{{ activityLabel(job.activityLevel) }}</el-tag>
              <el-tag effect="plain">{{ workModeLabel(job.workMode) }}</el-tag>
              <el-tag v-if="job.positionName" effect="plain" type="info">标准岗位：{{ job.positionName }}</el-tag>
              <el-tag v-if="job.moderationStatus !== 'NORMAL'" type="warning" effect="light">{{ moderationLabel(job.moderationStatus) }}</el-tag>
            </div>
            <div v-if="match" class="detail-match">
              <div class="detail-match-score">
                <span>{{ match.score }}</span><small>匹配度</small>
              </div>
              <div class="detail-match-body">
                <div class="detail-match-label">
                  <el-icon><MagicStick /></el-icon>
                  匹配理由
                  <el-tag size="small" effect="plain" :type="match.source === 'AI' ? 'success' : 'info'" style="margin-left: 6px">
                    {{ match.source === 'AI' ? '规则+AI' : '规则匹配' }}
                  </el-tag>
                </div>
                <div class="detail-match-text">{{ (match.reasons || []).join(' · ') || '综合匹配' }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="detail-hero-side">
          <div class="detail-salary">{{ salaryText(job) }}</div>
          <div class="salary-note">企业声明薪资 · 有效期至 {{ shortDate(job.expiresAt) }}</div>
          <div class="detail-hero-actions">
            <el-button v-if="auth.isLoggedIn && auth.role === 'CANDIDATE'" type="primary" round
                       :disabled="applied || job.lifecycleStatus !== 'PUBLISHED' || (readiness && !readiness.ready)"
                       @click="openApplyDialog">
              <el-icon style="margin-right: 4px"><CircleCheck /></el-icon>
              {{ applied ? '已投递' : '投递简历' }}
            </el-button>
            <el-button v-else-if="!auth.isLoggedIn" type="primary" round @click="goLogin">登录后投递</el-button>
            <el-button v-if="auth.isLoggedIn && auth.role === 'CANDIDATE'" round @click="toggleFavorite">
              <el-icon style="margin-right: 4px"><Star /></el-icon>{{ favorited ? '已收藏' : '收藏' }}
            </el-button>
            <el-button v-if="!isRecruiter" type="warning" plain round @click="openReport">
              <el-icon style="margin-right: 4px"><Warning /></el-icon>举报该岗位
            </el-button>
            <el-button v-if="isRecruiter" round @click="router.push('/recruiter')">返回工作台</el-button>
          </div>
          <div v-if="auth.isLoggedIn && auth.role === 'CANDIDATE'" style="margin-top: 8px">
            <el-button link @click="notInterested">不感兴趣</el-button>
          </div>
        </div>
      </section>

      <div class="detail-layout">
        <div>
          <section class="content-card">
            <div class="section-head">
              <span class="section-icon"><el-icon><Document /></el-icon></span>
              <h3>职位描述</h3>
            </div>
            <div class="prose">{{ job.description || '暂无描述' }}</div>
          </section>
          <section class="content-card">
            <div class="section-head">
              <span class="section-icon"><el-icon><List /></el-icon></span>
              <h3>任职要求</h3>
            </div>
            <div class="prose">{{ job.requirements || '暂无要求' }}</div>
          </section>
          <section class="content-card">
            <div class="section-head">
              <span class="section-icon"><el-icon><CircleCheck /></el-icon></span>
              <h3>用工声明</h3>
            </div>
            <div class="trust-grid">
              <div class="trust-item"><div class="label">用工形式</div><div class="value">{{ employmentLabel(job.employmentType) }}</div></div>
              <div class="trust-item"><div class="label">声明状态</div><div class="value">{{ declarationLabel(job.declarationStatus) }}</div></div>
              <div class="trust-item"><div class="label">劳动合同签约主体</div><div class="value">{{ job.contractSigner || '—' }}</div></div>
              <div class="trust-item"><div class="label">工作地点类型</div><div class="value">{{ workSiteLabel(job.workSiteType) }}</div></div>
              <div class="trust-item"><div class="label">客户名称</div><div class="value">{{ job.clientName || '—' }}</div></div>
              <div class="trust-item"><div class="label">最近续期</div><div class="value">{{ shortDate(job.lastRenewedAt) }}</div></div>
            </div>
            <div v-if="skills.length" class="tag-row" style="margin-top: 14px">
              <el-tag v-for="skill in skills" :key="skill" type="info" effect="plain">{{ skill }}</el-tag>
            </div>
            <div class="muted" style="margin-top: 14px">
              平台要求外包/驻场、派遣、猎头代招如实标注；如果发现未如实标注，可以点击“举报该岗位”。
            </div>
          </section>
        </div>

        <aside class="side-panel">
          <section class="content-card" style="margin-bottom: 0">
            <div class="section-head">
              <span class="section-icon"><el-icon><MagicStick /></el-icon></span>
              <h3>招聘活跃度</h3>
            </div>
            <div class="detail-stats">
              <div class="detail-stat"><div class="label">最近有效操作</div><div class="value accent">{{ timeAgo(job.lastEffectiveActionAt) }}</div></div>
              <div class="detail-stat"><div class="label">近 30 天回复率</div><div class="value">{{ replyRateText }}</div></div>
              <div class="detail-stat"><div class="label">近 30 天投递</div><div class="value">{{ job.applications30d ?? 0 }}</div></div>
              <div class="detail-stat"><div class="label">近 30 天面试</div><div class="value">{{ job.interviews30d ?? 0 }}</div></div>
            </div>
            <div class="muted" style="margin-top: 12px">
              续期不代表活跃；只有实际回复、处理投递、约面等有效操作才算。
            </div>
          </section>

          <section class="content-card" style="margin-bottom: 0">
            <div class="section-head">
              <span class="section-icon"><el-icon><OfficeBuilding /></el-icon></span>
              <h3>企业信息</h3>
            </div>
            <div style="display: flex; gap: 12px; align-items: flex-start">
              <CompanyLogo :name="company ? company.name : '企业'" :logo-url="company ? company.logoUrl : ''" />
              <div>
                <div style="font-weight: 700; color: #1f2937">{{ company ? company.name : '企业' }}</div>
                <div class="muted">{{ company ? (company.industries || company.industry || '行业未填写').split(',').join(' / ') : '' }}<template v-if="company && company.size"> · {{ company.size }}</template></div>
                <div class="muted">{{ company ? (company.companyType === 'HR_SERVICE' ? '人力资源服务公司' : '自营企业') : '' }}</div>
              </div>
            </div>
            <div v-if="company && company.description" class="muted" style="margin-top: 12px">{{ company.description }}</div>
            <div class="muted" style="margin-top: 12px">
              {{ companyStatusText }}
            </div>
          </section>
        </aside>
      </div>

      <el-dialog v-model="reportVisible" title="举报岗位" width="560px" destroy-on-close>
        <el-form :model="reportForm" label-position="top">
          <el-form-item label="举报原因">
            <el-select v-model="reportForm.reasonType" size="large" style="width: 100%">
              <el-option v-for="(label, value) in REPORT_REASON_LABELS" :key="value" :label="label" :value="value" />
            </el-select>
          </el-form-item>
          <el-form-item label="情况说明">
            <el-input v-model="reportForm.description" type="textarea" :rows="4" placeholder="请描述你看到的情况，例如招聘者说合同签第三方、长期驻场客户现场" />
          </el-form-item>
          <el-form-item label="证据（可选，最多 3 个）">
            <el-upload :show-file-list="false" :http-request="uploadEvidence" :limit="3" :on-exceed="onExceed">
              <el-button round>
                <el-icon style="margin-right: 4px"><Paperclip /></el-icon>上传截图 / 文件
              </el-button>
            </el-upload>
            <div class="muted" style="margin-top: 6px">上传前请先打码手机号、身份证等个人信息。</div>
            <div>
              <el-tag v-for="file in evidenceFiles" :key="file.fileId" closable @close="removeEvidence(file.fileId)" style="margin: 8px 6px 0 0">
                {{ file.name }}
              </el-tag>
            </div>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button round @click="reportVisible = false">取消</el-button>
          <el-button type="primary" round :loading="submitting" @click="submitReport">提交举报</el-button>
        </template>
      </el-dialog>
    </template>

    <el-skeleton v-else :rows="8" animated />

    <el-dialog v-model="applyVisible" title="选择投递简历" width="560px">
      <div class="muted" style="margin-bottom: 12px">请选择本次投递使用的简历版本；投递后会保存该版本的快照。</div>
      <el-radio-group v-model="applyVersionId" class="apply-version-list">
        <el-radio v-for="version in applyVersions" :key="version.versionId" :value="version.versionId">
          <span class="apply-version-name">{{ version.name }}</span>
          <el-tag v-if="version.isDefault" size="small" type="success" effect="light">默认</el-tag>
          <span v-if="version.resumeFileName" class="muted">附件：{{ version.resumeFileName }}</span>
        </el-radio>
      </el-radio-group>
      <template #footer>
        <el-button @click="applyVisible = false">取消</el-button>
        <el-button type="primary" :loading="applying" :disabled="!applyVersionId" @click="confirmApply">确认投递</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Briefcase,
  CircleCheck,
  CircleCheckFilled,
  Document,
  List,
  MagicStick,
  OfficeBuilding,
  Paperclip,
  Star,
  Warning
} from '@element-plus/icons-vue'
import CompanyLogo from '../components/CompanyLogo.vue'
import * as api from '../api'
import { useAuthStore } from '../stores/auth'
import {
  ACTIVITY_LABELS,
  DECLARATION_LABELS,
  EMPLOYMENT_LABELS,
  MODERATION_LABELS,
  REPORT_REASON_LABELS,
  WORK_MODE_LABELS,
  WORK_SITE_LABELS,
  activityTagType,
  employmentTagType,
  parseList,
  salaryText,
  shortDate,
  timeAgo
} from '../utils/labels'

const props = defineProps({
  jobId: { type: [String, Number], default: null },
  embedded: { type: Boolean, default: false }
})
const emit = defineEmits(['applied', 'favorite-change', 'feedback'])
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const isRecruiter = computed(() => auth.role === 'RECRUITER')
const currentJobId = computed(() => props.jobId ?? route.params.id)
const job = ref(null)
const company = ref(null)
const applied = ref(false)
const favorited = ref(false)
const warning = ref('')
const notFound = ref(false)
const skills = ref([])
const match = ref(null)
const applyVisible = ref(false)
const applyVersions = ref([])
const applyVersionId = ref(null)
const applying = ref(false)
const readiness = ref(null)

const reportVisible = ref(false)
const submitting = ref(false)
const reportForm = reactive({ reasonType: 'OUTSOURCING_MISLABEL', description: '' })
const evidenceFiles = ref([])

// 方法说明：处理：recruiterStatusLabel 相关页面交互。
function recruiterStatusLabel(job) {
  if (job?.lifecycleStatus === 'DRAFT' && job?.moderationStatus === 'REJECTED') return '未通过'
  return {
    PUBLISHED: '在招',
    REVIEWING: '审核中',
    DRAFT: '草稿',
    PAUSED: '已暂停',
    CLOSED: '已关闭',
    EXPIRED: '已过期'
  }[job?.lifecycleStatus] || job?.lifecycleStatus || '未知'
}

const companyWarning = computed(() => {
  if (!company.value) return ''
  if (company.value.verifiedStatus === 'VERIFIED') return ''
  const suffix = isRecruiter.value ? '。' : '后谨慎投递该岗位。'
  if (company.value.verifiedStatus === 'EXPIRED') {
    return '该企业认证已过期，请核实企业信息' + suffix
  }
  if (company.value.verifiedStatus === 'PENDING') {
    return '该企业认证正在审核中，请核实企业信息' + suffix
  }
  return '该企业未认证，请核实企业信息' + suffix
})
const companyStatusText = computed(() => {
  if (!company.value) return ''
  if (company.value.verifiedStatus === 'VERIFIED') {
    return company.value.verifiedExpiresAt
      ? `企业已完成平台认证，有效期至 ${shortDate(company.value.verifiedExpiresAt)}`
      : '企业已完成平台认证'
  }
  if (company.value.verifiedStatus === 'EXPIRED') return '企业认证已过期，请重新认证'
  if (company.value.verifiedStatus === 'PENDING') return '企业认证审核中'
  return '企业尚未通过平台认证'
})

const replyRateText = computed(() => {
  if (!job.value) return '样本不足'
  if (job.value.replyRate30d != null && (job.value.applications30d ?? 0) >= 3) {
    return `${Number(job.value.replyRate30d).toFixed(0)}%`
  }
  return '样本不足'
})

// 方法说明：处理：employmentLabel 相关页面交互。
function employmentLabel(type) {
  return EMPLOYMENT_LABELS[type] || type || '未声明'
}
// 方法说明：处理：activityLabel 相关页面交互。
function activityLabel(level) {
  return ACTIVITY_LABELS[level] || level
}
// 方法说明：处理：workModeLabel 相关页面交互。
function workModeLabel(mode) {
  return WORK_MODE_LABELS[mode] || mode || '—'
}
// 方法说明：处理：workSiteLabel 相关页面交互。
function workSiteLabel(type) {
  return WORK_SITE_LABELS[type] || type || '—'
}
// 方法说明：处理：declarationLabel 相关页面交互。
function declarationLabel(status) {
  return DECLARATION_LABELS[status] || status || '—'
}
// 方法说明：处理：moderationLabel 相关页面交互。
function moderationLabel(status) {
  return MODERATION_LABELS[status] || status || '—'
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load() {
  const requestedId = currentJobId.value
  if (!requestedId) return
  notFound.value = false
  try {
    const data = await api.getJob(requestedId)
    if (String(currentJobId.value) !== String(requestedId)) return
    job.value = data.job
    company.value = data.company
    applied.value = Boolean(data.applied)
    warning.value = data.warning || ''
    skills.value = parseList(job.value.skills)
    match.value = data.match || null
    if (auth.isLoggedIn && auth.role === 'CANDIDATE') {
      const ids = await api.getFavoriteIds()
      if (String(currentJobId.value) !== String(requestedId)) return
      favorited.value = (ids || []).includes(job.value.id)
      try {
        readiness.value = await api.getCandidateReadiness()
      } catch (e) {
        readiness.value = null
      }
    }
  } catch (e) {
    if (String(currentJobId.value) === String(requestedId)) {
      notFound.value = true
      job.value = null
    }
  }
}

// 方法说明：切换收藏状态并刷新列表。
async function toggleFavorite() {
  try {
    if (favorited.value) {
      await api.unfavoriteJob(job.value.id)
      favorited.value = false
      ElMessage.success('已取消收藏')
    } else {
      await api.favoriteJob(job.value.id)
      favorited.value = true
      ElMessage.success('已收藏')
    }
    emit('favorite-change', { jobId: job.value.id, favorited: favorited.value })
  } catch (e) {
    ElMessage.error(e.message || '收藏操作失败')
  }
}

// 方法说明：处理：goLogin 相关页面交互。
function goLogin() {
  const target = props.embedded ? `/jobs?job=${currentJobId.value}` : `/jobs/${currentJobId.value}`
  router.push({ path: '/login', query: { redirect: target } })
}

// 方法说明：打开/切换：openApplyDialog 相关页面交互。
async function openApplyDialog() {
  if (readiness.value && !readiness.value.ready) {
    ElMessage.warning('请先完善个人资料、在线简历和求职偏好后再投递')
    return
  }
  try {
    applyVersions.value = await api.getResumeVersions()
    const target = applyVersions.value.find((item) => item.isDefault) || applyVersions.value[0]
    applyVersionId.value = target ? target.versionId : null
    applyVisible.value = true
  } catch (e) {
    ElMessage.error(e.message || '加载简历版本失败')
  }
}

// 方法说明：保存/处理：confirmApply 相关页面交互。
async function confirmApply() {
  if (!applyVersionId.value) return ElMessage.warning('请选择简历版本')
  applying.value = true
  try {
    const result = await api.applyJob(job.value.id, applyVersionId.value)
    applied.value = true
    applyVisible.value = false
    ElMessage.success(result?.onlineResumeSent === false
      ? '投递成功，已发送问候语'
      : '投递成功，已发送问候语和在线简历')
    emit('applied', job.value.id)
  } catch (e) {
    ElMessage.error(e.message || '投递失败')
  } finally {
    applying.value = false
  }
}

// 方法说明：处理：notInterested 相关页面交互。
async function notInterested() {
  try {
    await api.feedbackJob(job.value.id, { feedbackType: 'NOT_INTERESTED', reasonCodes: ['NOT_RELEVANT'] })
    ElMessage.success('已记录，将减少类似推荐')
    emit('feedback', job.value.id)
  } catch (e) {
    ElMessage.error(e.message || '操作失败')
  }
}

// 方法说明：打开/切换：openReport 相关页面交互。
function openReport() {
  if (!auth.isLoggedIn) {
    goLogin()
    return
  }
  reportForm.reasonType = 'OUTSOURCING_MISLABEL'
  reportForm.description = ''
  evidenceFiles.value = []
  reportVisible.value = true
}

// 方法说明：发送/提交：uploadEvidence 相关页面交互。
async function uploadEvidence(options) {
  try {
    const data = await api.uploadFile(options.file, 'EVIDENCE')
    evidenceFiles.value.push({ fileId: data.fileId, name: data.originalName || options.file.name })
    ElMessage.success('上传成功')
    options.onSuccess(data)
  } catch (e) {
    ElMessage.error(e.message || '上传失败')
    options.onError(e)
  }
}

// 方法说明：处理：onExceed 相关页面交互。
function onExceed() {
  ElMessage.warning('最多上传 3 个证据文件')
}

// 方法说明：处理：removeEvidence 相关页面交互。
function removeEvidence(fileId) {
  evidenceFiles.value = evidenceFiles.value.filter((f) => f.fileId !== fileId)
}

// 方法说明：发送/提交：submitReport 相关页面交互。
async function submitReport() {
  if (!reportForm.description.trim()) {
    ElMessage.warning('请填写情况说明')
    return
  }
  submitting.value = true
  try {
    const data = await api.createReport({
      targetType: 'JOB',
      targetId: job.value.id,
      reasonType: reportForm.reasonType,
      description: reportForm.description,
      evidenceFileIds: evidenceFiles.value.map((f) => f.fileId)
    })
    ElMessage.success(`举报已提交（编号 ${data.reportId}），AI 初审中`)
    reportVisible.value = false
  } catch (e) {
    ElMessage.error(e.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

onMounted(load)
watch(() => currentJobId.value, (next, previous) => {
  if (next && String(next) !== String(previous)) load()
})
</script>

<style scoped>
.job-detail-embedded {
  min-width: 0;
  padding: 0;
}
.job-detail-embedded .detail-hero {
  flex-wrap: wrap;
  padding: 22px 24px;
  border-radius: 20px;
}
.job-detail-embedded .detail-hero-side {
  min-width: 0;
  text-align: left;
}
.job-detail-embedded .detail-hero-actions {
  justify-content: flex-start;
}
.job-detail-embedded .detail-layout {
  grid-template-columns: minmax(0, 1fr);
}
.job-detail-embedded .side-panel {
  position: static;
}
@media (max-width: 1180px) {
  .job-detail-embedded .detail-title {
    font-size: 22px;
  }
}

.apply-version-list {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
  width: 100%;
}
.apply-version-list :deep(.el-radio) {
  height: auto;
  padding: 10px 12px;
  border: 1px solid #e7ecf4;
  border-radius: 10px;
  margin-right: 0;
}
.apply-version-name {
  font-weight: 600;
  margin-right: 8px;
}
</style>
