<!--
  文件说明：在线简历多版本：教育/工作/项目/证书、附件、AI 解析和预览。
  依赖接口：getResumeVersionDocument、getResumeVersions、getCandidateProfile、createResumeVersion、renameResumeVersion、setDefaultResumeVersion、deleteResumeVersion、uploadFile、updateResumeVersionAttachment、parseResumeAttachment、saveResumeVersionDocument。
  关键方法：emptyEducation、emptyExperience、emptyProject、emptyCertificate、addEducation、addExperience、addProject、addCertificate、removeAt、normalizeList、loadDocument、refreshVersions、load、selectVersion、createVersion、renameVersion 等。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page resume-page">
    <div class="page-head">
      <div>
        <div class="eyebrow"><el-icon><Document /></el-icon> 在线简历</div>
        <h2 class="page-title">我的在线简历</h2>
        <div class="muted">维护教育、工作、项目和证书经历；投递时会生成一份当时的简历快照。</div>
      </div>
      <div class="head-actions">
        <el-tag v-if="completeness != null" type="success" effect="light" round>
          简历完整度 {{ completeness }}%
        </el-tag>
        <el-button round @click="$router.push('/profile')">基本资料</el-button>
        <el-button type="primary" round :loading="saving" @click="save">保存在线简历</el-button>
      </div>
    </div>

    <el-card shadow="never" class="version-card">
      <el-alert type="warning" :closable="false" show-icon style="margin-bottom: 14px"
                title="在线简历为必填项"
                description="至少填写自我评价、教育经历、工作经历、项目经历、证书中的一项（或上传解析出在线简历内容），否则无法投递和开启推荐。" />
      <div class="version-bar">
        <div class="version-pick">
          <span class="version-label">当前版本</span>
          <el-select v-model="selectedVersionId" style="width: 280px" @change="selectVersion">
            <el-option v-for="version in versions" :key="version.versionId"
                       :label="`${version.name}${version.isDefault ? '（默认）' : ''}`"
                       :value="version.versionId" />
          </el-select>
          <el-tag v-if="selectedVersion?.isDefault" type="success" effect="light">默认</el-tag>
        </div>
        <div class="version-actions">
          <el-button plain round @click="createVersion">新建版本</el-button>
          <el-button plain round @click="renameVersion">重命名</el-button>
          <el-button v-if="selectedVersion && !selectedVersion.isDefault" plain round @click="makeDefault">设为默认</el-button>
          <el-button plain round type="danger" :disabled="versions.length <= 1" @click="removeVersion">删除</el-button>
        </div>
      </div>
      <div class="version-attachment">
        <span class="muted">附件简历：{{ selectedVersion?.resumeFileName || '未上传' }}</span>
        <div class="version-attachment-actions">
          <el-upload :show-file-list="false" :http-request="uploadVersionAttachment"
                     accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg">
            <el-button size="small" plain round>{{ selectedVersion?.resumeFileId ? '更换附件' : '上传附件' }}</el-button>
          </el-upload>
          <el-button v-if="selectedVersion?.resumeFileId" size="small" plain round :loading="parsingAttachment"
                     @click="parseSelectedAttachment()">AI解析附件</el-button>
          <el-button v-if="selectedVersion?.resumeFileId" size="small" text type="danger" @click="clearAttachment">移除附件</el-button>
        </div>
      </div>
      <div class="muted version-tip">默认版本会用于岗位投递；聊天发送时可以单独选择在线简历或附件，以及具体版本。</div>
    </el-card>

    <el-tabs v-model="activeTab" class="resume-tabs">
      <el-tab-pane label="编辑简历" name="edit">
        <el-card shadow="never" class="resume-card">
          <template #header>
            <div class="card-head">
              <b>简历标题</b>
              <span class="muted">用于区分简历，例如“Java 后端工程师简历”</span>
            </div>
          </template>
          <el-form label-width="96px">
            <el-form-item label="简历标题">
              <el-input v-model="resume.title" maxlength="100" placeholder="例如：Java 后端工程师简历" />
            </el-form-item>
            <el-form-item label="自我评价">
              <el-input v-model="resume.selfEvaluation" type="textarea" :rows="5" maxlength="5000" show-word-limit
                        placeholder="概括你的优势、方向和求职诉求" />
            </el-form-item>
          </el-form>
        </el-card>

        <el-card shadow="never" class="resume-card">
          <template #header>
            <div class="card-head">
              <div>
                <b>教育经历</b>
                <span class="muted">学校、学历、专业和起止时间</span>
              </div>
              <el-button plain round @click="addEducation">+ 添加教育经历</el-button>
            </div>
          </template>
          <div v-if="!resume.education.length" class="empty-hint">还没有教育经历，点击右上角添加。</div>
          <div v-for="(item, index) in resume.education" :key="index" class="section-item">
            <div class="section-item-head">
              <b>教育经历 {{ index + 1 }}</b>
              <el-button text type="danger" @click="removeAt(resume.education, index)">删除</el-button>
            </div>
            <el-form label-width="84px">
              <div class="form-grid">
                <el-form-item label="学校">
                  <el-input v-model="item.school" maxlength="128" placeholder="学校名称" />
                </el-form-item>
                <el-form-item label="学历">
                  <el-select v-model="item.degree" placeholder="选择学历" style="width: 100%">
                    <el-option v-for="degree in degrees" :key="degree" :label="degree" :value="degree" />
                  </el-select>
                </el-form-item>
                <el-form-item label="专业">
                  <el-input v-model="item.major" maxlength="128" placeholder="专业名称" />
                </el-form-item>
                <el-form-item label="全日制">
                  <el-switch v-model="item.fullTime" />
                </el-form-item>
                <el-form-item label="开始时间">
                  <el-input v-model="item.startDate" placeholder="YYYY-MM" maxlength="20" />
                </el-form-item>
                <el-form-item label="结束时间">
                  <el-input v-model="item.endDate" placeholder="YYYY-MM，在读可留空" maxlength="20" />
                </el-form-item>
              </div>
              <el-form-item label="在校描述">
                <el-input v-model="item.description" type="textarea" :rows="2" maxlength="2000"
                          placeholder="主修课程、奖学金、社团或在校成果" />
              </el-form-item>
            </el-form>
          </div>
        </el-card>

        <el-card shadow="never" class="resume-card">
          <template #header>
            <div class="card-head">
              <div>
                <b>工作经历</b>
                <span class="muted">公司、职位、行业和职责成果</span>
              </div>
              <el-button plain round @click="addExperience">+ 添加工作经历</el-button>
            </div>
          </template>
          <div v-if="!resume.experience.length" class="empty-hint">还没有工作经历，点击右上角添加。</div>
          <div v-for="(item, index) in resume.experience" :key="index" class="section-item">
            <div class="section-item-head">
              <b>工作经历 {{ index + 1 }}</b>
              <el-button text type="danger" @click="removeAt(resume.experience, index)">删除</el-button>
            </div>
            <el-form label-width="84px">
              <div class="form-grid">
                <el-form-item label="公司">
                  <el-input v-model="item.company" maxlength="128" placeholder="公司名称" />
                </el-form-item>
                <el-form-item label="职位">
                  <el-input v-model="item.title" maxlength="128" placeholder="职位名称" />
                </el-form-item>
                <el-form-item label="行业">
                  <el-input v-model="item.industry" maxlength="64" placeholder="所属行业" />
                </el-form-item>
                <el-form-item label="开始时间">
                  <el-input v-model="item.startDate" placeholder="YYYY-MM" maxlength="20" />
                </el-form-item>
                <el-form-item label="结束时间">
                  <el-input v-model="item.endDate" :disabled="item.current" placeholder="YYYY-MM，在职可留空" maxlength="20" />
                </el-form-item>
                <el-form-item label="目前在职">
                  <el-switch v-model="item.current" />
                </el-form-item>
              </div>
              <el-form-item label="职责描述">
                <el-input v-model="item.description" type="textarea" :rows="3" maxlength="5000"
                          placeholder="负责的工作内容、技术栈、业务范围" />
              </el-form-item>
              <el-form-item label="业绩成果">
                <el-input v-model="item.achievements" type="textarea" :rows="3" maxlength="5000"
                          placeholder="可量化的成果，例如性能提升、项目交付、团队协作" />
              </el-form-item>
            </el-form>
          </div>
        </el-card>

        <el-card shadow="never" class="resume-card">
          <template #header>
            <div class="card-head">
              <div>
                <b>项目经历</b>
                <span class="muted">项目、角色、周期和技术栈</span>
              </div>
              <el-button plain round @click="addProject">+ 添加项目经历</el-button>
            </div>
          </template>
          <div v-if="!resume.projects.length" class="empty-hint">还没有项目经历，点击右上角添加。</div>
          <div v-for="(item, index) in resume.projects" :key="index" class="section-item">
            <div class="section-item-head">
              <b>项目经历 {{ index + 1 }}</b>
              <el-button text type="danger" @click="removeAt(resume.projects, index)">删除</el-button>
            </div>
            <el-form label-width="84px">
              <div class="form-grid">
                <el-form-item label="项目名称">
                  <el-input v-model="item.name" maxlength="128" placeholder="项目名称" />
                </el-form-item>
                <el-form-item label="项目角色">
                  <el-input v-model="item.role" maxlength="64" placeholder="例如：后端负责人" />
                </el-form-item>
                <el-form-item label="开始时间">
                  <el-input v-model="item.startDate" placeholder="YYYY-MM" maxlength="20" />
                </el-form-item>
                <el-form-item label="结束时间">
                  <el-input v-model="item.endDate" placeholder="YYYY-MM" maxlength="20" />
                </el-form-item>
                <el-form-item label="技术栈">
                  <el-input v-model="item.techStack" maxlength="255" placeholder="例如：Spring Boot、MySQL、Redis" />
                </el-form-item>
              </div>
              <el-form-item label="项目描述">
                <el-input v-model="item.description" type="textarea" :rows="4" maxlength="5000"
                          placeholder="项目背景、你负责的部分、难点和成果" />
              </el-form-item>
            </el-form>
          </div>
        </el-card>

        <el-card shadow="never" class="resume-card">
          <template #header>
            <div class="card-head">
              <div>
                <b>证书</b>
                <span class="muted">职业资格、技术认证或语言证书</span>
              </div>
              <el-button plain round @click="addCertificate">+ 添加证书</el-button>
            </div>
          </template>
          <div v-if="!resume.certificates.length" class="empty-hint">还没有证书，点击右上角添加。</div>
          <div v-for="(item, index) in resume.certificates" :key="index" class="section-item">
            <div class="section-item-head">
              <b>证书 {{ index + 1 }}</b>
              <el-button text type="danger" @click="removeAt(resume.certificates, index)">删除</el-button>
            </div>
            <el-form label-width="84px">
              <div class="form-grid">
                <el-form-item label="证书名称">
                  <el-input v-model="item.name" maxlength="128" placeholder="证书名称" />
                </el-form-item>
                <el-form-item label="颁发机构">
                  <el-input v-model="item.issuer" maxlength="128" placeholder="颁发机构" />
                </el-form-item>
                <el-form-item label="获得时间">
                  <el-input v-model="item.date" placeholder="YYYY-MM" maxlength="20" />
                </el-form-item>
                <el-form-item label="证书编号">
                  <el-input v-model="item.credential" maxlength="128" placeholder="可选" />
                </el-form-item>
              </div>
            </el-form>
          </div>
        </el-card>

        <div class="bottom-actions">
          <el-button round @click="$router.push('/profile')">返回基本资料</el-button>
          <el-button type="primary" round :loading="saving" @click="save">保存在线简历</el-button>
        </div>
      </el-tab-pane>

      <el-tab-pane label="简历预览" name="preview">
        <el-card shadow="never" class="resume-preview-card">
          <div class="resume-preview">
            <div class="preview-head">
              <div>
                <h1>{{ resume.title || '在线简历' }}</h1>
                <div class="preview-basic">
                  <span>{{ profile?.realName || '姓名未填' }}</span>
                  <span v-if="profile?.currentCity">{{ profile.currentCity }}</span>
                  <span v-if="profile?.workYears != null">{{ Number(profile.workYears).toFixed(1) }} 年经验</span>
                  <span v-if="profile?.education">{{ profile.education }}<template v-if="profile?.major"> / {{ profile.major }}</template></span>
                </div>
              </div>
              <el-tag v-if="completeness != null" type="success" effect="light">完整度 {{ completeness }}%</el-tag>
            </div>

            <section v-if="resume.selfEvaluation" class="preview-section">
              <h3>自我评价</h3>
              <p>{{ resume.selfEvaluation }}</p>
            </section>

            <section v-if="resume.education.length" class="preview-section">
              <h3>教育经历</h3>
              <div v-for="(item, index) in resume.education" :key="index" class="preview-item">
                <div class="preview-item-top">
                  <b>{{ item.school || '学校未填' }}</b>
                  <span>{{ item.degree }}<template v-if="item.major"> · {{ item.major }}</template></span>
                </div>
                <div class="muted">{{ item.startDate || '?' }} - {{ item.endDate || '至今' }}<template v-if="item.fullTime"> · 全日制</template></div>
                <p v-if="item.description">{{ item.description }}</p>
              </div>
            </section>

            <section v-if="resume.experience.length" class="preview-section">
              <h3>工作经历</h3>
              <div v-for="(item, index) in resume.experience" :key="index" class="preview-item">
                <div class="preview-item-top">
                  <b>{{ item.company || '公司未填' }}</b>
                  <span>{{ item.title || '职位未填' }}</span>
                </div>
                <div class="muted">
                  {{ item.startDate || '?' }} - {{ item.current ? '至今' : (item.endDate || '?') }}
                  <template v-if="item.industry"> · {{ item.industry }}</template>
                </div>
                <p v-if="item.description">{{ item.description }}</p>
                <p v-if="item.achievements" class="preview-achievement"><b>业绩：</b>{{ item.achievements }}</p>
              </div>
            </section>

            <section v-if="resume.projects.length" class="preview-section">
              <h3>项目经历</h3>
              <div v-for="(item, index) in resume.projects" :key="index" class="preview-item">
                <div class="preview-item-top">
                  <b>{{ item.name || '项目名称未填' }}</b>
                  <span>{{ item.role }}</span>
                </div>
                <div class="muted">{{ item.startDate || '?' }} - {{ item.endDate || '?' }}<template v-if="item.techStack"> · {{ item.techStack }}</template></div>
                <p v-if="item.description">{{ item.description }}</p>
              </div>
            </section>

            <section v-if="resume.certificates.length" class="preview-section">
              <h3>证书</h3>
              <div v-for="(item, index) in resume.certificates" :key="index" class="preview-item">
                <div class="preview-item-top">
                  <b>{{ item.name || '证书名称未填' }}</b>
                  <span>{{ item.date }}</span>
                </div>
                <div class="muted">{{ item.issuer }}<template v-if="item.credential"> · {{ item.credential }}</template></div>
              </div>
            </section>

            <section v-if="skills.length" class="preview-section">
              <h3>技能</h3>
              <div class="skill-tags">
                <el-tag v-for="skill in skills" :key="skill" effect="plain">{{ skill }}</el-tag>
              </div>
            </section>

            <div v-if="!hasContent" class="empty-hint">简历内容还比较少，切回“编辑简历”继续完善。</div>
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Document } from '@element-plus/icons-vue'
import * as api from '../api'

