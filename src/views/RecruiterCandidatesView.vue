<!--
  文件说明：人才库：筛选、无限滚动、匹配分、收藏/标签、邀请/批量邀请和候选人详情抽屉。
  依赖接口：searchCandidates、getRecruiterJobs、getCandidateForRecruiter、favoriteCandidate、unfavoriteCandidate、saveCandidateMark、inviteCandidatesBatch、inviteCandidate。
  关键方法：initialOf、load、maybeLoadMoreCandidates、onCandidateScroll、handleSearch、reset、handleMatchJobChange、applyMatchJobDefaults、loadJobs、openCandidate、syncListMark、toggleFavorite、saveMark、toggleSelected、toggleAllSelected、openBatchInvite 等。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">人才库</h2>
        <div class="muted">按在招岗位推荐核心匹配的候选人；只展示已授权搜索且非私密的简历，匿名简历隐藏姓名、当前公司和简历全文。</div>
      </div>
      <el-button @click="reset">重置筛选</el-button>
    </div>

    <el-card shadow="never">
      <el-alert v-if="!activeJobs.length" type="warning" :closable="false" show-icon
                title="暂无可推荐岗位"
                description="人才库会按在招岗位推荐匹配候选人，请先发布并通过审核一个岗位。"
                style="margin-bottom: 12px" />
      <div class="candidate-filter-grid">
        <el-input v-model="filters.keyword" placeholder="搜索职位、技能、求职意向" clearable @keyup.enter="handleSearch" />
        <CitySelect v-model="filters.city" placeholder="所在城市" />
        <el-input v-model="filters.skill" placeholder="技能，如 Java" clearable @keyup.enter="handleSearch" />
        <el-select v-model="filters.education" placeholder="最低学历" clearable>
          <el-option label="不限" value="" />
          <el-option v-for="item in ['初中及以下', '高中', '中专/中技', '大专', '本科', '硕士', '博士', '其他']"
                     :key="item" :label="item" :value="item" />
        </el-select>
        <el-input-number v-model="filters.minWorkYears" :min="0" :max="80" :controls="false" placeholder="最低年限" />
        <el-input-number v-model="filters.maxWorkYears" :min="0" :max="80" :controls="false" placeholder="最高年限" />
        <div class="candidate-filter-actions">
          <el-checkbox v-model="filters.onlyFavorites" @change="handleSearch">只看收藏</el-checkbox>
          <el-button type="primary" @click="handleSearch">搜索候选人</el-button>
        </div>
      </div>
      <div class="candidate-match-bar">
        <span class="label">推荐岗位</span>
        <el-select v-model="filters.matchJobId" placeholder="选择在招岗位" filterable
                   style="width: 280px" @change="handleMatchJobChange">
          <el-option v-for="job in activeJobs" :key="job.jobId" :label="job.title" :value="job.jobId" />
        </el-select>
        <el-select v-model="filters.sortMode" style="width: 150px" @change="handleSearch">
          <el-option label="最近活跃" value="recent" />
          <el-option label="匹配度优先" value="match" :disabled="!filters.matchJobId" />
        </el-select>
        <span v-if="filters.matchJobId" class="muted">当前使用规则评分（AI 匹配已暂停），最多对前 500 位候选人排序</span>
        <span v-else class="muted">选择岗位后可看到匹配分和匹配理由</span>
      </div>
    </el-card>

    <div class="candidate-result-head">
      <div class="candidate-batch-bar">
        <el-checkbox :model-value="allSelected" :indeterminate="someSelected" @change="toggleAllSelected">
          全选已加载
        </el-checkbox>
        <el-button type="primary" :disabled="!selectedIds.length" @click="openBatchInvite">
          批量邀请（{{ selectedIds.length }}）
        </el-button>
      </div>
    </div>

    <el-skeleton v-if="loading" :rows="6" animated />
    <el-empty v-else-if="!items.length"
              :description="filters.matchJobId ? '该岗位在所选城市、学历等条件下暂无核心匹配候选人，可清空城市或学历筛选后再试' : '请先选择在招岗位'" />
    <div v-else class="candidate-grid">
      <el-card v-for="candidate in items" :key="candidate.candidateId" shadow="hover" class="candidate-card">
        <div class="candidate-card-head">
          <div class="candidate-avatar">{{ initialOf(candidate.realName) }}</div>
          <div class="candidate-name">
            <h3>
              {{ candidate.realName || '匿名候选人' }}
              <el-tag v-if="candidate.anonymous" size="small" type="info">匿名</el-tag>
              <el-tag v-else size="small" type="success">公开</el-tag>
            </h3>
            <div class="muted">{{ candidate.currentTitle || '职位未填写' }} · {{ candidate.currentCity || '城市未填写' }}</div>
          </div>
          <el-checkbox :model-value="selectedIds.includes(candidate.candidateId)"
                       @change="(checked) => toggleSelected(candidate.candidateId, checked)" />
        </div>
        <div class="candidate-meta">
          <span>{{ candidate.workYears != null ? `${Number(candidate.workYears).toFixed(1)} 年经验` : '年限未填写' }}</span>
          <span>{{ candidate.education || '学历未填写' }}</span>
          <span>{{ candidate.jobIntent || '求职意向未填写' }}</span>
        </div>
        <div class="candidate-skills">
          <el-tag v-for="skill in candidate.skills || []" :key="skill" size="small" effect="plain">{{ skill }}</el-tag>
          <el-tag v-for="tag in candidate.tags || []" :key="`mark-${tag}`" size="small" type="warning">{{ tag }}</el-tag>
        </div>
        <div v-if="candidate.note" class="candidate-note-preview">备注：{{ candidate.note }}</div>
        <div v-if="candidate.matchScore != null" class="candidate-match">
          <div class="candidate-match-score">{{ candidate.matchScore }}</div>
          <div class="candidate-match-info">
            <span class="muted">
              匹配度 · {{ candidate.matchSource === 'AI' ? 'AI + 规则' : '规则匹配' }}
            </span>
            <div class="candidate-match-reason">{{ candidate.matchReasonText || '岗位匹配' }}</div>
          </div>
        </div>
        <div class="candidate-card-foot">
          <span class="muted">最近活跃：{{ formatDate(candidate.lastActiveAt) }}</span>
          <div>
            <el-button :type="candidate.favorited ? 'warning' : 'default'" link @click="toggleFavorite(candidate)">
              {{ candidate.favorited ? '已收藏' : '收藏' }}
            </el-button>
            <el-button type="primary" link @click="openCandidate(candidate.candidateId)">查看详情</el-button>
          </div>
        </div>
      </el-card>
    </div>

    <div v-if="items.length" class="candidate-list-foot">
      <span v-if="loadingMore" class="loading-text">正在加载更多候选人...</span>
      <span v-else-if="hasMore">继续向下滚动，加载更多候选人</span>
      <span v-else>已加载全部候选人</span>
    </div>

    <el-drawer v-model="detailVisible" title="候选人详情" size="780px">
      <div v-if="detail" v-loading="detailLoading">
        <div class="candidate-card-head">
          <div class="candidate-avatar">{{ initialOf(detail.realName) }}</div>
          <div class="candidate-name">
            <h3>
              {{ detail.realName || '匿名候选人' }}
              <el-tag v-if="detail.anonymous" size="small" type="info">匿名</el-tag>
              <el-tag v-else size="small" type="success">公开</el-tag>
            </h3>
            <div class="muted">{{ detail.currentTitle || '职位未填写' }}</div>
          </div>
          <el-button :type="detail.favorited ? 'warning' : 'default'" plain round @click="toggleFavorite(detail)">
            {{ detail.favorited ? '已收藏' : '收藏候选人' }}
          </el-button>
        </div>

        <div v-if="detail.match" class="candidate-match candidate-match-detail">
          <div class="candidate-match-score">{{ detail.match.score }}</div>
          <div class="candidate-match-info">
            <span class="muted">与所选岗位的匹配度 · {{ detail.match.source === 'AI' ? 'AI + 规则' : '规则匹配' }}</span>
            <div class="candidate-match-reason">{{ detail.matchReasonText }}</div>
          </div>
        </div>

        <ResumeDocumentCard :basic="detail" :document="detail.anonymous ? null : detail.resume"
                            :skills="detail.skills || []" :show-header="false" :anonymous="detail.anonymous" />

        <h4 style="margin-top: 18px">人才库标签和备注</h4>
        <el-form label-width="70px">
          <el-form-item label="标签">
            <el-select v-model="detail.tags" multiple filterable allow-create default-first-option
                       placeholder="如 高潜、Java、可到岗" style="width: 100%">
              <el-option v-for="tag in detail.tags || []" :key="tag" :label="tag" :value="tag" />
            </el-select>
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="detail.note" type="textarea" :rows="3" maxlength="1000" show-word-limit
                      placeholder="记录沟通节奏、薪资预期、到岗时间等" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" plain :loading="markSaving" @click="saveMark">保存标签和备注</el-button>
          </el-form-item>
        </el-form>

        <el-divider>邀请沟通</el-divider>
        <el-alert v-if="!activeJobs.length" type="warning" :closable="false" show-icon
                  title="当前没有在招岗位，发布岗位后才能邀请候选人沟通。" style="margin-bottom: 12px" />
        <el-alert v-if="invitedConversation" type="success" :closable="false" show-icon style="margin-bottom: 12px"
                  title="已向该候选人发送过该岗位邀请"
                  description="不需要重复发送，直接进入会话继续沟通即可。" />
        <el-form label-width="90px">
          <el-form-item label="选择岗位">
            <el-select v-model="inviteJobId" placeholder="选择要邀请投递的在招岗位" style="width: 100%">
              <el-option v-for="job in activeJobs" :key="job.jobId" :label="job.title" :value="job.jobId" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="!invitedConversation" label="沟通消息">
            <el-input v-model="inviteMessage" type="textarea" :rows="3" maxlength="500" show-word-limit />
          </el-form-item>
          <el-form-item>
            <router-link v-if="invitedConversation"
                         :to="{ path: '/messages', query: { conversationId: invitedConversation.conversationId } }"
                         custom v-slot="{ navigate }">
              <el-button type="primary" @click="navigate">继续聊天</el-button>
            </router-link>
            <el-button v-else type="primary" :loading="inviting" :disabled="!activeJobs.length || !inviteJobId"
                       @click="sendInvite">发送邀请</el-button>
            <span class="muted" style="margin-left: 10px">
              {{ invitedConversation ? '已有会话，不会重复发送邀请' : '邀请只能发送一次，发送后可继续聊天' }}
            </span>
          </el-form-item>
        </el-form>
      </div>
    </el-drawer>

    <el-dialog v-model="batchInviteVisible" title="批量邀请候选人" width="560px">
      <el-alert v-if="!activeJobs.length" type="warning" :closable="false" show-icon
                title="当前没有在招岗位，发布岗位后才能邀请候选人沟通。" style="margin-bottom: 12px" />
      <div class="muted" style="margin-bottom: 12px">
        将向已选的 {{ selectedIds.length }} 位候选人发送站内邀请；已有岗位会话的候选人不会重复发送邀请。
      </div>
      <el-form label-width="90px">
        <el-form-item label="邀请岗位">
          <el-select v-model="batchInviteJobId" placeholder="选择在招岗位" style="width: 100%">
            <el-option v-for="job in activeJobs" :key="job.jobId" :label="job.title" :value="job.jobId" />
          </el-select>
        </el-form-item>
        <el-form-item label="沟通消息">
          <el-input v-model="batchInviteMessage" type="textarea" :rows="3" maxlength="500" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchInviteVisible = false">取消</el-button>
        <el-button type="primary" :loading="batchInviting" :disabled="!activeJobs.length || !batchInviteJobId"
                   @click="submitBatchInvite">发送批量邀请</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import * as api from '../api'
