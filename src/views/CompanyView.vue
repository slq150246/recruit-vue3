<!--
  文件说明：企业资料与招聘团队：认证、营业执照 OCR、团队邀请/激活/移除和角色调整。
  依赖接口：getRecruiterCompany、getCompanyTeam、removeCompanyMember、activateCompanyMember、setCompanyMemberAdmin、joinCompany、createCompanyInvite、updateRecruiterCompany、uploadFile、ocrBusinessLicense、submitCompanyVerification、supplementCompanyAuthorization、getFileBlob。
  关键方法：load、openRemove、confirmRemove、activateMember、toggleAdmin、joinOtherCompany、generateInvite、saveProfile、uploadLicense、uploadAuthorization、recognizeLicense、submitVerification、supplementAuthorization、preview、members。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page company-page">
    <div class="page-head">
      <div>
        <div class="eyebrow"><el-icon><OfficeBuilding /></el-icon> 企业资料与认证</div>
        <h2 class="page-title">企业资料</h2>
        <div class="muted">企业认证一年有效；未认证或认证过期仍可发布岗位，但会降低推荐优先级并提示求职者核实。认证材料仅平台管理员可查看。</div>
      </div>
      <el-button round @click="load">刷新</el-button>
    </div>

    <el-skeleton v-if="loading" :rows="6" animated />
    <template v-else-if="company">
      <el-alert v-if="company.verifiedStatus !== 'VERIFIED'" style="margin-bottom: 16px"
                type="warning" :closable="false" show-icon
                :title="companyStatusTitle"
                :description="companyStatusDescription" />

      <div class="company-grid">
        <el-card shadow="never">
          <template #header>
            <div class="card-head">
              <b>基本信息</b>
              <span class="muted">招聘者看到的公司信息</span>
            </div>
          </template>
          <div class="company-brand">
            <CompanyLogo :name="company.name" :logo-url="company.logoUrl" size="large" />
            <div>
              <b>{{ company.name }}</b>
              <span class="muted">{{ company.verifiedStatus === 'VERIFIED'
                ? `已通过平台认证${company.verifiedExpiresAt ? '，有效期至 ' + formatDate(company.verifiedExpiresAt) : ''}`
                : company.verifiedStatus === 'EXPIRED' ? '认证已过期' : '未通过平台认证' }}</span>
            </div>
          </div>
          <el-form :model="form" label-width="160px">
            <el-form-item label="企业名称" required>
              <el-input v-model="form.name" :disabled="lockIdentity" placeholder="营业执照上的企业名称" />
            </el-form-item>
            <el-form-item label="统一社会信用代码" required>
              <el-input v-model="form.unifiedSocialCreditCode" :disabled="lockIdentity" maxlength="18"
                        placeholder="18 位统一社会信用代码" />
              <div v-if="!lockIdentity" class="muted" style="font-size: 11px; margin-top: 4px">
                企业名称和统一社会信用代码可以修改；修改后需要重新提交认证审核。
              </div>
            </el-form-item>
            <el-form-item label="企业类型">
              <el-select v-model="form.companyType" style="width: 200px">
                <el-option label="自营企业" value="GENERAL" />
                <el-option label="人力资源服务公司" value="HR_SERVICE" />
              </el-select>
            </el-form-item>
            <el-form-item label="所属行业">
              <el-select v-model="form.industries" multiple filterable collapse-tags collapse-tags-tooltip
                         placeholder="可多选，选择系统内置行业" style="width: 420px">
                <el-option v-for="industry in dictionary.industries" :key="industry"
                           :label="industry" :value="industry" />
              </el-select>
              <div class="muted" style="font-size: 11px; margin-top: 4px">综合型企业可同时选择多个行业</div>
            </el-form-item>
            <el-form-item label="企业规模">
              <el-select v-model="form.size" clearable style="width: 200px">
                <el-option label="0-49人" value="0-49人" />
                <el-option label="50-99人" value="50-99人" />
                <el-option label="100-499人" value="100-499人" />
                <el-option label="500-999人" value="500-999人" />
                <el-option label="1000人以上" value="1000人以上" />
              </el-select>
            </el-form-item>
            <el-form-item label="所在城市">
              <CitySelect v-model="form.city" placeholder="选择所在城市" />
            </el-form-item>
            <el-form-item label="企业地址">
              <el-input v-model="form.address" />
            </el-form-item>
            <el-form-item label="官网">
              <el-input v-model="form.website" placeholder="https://..." />
            </el-form-item>
            <el-form-item label="Logo 地址">
              <el-input v-model="form.logoUrl" placeholder="可选，填写图片 URL" />
            </el-form-item>
            <el-form-item label="企业简介">
              <el-input v-model="form.description" type="textarea" :rows="4" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" round :loading="saving" @click="saveProfile">保存企业资料</el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <el-card shadow="never">
          <template #header>
            <div class="card-head">
              <b>企业认证</b>
              <el-tag :type="statusTagType" effect="light" round>{{ statusLabel }}</el-tag>
            </div>
          </template>

          <div v-if="verification" class="verification-box">
            <div class="verification-title">最近一次提交</div>
            <div class="verification-row"><span>提交时间</span><b>{{ formatDate(verification.submittedAt) }}</b></div>
            <div v-if="assessment" class="verification-row">
              <span>核验方式</span>
              <b>{{ assessment.decision === 'AUTO_APPROVED' ? '基础自动核验' : '人工审核' }} · 风险分 {{ assessment.riskScore }}</b>
            </div>
            <div class="verification-row"><span>营业执照</span>
              <el-button link type="primary" @click="preview(verification.businessLicenseFileId)">
                {{ verification.businessLicenseName || '查看附件' }}
              </el-button>
            </div>
            <div v-if="verification.authorizationFileId" class="verification-row"><span>授权材料</span>
              <el-button link type="primary" @click="preview(verification.authorizationFileId)">
                {{ verification.authorizationName || '查看附件' }}
              </el-button>
            </div>
            <div v-if="verification.reviewNote" class="verification-row"><span>审核意见</span><b>{{ verification.reviewNote }}</b></div>
          </div>

          <template v-if="canSubmit">
            <el-divider content-position="left">提交认证</el-divider>
            <el-form label-position="top">
              <el-form-item label="营业执照（必填）">
                <el-upload :show-file-list="false" :http-request="uploadLicense">
                  <el-button plain round :loading="uploadingLicense">
                    <el-icon style="margin-right: 4px"><Upload /></el-icon>{{ licenseFileId ? '重新上传营业执照' : '上传营业执照' }}
                  </el-button>
                </el-upload>
                <div v-if="licenseFileName" class="uploaded-file">
                  <el-icon><Document /></el-icon>{{ licenseFileName }}
                </div>
                <div v-if="uploadingLicense || ocrLoading" class="muted" style="margin-top: 8px">
                  正在上传并识别营业执照，请稍候…
                </div>
                <el-alert v-if="licenseAuthError" style="margin-top: 10px" type="error" :closable="false" show-icon
                          title="认证失败" :description="licenseAuthError" />
                <div v-if="ocrResult" class="license-ocr-result">
                  <div><span>识别企业</span>{{ ocrResult.companyName || '未识别' }}</div>
                  <div><span>信用代码</span>{{ ocrResult.unifiedSocialCreditCode || '未识别' }}
                    <el-tag v-if="ocrResult.unifiedSocialCreditCode" size="small"
                            :type="ocrResult.creditCodeValid ? 'success' : 'danger'">
                      {{ ocrResult.creditCodeValid ? '校验通过' : '校验不通过' }}
                    </el-tag>
                  </div>
                  <div><span>法定代表人</span>{{ ocrResult.legalRepresentative || '未识别' }}</div>
                  <div><span>注册地址</span>{{ ocrResult.registeredAddress || '未识别' }}</div>
                  <div><span>营业期限</span>{{ ocrResult.validFrom || '—' }} 至 {{ ocrResult.validTo || '—' }}</div>
                </div>
              </el-form-item>
              <el-form-item label="授权材料（可选）">
                <el-upload :show-file-list="false" :http-request="uploadAuthorization">
                  <el-button plain round :loading="uploadingAuthorization">
                    <el-icon style="margin-right: 4px"><Upload /></el-icon>{{ authorizationFileId ? '重新上传授权材料' : '上传授权材料' }}
                  </el-button>
                </el-upload>
                <div v-if="authorizationFileName" class="uploaded-file">
                  <el-icon><Document /></el-icon>{{ authorizationFileName }}
                </div>
              </el-form-item>
              <el-form-item label="认证说明">
                <el-input v-model="verificationNote" type="textarea" :rows="3"
                          placeholder="可选：说明企业情况、关联主体关系等" />
              </el-form-item>
              <el-button type="primary" round :loading="submitting" @click="submitVerification">提交认证</el-button>
            </el-form>
          </template>

          <el-alert v-else-if="company.verifiedStatus === 'PENDING'" style="margin-top: 16px"
                    type="info" :closable="false" show-icon title="材料审核中"
                    description="平台管理员会人工审核，审核通过或驳回后会通知你。" />

          <div v-if="canSupplementAuthorization" class="supplement-auth">
            <el-alert type="warning" :closable="false" show-icon title="授权材料尚未提交"
                      description="可以现在补交授权材料，补交后会同步给平台审核员。" />
            <div class="supplement-auth-actions">
              <el-upload :show-file-list="false" :http-request="uploadAuthorization">
                <el-button plain round :loading="uploadingAuthorization">上传授权材料</el-button>
              </el-upload>
              <span v-if="authorizationFileName" class="uploaded-file">
                <el-icon><Document /></el-icon>{{ authorizationFileName }}
              </span>
              <el-button type="primary" round :loading="supplementing" :disabled="!authorizationFileId"
                         @click="supplementAuthorization">补交授权材料</el-button>
            </div>
          </div>
          <el-alert v-if="company.verifiedStatus === 'VERIFIED'" style="margin-top: 16px" type="success"
                    :closable="false" show-icon
                    title="企业已认证"
                    :description="company.verifiedExpiresAt
                      ? `认证有效期至 ${formatDate(company.verifiedExpiresAt)}，到期前请及时重新认证。`
                      : '已具备发布岗位的资格。'" />
        </el-card>
      </div>

      <el-card shadow="never" style="margin-top: 20px">
        <template #header>
          <div class="card-head">
            <b>招聘团队</b>
            <span class="muted">同一公司可多个 HR 账号同时发布岗位</span>
          </div>
        </template>
        <div v-if="team.canManage" class="team-invite">
          <template v-if="team.inviteCode">
            <span>招聘邀请码：</span>
            <b class="invite-code">{{ team.inviteCode }}</b>
            <span class="muted" v-if="team.inviteExpiresAt">有效期至 {{ formatDate(team.inviteExpiresAt) }}</span>
            <el-button size="small" :loading="inviteLoading" @click="generateInvite">重新生成</el-button>
          </template>
          <template v-else>
            <span class="muted">还没有有效的招聘邀请码</span>
            <el-button size="small" type="primary" plain :loading="inviteLoading" @click="generateInvite">生成邀请码</el-button>
          </template>
          <div class="muted" style="margin-top: 8px">
            新 HR 注册时填写该邀请码即可加入公司，不需要再创建一个新公司；企业认证由企业管理员统一维护。
          </div>
        </div>
        <div v-else class="muted" style="margin-bottom: 12px">仅企业管理员可以生成招聘邀请码。</div>
        <el-table :data="team.members || []" size="small">
          <el-table-column label="HR" min-width="180">
            <template #default="{ row }">
              <b>{{ row.realName || row.nickname || '未填写姓名' }}</b>
              <span v-if="row.isCompanyAdmin" class="muted"> · 企业管理员</span>
            </template>
          </el-table-column>
          <el-table-column prop="phone" label="手机号" width="130" />
          <el-table-column label="岗位" min-width="130">
            <template #default="{ row }">{{ row.jobTitle || '招聘者' }}</template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="100" />
          <el-table-column v-if="team.canManage" label="操作" width="190">
            <template #default="{ row }">
              <template v-if="row.userId !== team.currentUserId">
                <el-button v-if="row.status === 'PENDING'" link type="success" @click="activateMember(row)">
                  激活
                </el-button>
                <template v-else>
                  <el-button link type="primary" @click="toggleAdmin(row)">
                    {{ row.isCompanyAdmin ? '取消管理员' : '设为管理员' }}
                  </el-button>
                </template>
                <el-button link type="danger" @click="openRemove(row)">移除</el-button>
              </template>
            </template>
          </el-table-column>
        </el-table>
        <div class="team-join">
          <span class="muted">已有其他公司邀请码？</span>
          <el-input v-model="joinInviteCode" size="small" placeholder="输入邀请码加入其他公司" style="width: 220px" />
          <el-button size="small" :loading="joining" @click="joinOtherCompany">加入其他公司</el-button>
          <div class="muted" style="width: 100%; margin-top: 6px">
            当前账号必须没有未交接岗位；企业管理员加入新公司前，原公司需要先设置其他管理员。
          </div>
        </div>
      </el-card>
    </template>

    <el-dialog v-model="removeVisible" title="移除团队成员" width="520px">
      <div v-if="removeTarget" class="muted" style="margin-bottom: 14px">
        将移除 {{ removeTarget.realName || removeTarget.nickname || removeTarget.phone }}。
        该成员负责的岗位、面试和会话会移交给以下 HR，移交给当前管理员默认操作。
      </div>
      <el-form label-width="90px">
        <el-form-item label="岗位交接人">
          <el-select v-model="handoverUserId" style="width: 100%">
            <el-option v-for="member in handoverCandidates" :key="member.userId"
                       :label="`${member.realName || member.nickname || member.phone}${member.isCompanyAdmin ? '（管理员）' : ''}`"
                       :value="member.userId" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="removeVisible = false">取消</el-button>
        <el-button type="danger" :loading="removing" :disabled="!handoverUserId" @click="confirmRemove">
          确认移除并交接
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Document, MagicStick, OfficeBuilding, Upload } from '@element-plus/icons-vue'
import CompanyLogo from '../components/CompanyLogo.vue'
import * as api from '../api'
import CitySelect from '../components/CitySelect.vue'
import { useAuthStore } from '../stores/auth'
import { useDictionaryStore } from '../stores/dictionary'
import { formatDate } from '../utils/labels'