const degrees = ['博士', '硕士', '本科', '大专', '高中及以下']
const activeTab = ref('edit')
const loading = ref(false)
const saving = ref(false)
const parsingAttachment = ref(false)
const profile = ref(null)
const completeness = ref(null)
const versions = ref([])
const selectedVersionId = ref(null)
const selectedVersion = computed(() => versions.value.find((item) => item.versionId === selectedVersionId.value) || null)
const resume = reactive({
  title: '',
  selfEvaluation: '',
  education: [],
  experience: [],
  projects: [],
  certificates: []
})

const skills = computed(() => {
  const raw = profile.value?.skills
  if (Array.isArray(raw)) return raw
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return String(raw).split(/[,，]/).map((item) => item.trim()).filter(Boolean)
  }
})

const hasContent = computed(() => Boolean(
  resume.selfEvaluation || resume.education.length || resume.experience.length ||
  resume.projects.length || resume.certificates.length
))

// 方法说明：处理：emptyEducation 相关页面交互。
function emptyEducation() {
  return { school: '', degree: '', major: '', startDate: '', endDate: '', fullTime: true, description: '' }
}

// 方法说明：处理：emptyExperience 相关页面交互。
function emptyExperience() {
  return { company: '', title: '', industry: '', startDate: '', endDate: '', current: false, description: '', achievements: '' }
}

