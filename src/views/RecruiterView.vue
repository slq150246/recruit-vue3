<!--
  文件说明：招聘工作台：岗位管理、投递管理、状态流转、处罚和申诉。
  依赖接口：getRecruiterDashboard、getRecruiterCompany、getRecruiterApplications、getRecruiterPenalties、getRecruiterAppeals、getRecruiterJobs、getRecruiterApplicationDetail、getJobHealth、renewJob、closeJob、deleteJob、publishJob、getLatestJobJdCheck、getJob、requestManualReview、copyJob、transitionApplication、createInterview、createAppeal。
  关键方法：activityLabel、lifecycleLabel、jobStatusLabel、lifecycleTagType、jobStatusTagType、applicationLabel、applicationTagType、isTerminalApplication、handleJobScopeChange、resetJobFilters、penaltyTypeLabel、loadAll、loadJobs、maybeLoadMoreJobs、onJobTableScroll、openApplicationResume 等。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">招聘工作台</h2>
        <div class="muted">{{ company ? company.name : '企业信息加载中' }} · 回复越快、处理投递越及时，岗位曝光权重越高。</div>
      </div>
      <div class="page-head-actions">
        <el-button @click="$router.push('/recruiter/company')">企业资料</el-button>
        <el-button type="primary" @click="$router.push('/recruiter/jobs/new')">发布岗位</el-button>
      </div>
    </div>

    <el-alert v-if="company && company.verifiedStatus !== 'VERIFIED'" type="warning" :closable="false" show-icon
              title="企业尚未通过认证" description="可以先保存岗位草稿；请到“企业资料”提交认证材料，认证通过后才能发布岗位。" style="margin-bottom: 16px" />

    <el-alert v-if="stats.activePenalties > 0" type="error" :closable="false" show-icon
              title="招聘功能当前受限" description="请在“处罚与申诉”中查看处罚记录并提交申诉。" style="margin-bottom: 16px" />

    <div class="stat-grid">
      <div class="stat-card"><div class="stat-label">已发布岗位</div><div class="stat-value">{{ stats.publishedJobs ?? 0 }}</div></div>
      <div class="stat-card"><div class="stat-label">草稿岗位</div><div class="stat-value">{{ stats.draftJobs ?? 0 }}</div></div>
      <div class="stat-card"><div class="stat-label">活跃岗位</div><div class="stat-value">{{ stats.activeJobs ?? 0 }}</div></div>
      <div class="stat-card"><div class="stat-label">低活跃 / 未活跃</div><div class="stat-value">{{ (stats.lowActivityJobs ?? 0) + (stats.dormantJobs ?? 0) }}</div></div>
      <div class="stat-card"><div class="stat-label">待处理投递</div><div class="stat-value">{{ stats.pendingApplications ?? 0 }}</div></div>
    </div>

    <el-card shadow="never">
      <el-tabs v-model="tab">
        <el-tab-pane label="岗位管理" name="jobs">
          <div class="job-filter-bar">
            <el-input v-model="jobFilters.keyword" placeholder="搜索岗位名称、城市、行业、技能" clearable
                      style="width: 250px" @keyup.enter="loadJobs(true)" />
            <el-select v-model="jobFilters.scope" style="width: 140px" @change="handleJobScopeChange">
              <el-option label="全部岗位" value="all" />
              <el-option label="我的岗位" value="mine" />
            </el-select>
            <el-select v-model="jobFilters.status" placeholder="岗位状态" clearable style="width: 130px">
              <el-option v-for="option in jobStatusOptions" :key="option.value"
                         :label="option.label" :value="option.value" />
            </el-select>
            <CitySelect v-model="jobFilters.city" placeholder="工作城市" style="width: 150px" />
            <el-select v-model="jobFilters.employmentType" placeholder="用工形式" clearable style="width: 140px">
              <el-option v-for="(label, value) in EMPLOYMENT_LABELS" :key="value"
                         :label="label" :value="value" />
            </el-select>
            <el-button type="primary" @click="loadJobs(true)">查询</el-button>
            <el-button @click="resetJobFilters">重置</el-button>
            <span class="muted">已加载 {{ jobs.length }} / {{ jobsTotal }} 个岗位</span>
          </div>
          <div ref="jobListRef" class="job-table-scroll" @scroll.passive="onJobTableScroll">
          <el-table :data="jobs" v-loading="loading || jobsLoading"
                    :empty-text="jobsTotal ? '没有符合筛选条件的岗位' : '还没有岗位'">
            <el-table-column label="岗位" min-width="210">
              <template #default="{ row }">
                <b>{{ row.title }}</b>
                <div class="muted">{{ row.city }} · {{ salaryText(row) }}</div>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <el-tag :type="jobStatusTagType(row)" effect="plain">{{ jobStatusLabel(row) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="活跃度" width="130">
              <template #default="{ row }">
                <el-tag :type="activityTagType(row.activityLevel)" effect="plain">{{ activityLabel(row.activityLevel) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="近 30 天回复率" width="130">
              <template #default="{ row }">
                {{ row.replyRate30d != null && (row.applications30d ?? 0) >= 3 ? `${Number(row.replyRate30d).toFixed(0)}%` : '样本不足' }}
              </template>
            </el-table-column>
            <el-table-column label="投递" width="80">
              <template #default="{ row }">{{ row.applications30d ?? 0 }}</template>
            </el-table-column>
            <el-table-column label="到期时间" width="130">
              <template #default="{ row }">{{ shortDate(row.expiresAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="230">
              <template #default="{ row }">
                <div class="table-actions">
                  <el-button v-if="row.canManagePipeline" size="small" round @click="openHealth(row)">健康度</el-button>
                  <el-button v-if="row.canEdit" size="small" round type="primary" plain :disabled="['DRAFT', 'REVIEWING', 'EXPIRED', 'CLOSED'].includes(row.lifecycleStatus)" @click="renew(row)">续期</el-button>
                  <el-dropdown v-if="row.canEdit" trigger="click" @command="(cmd) => handleJobCommand(cmd, row)">
                    <el-button size="small" round>
                      更多 <el-icon class="el-icon--right"><ArrowDown /></el-icon>
                    </el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item :command="row.lifecycleStatus === 'DRAFT' ? 'edit' : 'view'">
                          {{ row.lifecycleStatus === 'DRAFT' ? '编辑岗位' : '查看岗位' }}
                        </el-dropdown-item>
                        <el-dropdown-item command="jd">审核结果</el-dropdown-item>
                        <el-dropdown-item command="copy">复制为草稿</el-dropdown-item>
                        <el-dropdown-item command="publish" divided
                                          :disabled="row.lifecycleStatus !== 'DRAFT'">发布</el-dropdown-item>
                        <el-dropdown-item command="delete">删除岗位</el-dropdown-item>
                        <el-dropdown-item v-if="row.lifecycleStatus === 'PAUSED'" command="resume" divided>启用招聘</el-dropdown-item>
                        <el-dropdown-item v-else command="pause" divided
                                          :disabled="row.lifecycleStatus !== 'PUBLISHED'">暂停招聘</el-dropdown-item>
                        <el-dropdown-item command="filled"
                                          :disabled="row.lifecycleStatus !== 'PUBLISHED'">招满下架</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                  <span v-if="!row.canEdit && !row.canManagePipeline" class="muted">只读</span>
                </div>
              </template>
            </el-table-column>
          </el-table>
          <div class="job-list-foot">
            <span v-if="jobsLoadingMore" class="loading-text">正在加载更多岗位...</span>
            <span v-else-if="jobsHasMore">继续向下滚动，加载更多岗位</span>
            <span v-else>已加载全部岗位</span>
          </div>
          </div>
        </el-tab-pane>

        <el-tab-pane :label="`投递管理 (${applications.length})`" name="applications">
          <el-table :data="applications" empty-text="暂无投递">
            <el-table-column label="候选人" min-width="190">
              <template #default="{ row }">
                <b>{{ row.candidateName || row.candidateNickname || '候选人' }}</b>
                <div class="muted">{{ row.candidateCity || '城市未填' }} · {{ row.workYears ? `${row.workYears} 年经验` : '经验未填' }} · {{ row.education || '学历未填' }}</div>
                <div class="muted">{{ parseList(row.skills).slice(0, 6).join(' / ') }}</div>
              </template>
            </el-table-column>
            <el-table-column label="投递岗位" min-width="180">
              <template #default="{ row }">
                <div class="clickable" @click="openHealthById(row.jobId)">{{ row.jobTitle }}</div>
                <div class="muted">{{ formatDate(row.createdAt) }}</div>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="120">
              <template #default="{ row }">
                <el-tag :type="applicationTagType(row.status)" effect="plain">{{ applicationLabel(row.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="处理动作" width="410">
              <template #default="{ row }">
                <div class="table-actions">
                  <el-button size="small" plain @click="openApplicationResume(row)">查看简历</el-button>
                  <template v-if="!isTerminalApplication(row)">
                    <el-button size="small" @click="transition(row, 'SCREENING')">进入筛选</el-button>
                    <el-button size="small" type="primary" plain @click="openInterview(row)">约面</el-button>
                    <el-button size="small" type="success" plain @click="transition(row, 'HIRED')">录用</el-button>
                    <el-button size="small" type="danger" plain @click="transition(row, 'REJECTED')">不合适</el-button>
                  </template>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="处罚与申诉" name="penalties">
          <el-table :data="penalties" empty-text="暂无处罚记录">
            <el-table-column prop="penaltyId" label="编号" width="80" />
            <el-table-column label="处罚" min-width="180">
              <template #default="{ row }">
                {{ penaltyTypeLabel(row.penaltyType) }}
                <span v-if="row.durationDays">（{{ row.durationDays }} 天）</span>
                <div class="muted">{{ row.reason || '—' }}</div>
              </template>
            </el-table-column>
            <el-table-column label="时间" width="260">
              <template #default="{ row }">
                <div class="muted">开始：{{ formatDate(row.startAt) }}</div>
                <div class="muted">结束：{{ row.endAt ? formatDate(row.endAt) : '长期' }}</div>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'ACTIVE' ? 'danger' : row.status === 'REVOKED' ? 'success' : 'info'" effect="plain">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-button v-if="row.status === 'ACTIVE'" size="small" type="warning" plain @click="openAppeal(row)">申诉</el-button>
              </template>
            </el-table-column>
          </el-table>

          <div style="margin-top: 22px; font-weight: 600">我的申诉</div>
          <el-table :data="appeals" style="margin-top: 10px" empty-text="暂无申诉">
            <el-table-column prop="appealId" label="编号" width="80" />
            <el-table-column prop="penaltyId" label="处罚编号" width="100" />
            <el-table-column prop="reason" label="申诉理由" min-width="240" />
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'APPROVED' ? 'success' : row.status === 'REJECTED' ? 'danger' : 'warning'" effect="plain">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="提交时间" width="180">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-drawer v-model="healthVisible" title="岗位健康度" size="560px">
      <template v-if="health">
        <div class="info-grid">
          <div class="info-item"><div class="info-label">岗位</div><div class="info-value">{{ health.job.title }}</div></div>
          <div class="info-item"><div class="info-label">生命周期</div><div class="info-value">{{ jobStatusLabel(health.job) }}</div></div>
          <div class="info-item"><div class="info-label">活跃度</div><div class="info-value">{{ activityLabel(health.job.activityLevel) }}</div></div>
          <div class="info-item"><div class="info-label">最近有效操作</div><div class="info-value">{{ formatDate(health.job.lastEffectiveActionAt) }}</div></div>
          <div class="info-item"><div class="info-label">最近续期</div><div class="info-value">{{ formatDate(health.job.lastRenewedAt) }}</div></div>
          <div class="info-item"><div class="info-label">到期时间</div><div class="info-value">{{ formatDate(health.job.expiresAt) }}</div></div>
          <div class="info-item"><div class="info-label">近 30 天投递</div><div class="info-value">{{ health.stats.applications30d ?? 0 }}</div></div>
          <div class="info-item"><div class="info-label">近 30 天已处理</div><div class="info-value">{{ health.stats.handledApplications ?? 0 }}</div></div>
          <div class="info-item"><div class="info-label">近 30 天面试</div><div class="info-value">{{ health.stats.interviews ?? 0 }}</div></div>
          <div class="info-item"><div class="info-label">最老未处理投递</div><div class="info-value">{{ formatDate(health.stats.oldestUnhandled) }}</div></div>
          <div class="info-item"><div class="info-label">当前处罚数</div><div class="info-value">{{ health.activePenalties ?? 0 }}</div></div>
        </div>
        <el-alert style="margin-top: 16px" type="info" :closable="false"
                  title="如何保持活跃" description="及时回复/处理投递、约面、更新或关闭岗位；只登录、只看投递或只点续期不会增加活跃度。" />
      </template>
    </el-drawer>

    <el-drawer v-model="resumeVisible" title="投递简历快照" size="760px">
      <div v-if="resumeDetail" v-loading="resumeLoading" class="application-resume">
        <div class="application-resume-head">
          <div>
            <div class="job-context-title">{{ resumeDetail.jobTitle }}</div>
            <div class="muted">{{ applicationLabel(resumeDetail.status) }} · 投递于 {{ formatDate(resumeDetail.createdAt) }}</div>
          </div>
          <el-tag v-if="resumeDetail.resume?.resumeFileId" type="info" effect="plain">
            {{ resumeDetail.resume.resumeFileName || '已上传简历附件' }}
          </el-tag>
        </div>
        <ResumeDocumentCard :basic="resumeSnapshot" :document="resumeDocument"
                            :skills="resumeSnapshot.skills || []" />
        <div v-if="!resumeDocument && !(resumeSnapshot.skills || []).length"
             class="muted" style="margin-top: 16px">这份投递没有可展示的在线简历内容。</div>
      </div>
    </el-drawer>

    <el-dialog v-model="appealVisible" title="提交申诉" width="520px">
      <el-form :model="appealForm" label-position="top">
        <el-form-item label="申诉理由">
          <el-input v-model="appealForm.reason" type="textarea" :rows="4" placeholder="请说明处罚有误的原因，并准备好合同等证明材料" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="appealVisible = false">取消</el-button>
        <el-button type="primary" :loading="appealSubmitting" @click="submitAppeal">提交申诉</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="interviewVisible" title="安排面试" width="560px">
      <div v-if="interviewTarget" style="margin-bottom: 16px; padding: 12px 14px; border-radius: 14px; background: #f8fafc; border: 1px solid #eef2f8">
        <div style="font-weight: 700; color: #1f2937">{{ interviewTarget.candidateName || interviewTarget.candidateNickname || '候选人' }}</div>
        <div class="muted">{{ interviewTarget.jobTitle }}</div>
      </div>
      <el-form :model="interviewForm" label-position="top">
        <el-form-item label="面试时间">
          <el-date-picker
            v-model="interviewForm.scheduledAt"
            type="datetime"
            value-format="YYYY-MM-DDTHH:mm:ss"
            format="YYYY-MM-DD HH:mm"
            placeholder="选择面试时间"
            style="width: 100%"
          />
        </el-form-item>
        <div style="display: grid; grid-template-columns: 160px 1fr; gap: 14px">
          <el-form-item label="时长（分钟）">
            <el-input-number v-model="interviewForm.durationMin" :min="15" :max="480" :step="15" style="width: 100%" />
          </el-form-item>
          <el-form-item label="面试方式">
            <el-select v-model="interviewForm.locationType" style="width: 100%">
              <el-option label="线上面试" value="ONLINE" />
              <el-option label="现场面试" value="ONSITE" />
              <el-option label="电话面试" value="PHONE" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item :label="interviewForm.locationType === 'ONLINE' ? '会议链接/平台' : interviewForm.locationType === 'PHONE' ? '联系电话' : '面试地址'">
          <el-input v-model="interviewForm.location" :placeholder="interviewForm.locationType === 'ONLINE' ? '腾讯会议/飞书/Zoom 链接或说明' : interviewForm.locationType === 'PHONE' ? '面试官联系电话' : '详细地址'" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="interviewForm.note" type="textarea" :rows="3" placeholder="给候选人的面试提醒，例如“请准备 5 分钟项目介绍”" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="interviewVisible = false">取消</el-button>
        <el-button type="primary" :loading="interviewSubmitting" @click="submitInterview">发送面试邀请</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="jdViewVisible" title="审核结果" width="780px" destroy-on-close>
      <el-skeleton v-if="jdViewLoading" :rows="5" animated />
      <template v-else-if="jdViewCheck">
        <el-alert v-if="['PENDING', 'RUNNING'].includes(jdViewCheck.status)" type="info" :closable="false" show-icon
                  title="后台 AI JD 校验进行中" description="岗位已发布；如校验不通过，系统会自动下架并通知你。"
                  style="margin-bottom: 12px" />
        <el-alert v-else-if="jdViewCheck.status === 'FAILED'" type="error" :closable="false" show-icon
                  title="AI JD 校验失败" :description="jdViewCheck.errorMessage || '请稍后重试'" style="margin-bottom: 12px" />
        <JdCheckReport v-if="jdViewCheck.result" :result="jdViewCheck.result" :job="jdViewJob" />
        <el-alert v-if="jdViewCheck.adminReview" style="margin-top: 14px"
                  :type="jdViewCheck.adminReview.decision === 'APPROVED' ? 'success' : 'error'"
                  :closable="false" show-icon
                  :title="jdViewCheck.adminReview.decision === 'APPROVED' ? '平台人工复核已通过' : '平台人工复核已驳回'"
                  :description="jdViewCheck.adminReview.note || '平台未填写复核说明'" />
        <el-alert v-else-if="jdViewCheck.manualReviewRequest" style="margin-top: 14px" type="info"
                  :closable="false" show-icon title="人工复核已提交，等待平台处理" />
        <el-input v-if="jdViewCheck.status === 'COMPLETED' && !jdViewCheck.passed && !jdViewCheck.adminReview && !jdViewCheck.manualReviewRequest"
                  v-model="jdViewNote" type="textarea" :rows="2" maxlength="500" show-word-limit
                  placeholder="申请人工复核的补充说明（可选）" style="margin-top: 14px" />
      </template>
      <template #footer>
        <el-button @click="jdViewVisible = false">关闭</el-button>
        <el-button v-if="jdViewCheck && jdViewCheck.status === 'COMPLETED' && !jdViewCheck.passed && !jdViewCheck.adminReview && !jdViewCheck.manualReviewRequest"
                   type="primary" :loading="jdViewSubmitting" @click="requestJdViewManualReview">
          申请人工复核
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import * as api from '../api'
import ResumeDocumentCard from '../components/ResumeDocumentCard.vue'
import JdCheckReport from '../components/JdCheckReport.vue'
import CitySelect from '../components/CitySelect.vue'
import { useAuthStore } from '../stores/auth'
import {
  APPLICATION_STATUS_LABELS,
  EMPLOYMENT_LABELS,
  PENALTY_TYPE_LABELS,
  ACTIVITY_LABELS,
  activityTagType,
  formatDate,
  parseList,
  salaryText,
  shortDate
} from '../utils/labels'

const router = useRouter()
const auth = useAuthStore()
const tab = ref('jobs')
const loading = ref(false)
const company = ref(null)
const stats = ref({})
const jobs = ref([])
const jobsTotal = ref(0)
const jobsPage = ref(1)
const jobsSize = 15
const jobsHasMore = ref(false)
const jobsLoading = ref(false)
const jobsLoadingMore = ref(false)
const jobListRef = ref(null)
let jobsLoadSeq = 0
const jobFilters = reactive({
  scope: auth.user?.isCompanyAdmin ? 'all' : 'mine',
  keyword: '',
  status: '',
  city: '',
  employmentType: ''
})
const jobStatusOptions = [
  { value: 'PUBLISHED', label: '在招' },
  { value: 'REVIEWING', label: '审核中' },
  { value: 'DRAFT', label: '草稿' },
  { value: 'REJECTED', label: '未通过' },
  { value: 'PAUSED', label: '已暂停' },
  { value: 'CLOSED', label: '已关闭' },
  { value: 'EXPIRED', label: '已过期' }
]
const applications = ref([])
const penalties = ref([])
const appeals = ref([])
const health = ref(null)
const healthVisible = ref(false)
const jdViewVisible = ref(false)
const jdViewLoading = ref(false)
const jdViewCheck = ref(null)
const jdViewJob = ref(null)
const jdViewJobId = ref(null)
const jdViewNote = ref('')
const jdViewSubmitting = ref(false)
const resumeVisible = ref(false)
const resumeLoading = ref(false)
const resumeDetail = ref(null)
const resumeSnapshot = computed(() => resumeDetail.value?.resume || {})
const resumeDocument = computed(() => resumeSnapshot.value?.resume || null)
const appealVisible = ref(false)
const appealSubmitting = ref(false)
const appealForm = reactive({ penaltyId: null, reason: '' })
const interviewVisible = ref(false)
const interviewSubmitting = ref(false)
const interviewTarget = ref(null)
const interviewApplicationId = ref(null)
const interviewForm = reactive({
  scheduledAt: '',
  durationMin: 60,
  locationType: 'ONLINE',
  location: '',
  note: ''
})

// 方法说明：处理：activityLabel 相关页面交互。
function activityLabel(level) {
  return ACTIVITY_LABELS[level] || level || '—'
}
// 方法说明：处理：lifecycleLabel 相关页面交互。
function lifecycleLabel(status) {
  const map = { PUBLISHED: '在招', REVIEWING: '审核中', PAUSED: '已暂停', CLOSED: '已关闭', EXPIRED: '已过期', DRAFT: '草稿' }
  return map[status] || status
}
// 方法说明：处理：jobStatusLabel 相关页面交互。
function jobStatusLabel(row) {
  if (row?.lifecycleStatus === 'DRAFT' && row?.moderationStatus === 'REJECTED') return '未通过'
  return lifecycleLabel(row?.lifecycleStatus)
}
// 方法说明：处理：lifecycleTagType 相关页面交互。
function lifecycleTagType(status) {
  if (status === 'PUBLISHED') return 'success'
  if (status === 'REVIEWING' || status === 'PAUSED') return 'warning'
  return 'info'
}
// 方法说明：处理：jobStatusTagType 相关页面交互。
function jobStatusTagType(row) {
  if (row?.lifecycleStatus === 'DRAFT' && row?.moderationStatus === 'REJECTED') return 'danger'
  return lifecycleTagType(row?.lifecycleStatus)
}
// 方法说明：处理：applicationLabel 相关页面交互。
function applicationLabel(status) {
  return APPLICATION_STATUS_LABELS[status] || status
}
// 方法说明：处理：applicationTagType 相关页面交互。
function applicationTagType(status) {
  if (['HIRED', 'OFFER'].includes(status)) return 'success'
  if (['REJECTED', 'DECLINED', 'WITHDRAWN'].includes(status)) return 'danger'
  if (['INTERVIEW', 'SCREENING'].includes(status)) return 'warning'
  return 'info'
}
// 方法说明：处理：isTerminalApplication 相关页面交互。
function isTerminalApplication(row) {
  return ['REJECTED', 'DECLINED', 'WITHDRAWN', 'HIRED'].includes(row?.status)
}

// 方法说明：保存/处理：handleJobScopeChange 相关页面交互。
function handleJobScopeChange() {
  loadAll()
}

// 方法说明：保存/处理：resetJobFilters 相关页面交互。
function resetJobFilters() {
  jobFilters.keyword = ''
  jobFilters.status = ''
  jobFilters.city = ''
  jobFilters.employmentType = ''
  jobFilters.scope = auth.user?.isCompanyAdmin ? 'all' : 'mine'
  loadAll()
}
// 方法说明：处理：penaltyTypeLabel 相关页面交互。
function penaltyTypeLabel(type) {
  return PENALTY_TYPE_LABELS[type] || type
}

// 方法说明：加载/刷新：loadAll 相关页面交互。
async function loadAll() {
  loading.value = true
  try {
    const [dash, comp, appList, penResp, appealList] = await Promise.all([
      api.getRecruiterDashboard({ scope: jobFilters.scope }),
      api.getRecruiterCompany(),
      api.getRecruiterApplications(),
      api.getRecruiterPenalties(),
      api.getRecruiterAppeals()
    ])
    stats.value = dash || {}
    company.value = comp.company
    applications.value = appList || []
    penalties.value = penResp.items || []
    appeals.value = appealList || []
  } catch (e) {
    ElMessage.error(e.message || '加载失败')
  } finally {
    loading.value = false
  }
  await loadJobs(true)
}

// 方法说明：加载当前招聘者的在招岗位列表。
async function loadJobs(reset = true) {
  const targetPage = reset ? 1 : jobsPage.value + 1
  const seq = reset ? ++jobsLoadSeq : jobsLoadSeq
  if (reset) jobsLoading.value = true
  else jobsLoadingMore.value = true
  try {
    const data = await api.getRecruiterJobs({
      scope: jobFilters.scope,
      keyword: jobFilters.keyword.trim() || undefined,
      status: jobFilters.status || undefined,
      city: jobFilters.city || undefined,
      employmentType: jobFilters.employmentType || undefined,
      page: targetPage,
      size: jobsSize
    })
    if (seq !== jobsLoadSeq) return
    if (reset) {
      jobs.value = data.items || []
      jobsPage.value = 1
      if (jobListRef.value) jobListRef.value.scrollTop = 0
    } else {
      jobs.value = [...jobs.value, ...(data.items || [])]
      jobsPage.value = targetPage
    }
    jobsTotal.value = data.total ?? jobs.value.length
    jobsHasMore.value = data.hasMore ?? jobs.value.length < jobsTotal.value
    await nextTick()
    maybeLoadMoreJobs()
  } catch (e) {
    if (seq === jobsLoadSeq) ElMessage.error(e.message || '加载岗位失败')
  } finally {
    if (seq === jobsLoadSeq) {
      jobsLoading.value = false
      jobsLoadingMore.value = false
    }
  }
}

// 方法说明：处理：maybeLoadMoreJobs 相关页面交互。
function maybeLoadMoreJobs() {
  if (loading.value || jobsLoading.value || jobsLoadingMore.value || !jobsHasMore.value) return
  const pane = jobListRef.value
  if (!pane) return
  if (pane.scrollHeight - pane.scrollTop - pane.clientHeight < 180) {
    loadJobs(false)
  }
}

// 方法说明：处理：onJobTableScroll 相关页面交互。
function onJobTableScroll() {
  maybeLoadMoreJobs()
}

// 方法说明：打开/切换：openApplicationResume 相关页面交互。
async function openApplicationResume(row) {
  resumeLoading.value = true
  try {
    resumeDetail.value = await api.getRecruiterApplicationDetail(row.applicationId)
    resumeVisible.value = true
  } catch (e) {
    ElMessage.error(e.message || '加载投递简历失败')
  } finally {
    resumeLoading.value = false
  }
}

// 方法说明：打开/切换：openHealth 相关页面交互。
async function openHealth(row) {
  try {
    health.value = await api.getJobHealth(row.jobId)
    healthVisible.value = true
  } catch (e) {
    ElMessage.error(e.message || '加载健康度失败')
  }
}
// 方法说明：打开/切换：openHealthById 相关页面交互。
async function openHealthById(jobId) {
  await openHealth({ jobId })
}

// 方法说明：处理：renew 相关页面交互。
async function renew(row) {
  try {
    await api.renewJob(row.jobId)
    ElMessage.success('已续期 45 天')
    loadAll()
  } catch (e) {
    ElMessage.error(e.message || '续期失败')
  }
}

// 方法说明：打开/切换：close 相关页面交互。
async function close(row, reason) {
  const label = reason === 'FILLED' ? '招满下架' : '暂停'
  try {
    await ElMessageBox.confirm(`确认将「${row.title}」${label}吗？`, '确认操作', { type: 'warning' })
    await api.closeJob(row.jobId, reason)
    ElMessage.success('操作成功')
    loadAll()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '操作失败')
    }
  }
}

// 方法说明：保存/处理：handleJobCommand 相关页面交互。
function handleJobCommand(command, row) {
  if (command === 'edit') {
    router.push(`/recruiter/jobs/${row.jobId}/edit`)
    return
  }
  if (command === 'view') {
    router.push(`/recruiter/jobs/${row.jobId}/view`)
    return
  }
  if (command === 'jd') {
    openJdView(row)
    return
  }
  if (command === 'copy') {
    copyJob(row)
    return
  }
  if (command === 'delete') {
    deleteJob(row)
    return
  }
  if (command === 'publish') {
    publishJobRow(row, false)
    return
  }
  if (command === 'resume') {
    publishJobRow(row, true)
    return
  }
  if (command === 'pause') {
    close(row, 'PAUSED')
    return
  }
  if (command === 'filled') {
    close(row, 'FILLED')
  }
}

// 方法说明：处理：deleteJob 相关页面交互。
async function deleteJob(row) {
  try {
    await ElMessageBox.confirm(`确认删除岗位「${row.title}」？删除后不可恢复。`, '删除岗位', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
  } catch (e) {
    return
  }
  try {
    await api.deleteJob(row.jobId)
    ElMessage.success('岗位已删除')
    await loadAll()
  } catch (e) {
    ElMessage.error(e.message || '删除岗位失败')
  }
}

// 方法说明：发送/提交：publishJobRow 相关页面交互。
async function publishJobRow(row, resume) {
  try {
    const data = await api.publishJob(row.jobId)
    if (data?.backgroundCheck) {
      ElMessage.success(resume ? '已提交审核，审核通过后自动恢复招聘' : '已提交审核，审核通过后自动上线')
    } else {
      ElMessage.success(resume ? '已启用招聘' : '岗位已发布')
    }
    await loadAll()
  } catch (e) {
    ElMessage.error(e.message || (resume ? '启用招聘失败' : '发布岗位失败'))
  }
}

// 方法说明：打开/切换：openJdView 相关页面交互。
async function openJdView(row) {
  jdViewJobId.value = row.jobId
  jdViewVisible.value = true
  jdViewLoading.value = true
  jdViewCheck.value = null
  jdViewJob.value = null
  jdViewNote.value = ''
  try {
    const [check, detail] = await Promise.all([
      api.getLatestJobJdCheck(row.jobId),
      api.getJob(row.jobId).catch(() => null)
    ])
    jdViewCheck.value = check
    jdViewJob.value = detail?.job || null
  } catch (e) {
    ElMessage.error(e.message || '加载 AI 检查失败')
  } finally {
    jdViewLoading.value = false
  }
}

// 方法说明：发送/提交：requestJdViewManualReview 相关页面交互。
async function requestJdViewManualReview() {
  if (!jdViewJobId.value) return
  jdViewSubmitting.value = true
  try {
    await api.requestManualReview(jdViewJobId.value, jdViewNote.value)
    ElMessage.success('已提交人工复核')
    const check = await api.getLatestJobJdCheck(jdViewJobId.value)
    jdViewCheck.value = check
    jdViewNote.value = ''
  } catch (e) {
    ElMessage.error(e.message || '提交人工复核失败')
  } finally {
    jdViewSubmitting.value = false
  }
}

// 方法说明：处理：copyJob 相关页面交互。
async function copyJob(row) {
  try {
    const copied = await api.copyJob(row.jobId)
    ElMessage.success('已复制为草稿，请继续编辑')
    router.push(`/recruiter/jobs/${copied.id}/edit`)
  } catch (e) {
    ElMessage.error(e.message || '复制失败')
  }
}

// 方法说明：处理：transition 相关页面交互。
async function transition(row, status) {
  try {
    if (status === 'HIRED' || status === 'REJECTED') {
      await ElMessageBox.confirm(`确认将候选人标记为“${applicationLabel(status)}”吗？`, '处理投递', { type: 'warning' })
    }
    await api.transitionApplication(row.applicationId, status, '')
    ElMessage.success('已更新投递状态')
    await loadAll()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '操作失败')
    }
  }
}

// 方法说明：处理：formatLocalDateTime 相关页面交互。
function formatLocalDateTime(date) {
  // 方法说明：处理：pad 相关页面交互。
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`
}

// 方法说明：打开/切换：openInterview 相关页面交互。
function openInterview(row) {
  interviewTarget.value = row
  interviewApplicationId.value = row.applicationId
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(10, 0, 0, 0)
  interviewForm.scheduledAt = formatLocalDateTime(date)
  interviewForm.durationMin = 60
  interviewForm.locationType = 'ONLINE'
  interviewForm.location = ''
  interviewForm.note = ''
  interviewVisible.value = true
}

// 方法说明：发送/提交：submitInterview 相关页面交互。
async function submitInterview() {
  if (!interviewForm.scheduledAt) return ElMessage.warning('请选择面试时间')
  if (!interviewForm.locationType) return ElMessage.warning('请选择面试方式')
  if (interviewForm.locationType !== 'ONLINE' && !interviewForm.location.trim()) {
    return ElMessage.warning(interviewForm.locationType === 'PHONE' ? '请填写面试联系电话' : '请填写面试地址')
  }
  if (new Date(interviewForm.scheduledAt).getTime() <= Date.now()) {
    return ElMessage.warning('面试时间必须晚于当前时间')
  }
  interviewSubmitting.value = true
  try {
    await api.createInterview(interviewApplicationId.value, {
      scheduledAt: interviewForm.scheduledAt,
      durationMin: interviewForm.durationMin,
      locationType: interviewForm.locationType,
      location: interviewForm.location,
      note: interviewForm.note
    })
    ElMessage.success('面试邀请已发送，等待候选人确认')
    interviewVisible.value = false
    await loadAll()
  } catch (e) {
    ElMessage.error(e.message || '发送面试邀请失败')
  } finally {
    interviewSubmitting.value = false
  }
}

// 方法说明：打开/切换：openAppeal 相关页面交互。
function openAppeal(penalty) {
  appealForm.penaltyId = penalty.penaltyId
  appealForm.reason = ''
  appealVisible.value = true
}

// 方法说明：发送/提交：submitAppeal 相关页面交互。
async function submitAppeal() {
  if (!appealForm.reason.trim()) {
    ElMessage.warning('请填写申诉理由')
    return
  }
  appealSubmitting.value = true
  try {
    await api.createAppeal({ penaltyId: appealForm.penaltyId, reason: appealForm.reason })
    ElMessage.success('申诉已提交，等待平台审核')
    appealVisible.value = false
    await loadAll()
  } catch (e) {
    ElMessage.error(e.message || '提交失败')
  } finally {
    appealSubmitting.value = false
  }
}

onMounted(async () => {
  if (auth.user && auth.user.isCompanyAdmin == null) {
    try {
      await auth.fetchMe()
    } catch (e) {
      // Keep the existing session; the backend still enforces role scope.
    }
  }
  jobFilters.scope = auth.user?.isCompanyAdmin ? 'all' : 'mine'
  await loadAll()
})
</script>

<style scoped>
.job-filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.job-table-scroll {
  max-height: calc(100vh - 390px);
  min-height: 360px;
  overflow-y: auto;
  scrollbar-gutter: stable;
}
.job-table-scroll :deep(.el-table__header-wrapper) {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #fff;
}
.job-list-foot {
  padding: 16px 8px 8px;
  text-align: center;
  color: var(--muted);
  font-size: 12px;
}
.job-list-foot .loading-text {
  color: var(--brand);
}
.application-resume-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 18px; }
.job-context-title { font-weight: 700; color: #1f2937; margin-bottom: 4px; }
.application-resume-head h3 { margin: 0 0 6px; }
.application-resume-title { margin-top: 16px; font-weight: 600; }
.application-resume-section { margin-top: 14px; }
.application-resume-section p { margin: 6px 0 0; white-space: pre-wrap; line-height: 1.7; color: #4b5162; font-size: 13px; }
.application-resume-item { padding: 8px 10px; margin-top: 8px; border-radius: 10px; background: #f8fafc; }
.application-resume-item-head { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; }
.application-resume-text { white-space: pre-wrap; line-height: 1.8; padding: 12px; border-radius: 10px; background: #f8fafc; }
</style>