import ResumeDocumentCard from '../components/ResumeDocumentCard.vue'
import CitySelect from '../components/CitySelect.vue'
import { formatDate } from '../utils/labels'

const loading = ref(false)
const loadingMore = ref(false)
const hasMore = ref(false)
let candidateLoadSeq = 0
const detailLoading = ref(false)
const detailVisible = ref(false)
const inviting = ref(false)
const markSaving = ref(false)
const batchInviteVisible = ref(false)
const batchInviting = ref(false)
const selectedIds = ref([])
const batchInviteJobId = ref(null)
const batchInviteMessage = ref('您好，看到您的背景与我们的岗位比较匹配，方便进一步沟通吗？')
const detail = ref(null)
const items = ref([])
const total = ref(0)
const page = ref(1)
const size = 12
const jobs = ref([])
const inviteJobId = ref(null)
const inviteMessage = ref('您好，看到您的背景与我们的岗位比较匹配，方便进一步沟通吗？')

const filters = reactive({
  keyword: '',
  city: '',
  skill: '',
  education: '',
  minWorkYears: null,
  maxWorkYears: null,
  onlyFavorites: false,
  matchJobId: null,
  sortMode: 'match'
})

const activeJobs = computed(() => jobs.value.filter((job) => job.lifecycleStatus === 'PUBLISHED'))
const invitedConversation = computed(() => {
  const list = detail.value?.invitedConversations || []
  return list.find((item) => Number(item.jobId) === Number(inviteJobId.value)) || null
})
const allSelected = computed(() => items.value.length > 0 && items.value.every((item) => selectedIds.value.includes(item.candidateId)))
const someSelected = computed(() => selectedIds.value.length > 0 && !allSelected.value)

