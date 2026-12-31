<!--
  文件说明：站内通知列表与已读操作。
  依赖接口：getNotifications、markAllNotificationsRead、markNotificationRead。
  关键方法：typeLabel、typeIcon、load、readAll、open。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <div class="eyebrow"><el-icon><Bell /></el-icon> 消息提醒</div>
        <h2 class="page-title">通知</h2>
        <div class="muted">投递、面试、沟通、审核结果会出现在这里。</div>
      </div>
      <el-button round :disabled="!unread" @click="readAll">
        <el-icon style="margin-right: 4px"><CircleCheck /></el-icon>全部已读
      </el-button>
    </div>

    <el-skeleton v-if="loading" :rows="6" animated />
    <div v-else-if="!items.length" class="empty-notification">
      <div class="empty-icon"><el-icon><Bell /></el-icon></div>
      <b>还没有通知</b>
      <span>有新的投递、面试或审核进展时，会在这里提醒你。</span>
    </div>
    <div v-else class="notification-list">
      <button v-for="item in items" :key="item.id" class="notification-item" :class="{ unread: !item.readAt }"
              @click="open(item)">
        <span class="notification-dot" v-if="!item.readAt"></span>
        <div class="notification-icon" :class="'type-' + String(item.type || 'SYSTEM').toLowerCase()">
          <el-icon><component :is="typeIcon(item.type)" /></el-icon>
        </div>
        <div class="notification-body">
          <div class="notification-top">
            <span class="notification-title">{{ item.title }}</span>
            <span class="notification-time">{{ timeAgo(item.createdAt) }}</span>
          </div>
          <div v-if="item.content" class="notification-content">{{ item.content }}</div>
          <div class="notification-type">{{ typeLabel(item.type) }}</div>
        </div>
        <el-icon class="notification-arrow"><ArrowRight /></el-icon>
      </button>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ArrowRight,
  Bell,
  ChatDotRound,
  CircleCheck,
  Document,
  OfficeBuilding,
  Warning
} from '@element-plus/icons-vue'
import * as api from '../api'
import { timeAgo } from '../utils/labels'

const router = useRouter()
const items = ref([])
const unread = ref(0)
const loading = ref(false)

const TYPE_LABELS = {
  APPLICATION: '投递',
  INTERVIEW: '面试',
  MESSAGE: '消息',
  REPORT: '举报',
  APPEAL: '申诉',
  VERIFICATION: '企业认证',
  MODERATION: '平台处理',
  SYSTEM: '系统'
}

// 方法说明：处理：typeLabel 相关页面交互。
function typeLabel(type) {
  return TYPE_LABELS[type] || '通知'
}

// 方法说明：处理：typeIcon 相关页面交互。
function typeIcon(type) {
  if (type === 'MESSAGE') return ChatDotRound
  if (type === 'INTERVIEW') return Bell
  if (type === 'VERIFICATION' || type === 'MODERATION' || type === 'APPEAL') return OfficeBuilding
  if (type === 'REPORT') return Warning
  return Document
}

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load() {
  loading.value = true
  try {
    const data = await api.getNotifications()
    items.value = data.items || []
    unread.value = data.unreadCount || 0
  } catch (e) {
    ElMessage.error(e.message || '加载通知失败')
  } finally {
    loading.value = false
  }
}

// 方法说明：处理：readAll 相关页面交互。
async function readAll() {
  try {
    await api.markAllNotificationsRead()
    ElMessage.success('已全部标记为已读')
    await load()
    window.dispatchEvent(new Event('notifications-changed'))
  } catch (e) {
    ElMessage.error(e.message || '操作失败')
  }
}

// 方法说明：打开/切换：open 相关页面交互。
async function open(item) {
  try {
    if (!item.readAt) {
      await api.markNotificationRead(item.id)
      item.readAt = new Date().toISOString()
      unread.value = Math.max(0, unread.value - 1)
      window.dispatchEvent(new Event('notifications-changed'))
    }
    if (item.link) {
      router.push(item.link)
    }
  } catch (e) {
    ElMessage.error(e.message || '操作失败')
  }
}

onMounted(load)
</script>

<style scoped>
.empty-notification {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 80px 24px;
  background: #fff;
  border: 1px dashed #dbe3ef;
  border-radius: 22px;
  color: var(--muted);
  text-align: center;
}
.empty-notification b {
  color: #475569;
  font-size: 15px;
}
.empty-notification span {
  font-size: 13px;
}
.empty-icon {
  width: 52px;
  height: 52px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--brand);
  background: #eef2ff;
  font-size: 24px;
  margin-bottom: 6px;
}
.notification-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.notification-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 16px;
  text-align: left;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: #fff;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}
.notification-item:hover {
  transform: translateY(-1px);
  border-color: #dfe6ff;
  box-shadow: var(--shadow-sm);
}
.notification-item.unread {
  background: linear-gradient(135deg, #f7f8ff, #ffffff);
  border-color: #e0e7ff;
}
.notification-dot {
  position: absolute;
  left: 8px;
  top: 50%;
  width: 6px;
  height: 6px;
  margin-top: -3px;
  border-radius: 50%;
  background: #ef4444;
}
.notification-icon {
  width: 42px;
  height: 42px;
  flex: 0 0 auto;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--brand);
  background: #eef2ff;
  font-size: 18px;
}
.notification-icon.type-message {
  color: #0e7490;
  background: #ecfeff;
}
.notification-icon.type-interview {
  color: #7c3aed;
  background: #f5f3ff;
}
.notification-icon.type-report,
.notification-icon.type-moderation,
.notification-icon.type-verification,
.notification-icon.type-appeal {
  color: #b45309;
  background: #fff7ed;
}
.notification-body {
  flex: 1;
  min-width: 0;
}
.notification-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.notification-title {
  color: #1f2937;
  font-size: 14px;
  font-weight: 700;
}
.notification-time {
  color: #94a3b8;
  font-size: 11px;
  white-space: nowrap;
}
.notification-content {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.notification-type {
  margin-top: 5px;
  color: #a8b3c7;
  font-size: 10px;
}
.notification-arrow {
  color: #cbd5e1;
  font-size: 15px;
}
</style>