const auth = useAuthStore()
const dictionary = useDictionaryStore()
const loading = ref(false)
const saving = ref(false)
const submitting = ref(false)
const uploadingLicense = ref(false)
const uploadingAuthorization = ref(false)
const company = ref(null)
const verification = ref(null)
const assessment = ref(null)
const licenseFileId = ref(null)
const licenseFileName = ref('')
const ocrLoading = ref(false)
const ocrResult = ref(null)
const team = ref({ members: [], canManage: false })
const inviteLoading = ref(false)
const removeVisible = ref(false)
const removeTarget = ref(null)
const handoverUserId = ref(null)
const removing = ref(false)
const joinInviteCode = ref('')
const joining = ref(false)
const authorizationFileId = ref(null)
const authorizationFileName = ref('')
const verificationNote = ref('')
const licenseAuthError = ref('')

const form = reactive({
  name: '',
  unifiedSocialCreditCode: '',
  companyType: 'GENERAL',
  industries: [],
  size: '',
  city: '',
  address: '',
  website: '',
  logoUrl: '',
  description: ''
})

const statusLabel = computed(() => {
  if (!company.value) return ''
  return {
    VERIFIED: '已认证',
    EXPIRED: '认证已过期',
    PENDING: '审核中',
    REJECTED: '已驳回',
    UNVERIFIED: '未认证'
  }[company.value.verifiedStatus] || company.value.verifiedStatus
})
const statusTagType = computed(() => {
  if (!company.value) return 'info'
  if (company.value.verifiedStatus === 'VERIFIED') return 'success'
  if (company.value.verifiedStatus === 'EXPIRED') return 'danger'
  if (company.value.verifiedStatus === 'PENDING') return 'warning'
  if (company.value.verifiedStatus === 'REJECTED') return 'danger'
  return 'info'
})
const companyStatusTitle = computed(() => {
  if (!company.value) return ''
  if (company.value.verifiedStatus === 'PENDING') return '认证材料审核中'
  if (company.value.verifiedStatus === 'EXPIRED') return '企业认证已过期'
  return '企业尚未通过认证'
})
const companyStatusDescription = computed(() => {
  if (!company.value) return ''
  if (company.value.verifiedStatus === 'PENDING') {
    return '企业仍可发布岗位，但平台会提示求职者核实企业信息。'
  }
  if (company.value.verifiedStatus === 'EXPIRED') {
    return '企业仍可发布岗位，但推荐优先级会降低，求职者端会显示“认证已过期”；请重新提交认证材料。'
  }
  return '企业仍可发布岗位，但推荐优先级会降低，求职者端会显示“企业未认证”；建议尽快提交认证。'
})
const canSubmit = computed(() => company.value && !['PENDING', 'VERIFIED'].includes(company.value.verifiedStatus))
const canSupplementAuthorization = computed(() => Boolean(company.value
  && company.value.verifiedStatus === 'PENDING'
  && verification.value
  && !verification.value.authorizationFileId))
