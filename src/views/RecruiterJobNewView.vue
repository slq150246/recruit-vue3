<!--
  文件说明：岗位发布/编辑表单：基本资料、JD、薪资、用工声明、地点和发布审核。
  依赖接口：getJobMembers、updateJobMembers、requestManualReview、publishJob、updateJob、createJob、getRecruiterCompany、getJob。
  关键方法：splitText、employmentLabel、signalStrengthLabel、levelMeta、openJobMembers、saveJobMembers、jobPayload、sleep、showJdResult、requestManualReview、publishThroughJdGate、submit。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page" style="max-width: 980px">
    <div class="page-head">
      <div>
        <h2 class="page-title">{{ pageTitle }}</h2>
        <div class="muted">{{ pageSubtitle }}</div>
      </div>
      <div class="page-head-actions">
        <el-button v-if="canManageMembers && !isReadOnly" @click="openJobMembers">岗位成员</el-button>
        <el-button @click="$router.push('/recruiter')">返回工作台</el-button>
      </div>
    </div>

    <el-alert v-if="isReadOnly && editing" type="info" :closable="false" show-icon
              title="当前岗位仅可查看"
              description="只有草稿和未通过岗位可以编辑；其他状态不能修改原岗位，如需调整请复制为草稿后修改。"
              style="margin-bottom: 16px" />
    <el-alert v-else-if="editing && !canEditJob" type="warning" :closable="false" show-icon
              title="当前账号对该岗位只有查看权限"
              description="只有岗位负责人和企业管理员可以修改岗位；其他 HR 可以查看岗位，但不能编辑、发布、续期或关闭。"
              style="margin-bottom: 16px" />
    <el-alert v-if="company && company.verifiedStatus !== 'VERIFIED'" type="warning" :closable="false" show-icon
              :title="company.verifiedStatus === 'PENDING' ? '企业认证审核中' : '企业尚未通过认证'"
              description="未认证企业仍可发布岗位，但推荐优先级会降低，求职者端会显示“企业未认证”；建议尽快完成认证。"
              style="margin-bottom: 16px" />

    <el-card shadow="never">
      <el-form :model="form" label-width="140px" :disabled="formDisabled">
        <el-divider content-position="left">基本信息</el-divider>
        <el-form-item label="标准岗位" required>
          <el-select v-model="form.positionName" filterable placeholder="选择标准岗位分类" style="width: 260px">
            <el-option-group v-for="group in dictionary.jobPositionGroups" :key="group.category"
                             :label="group.category">
              <el-option v-for="position in group.options" :key="position.name"
                         :label="position.name" :value="position.name" />
            </el-option-group>
          </el-select>
          <div class="muted">标准岗位用于搜索和推荐；企业展示的岗位名在下方自定义。</div>
        </el-form-item>
        <el-form-item label="岗位名称" required>
          <el-input v-model="form.title" maxlength="60" show-word-limit placeholder="例如：Java开发工程师（J19902XX）"
                    style="width: 420px" />
        </el-form-item>
        <el-form-item label="工作城市" required>
          <CitySelect v-model="form.city" placeholder="选择工作城市" style="width: 180px" />
          <el-input v-model="form.district" style="width: 180px; margin-left: 10px" placeholder="区县（可选）" />
        </el-form-item>
        <el-form-item label="详细地址">
          <el-input v-model="form.address" placeholder="可选" />
        </el-form-item>
        <el-form-item label="行业">
          <el-select v-model="form.industry" filterable placeholder="选择系统内置行业" style="width: 240px">
            <el-option v-for="industry in dictionary.industries" :key="industry"
                       :label="industry" :value="industry" />
          </el-select>
        </el-form-item>
        <el-form-item label="工作方式">
          <el-select v-model="form.workMode" style="width: 180px">
            <el-option label="现场办公" value="ONSITE" />
            <el-option label="混合办公" value="HYBRID" />
            <el-option label="远程办公" value="REMOTE" />
          </el-select>
        </el-form-item>

        <el-divider content-position="left">用工声明（必填）</el-divider>
        <el-form-item label="用工形式" required>
          <el-radio-group v-model="form.employmentType">
            <el-radio value="DIRECT">直招</el-radio>
            <el-radio value="OUTSOURCING">外包/驻场</el-radio>
            <el-radio value="DISPATCH">劳务派遣</el-radio>
            <el-radio value="HEADHUNTER">猎头/代招</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="劳动合同签约主体" required>
          <el-input v-model="form.contractSigner" placeholder="劳动合同上的公司名称" />
          <div class="muted">直招岗位应与发布企业一致；关联公司需勾选下方确认。</div>
        </el-form-item>
        <el-form-item v-if="form.employmentType === 'DIRECT' && company && form.contractSigner && form.contractSigner.trim().toLowerCase() !== company.name.toLowerCase()" label="关联主体确认">
          <el-checkbox v-model="form.confirmDirect">签约主体为发布企业的关联公司，确认按直招发布</el-checkbox>
        </el-form-item>
        <el-form-item label="实际工作地点类型" required>
          <el-select v-model="form.workSiteType" style="width: 200px">
            <el-option label="企业办公地" value="COMPANY_OFFICE" />
            <el-option label="客户现场" value="CLIENT_SITE" />
            <el-option label="远程" value="REMOTE" />
            <el-option label="其他" value="OTHER" />
          </el-select>
        </el-form-item>
        <el-form-item label="客户名称">
          <el-input v-model="form.clientName" placeholder="外包/驻场可填客户名称，涉密可留空" />
        </el-form-item>
        <el-form-item>
          <el-alert type="info" :closable="false" show-icon title="为什么要填这些"
                    description="求职者会看到用工形式、签约主体和工作地点类型；故意隐瞒外包/派遣会被举报并受到处罚。" />
        </el-form-item>

        <el-divider content-position="left">薪资与要求</el-divider>
        <el-form-item label="月薪范围" required>
          <el-input-number v-model="form.salaryMin" :min="0" :step="1000" :controls="false" style="width: 140px" />
          <span style="margin: 0 8px">-</span>
          <el-input-number v-model="form.salaryMax" :min="0" :step="1000" :controls="false" style="width: 140px" />
          <span class="muted" style="margin-left: 8px">元/月</span>
        </el-form-item>
        <el-form-item label="薪资月数">
          <el-input-number v-model="form.salaryMonths" :min="12" :max="24" style="width: 120px" />
        </el-form-item>
        <el-form-item label="招聘人数">
          <el-input-number v-model="form.headcount" :min="1" style="width: 120px" />
        </el-form-item>
        <el-form-item label="学历要求">
          <el-select v-model="form.education" style="width: 180px">
            <el-option v-for="item in ['不限', '初中及以下', '高中', '中专/中技', '大专', '本科', '硕士', '博士']"
                       :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item label="经验要求（年）">
          <el-input-number v-model="form.experienceMin" :min="0" :max="50" style="width: 110px" />
          <span style="margin: 0 8px">-</span>
          <el-input-number v-model="form.experienceMax" :min="0" :max="50" style="width: 110px" />
        </el-form-item>
        <el-form-item label="技能标签">
          <el-input v-model="form.skillsText" placeholder="多个用逗号分隔，如 Java, Spring Boot, MySQL" />
        </el-form-item>
        <el-form-item label="福利标签">
          <el-input v-model="form.benefitsText" placeholder="如 五险一金, 带薪年假, 弹性工作" />
        </el-form-item>

        <el-divider content-position="left">岗位描述</el-divider>
        <el-form-item label="职位描述">
          <el-input v-model="form.description" type="textarea" :rows="4" />
        </el-form-item>
        <el-form-item label="工作职责">
          <el-input v-model="form.responsibilities" type="textarea" :rows="4" />
        </el-form-item>
        <el-form-item label="任职要求">
          <el-input v-model="form.requirements" type="textarea" :rows="4" />
        </el-form-item>

        <el-form-item v-if="!isReadOnly">
          <el-button v-if="editing && jobStatus !== 'DRAFT'" type="primary" :loading="submitting"
                     :disabled="!canEditJob" @click="submit(false)">保存并重新发布</el-button>
          <template v-else>
            <el-button :loading="submitting" :disabled="!canEditJob" @click="submit(false)">保存草稿</el-button>
            <el-button type="primary" :loading="submitting" :disabled="!canEditJob" @click="submit(true)">发布岗位</el-button>
          </template>
          <el-button @click="$router.push('/recruiter')">取消</el-button>
        </el-form-item>
        <el-form-item v-else>
          <el-button @click="$router.push('/recruiter')">返回工作台</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-dialog v-model="jdDialog" title="AI JD 检查结果" width="780px" destroy-on-close>
      <template v-if="jdCheck || jdResult">
        <JdCheckReport :result="jdResult" />
        <el-alert v-if="jdCheck && jdCheck.adminReview" style="margin-top: 14px"
                  :type="jdCheck.adminReview.decision === 'APPROVED' ? 'success' : 'error'"
                  :closable="false" show-icon
                  :title="jdCheck.adminReview.decision === 'APPROVED' ? '平台人工复核已通过' : '平台人工复核已驳回'"
                  :description="jdCheck.adminReview.note || '平台未填写复核说明'" />
        <el-alert v-else-if="jdCheck && jdCheck.manualReviewRequest" style="margin-top: 14px"
                  type="info" :closable="false" show-icon title="人工复核已提交，等待平台处理" />
        <div class="jd-footnote">发布合规审核由平台自动执行规则审核和 AI 审核；未通过时可由招聘者申请人工复核。</div>
        <el-input v-if="jdCheck && !jdCheck.passed && !jdCheck.adminApproved && !jdCheck.adminReview && !jdCheck.manualReviewRequest"
                  v-model="jdManualNote" type="textarea" :rows="2" maxlength="500" show-word-limit
                  placeholder="申请人工复核的补充说明（可选），例如：签约主体为关联公司、岗位内容已修改" />
      </template>
      <template #footer>
        <el-button @click="jdDialog = false">关闭</el-button>
        <el-button v-if="jdCheck && !jdCheck.passed && !jdCheck.adminApproved && !jdCheck.adminReview && !jdCheck.manualReviewRequest"
                   type="primary" :loading="manualRequesting" @click="requestManualReview">
          申请人工复核
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="jobMembersVisible" title="岗位成员" width="620px">
      <div class="muted" style="margin-bottom: 14px">
        管理员可以看到全部岗位；招聘 HR 只能看到自己负责或参与的岗位。岗位负责人和协同人由企业管理员指定。
      </div>
      <el-form label-width="100px">
        <el-form-item label="岗位负责人">
          <el-select v-model="jobMembersForm.ownerRecruiterId" style="width: 100%">
            <el-option v-for="member in jobMembersInfo?.members || []" :key="member.recruiterId"
                       :label="`${member.realName || member.nickname || member.phone}${member.isCompanyAdmin ? '（管理员）' : ''}`"
                       :value="member.recruiterId" />
          </el-select>
        </el-form-item>
        <el-form-item label="协同 HR">
          <el-select v-model="jobMembersForm.collaboratorRecruiterIds" multiple style="width: 100%">
            <el-option v-for="member in collaboratorOptions" :key="member.recruiterId"
                       :label="`${member.realName || member.nickname || member.phone}${member.isCompanyAdmin ? '（管理员）' : ''}`"
                       :value="member.recruiterId" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="jobMembersVisible = false">取消</el-button>
        <el-button type="primary" :loading="jobMembersSaving" @click="saveJobMembers">保存岗位成员</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as api from '../api'