// 方法说明：处理：emptyProject 相关页面交互。
function emptyProject() {
  return { name: '', role: '', startDate: '', endDate: '', techStack: '', description: '' }
}

// 方法说明：处理：emptyCertificate 相关页面交互。
function emptyCertificate() {
  return { name: '', issuer: '', date: '', credential: '' }
}

// 方法说明：处理：addEducation 相关页面交互。
function addEducation() { resume.education.push(emptyEducation()) }
// 方法说明：处理：addExperience 相关页面交互。
function addExperience() { resume.experience.push(emptyExperience()) }
// 方法说明：处理：addProject 相关页面交互。
function addProject() { resume.projects.push(emptyProject()) }
// 方法说明：处理：addCertificate 相关页面交互。
function addCertificate() { resume.certificates.push(emptyCertificate()) }
// 方法说明：处理：removeAt 相关页面交互。
function removeAt(list, index) { list.splice(index, 1) }

// 方法说明：处理：normalizeList 相关页面交互。
function normalizeList(list) {
  return Array.isArray(list) ? list.map((item) => ({ ...item })) : []
}

// 方法说明：加载/刷新：loadDocument 相关页面交互。
async function loadDocument(versionId) {
  const resumeData = await api.getResumeVersionDocument(versionId)
  resume.title = resumeData.title || ''
  resume.selfEvaluation = resumeData.selfEvaluation || ''
  resume.education = normalizeList(resumeData.education)
  resume.experience = normalizeList(resumeData.experience)
  resume.projects = normalizeList(resumeData.projects)
  resume.certificates = normalizeList(resumeData.certificates)
  completeness.value = resumeData.completeness ?? completeness.value
}

