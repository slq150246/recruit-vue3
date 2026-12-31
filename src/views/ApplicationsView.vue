<!--
  文件说明：我的投递：投递状态、查看岗位、撤回和重新投递。
  依赖接口：getCandidateApplications、withdrawApplication。
  关键方法：statusLabel、statusTagType、load、withdraw。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">我的投递</h2>
        <div class="muted">查看投递状态；招聘者处理投递后你才能看到变化。</div>
      </div>
      <el-button @click="$router.push('/jobs')">继续找岗位</el-button>
    </div>

    <el-card shadow="never">
      <el-table :data="items" v-loading="loading" empty-text="还没有投递记录">
        <el-table-column label="岗位" min-width="220">
          <template #default="{ row }">
            <span class="clickable" @click="$router.push(`/jobs/${row.jobId}`)">{{ row.jobTitle }}</span>
            <div class="muted">{{ row.companyName }} · {{ row.city }}</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="130">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" effect="plain">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="投递时间" width="180">
          <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="招聘者处理时间" width="180">
          <template #default="{ row }">{{ formatDate(row.respondedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button link type="primary" @click="$router.push(`/jobs/${row.jobId}`)">查看岗位</el-button>
            <el-button v-if="row.status === 'WITHDRAWN'" link type="primary"
                       @click="$router.push(`/jobs/${row.jobId}`)">重新投递</el-button>
            <el-button v-else-if="row.status !== 'HIRED'" link type="danger" @click="withdraw(row)">撤回</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as api from '../api'
import { APPLICATION_STATUS_LABELS, formatDate } from '../utils/labels'

const items = ref([])
const loading = ref(false)

// 方法说明：处理：statusLabel 相关页面交互。
function statusLabel(status) {
  return APPLICATION_STATUS_LABELS[status] || status
}

// 方法说明：处理：statusTagType 相关页面交互。
function statusTagType(status) {
  if (status === 'HIRED' || status === 'OFFER') return 'success'
  if (status === 'REJECTED' || status === 'DECLINED' || status === 'WITHDRAWN') return 'danger'
  if (status === 'INTERVIEW' || status === 'SCREENING') return 'warning'
  return 'info'
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load() {
  loading.value = true
  try {
    items.value = await api.getCandidateApplications()
  } catch (e) {
    ElMessage.error(e.message || '加载失败')
  } finally {
    loading.value = false
  }
}

// 方法说明：撤回申请；保留会话和申请历史。
async function withdraw(row) {
  try {
    await ElMessageBox.confirm(`确认撤回对「${row.jobTitle}」的投递吗？撤回只撤销本次投递，聊天记录会保留；之后可以重新投递该岗位。`, '撤回投递', {
      type: 'warning',
      confirmButtonText: '撤回投递',
      cancelButtonText: '取消'
    })
    await api.withdrawApplication(row.applicationId)
    ElMessage.success('已撤回')
    load()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '撤回失败')
    }
  }
}

onMounted(load)
</script>