import CitySelect from '../components/CitySelect.vue'
import JdCheckReport from '../components/JdCheckReport.vue'
import { parseList } from '../utils/labels'
import { useDictionaryStore } from '../stores/dictionary'

const dictionary = useDictionaryStore()
const route = useRoute()
const router = useRouter()
const company = ref(null)
const submitting = ref(false)
const jobStatus = ref('')
const jdDialog = ref(false)
const jdResult = ref(null)
const jdCheck = ref(null)
const jdManualNote = ref('')
const manualRequesting = ref(false)
const jobMembersInfo = ref(null)
const jobMembersVisible = ref(false)
const jobMembersSaving = ref(false)
const jobMembersForm = reactive({ ownerRecruiterId: null, collaboratorRecruiterIds: [] })
const editingId = computed(() => (route.params.id ? Number(route.params.id) : null))
const editing = computed(() => editingId.value != null)
const viewMode = computed(() => route.query.mode === 'view')
const isReadOnly = computed(() => viewMode.value
  || (editing.value && Boolean(jobStatus.value) && jobStatus.value !== 'DRAFT'))
const currentJobId = ref(editingId.value)
const publishCheckMessage = 'AI JD 检查进行中，请稍候…'
const form = reactive({
  title: '',
  positionName: '',
  city: '',
  district: '',
  address: '',
  industry: '',
  workMode: 'HYBRID',
  employmentType: 'DIRECT',
  contractSigner: '',
  confirmDirect: false,
  clientName: '',
  workSiteType: 'COMPANY_OFFICE',
  salaryMin: 20000,
  salaryMax: 30000,
  salaryMonths: 12,
  headcount: 1,
  education: '本科',
  experienceMin: 3,
  experienceMax: 5,
  skillsText: '',
  benefitsText: '五险一金, 带薪年假',
  description: '',
  requirements: '',
  responsibilities: ''
})