// 方法说明：加载/刷新：refreshVersions 相关页面交互。
async function refreshVersions(preferId) {
  const list = await api.getResumeVersions()
  versions.value = list || []
  const target = versions.value.find((item) => item.versionId === preferId)
    || versions.value.find((item) => item.isDefault)
    || versions.value[0]
  if (target && target.versionId !== selectedVersionId.value) {
    selectedVersionId.value = target.versionId
  } else if (target) {
    selectedVersionId.value = target.versionId
  }
  if (target) {
    await loadDocument(target.versionId)
  }
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load() {
  loading.value = true
  try {
    const [profileData, versionList] = await Promise.all([
      api.getCandidateProfile(),
      api.getResumeVersions()
    ])
    profile.value = profileData
    versions.value = versionList || []
    const target = versions.value.find((item) => item.isDefault) || versions.value[0]
    if (target) {
      selectedVersionId.value = target.versionId
      await loadDocument(target.versionId)
    }
  } catch (e) {
    ElMessage.error(e.message || '加载在线简历失败')
  } finally {
    loading.value = false
  }
}

// 方法说明：打开/切换：selectVersion 相关页面交互。
async function selectVersion(versionId) {
  try {
    await loadDocument(versionId)
  } catch (e) {
    ElMessage.error(e.message || '加载简历版本失败')
  }
}

// 方法说明：处理：createVersion 相关页面交互。
async function createVersion() {
  try {
    const { value } = await ElMessageBox.prompt('请输入新简历版本名称', '新建简历版本', {
      inputValue: selectedVersion.value ? `${selectedVersion.value.name} 副本` : '新简历版本',
      inputValidator: (text) => Boolean(text && text.trim()) || '版本名称不能为空'
    })
    const created = await api.createResumeVersion({ name: value.trim(), copyFromVersionId: selectedVersionId.value })
    await refreshVersions(created.versionId)
    ElMessage.success('简历版本已创建')
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '创建简历版本失败')
  }
}

