<!--
  文件说明：岗位搜索主页：筛选、偏好联动、左侧无限列表和右侧岗位详情。
  依赖接口：getPreferences、searchJobs、getCandidateReadiness。
  关键方法：employmentLabel、activityLabel、workModeLabel、experienceLabel、applyCorePreferenceDefaults、applyOptionalPreferenceDefaults、loadPreferences、searchParams、ensureSelection、load、handleSearch、changeSort、toggleOnlyDirect、toggleActive7d、toggleOnlyVerified、reset 等。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page jobs-page">
    <section class="jobs-topbar">
      <div class="jobs-topbar-head">
        <div>
          <div class="eyebrow"><el-icon><MagicStick /></el-icon> 岗位匹配 · 真实优先</div>
          <h1 class="jobs-title"><span class="gradient-text">真在招</span>岗位</h1>
        </div>
        <div class="jobs-topbar-summary">
          <div class="summary-line">
            <div v-if="auth.isLoggedIn && auth.role === 'CANDIDATE'" class="sort-switch">
              <button :class="{ active: sort === 'recommended' }"
                      :disabled="readiness && !readiness.ready"
                      @click="changeSort('recommended')">
                <el-icon><MagicStick /></el-icon>推荐优先
              </button>
              <button :class="{ active: sort === 'latest' }" @click="changeSort('latest')">最新发布</button>
            </div>
          </div>
          <div v-if="auth.isLoggedIn && auth.role === 'CANDIDATE'" class="result-note">
            <el-icon><MagicStick /></el-icon>
            {{ sort === 'recommended' ? '推荐排序' : '最新排序' }} · 当前使用规则评分（AI 匹配已暂停）
          </div>
        </div>
      </div>

      <div class="search-bar">
        <el-input
          v-model="filters.keyword"
          class="key-search"
          size="large"
          placeholder="搜索岗位、技能或公司"
          :prefix-icon="Search"
          clearable
          @keyup.enter="handleSearch"
        />
        <CitySelect v-model="filters.cities" multiple size="large" placeholder="城市（可多选）" style="width: 230px" />
        <el-button type="primary" size="large" :loading="loading" @click="handleSearch">
          <el-icon style="margin-right: 5px"><Search /></el-icon>
          搜索岗位
        </el-button>
      </div>

      <div class="search-filters">
        <span class="label">筛选</span>
        <button class="filter-chip" :class="{ active: filters.onlyDirect }" @click="toggleOnlyDirect">
          <el-icon><Check /></el-icon>只看直招
        </button>
        <button class="filter-chip" :class="{ active: filters.active7d }" @click="toggleActive7d">
          <el-icon><Check /></el-icon>近 7 天活跃
        </button>
        <el-select v-model="filters.industries" multiple filterable
                   collapse-tags placeholder="行业" size="small" style="width: 170px" @change="handleSearch">
          <el-option v-for="industry in dictionary.industries" :key="industry" :label="industry" :value="industry" />
        </el-select>
        <el-select v-model="filters.positions" multiple filterable
                   collapse-tags placeholder="标准岗位" size="small" style="width: 190px" @change="handleSearch">
          <el-option v-for="position in dictionary.jobPositionNames" :key="position" :label="position" :value="position" />
        </el-select>
        <el-select v-model="filters.workModes" multiple collapse-tags placeholder="工作方式" size="small"
                   style="width: 160px" @change="handleSearch">
          <el-option label="现场办公" value="ONSITE" />
          <el-option label="混合办公" value="HYBRID" />
          <el-option label="远程办公" value="REMOTE" />
        </el-select>
        <el-select v-model="filters.companyTypes" multiple collapse-tags placeholder="企业类型" size="small"
                   style="width: 180px" @change="handleSearch">
          <el-option label="自营企业" value="GENERAL" />
          <el-option label="人力资源服务公司" value="HR_SERVICE" />
        </el-select>
        <button class="filter-chip" :class="{ active: filters.onlyVerified }" @click="toggleOnlyVerified">
          <el-icon><Check /></el-icon>认证企业
        </button>
        <div class="salary-filters">
          <span class="label">月薪</span>
          <el-input-number v-model="filters.salaryMin" :min="0" :step="1000" :controls="false" placeholder="最低" @change="handleSearch" />
          <span>-</span>
          <el-input-number v-model="filters.salaryMax" :min="0" :step="1000" :controls="false" placeholder="最高" @change="handleSearch" />
        </div>
        <el-button text @click="reset">
          <el-icon style="margin-right: 3px"><Refresh /></el-icon>清空条件
        </el-button>
      </div>

      <el-alert v-if="auth.role === 'CANDIDATE' && readiness && !readiness.ready"
                class="readiness-banner" type="warning" :closable="false" show-icon
                title="完善资料后才能投递并开启个性化推荐"
                :description="readiness.message">
        <template #default>
          <div class="readiness-links">
            <router-link to="/profile">完善个人资料</router-link>
            <router-link to="/resume">完善在线简历</router-link>
            <router-link to="/preferences">设置求职偏好</router-link>
          </div>
        </template>
      </el-alert>
    </section>

    <div class="job-split">
      <section ref="listPaneRef" class="job-list-pane" @scroll.passive="onListScroll">
        <div v-if="loading" class="list-loading">
          <el-skeleton :rows="7" animated />
        </div>
        <el-empty v-else-if="!items.length" description="没有找到符合条件的岗位，试试调整筛选条件" />
        <template v-else>
          <div class="job-list">
            <article v-for="job in items" :key="job.jobId" class="job-list-card"
                     :class="{ selected: String(job.jobId) === String(selectedJobId) }"
                     @click="selectJob(job.jobId)">
              <div class="list-card-head">
                <CompanyLogo :name="job.companyName" :logo-url="job.companyLogoUrl" />
                <div class="list-card-copy">
                  <div class="list-title-line">
                    <h3 class="list-job-title">{{ job.title }}</h3>
                    <span class="list-salary">{{ salaryText(job) }}</span>
                  </div>
                  <div class="job-company-line">
                    <span>{{ job.companyName }}</span>
                    <span v-if="job.companyVerified === 'VERIFIED'" class="verified-mark">
                      <el-icon><CircleCheckFilled /></el-icon>已认证
                    </span>
                    <span v-else-if="job.companyVerified === 'EXPIRED'" class="unverified-mark">认证已过期</span>
                    <span v-else class="unverified-mark">企业未认证</span>
                    <span v-if="job.companyType === 'HR_SERVICE'" style="color: #b45309">人力资源服务公司</span>
                  </div>
                </div>
              </div>

              <div class="list-tags">
                <el-tag :type="employmentTagType(job.employmentType)" effect="light">{{ employmentLabel(job.employmentType) }}</el-tag>
                <el-tag :type="activityTagType(job.activityLevel)" effect="light">{{ activityLabel(job.activityLevel) }}</el-tag>
                <el-tag effect="plain">{{ workModeLabel(job.workMode) }}</el-tag>
                <el-tag v-if="job.workSiteType === 'CLIENT_SITE'" type="warning" effect="light">客户现场</el-tag>
              </div>

              <div class="list-meta">
                <span><el-icon><Location /></el-icon>{{ job.city }}<template v-if="job.district"> · {{ job.district }}</template></span>
                <span><el-icon><Briefcase /></el-icon>{{ experienceLabel(job) }}</span>
                <span><el-icon><School /></el-icon>{{ job.education || '学历不限' }}</span>
                <span><el-icon><Clock /></el-icon>{{ timeAgo(job.lastEffectiveActionAt) }}活跃</span>
              </div>

              <div v-if="job.matchScore != null" class="list-match-row">
                <span class="list-match-score">{{ job.matchScore }}%</span>
                <span class="list-match-text">
                  {{ (job.matchReasons || []).slice(0, 2).join(' · ') || job.reasonText || '综合匹配' }}
                </span>
              </div>
            </article>
          </div>

          <div class="list-end">
            <span v-if="loadingMore" class="list-loading-text">
              <el-icon class="is-loading"><Refresh /></el-icon>
              正在加载更多岗位...
            </span>
            <span v-else-if="hasMore" class="list-hint">继续向下滚动，加载更多岗位</span>
            <span v-else>已加载全部岗位</span>
          </div>
        </template>
      </section>

      <section ref="detailPaneRef" class="job-detail-pane">
        <JobDetailView v-if="selectedJobId" :job-id="selectedJobId" embedded @feedback="onDetailFeedback" />
        <div v-else-if="loading" class="detail-loading">
          <el-skeleton :rows="10" animated />
        </div>
        <el-empty v-else description="左侧选择一个岗位，查看完整详情" />
      </section>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Briefcase,
  Check,
  CircleCheckFilled,
  Clock,
  Location,
  MagicStick,
  Refresh,
  School,
  Search
} from '@element-plus/icons-vue'
import CompanyLogo from '../components/CompanyLogo.vue'
import JobDetailView from './JobDetailView.vue'
import * as api from '../api'
import CitySelect from '../components/CitySelect.vue'
import { useAuthStore } from '../stores/auth'
import { useDictionaryStore } from '../stores/dictionary'
import {
  ACTIVITY_LABELS,
  EMPLOYMENT_LABELS,
  WORK_MODE_LABELS,
  activityTagType,
  employmentTagType,
  salaryText,
  timeAgo
} from '../utils/labels'