const canManageMembers = computed(() => Boolean(jobMembersInfo.value?.canManage))
const canEditJob = computed(() => !editing.value || Boolean(jobMembersInfo.value?.canEdit))
const formDisabled = computed(() => isReadOnly.value || (editing.value && !canEditJob.value))
const pageTitle = computed(() => {
  if (isReadOnly.value) return '查看岗位'
  return editing.value ? '编辑岗位' : '发布岗位'
})
const pageSubtitle = computed(() => {
  if (isReadOnly.value) {
    return '当前岗位仅可查看。只有草稿和未通过岗位可以编辑，其他人无权修改已发布岗位。'
  }
  return editing.value
    ? '草稿或未通过岗位可以修改；发布时会重新执行规则和 AI 审核。'
    : '必须如实选择用工形式与签约主体；发布时会自动执行规则和 AI 双重审核。'
})
const collaboratorOptions = computed(() => (jobMembersInfo.value?.members || [])
  .filter((member) => member.recruiterId !== jobMembersForm.ownerRecruiterId))
const hasRisks = computed(() => Boolean(jdResult.value?.declaredConflict || (jdResult.value?.complianceIssues || []).length))
const sourceLabel = computed(() => ({
  AI: 'AI 检查',
  'AI+RULE': 'AI + 本地规则',
  RULE_FALLBACK: '本地规则'
}[jdResult.value?.source] || jdResult.value?.source || '未知'))
const confidenceLabel = computed(() => {
  const value = Number(jdResult.value?.confidence)
  return Number.isFinite(value) ? `${Math.round(value * 100)}%` : '-'
})