const supplementing = ref(false)
const lockIdentity = computed(() => false)

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load(preserveDraft = false) {
  loading.value = true
  try {
    const data = await api.getRecruiterCompany()
    company.value = data.company || null
    verification.value = data.verification || null
    assessment.value = data.assessment || null
    if (data.company) {
      form.name = data.company.name || ''
      form.unifiedSocialCreditCode = data.company.unifiedSocialCreditCode || ''
      form.companyType = data.company.companyType || 'GENERAL'
      form.industries = String(data.company.industries || data.company.industry || '')
        .split(',').map((item) => item.trim()).filter(Boolean)
      form.size = data.company.size || ''
      form.city = data.company.city || ''
      form.address = data.company.address || ''
      form.website = data.company.website || ''
      form.logoUrl = data.company.logoUrl || ''
      form.description = data.company.description || ''
    }
    if (!preserveDraft) {
      verificationNote.value = ''
      licenseFileId.value = null
      licenseFileName.value = ''
      ocrResult.value = null
      licenseAuthError.value = ''
      authorizationFileId.value = null
      authorizationFileName.value = ''
    }
  } catch (e) {
    ElMessage.error(e.message || '加载企业资料失败')
  } finally {
    loading.value = false
  }
  try {
    await auth.fetchMe()
  } catch (e) {
    // header state refresh is best-effort
  }
  try {
    team.value = await api.getCompanyTeam()
  } catch (e) {
    team.value = { members: [], canManage: false }
  }
}