const auth = useAuthStore()
const dictionary = useDictionaryStore()
const route = useRoute()
const router = useRouter()
const loading = ref(false)
const loadingMore = ref(false)
const items = ref([])
const total = ref(0)
const page = ref(1)
const size = 15
const hasMore = ref(false)
const sort = ref(auth.role === 'CANDIDATE' ? 'recommended' : 'latest')
const readiness = ref(null)
const selectedJobId = ref(route.query.job ? String(route.query.job) : null)
const listPaneRef = ref(null)
const detailPaneRef = ref(null)
const filters = reactive({
  keyword: '',
  cities: [],
  industries: [],
  positions: [],
  salaryMin: null,
  salaryMax: null,
  onlyDirect: false,
  active7d: false,
  workModes: [],
  companyTypes: [],
  onlyVerified: false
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
// 方法说明：处理：experienceLabel 相关页面交互。
function experienceLabel(job) {
  if (job.experienceMin == null) return '经验不限'
  return `${job.experienceMin}-${job.experienceMax ?? '不限'} 年`
}

// 方法说明：发送/提交：applyCorePreferenceDefaults 相关页面交互。
function applyCorePreferenceDefaults(pref) {
  if (!pref) return
  // 核心搜索意图始终生效：岗位、城市、薪资。
  filters.cities = Array.isArray(pref.cities) ? [...pref.cities] : []
  filters.positions = Array.isArray(pref.expectedTitles) ? [...pref.expectedTitles] : []
  filters.salaryMin = pref.salaryMin ?? null
  filters.salaryMax = pref.salaryMax ?? null
  filters.onlyDirect = pref.acceptOutsourcing === false
    && pref.acceptDispatch === false
    && pref.acceptHeadhunter === false
}

// 方法说明：发送/提交：applyOptionalPreferenceDefaults 相关页面交互。
function applyOptionalPreferenceDefaults(pref) {
  if (!pref) return
  filters.industries = Array.isArray(pref.expectedIndustries) ? [...pref.expectedIndustries] : []
  filters.workModes = Array.isArray(pref.workModes) ? [...pref.workModes] : []
}

// 方法说明：加载求职偏好。
async function loadPreferences() {
  if (!auth.isLoggedIn || auth.role !== 'CANDIDATE') return
  try {
    const pref = await api.getPreferences()
    applyCorePreferenceDefaults(pref)
    applyOptionalPreferenceDefaults(pref)
  } catch (e) {
    // A candidate without saved preferences simply sees the full list.
  }
}

let loadSeq = 0

// 方法说明：加载/刷新：searchParams 相关页面交互。
function searchParams(targetPage) {
  return {
    keyword: filters.keyword || undefined,
    city: filters.cities.length ? filters.cities.join(',') : undefined,
    industries: filters.industries.length ? filters.industries.join(',') : undefined,
    titles: filters.positions.length ? filters.positions.join(',') : undefined,
    salaryMin: filters.salaryMin ?? undefined,
    salaryMax: filters.salaryMax ?? undefined,
    onlyDirect: filters.onlyDirect,
    active7d: filters.active7d,
    workModes: filters.workModes.length ? filters.workModes.join(',') : undefined,
    companyTypes: filters.companyTypes.length ? filters.companyTypes.join(',') : undefined,
    onlyVerified: filters.onlyVerified,
    page: targetPage,
    size,
    sort: auth.role === 'CANDIDATE' ? sort.value : 'latest'
  }
}

// 方法说明：处理：ensureSelection 相关页面交互。
function ensureSelection() {
  if (!items.value.length) {
    selectedJobId.value = null
    return
  }
  const exists = items.value.some((job) => String(job.jobId) === String(selectedJobId.value))
  if (!exists) {
    selectedJobId.value = items.value[0].jobId
  }
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load(reset = true) {
  const targetPage = reset ? 1 : page.value + 1
  const seq = reset ? ++loadSeq : loadSeq
  if (reset) {
    loading.value = true
  } else {
    loadingMore.value = true
  }
  try {
    const data = await api.searchJobs(searchParams(targetPage))
    if (seq !== loadSeq) return
    if (reset) {
      items.value = data.items || []
      page.value = 1
      if (listPaneRef.value) listPaneRef.value.scrollTop = 0
    } else {
      items.value = [...items.value, ...(data.items || [])]
      page.value = targetPage
    }
    total.value = data.total || 0
    hasMore.value = items.value.length < total.value
    if (reset) ensureSelection()
    await nextTick()
    maybeLoadMore()
  } catch (e) {
    if (seq === loadSeq) ElMessage.error(e.message || '加载岗位失败')
  } finally {
    if (seq === loadSeq) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

// 方法说明：重置分页并执行筛选查询。
function handleSearch() {
  load(true)
}

// 方法说明：处理：changeSort 相关页面交互。
function changeSort(value) {
  if (value === 'recommended' && readiness.value && !readiness.value.ready) {
    ElMessage.warning('请先完善个人资料、在线简历和求职偏好，开启匹配推荐')
    return
  }
  sort.value = value
  load(true)
}

// 方法说明：打开/切换：toggleOnlyDirect 相关页面交互。
function toggleOnlyDirect() {
  filters.onlyDirect = !filters.onlyDirect
  handleSearch()
}

// 方法说明：打开/切换：toggleActive7d 相关页面交互。
function toggleActive7d() {
  filters.active7d = !filters.active7d
  handleSearch()
}

// 方法说明：打开/切换：toggleOnlyVerified 相关页面交互。
function toggleOnlyVerified() {
  filters.onlyVerified = !filters.onlyVerified
  handleSearch()
}

// 方法说明：保存/处理：reset 相关页面交互。
function reset() {
  filters.keyword = ''
  filters.cities = []
  filters.industries = []
  filters.positions = []
  filters.salaryMin = null
  filters.salaryMax = null
  filters.onlyDirect = false
  filters.active7d = false
  filters.workModes = []
  filters.companyTypes = []
  filters.onlyVerified = false
  load(true)
}

// 方法说明：打开/切换：selectJob 相关页面交互。
function selectJob(jobId) {
  if (String(selectedJobId.value) === String(jobId)) return
  selectedJobId.value = jobId
  router.replace({ path: '/jobs', query: { ...route.query, job: String(jobId) } })
  if (detailPaneRef.value) detailPaneRef.value.scrollTop = 0
}

// 方法说明：处理：maybeLoadMore 相关页面交互。
function maybeLoadMore() {
  if (loading.value || loadingMore.value || !hasMore.value) return
  const pane = listPaneRef.value
  if (!pane) return
  if (pane.scrollHeight - pane.scrollTop - pane.clientHeight < 240) {
    load(false)
  }
}

// 方法说明：处理：onListScroll 相关页面交互。
function onListScroll() {
  maybeLoadMore()
}

// 方法说明：处理：onDetailFeedback 相关页面交互。
async function onDetailFeedback() {
  await load(true)
}

onMounted(async () => {
  await dictionary.load()
  if (auth.isLoggedIn && auth.role === 'CANDIDATE') {
    try {
      readiness.value = await api.getCandidateReadiness()
      if (readiness.value && !readiness.value.ready) sort.value = 'latest'
    } catch (e) {
      readiness.value = null
    }
  }
  await loadPreferences()
  await load(true)
})
</script>

<style scoped>
.jobs-page {
  height: calc(100vh - 68px);
  max-width: 1580px;
  padding: 18px 24px 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.jobs-topbar {
  flex: 0 0 auto;
  flex-shrink: 0;
  padding: 18px 22px;
  background:
    radial-gradient(circle at 100% 0%, rgba(124, 58, 237, 0.11), transparent 34%),
    linear-gradient(135deg, #ffffff 0%, #f7f7ff 100%);
  border: 1px solid #e7e9fb;
  border-radius: 22px;
  box-shadow: var(--shadow-sm);
  margin-bottom: 14px;
}
.jobs-topbar-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}
.jobs-title {
  margin: 4px 0 0;
  font-size: 24px;
  line-height: 1.2;
  letter-spacing: -0.03em;
  font-weight: 800;
}
.jobs-topbar-summary {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  flex-shrink: 0;
}
.summary-line {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.jobs-topbar .result-note {
  font-size: 11px;
}
.jobs-topbar .search-bar {
  margin-top: 12px;
}
.jobs-topbar .search-filters {
  margin-top: 9px;
}
.jobs-topbar .readiness-banner {
  margin-top: 10px;
}

.job-split {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
  gap: 16px;
}

.job-list-pane {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 2px 6px 2px 2px;
  scrollbar-gutter: stable;
}
.job-detail-pane {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 2px 4px 2px 2px;
  scrollbar-gutter: stable;
}
.list-loading,
.detail-loading {
  padding: 20px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 20px;
}

.job-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.job-list-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 13px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.025);
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
}
.job-list-card:hover {
  border-color: #cdd6ff;
}
.job-list-card.selected {
  background: linear-gradient(135deg, #ffffff 0%, #f5f3ff 100%);
  border-color: #818cf8;
  box-shadow: 0 6px 18px rgba(79, 70, 229, 0.13);
}
.list-card-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
}
.list-card-copy {
  min-width: 0;
  flex: 1;
}
.list-title-line {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.list-job-title {
  margin: 0;
  color: var(--text);
  font-size: 14px;
  line-height: 1.4;
  font-weight: 700;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.list-salary {
  flex: 0 0 auto;
  color: var(--brand);
  font-size: 14px;
  line-height: 1.4;
  font-weight: 800;
  white-space: nowrap;
}
.list-card-copy .job-company-line {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.45;
}
.list-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.list-tags .el-tag {
  height: 21px;
  padding: 0 6px;
  font-size: 10px;
}
.list-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.5;
}
.list-meta span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.list-meta .el-icon {
  font-size: 12px;
}
.list-match-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 5px 8px;
  background: rgba(238, 242, 255, 0.72);
  border-radius: 9px;
  color: #5b5fc7;
  font-size: 11px;
}
.list-match-score {
  flex: 0 0 auto;
  font-weight: 800;
  color: #4f46e5;
}
.list-match-text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.list-end {
  padding: 16px 8px 10px;
  text-align: center;
  color: var(--muted);
  font-size: 12px;
}
.list-loading-text {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--brand);
}
.list-hint {
  color: #94a3b8;
}

.readiness-links {
  margin-top: 8px;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

@media (max-width: 1180px) {
  .jobs-page {
    height: auto;
    min-height: calc(100vh - 68px);
    max-width: none;
    overflow: visible;
  }
  .job-split {
    display: block;
  }
  .job-list-pane {
    max-height: 58vh;
    margin-bottom: 16px;
    padding-right: 4px;
  }
  .job-detail-pane {
    overflow: visible;
    padding-right: 0;
  }
}
</style>