// 方法说明：处理：splitText 相关页面交互。
function splitText(text) {
  return String(text || '').split(/[,，]/).map((x) => x.trim()).filter(Boolean)
}

// 方法说明：处理：employmentLabel 相关页面交互。
function employmentLabel(value) {
  return {
    DIRECT: '直招',
    OUTSOURCING: '外包/驻场',
    DISPATCH: '劳务派遣',
    HEADHUNTER: '猎头/代招'
  }[value] || value
}

// 方法说明：处理：signalStrengthLabel 相关页面交互。
function signalStrengthLabel(value) {
  return { STRONG: '强信号', MEDIUM: '中等信号', WEAK: '弱信号' }[value] || '信号'
}

// 方法说明：处理：levelMeta 相关页面交互。
function levelMeta(level) {
  return {
    BLOCK: { label: '阻断', type: 'danger' },
    CONFIRM: { label: '需确认', type: 'warning' },
    SUGGEST: { label: '建议', type: 'info' }
  }[level] || { label: level || '提示', type: 'info' }
}

// 方法说明：打开/切换：openJobMembers 相关页面交互。
async function openJobMembers() {
  if (!currentJobId.value) return
  try {
    const info = await api.getJobMembers(currentJobId.value)
    jobMembersInfo.value = info
    jobMembersForm.ownerRecruiterId = info.ownerRecruiterId
    jobMembersForm.collaboratorRecruiterIds = info.collaboratorRecruiterIds || []
    jobMembersVisible.value = true
  } catch (e) {
    ElMessage.error(e.message || '加载岗位成员失败')
  }
}