const handoverCandidates = computed(() => {
  // 方法说明：处理：members 相关页面交互。
  const members = (team.value.members || []).filter((member) => member.status === 'ACTIVE')
  return removeTarget.value
    ? members.filter((member) => member.userId !== removeTarget.value.userId)
    : members
})

// 方法说明：打开/切换：openRemove 相关页面交互。
function openRemove(row) {
  removeTarget.value = row
  const members = team.value.members || []
  handoverUserId.value = team.value.currentUserId && team.value.currentUserId !== row.userId
    ? team.value.currentUserId
    : (members.find((member) => member.userId !== row.userId)?.userId || null)
  removeVisible.value = true
}

// 方法说明：保存/处理：confirmRemove 相关页面交互。
async function confirmRemove() {
  if (!removeTarget.value || !handoverUserId.value) return
  removing.value = true
  try {
    await api.removeCompanyMember(removeTarget.value.userId, handoverUserId.value)
    ElMessage.success('成员已移除，岗位和会话已交接')
    removeVisible.value = false
    team.value = await api.getCompanyTeam()
  } catch (e) {
    ElMessage.error(e.message || '移除成员失败')
  } finally {
    removing.value = false
  }
}

// 方法说明：处理：activateMember 相关页面交互。
async function activateMember(row) {
  try {
    await api.activateCompanyMember(row.userId)
    ElMessage.success('成员已激活，可以登录使用招聘功能')
    team.value = await api.getCompanyTeam()
  } catch (e) {
    ElMessage.error(e.message || '激活成员失败')
  }
}

