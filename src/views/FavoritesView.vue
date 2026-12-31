<!--
  文件说明：求职者收藏岗位列表。
  依赖接口：getFavoriteJobs、unfavoriteJob。
  关键方法：employmentLabel、workModeLabel、lifecycleLabel、openJob、load、remove。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">我的收藏</h2>
        <div class="muted">收藏的岗位会保留在这里，岗位关闭或下架后仍可查看原记录。</div>
      </div>
      <el-button @click="load">刷新</el-button>
    </div>

    <el-skeleton v-if="loading" :rows="5" animated />
    <el-empty v-else-if="!items.length" description="还没有收藏岗位，去岗位列表看看吧">
      <el-button type="primary" @click="$router.push('/jobs')">去看岗位</el-button>
    </el-empty>
    <div v-else class="favorite-grid">
      <el-card v-for="job in items" :key="job.jobId" shadow="hover" class="favorite-card">
        <div class="favorite-head">
          <CompanyLogo :name="job.companyName" :logo-url="job.companyLogoUrl" />
          <div class="favorite-head-info">
            <h3 class="clickable" @click="openJob(job.jobId)">{{ job.title }}</h3>
            <div class="muted">{{ job.companyName }} · {{ job.city }}{{ job.district ? ` · ${job.district}` : '' }}</div>
          </div>
          <div class="favorite-salary">{{ salaryText(job) }}</div>
        </div>
        <div class="favorite-tags">
          <el-tag v-if="job.companyVerified === 'VERIFIED'" type="success" size="small" effect="plain">已认证</el-tag>
          <el-tag size="small" effect="plain">{{ employmentLabel(job.employmentType) }}</el-tag>
          <el-tag size="small" effect="plain">{{ workModeLabel(job.workMode) }}</el-tag>
          <el-tag v-if="job.lifecycleStatus !== 'PUBLISHED'" type="info" size="small">{{ lifecycleLabel(job.lifecycleStatus) }}</el-tag>
        </div>
        <div class="favorite-foot">
          <span class="muted">有效期至 {{ job.expiresAt ? formatDate(job.expiresAt) : '—' }}</span>
          <div>
            <el-button link type="primary" @click="openJob(job.jobId)">查看岗位</el-button>
            <el-button link type="danger" @click="remove(job.jobId)">取消收藏</el-button>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as api from '../api'
import CompanyLogo from '../components/CompanyLogo.vue'
import { EMPLOYMENT_LABELS, WORK_MODE_LABELS, salaryText, formatDate } from '../utils/labels'

const router = useRouter()
const loading = ref(false)
const items = ref([])

// 方法说明：处理：employmentLabel 相关页面交互。
function employmentLabel(value) {
  return EMPLOYMENT_LABELS[value] || value || '—'
}
// 方法说明：处理：workModeLabel 相关页面交互。
function workModeLabel(value) {
  return WORK_MODE_LABELS[value] || value || '—'
}
// 方法说明：处理：lifecycleLabel 相关页面交互。
function lifecycleLabel(value) {
  return {
    PUBLISHED: '在招',
    DRAFT: '草稿',
    PAUSED: '已暂停',
    CLOSED: '已关闭',
    EXPIRED: '已过期'
  }[value] || value || '—'
}
// 方法说明：打开/切换：openJob 相关页面交互。
function openJob(id) {
  router.push(`/jobs/${id}`)
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load() {
  loading.value = true
  try {
    items.value = await api.getFavoriteJobs()
  } catch (e) {
    ElMessage.error(e.message || '加载收藏失败')
  } finally {
    loading.value = false
  }
}

// 方法说明：处理：remove 相关页面交互。
async function remove(jobId) {
  try {
    await api.unfavoriteJob(jobId)
    ElMessage.success('已取消收藏')
    await load()
  } catch (e) {
    ElMessage.error(e.message || '取消收藏失败')
  }
}

onMounted(load)
</script>

<style scoped>
.favorite-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.favorite-card {
  border-radius: 14px;
}
.favorite-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.favorite-head-info {
  flex: 1;
  min-width: 0;
}
.favorite-head-info h3 {
  margin: 0 0 4px;
  font-size: 16px;
}
.favorite-salary {
  color: var(--brand);
  font-weight: 700;
  white-space: nowrap;
}
.favorite-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 14px 0;
}
.favorite-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid #eef2f7;
}
@media (max-width: 1100px) {
  .favorite-grid {
    grid-template-columns: 1fr;
  }
}
</style>