// 方法说明：处理：renameVersion 相关页面交互。
async function renameVersion() {
  if (!selectedVersion.value) return
  try {
    const { value } = await ElMessageBox.prompt('请输入新的版本名称', '重命名简历版本', {
      inputValue: selectedVersion.value.name,
      inputValidator: (text) => Boolean(text && text.trim()) || '版本名称不能为空'
    })
    await api.renameResumeVersion(selectedVersionId.value, value.trim())
    await refreshVersions(selectedVersionId.value)
    ElMessage.success('版本名称已更新')
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '重命名失败')
  }
}

// 方法说明：处理：makeDefault 相关页面交互。
async function makeDefault() {
  try {
    await api.setDefaultResumeVersion(selectedVersionId.value)
    await refreshVersions(selectedVersionId.value)
    ElMessage.success('已设为默认简历版本')
  } catch (e) {
    ElMessage.error(e.message || '设置默认版本失败')
  }
}

// 方法说明：处理：removeVersion 相关页面交互。
async function removeVersion() {
  if (versions.value.length <= 1) return
  try {
    await ElMessageBox.confirm('确认删除当前简历版本吗？', '删除简历版本', { type: 'warning' })
    await api.deleteResumeVersion(selectedVersionId.value)
    selectedVersionId.value = null
    await refreshVersions()
    ElMessage.success('简历版本已删除')
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '删除简历版本失败')
  }
}