// 方法说明：打开/切换：toggleAdmin 相关页面交互。
async function toggleAdmin(row) {
  try {
    await api.setCompanyMemberAdmin(row.userId, !row.isCompanyAdmin)
    ElMessage.success(row.isCompanyAdmin ? '已取消管理员身份' : '已设为管理员')
    team.value = await api.getCompanyTeam()
  } catch (e) {
    ElMessage.error(e.message || '角色调整失败')
  }
}

// 方法说明：处理：joinOtherCompany 相关页面交互。
async function joinOtherCompany() {
  if (!joinInviteCode.value.trim()) return ElMessage.warning('请输入公司邀请码')
  joining.value = true
  try {
    const result = await api.joinCompany(joinInviteCode.value.trim())
    ElMessage.success(result.message || '已提交加入申请')
    joinInviteCode.value = ''
    if (result.pending) {
      auth.logout()
      setTimeout(() => { window.location.href = '/login' }, 900)
      return
    }
    await load()
  } catch (e) {
    ElMessage.error(e.message || '加入公司失败')
  } finally {
    joining.value = false
  }
}

// 方法说明：处理：generateInvite 相关页面交互。
async function generateInvite() {
  inviteLoading.value = true
  try {
    const invite = await api.createCompanyInvite()
    team.value = { ...team.value, inviteCode: invite.code, inviteExpiresAt: invite.expiresAt }
    ElMessage.success('邀请码已生成，请发给需要加入公司的 HR')
  } catch (e) {
    ElMessage.error(e.message || '生成邀请码失败')
  } finally {
    inviteLoading.value = false
  }
}