// 方法说明：保存/处理：saveJobMembers 相关页面交互。
async function saveJobMembers() {
  if (!currentJobId.value || !jobMembersForm.ownerRecruiterId) {
    return ElMessage.warning('请选择岗位负责人')
  }
  jobMembersSaving.value = true
  try {
    const result = await api.updateJobMembers(currentJobId.value, {
      ownerRecruiterId: jobMembersForm.ownerRecruiterId,
      collaboratorRecruiterIds: jobMembersForm.collaboratorRecruiterIds
    })
    jobMembersVisible.value = false
    ElMessage.success('岗位成员已更新')
    if (jobMembersInfo.value) {
      jobMembersInfo.value = {
        ...jobMembersInfo.value,
        ownerRecruiterId: result.ownerRecruiterId,
        collaboratorRecruiterIds: result.collaboratorRecruiterIds
      }
    }
  } catch (e) {
    ElMessage.error(e.message || '保存岗位成员失败')
  } finally {
    jobMembersSaving.value = false
  }
}

// 方法说明：处理：jobPayload 相关页面交互。
function jobPayload(publishNow) {
  return {
    title: form.title,
    positionName: form.positionName,
    description: form.description,
    responsibilities: form.responsibilities,
    requirements: form.requirements,
    skills: splitText(form.skillsText),
    industry: form.industry,
    city: form.city,
    district: form.district,
    address: form.address,
    workMode: form.workMode,
    employmentType: form.employmentType,
    contractSigner: form.contractSigner,
    clientName: form.clientName,
    workSiteType: form.workSiteType,
    salaryMin: form.salaryMin,
    salaryMax: form.salaryMax,
    salaryMonths: form.salaryMonths,
    headcount: form.headcount,
    education: form.education,
    experienceMin: form.experienceMin,
    experienceMax: form.experienceMax,
    benefits: splitText(form.benefitsText),
    confirmDirect: form.confirmDirect,
    publishNow
  }
}

// 方法说明：处理：sleep 相关页面交互。
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// 方法说明：打开/切换：showJdResult 相关页面交互。
function showJdResult(check) {
  jdCheck.value = check
  jdResult.value = check?.result || check
  jdDialog.value = true
}

// 方法说明：发送/提交：requestManualReview 相关页面交互。
async function requestManualReview() {
  if (!currentJobId.value) return
  manualRequesting.value = true
  try {
    const result = await api.requestManualReview(currentJobId.value, jdManualNote.value)
    if (result.check) {
      jdCheck.value = result.check
      jdResult.value = result.check.result || jdResult.value
    }
    jdManualNote.value = ''
    ElMessage.success(result.message || '已提交人工复核')
  } catch (e) {
    ElMessage.error(e.message || '提交人工复核失败')
  } finally {
    manualRequesting.value = false
  }
}

// 方法说明：发送/提交：publishThroughJdGate 相关页面交互。
async function publishThroughJdGate(jobId) {
  const response = await api.publishJob(jobId)
  if (response.status === 'PUBLISHED' || response.status === 'REVIEWING') {
    if (response.message) ElMessage.info(response.message)
    return response.status
  }
  if (response.status === 'CHECK_BLOCKED') {
    showJdResult(response.check)
    return false
  }
  ElMessage.error('发布失败，请稍后重试')
  return false
}