// 方法说明：处理：initialOf 相关页面交互。
function initialOf(name) {
  return String(name || '候').trim().slice(0, 1).toUpperCase() || '候'
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load(reset = true) {
  if (!filters.matchJobId) {
    items.value = []
    total.value = 0
    hasMore.value = false
    selectedIds.value = []
    return
  }
  const targetPage = reset ? 1 : page.value + 1
  const seq = reset ? ++candidateLoadSeq : candidateLoadSeq
  if (reset) loading.value = true
  else loadingMore.value = true
  try {
    const data = await api.searchCandidates({
      keyword: filters.keyword || undefined,
      city: filters.city || undefined,
      skill: filters.skill || undefined,
      education: filters.education || undefined,
      minWorkYears: filters.minWorkYears ?? undefined,
      maxWorkYears: filters.maxWorkYears ?? undefined,
      onlyFavorites: filters.onlyFavorites,
      jobId: filters.matchJobId || undefined,
      sort: filters.matchJobId ? filters.sortMode : 'recent',
      page: targetPage,
      size
    })
    if (seq !== candidateLoadSeq) return
    if (reset) {
      items.value = data.items || []
      page.value = 1
    } else {
      items.value = [...items.value, ...(data.items || [])]
      page.value = targetPage
    }
    total.value = data.total || 0
    hasMore.value = items.value.length < total.value
    selectedIds.value = selectedIds.value.filter((id) => items.value.some((item) => item.candidateId === id))
    await nextTick()
    maybeLoadMoreCandidates()
  } catch (e) {
    if (seq === candidateLoadSeq) ElMessage.error(e.message || '加载候选人失败')
  } finally {
    if (seq === candidateLoadSeq) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

// 方法说明：滚动接近底部时追加加载候选人。
function maybeLoadMoreCandidates() {
  if (loading.value || loadingMore.value || !hasMore.value) return
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 260) {
    load(false)
  }
}

// 方法说明：监听页面滚动并触发候选人分页加载。
function onCandidateScroll() {
  maybeLoadMoreCandidates()
}

// 方法说明：重置分页并执行筛选查询。
function handleSearch() {
  page.value = 1
  load(true)
}

// 方法说明：保存/处理：reset 相关页面交互。
function reset() {
  filters.keyword = ''
  filters.city = ''
  filters.skill = ''
  filters.education = ''
  filters.minWorkYears = null
  filters.maxWorkYears = null
  filters.onlyFavorites = false
  filters.matchJobId = activeJobs.value[0]?.jobId || null
  filters.sortMode = 'match'
  applyMatchJobDefaults()
  page.value = 1
  load()
}

// 方法说明：切换推荐岗位并同步岗位条件。
function handleMatchJobChange() {
  if (filters.matchJobId) filters.sortMode = 'match'
  applyMatchJobDefaults()
  handleSearch()
}

// 方法说明：把当前岗位的城市和最低学历同步到筛选条件。
function applyMatchJobDefaults() {
  const job = activeJobs.value.find((item) => Number(item.jobId) === Number(filters.matchJobId))
  filters.city = job?.city || ''
  filters.education = job?.education && job.education !== '不限' ? job.education : ''
}

// 方法说明：加载当前招聘者的在招岗位列表。
async function loadJobs() {
  try {
    const data = await api.getRecruiterJobs()
    jobs.value = data.items || data || []
  } catch (e) {
    jobs.value = []
  }
  const active = activeJobs.value
  if (!filters.matchJobId || !active.some((job) => Number(job.jobId) === Number(filters.matchJobId))) {
    filters.matchJobId = active[0]?.jobId || null
    if (filters.matchJobId) filters.sortMode = 'match'
  }
  applyMatchJobDefaults()
}

// 方法说明：打开候选人详情并加载匹配与邀请信息。
async function openCandidate(candidateId) {
  detailVisible.value = true
  detailLoading.value = true
  detail.value = null
  inviteJobId.value = filters.matchJobId || activeJobs.value[0]?.jobId || null
  try {
    detail.value = await api.getCandidateForRecruiter(candidateId, filters.matchJobId || undefined)
    detail.value.tags = detail.value.tags || []
    detail.value.note = detail.value.note || ''
    // 只在用户尚未选定岗位时，才优先展示已有会话；明确选中的岗位不能被覆盖。
    if (!filters.matchJobId) {
      // 方法说明：处理：invitedActiveJob 相关页面交互。
      const invitedActiveJob = (detail.value.invitedConversations || []).find((item) =>
        activeJobs.value.some((job) => Number(job.jobId) === Number(item.jobId)))
      if (invitedActiveJob) inviteJobId.value = invitedActiveJob.jobId
    }
  } catch (e) {
    ElMessage.error(e.message || '加载候选人详情失败')
  } finally {
    detailLoading.value = false
  }
}

// 方法说明：处理：syncListMark 相关页面交互。
function syncListMark(candidateId, favorite, tags, note) {
  const item = items.value.find((candidate) => candidate.candidateId === candidateId)
  if (!item) return
  if (favorite != null) item.favorited = favorite
  if (tags != null) item.tags = tags
  if (note != null) item.note = note
}

// 方法说明：切换收藏状态并刷新列表。
async function toggleFavorite(candidate) {
  if (!candidate) return
  const next = !candidate.favorited
  try {
    if (next) {
      await api.favoriteCandidate(candidate.candidateId)
    } else {
      await api.unfavoriteCandidate(candidate.candidateId)
    }
    candidate.favorited = next
    syncListMark(candidate.candidateId, next, null, null)
    if (filters.onlyFavorites && !next) await load()
    ElMessage.success(next ? '已收藏候选人' : '已取消收藏')
  } catch (e) {
    ElMessage.error(e.message || '收藏操作失败')
  }
}

// 方法说明：保存候选人的标签和备注。
async function saveMark() {
  if (!detail.value) return
  markSaving.value = true
  try {
    const result = await api.saveCandidateMark(detail.value.candidateId, {
      favorite: detail.value.favorited,
      tags: detail.value.tags,
      note: detail.value.note
    })
    detail.value.tags = result.tags || []
    detail.value.note = result.note || ''
    detail.value.favorited = Boolean(result.favorited)
    syncListMark(detail.value.candidateId, detail.value.favorited, detail.value.tags, detail.value.note)
    if (filters.onlyFavorites && !detail.value.favorited) await load()
    ElMessage.success('标签和备注已保存')
  } catch (e) {
    ElMessage.error(e.message || '保存标签和备注失败')
  } finally {
    markSaving.value = false
  }
}

// 方法说明：勾选或取消单个候选人。
function toggleSelected(candidateId, checked) {
  if (checked) {
    if (!selectedIds.value.includes(candidateId)) selectedIds.value = [...selectedIds.value, candidateId]
  } else {
    selectedIds.value = selectedIds.value.filter((id) => id !== candidateId)
  }
}

// 方法说明：全选或取消全选当前已加载的候选人。
function toggleAllSelected(checked) {
  selectedIds.value = checked ? items.value.map((item) => item.candidateId) : []
}

// 方法说明：打开批量邀请弹窗并校验已选候选人和岗位。
function openBatchInvite() {
  if (!selectedIds.value.length) return ElMessage.warning('请先选择候选人')
  if (!activeJobs.value.length) return ElMessage.warning('当前没有在招岗位')
  batchInviteJobId.value = filters.matchJobId || activeJobs.value[0]?.jobId || null
  batchInviteMessage.value = '您好，看到您的背景与我们的岗位比较匹配，方便进一步沟通吗？'
  batchInviteVisible.value = true
}

// 方法说明：提交批量邀请并展示成功/失败结果。
async function submitBatchInvite() {
  if (!batchInviteJobId.value) return ElMessage.warning('请选择邀请岗位')
  batchInviting.value = true
  try {
    const result = await api.inviteCandidatesBatch({
      candidateIds: selectedIds.value,
      jobId: batchInviteJobId.value,
      message: batchInviteMessage.value
    })
    ElMessage.success(`已发送 ${result.successCount} 个邀请，失败 ${result.failedCount} 个`)
    batchInviteVisible.value = false
    selectedIds.value = []
    await load()
  } catch (e) {
    ElMessage.error(e.message || '批量邀请失败')
  } finally {
    batchInviting.value = false
  }
}

// 方法说明：发送单个候选人邀请，已有会话时转为继续聊天。
async function sendInvite() {
  if (!inviteJobId.value) return ElMessage.warning('请选择要邀请的岗位')
  inviting.value = true
  try {
    const result = await api.inviteCandidate(detail.value.candidateId, {
      jobId: inviteJobId.value,
      message: inviteMessage.value
    })
    const list = detail.value.invitedConversations || []
    if (!list.some((item) => Number(item.jobId) === Number(result.jobId || inviteJobId.value))) {
      list.push({
        conversationId: result.conversationId,
        jobId: result.jobId || inviteJobId.value,
        jobTitle: result.jobTitle
      })
    }
    detail.value.invitedConversations = list
    ElMessage.success(result.alreadyInvited
      ? '已存在会话，已切换为继续聊天'
      : '邀请已发送，之后可直接点击“继续聊天”')
  } catch (e) {
    ElMessage.error(e.message || '发送邀请失败')
  } finally {
    inviting.value = false
  }
}

onMounted(async () => {
  await loadJobs()
  await load()
  window.addEventListener('scroll', onCandidateScroll, { passive: true })
  await nextTick()
  maybeLoadMoreCandidates()
})

onUnmounted(() => {
  window.removeEventListener('scroll', onCandidateScroll)
})
</script>

<style scoped>
.candidate-filter-grid {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 1fr 0.8fr 0.8fr auto;
  gap: 10px;
  align-items: center;
}
.candidate-filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}
.candidate-note-preview {
  margin-top: 8px;
  color: #64748b;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.candidate-match-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #eef2f7;
}
.candidate-match {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #eef2ff;
}
.candidate-match-detail {
  margin-top: 16px;
}
.candidate-match-score {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: #fff;
  font-weight: 700;
}
.candidate-match-info {
  flex: 1;
  min-width: 0;
}
.candidate-match-reason {
  color: #475569;
  font-size: 12px;
  line-height: 1.6;
  margin-top: 2px;
}
.candidate-result-head {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin: 16px 2px 12px;
}
.candidate-list-foot {
  padding: 20px 8px 8px;
  text-align: center;
  color: var(--muted);
  font-size: 12px;
}
.candidate-list-foot .loading-text {
  color: var(--brand);
}
.candidate-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.candidate-card {
  border-radius: 14px;
}
.candidate-batch-bar {
  display: flex;
  align-items: center;
  gap: 12px;
}
.candidate-card-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.candidate-card-head > .el-checkbox {
  margin-left: auto;
}
.candidate-avatar {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  flex: 0 0 auto;
}
.candidate-name h3 {
  margin: 0 0 4px;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.candidate-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin: 14px 0 10px;
  color: #475569;
  font-size: 13px;
}
.candidate-skills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.candidate-card-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid #eef2f7;
}
.candidate-resume-title {
  font-weight: 600;
  margin: 8px 0 12px;
}
.candidate-resume-section {
  margin-bottom: 14px;
}
.candidate-resume-section p {
  margin: 6px 0 0;
  white-space: pre-wrap;
  line-height: 1.7;
  color: #4b5162;
  font-size: 13px;
}
.candidate-resume-item {
  padding: 8px 10px;
  margin-top: 8px;
  border-radius: 10px;
  background: #f8fafc;
}
.candidate-resume-item-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
}
.candidate-resume-text {
  white-space: pre-wrap;
  line-height: 1.8;
  padding: 12px;
  border-radius: 10px;
  background: #f8fafc;
  color: #334155;
}
@media (max-width: 1200px) {
  .candidate-filter-grid {
    grid-template-columns: 1fr 1fr 1fr;
  }
  .candidate-grid {
    grid-template-columns: 1fr;
  }
}
</style>