// 方法说明：保存候选人资料。
async function saveProfile() {
  if (!form.name.trim()) return ElMessage.warning('请填写企业名称')
  saving.value = true
  try {
    await api.updateRecruiterCompany({
      ...form,
      industry: form.industries[0] || '',
      industries: form.industries
    })
    ElMessage.success('企业资料已保存，已上传的认证材料草稿已保留')
    await load(true)
  } catch (e) {
    ElMessage.error(e.message || '保存失败')
  } finally {
    saving.value = false
  }
}

// 方法说明：发送/提交：uploadLicense 相关页面交互。
async function uploadLicense(options) {
  uploadingLicense.value = true
  licenseAuthError.value = ''
  ocrResult.value = null
  try {
    const data = await api.uploadFile(options.file, 'COMPANY_LICENSE')
    licenseFileId.value = data.fileId
    licenseFileName.value = data.originalName || options.file.name
    await recognizeLicense()
    options.onSuccess(data)
  } catch (e) {
    licenseAuthError.value = e.message || '营业执照上传失败'
    ElMessage.error(e.message || '认证失败')
    options.onError(e)
  } finally {
    uploadingLicense.value = false
  }
}

// 方法说明：发送/提交：uploadAuthorization 相关页面交互。
async function uploadAuthorization(options) {
  uploadingAuthorization.value = true
  try {
    const data = await api.uploadFile(options.file, 'COMPANY_AUTHORIZATION')
    authorizationFileId.value = data.fileId
    authorizationFileName.value = data.originalName || options.file.name
    options.onSuccess(data)
  } catch (e) {
    ElMessage.error(e.message || '上传失败')
    options.onError(e)
  } finally {
    uploadingAuthorization.value = false
  }
}

// 方法说明：处理：recognizeLicense 相关页面交互。
async function recognizeLicense() {
  if (!licenseFileId.value) return
  ocrLoading.value = true
  licenseAuthError.value = ''
  try {
    const data = await api.ocrBusinessLicense(licenseFileId.value)
    ocrResult.value = data
    if (!data.unifiedSocialCreditCode || data.creditCodeValid === false) {
      licenseAuthError.value = '营业执照统一社会信用代码未识别或校验位不通过，请重新上传清晰且有效的营业执照。'
      ElMessage.error('认证失败')
      return
    }
    ElMessage.success('营业执照识别成功，识别结果仅供核对，不会自动修改企业资料')
  } catch (e) {
    licenseAuthError.value = e.message || '营业执照识别失败'
    ElMessage.error('认证失败')
  } finally {
    ocrLoading.value = false
  }
}

