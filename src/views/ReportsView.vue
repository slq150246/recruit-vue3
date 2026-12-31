<!--
  文件说明：我的举报记录。
  依赖接口：getMyReports。
  关键方法：reasonLabel、statusLabel、statusTag、resolutionLabel、load、openJob。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">我的举报</h2>
        <div class="muted">查看你提交过的岗位举报及平台处理结果。</div>
      </div>
      <el-button @click="load">刷新</el-button>
    </div>

    <el-card shadow="never">
      <el-table v-loading="loading" :data="reports" empty-text="你还没有提交过举报">
        <el-table-column label="举报岗位" min-width="260">
          <template #default="{ row }">
            <div class="report-job-title" @click="openJob(row)">{{ row.jobTitle || '岗位已删除' }}</div>
            <div class="muted">{{ row.companyName || '—' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="举报原因" width="190">
          <template #default="{ row }">{{ reasonLabel(row.reasonType) }}</template>
        </el-table-column>
        <el-table-column label="处理状态" width="180">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)" effect="plain">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="处理结果" width="180">
          <template #default="{ row }">{{ resolutionLabel(row.resolutionAction) }}</template>
        </el-table-column>
        <el-table-column label="提交时间" width="180">
          <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as api from '../api'
import { REPORT_REASON_LABELS, REPORT_STATUS_LABELS, formatDate } from '../utils/labels'

const router = useRouter()
const loading = ref(false)
const reports = ref([])

// 方法说明：处理：reasonLabel 相关页面交互。
function reasonLabel(value) {
  return REPORT_REASON_LABELS[value] || value || '—'
}
// 方法说明：处理：statusLabel 相关页面交互。
function statusLabel(value) {
  return REPORT_STATUS_LABELS[value] || value || '—'
}
// 方法说明：处理：statusTag 相关页面交互。
function statusTag(value) {
  if (value === 'CONFIRMED' || value === 'AUTO_ACTIONED') return 'success'
  if (value === 'REJECTED') return 'danger'
  if (value === 'HUMAN_REVIEW' || value === 'NEED_MORE_INFO') return 'warning'
  return 'info'
}
// 方法说明：处理：resolutionLabel 相关页面交互。
function resolutionLabel(value) {
  return {
    VIOLATION_CONFIRMED: '已确认违规并处理',
    REJECTED: '举报不成立',
    NO_ACTION: '不处理',
    MERGED: '已合并'
  }[value] || value || '—'
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load() {
  loading.value = true
  try {
    reports.value = await api.getMyReports()
  } catch (e) {
    ElMessage.error(e.message || '加载举报记录失败')
  } finally {
    loading.value = false
  }
}

// 方法说明：打开/切换：openJob 相关页面交互。
function openJob(row) {
  if (row.jobId) router.push(`/jobs/${row.jobId}`)
}

onMounted(load)
</script>

<style scoped>
.report-job-title {
  cursor: pointer;
  color: var(--brand);
  font-weight: 500;
}
</style>
