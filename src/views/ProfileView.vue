<!--
  文件说明：候选人基础资料：姓名、城市、学历、职位、经验和技能。
  依赖接口：getCandidateProfile、updateCandidateProfile、getResumeVersions、updateResumeVersionAttachment、saveResumeVersionDocument、parseResumeAttachment、uploadFile。
  关键方法：splitText、joinText、fill、load、save、defaultVersionId、persistAttachment、hasStructuredResume、saveStructuredResume、parseAttachmentAndApply、uploadResume、applyParsedResume、aiParseAttachment、target。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page profile-page">
    <div class="page-head">
      <div>
        <div class="eyebrow"><el-icon><User /></el-icon> 求职档案</div>
        <h2 class="page-title">我的资料</h2>
        <div class="muted">资料越完整，推荐匹配和招聘者理解你的方向越准确。</div>
      </div>
      <div class="profile-actions">
        <el-tag v-if="profile && profile.completeness != null" type="success" effect="light" round>
          资料完整度 {{ profile.completeness }}%
        </el-tag>
        <el-button round @click="$router.push('/resume')">在线简历</el-button>
        <el-button round @click="$router.push('/preferences')">求职偏好</el-button>
      </div>
    </div>

    <div class="profile-grid">
      <el-card shadow="never" class="profile-main">
        <template #header>
          <div class="card-head">
            <b>基本信息</b>
            <span class="muted">用于岗位匹配和投递简历快照</span>
          </div>
        </template>
        <el-alert type="warning" :closable="false" show-icon style="margin-bottom: 14px"
                  title="以下带 * 的资料均为必填项"
                  description="姓名、所在城市、当前职位、求职意向、学历、工作年限、技能标签全部填写后，系统才允许投递并开启匹配推荐。" />
        <el-form :model="form" label-width="96px">
          <div class="form-grid">
            <el-form-item label="姓名" required>
              <el-input v-model="form.realName" maxlength="32" placeholder="真实姓名或称呼" />
            </el-form-item>
            <el-form-item label="所在城市" required>
              <CitySelect v-model="form.currentCity" placeholder="选择所在城市" />
            </el-form-item>
            <el-form-item label="当前职位" required>
              <el-select v-model="form.currentTitle" filterable clearable placeholder="选择系统内置岗位" style="width: 100%">
                <el-option v-for="position in dictionary.jobPositionNames" :key="position"
                           :label="position" :value="position" />
              </el-select>
            </el-form-item>
            <el-form-item label="求职意向" required>
              <el-select v-model="form.jobIntent" filterable clearable placeholder="选择系统内置岗位" style="width: 100%">
                <el-option v-for="position in dictionary.jobPositionNames" :key="position"
                           :label="position" :value="position" />
              </el-select>
            </el-form-item>
            <el-form-item label="学历" required>
              <el-select v-model="form.education" clearable style="width: 100%">
                <el-option label="初中及以下" value="初中及以下" />
                <el-option label="高中" value="高中" />
                <el-option label="中专/中技" value="中专/中技" />
                <el-option label="大专" value="大专" />
                <el-option label="本科" value="本科" />
                <el-option label="硕士" value="硕士" />
                <el-option label="博士" value="博士" />
                <el-option label="其他" value="其他" />
              </el-select>
            </el-form-item>
            <el-form-item label="专业">
              <el-input v-model="form.major" placeholder="如 计算机科学与技术" />
            </el-form-item>
            <el-form-item label="工作年限" required>
              <div class="input-with-unit">
                <el-input-number v-model="form.workYears" :min="0" :max="80" :step="0.5" :precision="1"
                                 controls-position="right" />
                <span class="unit">年</span>
              </div>
            </el-form-item>
            <el-form-item label="当前公司">
              <el-input v-model="form.currentCompany" placeholder="可选" style="width: 100%" />
            </el-form-item>
          </div>
          <el-form-item label="技能标签" required>
            <el-input v-model="form.skillsText" placeholder="多个用逗号分隔，如 Java, Spring Boot, MySQL, Redis" />
          </el-form-item>
          <el-form-item label="简历可见性">
            <el-radio-group v-model="form.resumeVisibility">
              <el-radio value="PRIVATE">仅自己可见</el-radio>
              <el-radio value="ANONYMOUS">匿名展示给招聘者</el-radio>
              <el-radio value="PUBLIC">公开简历</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="授权">
            <div class="consent-box">
              <el-checkbox v-model="form.consentSearch">允许招聘者搜索到我的简历</el-checkbox>
              <el-checkbox v-model="form.consentAi">允许 AI 用于岗位匹配和简历分析</el-checkbox>
              <span class="muted">关闭授权后，相关功能不会使用你的简历内容。</span>
            </div>
          </el-form-item>
        </el-form>
        <div class="form-footer">
          <el-button @click="load">恢复</el-button>
          <el-button type="primary" round :loading="saving" @click="save">保存资料</el-button>
        </div>
      </el-card>

      <div class="profile-side">
        <el-card shadow="never">
          <template #header>
            <div class="card-head">
              <b>简历附件</b>
              <span class="muted">可选</span>
            </div>
          </template>
          <div v-if="form.resumeFileId" class="resume-file">
            <el-icon><Document /></el-icon>
            <div>
              <b>{{ form.resumeFileName || '已上传简历文件' }}</b>
              <span class="muted">文件编号 #{{ form.resumeFileId }}</span>
            </div>
          </div>
          <el-upload :show-file-list="false" :http-request="uploadResume">
            <el-button plain round :loading="uploading">
              <el-icon style="margin-right: 4px"><Upload /></el-icon>
              {{ form.resumeFileId ? '重新上传简历' : '上传简历附件' }}
            </el-button>
          </el-upload>
          <div class="muted tip">支持 PDF / Word / 文本 / 图片；附件上传后会立即保存，并可使用 AI 解析后写入在线简历。</div>
          <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px">
            <el-button v-if="form.resumeFileId" plain round :loading="parsing" @click="aiParseAttachment">
              <el-icon style="margin-right: 4px"><MagicStick /></el-icon>AI 解析简历附件
            </el-button>
            <el-button round @click="$router.push('/resume')">维护在线简历</el-button>
          </div>
        </el-card>

        <el-card shadow="never">
          <template #header>
            <div class="card-head">
              <b>匹配偏好</b>
              <span class="muted">影响推荐结果</span>
            </div>
          </template>
          <div class="muted">
            城市、薪资、期望职位、是否接受外包/派遣等偏好，请在“求职偏好”里设置。
          </div>
          <el-button link type="primary" @click="$router.push('/preferences')">去填写求职偏好 →</el-button>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Document, MagicStick, Upload, User } from '@element-plus/icons-vue'