// 方法说明：发送/提交：submitVerification 相关页面交互。
async function submitVerification() {
  if (!form.unifiedSocialCreditCode.trim()) return ElMessage.warning('请先在基本信息里填写统一社会信用代码')
  if (!licenseFileId.value) return ElMessage.warning('请上传营业执照')
  submitting.value = true
  try {
    const result = await api.submitCompanyVerification({
      businessLicenseFileId: licenseFileId.value,
      authorizationFileId: authorizationFileId.value,
      note: verificationNote.value
    })
    ElMessage.success(result.autoApproved ? '已通过基础自动核验' : '认证材料已提交，等待人工审核')
    await load()
  } catch (e) {
    const message = e.message || '提交失败'
    if (message.includes('营业执照')) {
      licenseAuthError.value = message
      ElMessage.error('认证失败：' + message)
    } else {
      ElMessage.error(message)
    }
  } finally {
    submitting.value = false
  }
}

// 方法说明：处理：supplementAuthorization 相关页面交互。
async function supplementAuthorization() {
  if (!authorizationFileId.value) return ElMessage.warning('请先上传授权材料')
  supplementing.value = true
  try {
    await api.supplementCompanyAuthorization({ authorizationFileId: authorizationFileId.value, note: '' })
    ElMessage.success('授权材料已补交，平台审核员会继续审核')
    await load()
  } catch (e) {
    ElMessage.error(e.message || '补交授权材料失败')
  } finally {
    supplementing.value = false
  }
}

// 方法说明：处理：preview 相关页面交互。
async function preview(fileId) {
  try {
    const blob = await api.getFileBlob(fileId)
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch (e) {
    ElMessage.error(e.message || '无法查看附件')
  }
}

onMounted(async () => {
  await dictionary.load()
  await load()
})
</script>

<style scoped>
.company-page {
  padding-bottom: 30px;
}
.supplement-auth {
  margin-top: 16px;
  padding: 14px;
  border: 1px solid #f5dab1;
  border-radius: 12px;
  background: #fffaf2;
}
.supplement-auth-actions {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 12px;
}
.company-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(360px, 0.9fr);
  gap: 16px;
  align-items: start;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.card-head b {
  font-size: 14px;
  color: #1f2937;
}
.company-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  margin-bottom: 16px;
  border-radius: 16px;
  background: #f8faff;
  border: 1px solid #eef2ff;
}
.company-brand b {
  display: block;
  font-size: 15px;
  color: #1f2937;
}
.company-brand span {
  display: block;
  margin-top: 3px;
  font-size: 12px;
}
.team-invite {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 13px;
}
.team-join {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #eef2f7;
  font-size: 13px;
}
.invite-code {
  padding: 3px 10px;
  border-radius: 8px;
  background: #eef2ff;
  color: #4338ca;
  letter-spacing: 1px;
}
.license-ocr-result {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid #eef2f7;
  font-size: 12px;
  line-height: 1.8;
  color: #475569;
}
.license-ocr-result span {
  display: inline-block;
  width: 72px;
  color: #94a3b8;
}
.verification-box {
  padding: 13px 14px;
  border-radius: 16px;
  background: #f8fafc;
  border: 1px solid #eef2f8;
  margin-bottom: 14px;
}
.verification-title {
  font-size: 12px;
  font-weight: 700;
  color: #334155;
  margin-bottom: 8px;
}
.verification-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 28px;
  color: #64748b;
  font-size: 12px;
}
.verification-row span {
  width: 72px;
  flex: 0 0 auto;
  color: #94a3b8;
}
.verification-row b {
  font-weight: 500;
  color: #334155;
  word-break: break-word;
}
.uploaded-file {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  color: #475569;
  font-size: 12px;
  word-break: break-all;
}
@media (max-width: 1100px) {
  .company-grid {
    grid-template-columns: 1fr;
  }
}
</style>