// 方法说明：处理：currentResumePayload 相关页面交互。
function currentResumePayload() {
  return {
    title: resume.title,
    selfEvaluation: resume.selfEvaluation,
    education: resume.education,
    experience: resume.experience,
    projects: resume.projects,
    certificates: resume.certificates
  }
}

// 方法说明：上传简历版本附件。
async function uploadVersionAttachment(options) {
  try {
    const uploaded = await api.uploadFile(options.file, 'RESUME')
    await api.updateResumeVersionAttachment(selectedVersionId.value, uploaded.fileId)
    await refreshVersions(selectedVersionId.value)
    ElMessage.success('简历附件已上传到当前版本')
    options.onSuccess(uploaded)
    try {
      await ElMessageBox.confirm('附件已保存。是否使用 AI 解析并写入当前在线简历？', 'AI 解析简历', {
        confirmButtonText: '解析并写入',
        cancelButtonText: '暂不解析',
        type: 'info'
      })
      await parseSelectedAttachment(uploaded.fileId)
    } catch (e) {
      if (e !== 'cancel' && e !== 'close') {
        ElMessage.error(e.message || 'AI 解析附件失败')
      }
    }
  } catch (e) {
    ElMessage.error(e.message || '上传简历附件失败')
    options.onError(e)
  }
}

// 方法说明：处理：hasStructuredResume 相关页面交互。
function hasStructuredResume(document) {
  return Boolean(
    document && (
      (document.education || []).length ||
      (document.experience || []).length ||
      (document.projects || []).length
    )
  )
}

// 方法说明：把 AI 解析结果回填到页面表单或简历结构。
function applyParsedResume(data) {
  const document = data?.resume || {}
  if (document.title) resume.title = document.title
  if (document.selfEvaluation) resume.selfEvaluation = document.selfEvaluation
  if ((document.education || []).length) resume.education = normalizeList(document.education)
  if ((document.experience || []).length) resume.experience = normalizeList(document.experience)
  if ((document.projects || []).length) resume.projects = normalizeList(document.projects)
  if ((document.certificates || []).length) resume.certificates = normalizeList(document.certificates)
}

// 方法说明：调用 AI 解析选中的简历附件并写入当前版本。
async function parseSelectedAttachment(fileId) {
  const targetFileId = fileId || selectedVersion.value?.resumeFileId
  if (!targetFileId) return ElMessage.warning('请先为当前版本上传简历附件')
  if (!selectedVersionId.value) return ElMessage.warning('请先选择简历版本')
  parsingAttachment.value = true
  try {
    const data = await api.parseResumeAttachment(targetFileId)
    if (!hasStructuredResume(data?.resume)) {
      ElMessage.warning('AI 没有从附件中提取到教育、工作或项目经历，当前在线简历未被覆盖')
      return
    }
    applyParsedResume(data)
    const saved = await api.saveResumeVersionDocument(selectedVersionId.value, currentResumePayload())
    completeness.value = saved.completeness ?? completeness.value
    await refreshVersions(selectedVersionId.value)
    ElMessage.success('AI 已解析附件并写入当前在线简历，请检查后保存')
  } catch (e) {
    ElMessage.error(e.message || 'AI 解析附件失败')
  } finally {
    parsingAttachment.value = false
  }
}