import * as api from '../api'
import CitySelect from '../components/CitySelect.vue'
import { parseList } from '../utils/labels'
import { useDictionaryStore } from '../stores/dictionary'

const dictionary = useDictionaryStore()
const loading = ref(false)
const saving = ref(false)
const uploading = ref(false)
const parsing = ref(false)
const profile = ref(null)
const form = reactive({
  realName: '',
  currentCity: '',
  education: '',
  major: '',
  workYears: 0,
  currentTitle: '',
  currentCompany: '',
  jobIntent: '',
  skillsText: '',
  resumeText: '',
  resumeFileId: null,
  resumeFileName: '',
  resumeVisibility: 'PRIVATE',
  consentAi: true,
  consentSearch: true
})

// 方法说明：处理：splitText 相关页面交互。
function splitText(text) {
  return String(text || '').split(/[,，]/).map((x) => x.trim()).filter(Boolean)
}

// 方法说明：处理：joinText 相关页面交互。
function joinText(list) {
  return (list || []).join(', ')
}

// 方法说明：处理：fill 相关页面交互。
function fill(profileData) {
  profile.value = profileData
  form.realName = profileData.realName || ''
  form.currentCity = profileData.currentCity || ''
  form.education = profileData.education || ''
  form.major = profileData.major || ''
  form.workYears = profileData.workYears == null ? 0 : Number(profileData.workYears)
  form.currentTitle = profileData.currentTitle || ''
  form.currentCompany = profileData.currentCompany || ''
  form.jobIntent = profileData.jobIntent || ''
  form.skillsText = joinText(parseList(profileData.skills))
  form.resumeText = profileData.resumeText || ''
  form.resumeFileId = profileData.resumeFileId || null
  form.resumeFileName = profileData.resumeFileName || ''
  form.resumeVisibility = profileData.resumeVisibility || 'PRIVATE'
  form.consentAi = Boolean(profileData.consentAiAt)
  form.consentSearch = Boolean(profileData.consentSearchAt)
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load() {
  loading.value = true
  try {
    fill(await api.getCandidateProfile())
  } catch (e) {
    ElMessage.error(e.message || '加载资料失败')
  } finally {
    loading.value = false
  }
}

// 方法说明：保存/处理：save 相关页面交互。
async function save() {
  const missing = []
  if (!form.realName.trim()) missing.push('姓名')
  if (!form.currentCity) missing.push('所在城市')
  if (!form.currentTitle) missing.push('当前职位')
  if (!form.jobIntent) missing.push('求职意向')
  if (!form.education) missing.push('学历')
  if (form.workYears == null || form.workYears === '') missing.push('工作年限')
  if (!splitText(form.skillsText).length) missing.push('技能标签')
  if (missing.length) {
    return ElMessage.warning(`请完善必填项：${missing.join('、')}`)
  }
  saving.value = true
  try {
    const data = await api.updateCandidateProfile({
      realName: form.realName,
      currentCity: form.currentCity,
      education: form.education,
      major: form.major,
      workYears: form.workYears,
      currentTitle: form.currentTitle,
      currentCompany: form.currentCompany,
      jobIntent: form.jobIntent,
      skills: splitText(form.skillsText),
      resumeText: form.resumeText,
      resumeFileId: form.resumeFileId,
      resumeVisibility: form.resumeVisibility,
      consentAi: form.consentAi,
      consentSearch: form.consentSearch
    })
    fill(data)
    ElMessage.success('资料已保存')
  } catch (e) {
    ElMessage.error(e.message || '保存失败')
  } finally {
    saving.value = false
  }
}

// 方法说明：处理：defaultVersionId 相关页面交互。
async function defaultVersionId() {
  const versions = await api.getResumeVersions()
  // 方法说明：处理：target 相关页面交互。
  const target = (versions || []).find((item) => item.isDefault) || (versions || [])[0]
  return target ? target.versionId : null
}

// 方法说明：处理：persistAttachment 相关页面交互。
async function persistAttachment(fileId) {
  const versionId = await defaultVersionId()
  if (versionId) {
    await api.updateResumeVersionAttachment(versionId, fileId)
  }
}

// 方法说明：处理：hasStructuredResume 相关页面交互。
function hasStructuredResume(resume) {
  if (!resume) return false
  return Boolean(
    (resume.title && resume.title !== '在线简历') ||
    resume.selfEvaluation ||
    (resume.education || []).length ||
    (resume.experience || []).length ||
    (resume.projects || []).length ||
    (resume.certificates || []).length
  )
}

// 方法说明：保存/处理：saveStructuredResume 相关页面交互。
async function saveStructuredResume(data) {
  if (!hasStructuredResume(data?.resume)) return false
  const versionId = await defaultVersionId()
  if (!versionId) return false
  await api.saveResumeVersionDocument(versionId, data.resume)
  return true
}

// 方法说明：处理：parseAttachmentAndApply 相关页面交互。
async function parseAttachmentAndApply(fileId) {
  const data = await api.parseResumeAttachment(fileId)
  applyParsedResume(data)
  const saved = await saveStructuredResume(data)
  return { data, saved }
}

// 方法说明：发送/提交：uploadResume 相关页面交互。
async function uploadResume(options) {
  uploading.value = true
  try {
    const data = await api.uploadFile(options.file, 'RESUME')
    form.resumeFileId = data.fileId
    form.resumeFileName = data.originalName || options.file.name
    await persistAttachment(data.fileId)
    ElMessage.success('简历附件已上传并保存')
    options.onSuccess(data)
    try {
      await ElMessageBox.confirm('是否使用 AI 解析这份附件并写入在线简历？', 'AI 解析简历', {
        confirmButtonText: '解析并写入',
        cancelButtonText: '暂不解析',
        type: 'info'
      })
      uploading.value = false
      parsing.value = true
      const { saved } = await parseAttachmentAndApply(data.fileId)
      ElMessage.success(saved ? 'AI 已解析附件并写入在线简历，请检查后保存资料' : 'AI 已解析附件基础信息')
    } catch (e) {
      if (e !== 'cancel' && e !== 'close') {
        ElMessage.error(e.message || 'AI 解析附件失败')
      }
    } finally {
      parsing.value = false
    }
  } catch (e) {
    ElMessage.error(e.message || '上传失败')
    options.onError(e)
  } finally {
    uploading.value = false
  }
}

// 方法说明：把 AI 解析结果回填到页面表单或简历结构。
function applyParsedResume(data) {
  if (data.realName) form.realName = data.realName
  if (data.currentCity) form.currentCity = data.currentCity
  if (data.education) form.education = data.education
  if (data.major) form.major = data.major
  if (data.workYears != null) form.workYears = Number(data.workYears)
  if (data.currentTitle) form.currentTitle = data.currentTitle
  if (data.currentCompany) form.currentCompany = data.currentCompany
  if (data.jobIntent) form.jobIntent = data.jobIntent
  if (data.skills && data.skills.length) form.skillsText = joinText(data.skills)
}

// 方法说明：处理：aiParseAttachment 相关页面交互。
async function aiParseAttachment() {
  if (!form.resumeFileId) return ElMessage.warning('请先上传简历附件')
  parsing.value = true
  try {
    const { saved } = await parseAttachmentAndApply(form.resumeFileId)
    ElMessage.success(saved ? 'AI 已解析简历附件并写入在线简历，请检查后保存资料' : 'AI 已解析简历附件基础信息')
  } catch (e) {
    ElMessage.error(e.message || '简历附件解析失败')
  } finally {
    parsing.value = false
  }
}

onMounted(async () => {
  await dictionary.load()
  await load()
})
</script>

<style scoped>
.profile-page {
  padding-bottom: 30px;
}
.profile-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.profile-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(340px, 0.75fr);
  gap: 16px;
  align-items: start;
}
.profile-side {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.card-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.card-head b {
  font-size: 14px;
  color: #1f2937;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
  align-items: start;
}
.form-grid > :deep(.el-form-item) {
  min-width: 0;
  margin-bottom: 18px;
}
.form-grid :deep(.el-form-item__content) {
  min-width: 0;
  min-height: 32px;
}
.input-with-unit {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.input-with-unit :deep(.el-input-number) {
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
}
.input-with-unit :deep(.el-input-number .el-input) {
  width: 100%;
}
.unit {
  flex: 0 0 auto;
  margin-left: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
}
.consent-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.consent-box .muted {
  font-size: 11px;
}
.form-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}
.resume-file {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 12px;
  border-radius: 14px;
  background: #f8faff;
  border: 1px solid #e8edff;
  margin-bottom: 12px;
}
.resume-file .el-icon {
  font-size: 22px;
  color: var(--brand);
}
.resume-file b {
  display: block;
  font-size: 12px;
  color: #334155;
  word-break: break-all;
}
.resume-file span {
  display: block;
  font-size: 11px;
  margin-top: 3px;
}
.tip {
  margin-top: 10px;
  line-height: 1.7;
  font-size: 11px;
}
@media (max-width: 1100px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 760px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