// 方法说明：发送/提交：submit 相关页面交互。
async function submit(publishNow) {
  if (isReadOnly.value) {
    return ElMessage.warning('当前岗位仅可查看，不能修改')
  }
  if (editing.value && jobStatus.value && jobStatus.value !== 'DRAFT') {
    return ElMessage.warning('只有草稿和未通过岗位可以编辑')
  }
  if (!form.positionName) return ElMessage.warning('请选择标准岗位')
  if (!form.title.trim()) return ElMessage.warning('请填写岗位名称')
  if (form.title.trim().length < 2 || form.title.trim().length > 60) return ElMessage.warning('岗位名称需为 2-60 个字符')
  if (!form.city.trim()) return ElMessage.warning('请填写工作城市')
  if (form.salaryMin == null || form.salaryMax == null || form.salaryMin > form.salaryMax) {
    return ElMessage.warning('请填写正确的薪资范围')
  }
  if (!form.contractSigner.trim()) return ElMessage.warning('请填写劳动合同签约主体')
  if (!form.workSiteType) return ElMessage.warning('请选择实际工作地点类型')
  if (!form.description.trim()) return ElMessage.warning('请填写职位描述')
  if (!form.requirements.trim()) return ElMessage.warning('请填写任职要求')
  submitting.value = true
  try {
    const wasPublished = editing.value && jobStatus.value && jobStatus.value !== 'DRAFT'
    let jobId = currentJobId.value
    if (jobId) {
      await api.updateJob(jobId, jobPayload(false))
      if (wasPublished) jobStatus.value = 'DRAFT'
    } else {
      const created = await api.createJob(jobPayload(false))
      jobId = created.id
      currentJobId.value = jobId
    }
    if (!publishNow) {
      if (wasPublished) {
        const published = await publishThroughJdGate(jobId)
        if (published) {
          ElMessage.success(published === 'REVIEWING' ? '修改已提交审核，审核通过后自动上线' : '修改已重新发布上线')
          router.push('/recruiter')
        }
        return
      }
      ElMessage.success('草稿已保存')
      router.push('/recruiter')
      return
    }
    const published = await publishThroughJdGate(jobId)
    if (published) {
      ElMessage.success(published === 'REVIEWING' ? '岗位已提交审核，规则和 AI JD 校验通过后自动上线' : '岗位已发布上线')
      router.push('/recruiter')
    }
  } catch (e) {
    ElMessage.error(e.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    await dictionary.load()
    const [data, jobData, jobsMembers] = await Promise.all([
      api.getRecruiterCompany(),
      editingId.value ? api.getJob(editingId.value) : Promise.resolve(null),
      editingId.value ? api.getJobMembers(editingId.value).catch(() => null) : Promise.resolve(null)
    ])
    jobMembersInfo.value = jobsMembers
    company.value = data.company
    if (data.company) {
      form.industry = data.company.industry || ''
      form.city = data.company.city || ''
      form.contractSigner = data.company.name
    }
    if (jobData && jobData.job) {
      const job = jobData.job
      jobStatus.value = job.lifecycleStatus || ''
      if (viewMode.value || job.lifecycleStatus !== 'DRAFT') {
        router.replace(`/recruiter/jobs/${editingId.value}/view`)
        return
      }
      form.title = job.title || ''
      form.positionName = job.positionName || ''
      form.city = job.city || ''
      form.district = job.district || ''
      form.address = job.address || ''
      form.industry = job.industry || ''
      form.workMode = job.workMode || 'HYBRID'
      form.employmentType = job.employmentType || 'DIRECT'
      form.contractSigner = job.contractSigner || ''
      form.confirmDirect = job.employmentType === 'DIRECT' && data.company &&
        job.contractSigner && job.contractSigner.trim().toLowerCase() !== data.company.name.toLowerCase()
      form.clientName = job.clientName || ''
      form.workSiteType = job.workSiteType || 'COMPANY_OFFICE'
      form.salaryMin = job.salaryMin
      form.salaryMax = job.salaryMax
      form.salaryMonths = job.salaryMonths || 12
      form.headcount = job.headcount || 1
      form.education = job.education || ''
      form.experienceMin = job.experienceMin
      form.experienceMax = job.experienceMax
      form.skillsText = parseList(job.skills).join(', ')
      form.benefitsText = parseList(job.benefits).join(', ')
      form.description = job.description || ''
      form.requirements = job.requirements || ''
      form.responsibilities = job.responsibilities || ''
    }
  } catch (e) {
    ElMessage.error(e.message || '加载岗位信息失败')
    if (editing.value) router.push('/recruiter')
  }
})
</script>