// 方法说明：保存/处理：clearAttachment 相关页面交互。
async function clearAttachment() {
  try {
    await api.updateResumeVersionAttachment(selectedVersionId.value, null)
    await refreshVersions(selectedVersionId.value)
    ElMessage.success('简历附件已移除')
  } catch (e) {
    ElMessage.error(e.message || '移除简历附件失败')
  }
}

// 方法说明：保存/处理：save 相关页面交互。
async function save() {
  if (!selectedVersionId.value) return ElMessage.warning('请先选择简历版本')
  if (!hasContent.value) {
    return ElMessage.warning('在线简历至少填写自我评价、教育经历、工作经历、项目经历、证书中的一项')
  }
  if (resume.education.some((item) => !item.school?.trim())) {
    return ElMessage.warning('请填写教育经历的学校名称，或删除空行')
  }
  saving.value = true
  try {
    const saved = await api.saveResumeVersionDocument(selectedVersionId.value, currentResumePayload())
    completeness.value = saved.completeness ?? completeness.value
    await refreshVersions(selectedVersionId.value)
    ElMessage.success('在线简历已保存')
  } catch (e) {
    ElMessage.error(e.message || '保存在线简历失败')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.resume-page { padding-bottom: 40px; }
.head-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.version-card { margin-bottom: 16px; border-radius: 16px; }
.version-bar { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
.version-pick { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.version-label { font-weight: 600; }
.version-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.version-attachment { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 14px; padding-top: 12px; border-top: 1px solid #eef2f8; flex-wrap: wrap; }
.version-attachment-actions { display: flex; align-items: center; gap: 8px; }
.version-tip { margin-top: 10px; font-size: 12px; }
.resume-card { margin-bottom: 16px; border-radius: 16px; }
.card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.card-head > div { display: flex; flex-direction: column; gap: 4px; }
.card-head .muted { font-size: 12px; }
.section-item { border: 1px solid #eef0f5; border-radius: 12px; padding: 14px 16px 4px; margin-bottom: 14px; }
.section-item-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 18px; }
.empty-hint { padding: 18px; text-align: center; color: #8a8f9c; border: 1px dashed #dfe3ec; border-radius: 12px; }
.bottom-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
.resume-preview-card { border-radius: 16px; }
.resume-preview { max-width: 860px; margin: 0 auto; padding: 8px 12px 20px; color: #2d3140; }
.preview-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 18px; border-bottom: 1px solid #edf0f5; padding-bottom: 18px; }
.preview-head h1 { margin: 0 0 10px; font-size: 26px; }
.preview-basic { display: flex; flex-wrap: wrap; gap: 8px 16px; color: #687082; font-size: 13px; }
.preview-section { margin-top: 24px; }
.preview-section h3 { font-size: 16px; margin: 0 0 12px; padding-left: 10px; border-left: 3px solid #409eff; }
.preview-item { padding: 0 0 14px; margin-bottom: 14px; border-bottom: 1px dashed #e8ebf1; }
.preview-item:last-child { border-bottom: none; margin-bottom: 0; }
.preview-item-top { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; margin-bottom: 5px; }
.preview-item-top span { color: #4b5162; font-size: 13px; }
.preview-item p { margin: 8px 0 0; white-space: pre-wrap; line-height: 1.7; font-size: 13px; color: #4b5162; }
.preview-achievement { color: #2f6f4e; }
.skill-tags { display: flex; flex-wrap: wrap; gap: 8px; }
@media (max-width: 800px) {
  .form-grid { grid-template-columns: 1fr; }
  .preview-head, .preview-item-top { flex-direction: column; }
}
</style>
