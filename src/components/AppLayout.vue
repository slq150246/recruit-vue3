<!--
  文件说明：统一页面布局：Header、导航、通知未读、企业认证状态和用户菜单。
  依赖接口：getNotifications。
  关键方法：goHome、handleLogout、loadUnread、name。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <el-container class="app-shell">
    <el-header class="app-header">
      <div class="brand" @click="goHome">
        <div class="brand-mark">
          <el-icon><MagicStick /></el-icon>
        </div>
        <div class="brand-copy">
          <span class="brand-name">真聘</span>
          <span class="brand-sub">AI 招聘平台</span>
        </div>
      </div>

      <nav v-if="menuItems.length" class="header-nav">
        <router-link v-for="item in menuItems" :key="item.path" :to="item.path"
                     class="header-nav-item" :class="{ active: activeMenu === item.path }">
          <span>{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="header-right">
        <template v-if="auth.isLoggedIn">
          <el-badge :value="unreadCount > 99 ? '99+' : unreadCount" :hidden="!unreadCount" class="bell-wrap">
            <el-button circle text class="bell-btn" @click="$router.push('/notifications')">
              <el-icon><Bell /></el-icon>
            </el-button>
          </el-badge>
          <el-tag v-if="auth.role === 'RECRUITER' && company" class="company-pill"
                  :type="company.verifiedStatus === 'VERIFIED' ? 'success' : 'warning'" effect="light" round>
            <el-icon style="margin-right: 4px"><CircleCheckFilled /></el-icon>
            {{ company.verifiedStatus === 'VERIFIED' ? '企业已认证' : '企业待认证' }}
          </el-tag>
          <div class="user-chip">
            <div class="user-avatar">{{ userInitial }}</div>
            <div class="user-copy">
              <span class="user-name">{{ auth.user.nickname || auth.user.phone }}</span>
              <span class="user-role">{{ roleLabel }}</span>
            </div>
          </div>
          <el-button class="logout-btn" link @click="handleLogout">
            <el-icon><SwitchButton /></el-icon>
            退出
          </el-button>
        </template>
        <template v-else>
          <el-button round @click="$router.push('/login')">登录</el-button>
          <el-button type="primary" round @click="$router.push('/register')">注册</el-button>
        </template>
      </div>
    </el-header>

    <el-container class="app-body">
      <el-main class="app-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  MagicStick,
  Search,
  Document,
  Star,
  Plus,
  DataAnalysis,
  Setting,
  SwitchButton,
  CircleCheckFilled,
  ChatDotRound,
  Calendar,
  Bell,
  User,
  Warning,
  Tickets,
  OfficeBuilding
} from '@element-plus/icons-vue'
import { useAuthStore } from '../stores/auth'
import * as api from '../api'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const unreadCount = ref(0)
let unreadTimer = null

const roleLabel = computed(() => {
  if (auth.role === 'CANDIDATE') return '求职者'
  if (auth.role === 'RECRUITER') return '招聘者'
  if (auth.role === 'ADMIN') return '平台管理员'
  if (auth.role === 'AUDITOR') return '平台审核员'
  return ''
})

const company = computed(() => (auth.user && auth.user.company) || null)

const userInitial = computed(() => {
  if (auth.role === 'ADMIN' || auth.role === 'AUDITOR') return '管'
  // 方法说明：处理：name 相关页面交互。
  const name = (auth.user && (auth.user.nickname || auth.user.phone)) || 'U'
  return String(name).trim().slice(0, 1).toUpperCase()
})

const menuItems = computed(() => {
  if (!auth.isLoggedIn) return []
  if (auth.role === 'CANDIDATE') {
    return [
      { path: '/jobs', label: '岗位搜索', icon: Search },
      { path: '/applications', label: '我的投递', icon: Document },
      { path: '/favorites', label: '我的收藏', icon: Tickets },
      { path: '/reports', label: '我的举报', icon: Warning },
      { path: '/messages', label: '消息', icon: ChatDotRound },
      { path: '/interviews', label: '面试', icon: Calendar },
      { path: '/resume', label: '在线简历', icon: Document },
      { path: '/preferences', label: '求职偏好', icon: Star },
      { path: '/profile', label: '我的资料', icon: User },
      { path: '/account', label: '账号安全', icon: Setting }
    ]
  }
  if (auth.role === 'RECRUITER') {
    return [
      { path: '/recruiter', label: '招聘工作台', icon: DataAnalysis },
      { path: '/recruiter/candidates', label: '人才库', icon: User },
      { path: '/messages', label: '消息', icon: ChatDotRound },
      { path: '/interviews', label: '面试', icon: Calendar },
      { path: '/recruiter/jobs/new', label: '发布岗位', icon: Plus },
      { path: '/recruiter/company', label: '企业资料', icon: OfficeBuilding },
      { path: '/account', label: '账号安全', icon: Setting }
    ]
  }
  if (auth.role === 'ADMIN' || auth.role === 'AUDITOR') {
    return [
      { path: '/admin', label: auth.role === 'AUDITOR' ? '审核工作台' : '管理后台', icon: Setting },
      { path: '/account', label: '账号安全', icon: Setting }
    ]
  }
  return []
})

const activeMenu = computed(() => {
  if (route.path.startsWith('/jobs')) return '/jobs'
  if (route.path.startsWith('/messages')) return '/messages'
  if (route.path.startsWith('/interviews')) return '/interviews'
  if (route.path.startsWith('/resume')) return '/resume'
  if (route.path.startsWith('/profile')) return '/profile'
  if (route.path.startsWith('/favorites')) return '/favorites'
  if (route.path.startsWith('/reports')) return '/reports'
  if (route.path.startsWith('/recruiter/company')) return '/recruiter/company'
  if (route.path.startsWith('/recruiter/candidates')) return '/recruiter/candidates'
  if (route.path.startsWith('/recruiter/jobs/new')) return '/recruiter/jobs/new'
  if (route.path.startsWith('/recruiter')) return '/recruiter'
  if (route.path.startsWith('/admin')) return '/admin'
  if (route.path.startsWith('/account')) return '/account'
  return route.path
})

// 方法说明：处理：goHome 相关页面交互。
function goHome() {
  router.push(auth.homePath)
}

// 方法说明：保存/处理：handleLogout 相关页面交互。
function handleLogout() {
  auth.logout()
  router.push('/login')
}

// 方法说明：刷新头部通知未读数。
async function loadUnread() {
  if (!auth.isLoggedIn) {
    unreadCount.value = 0
    return
  }
  try {
    const data = await api.getNotifications()
    unreadCount.value = data.unreadCount || 0
  } catch (e) {
    // the header badge should stay quiet when notifications are unavailable
  }
}

onMounted(async () => {
  if (auth.token) {
    try {
      await auth.fetchMe()
    } catch (e) {
      auth.logout()
    }
  }
  await loadUnread()
  unreadTimer = setInterval(loadUnread, 30000)
  window.addEventListener('notifications-changed', loadUnread)
})

onUnmounted(() => {
  if (unreadTimer) clearInterval(unreadTimer)
  window.removeEventListener('notifications-changed', loadUnread)
})

watch(() => route.fullPath, () => {
  loadUnread()
})
</script>

<style scoped>
.app-shell {
  min-height: 100vh;
}
.app-header {
  height: 68px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 0 30px;
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(226, 232, 240, 0.8);
  position: sticky;
  top: 0;
  z-index: 30;
}
.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  cursor: pointer;
  user-select: none;
}
.brand-mark {
  width: 38px;
  height: 38px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 19px;
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  box-shadow: 0 8px 18px rgba(79, 70, 229, 0.28);
}
.brand-copy {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.brand-name {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.04em;
  color: #1e1b4b;
}
.brand-sub {
  font-size: 11px;
  color: #94a3b8;
  letter-spacing: 0.02em;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.bell-wrap {
  line-height: 1;
}
.bell-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  color: #475569;
  background: #fff;
  border: 1px solid #eef1f7;
}
.bell-btn:hover {
  color: var(--brand);
  background: #f5f7ff;
}
.company-pill {
  border-radius: 999px;
  padding: 0 12px;
}
.user-chip {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 4px 10px 4px 5px;
  border-radius: 999px;
  border: 1px solid #eef1f7;
  background: #fff;
}
.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e0e7ff, #ede9fe);
  color: #4f46e5;
  font-weight: 800;
  font-size: 13px;
}
.user-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}
.user-name {
  font-size: 12px;
  font-weight: 700;
  color: #334155;
}
.user-role {
  font-size: 10px;
  color: #94a3b8;
  margin-top: 2px;
}
.logout-btn {
  color: #64748b;
  gap: 4px;
}
.app-body {
  flex-direction: column;
  min-height: calc(100vh - 68px);
}
.header-nav {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: 0;
  height: 100%;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}
.header-nav::-webkit-scrollbar {
  display: none;
}
.header-nav-item {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  height: 100%;
  padding: 0 13px;
  color: #64748b;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.15s ease, color 0.15s ease;
}
.header-nav-item:hover {
  background: rgba(79, 70, 229, 0.045);
  color: var(--brand);
}
.header-nav-item.active {
  color: var(--brand);
  font-weight: 700;
}
.header-nav-item.active::after {
  content: '';
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 0;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(90deg, #4f46e5, #7c3aed);
}
.header-nav-item:focus-visible {
  outline: 2px solid #c7d2fe;
  outline-offset: -4px;
}
.app-main {
  padding: 0;
  background: transparent;
  min-width: 0;
}
@media (max-width: 1400px) {
  .brand-sub {
    display: none;
  }
  .header-nav-item {
    padding: 0 10px;
    font-size: 12.5px;
  }
}
@media (max-width: 900px) {
  .header-nav {
    justify-content: flex-start;
  }
  .app-header {
    padding: 0 16px;
    gap: 8px;
  }
  .header-right {
    gap: 6px;
  }
}
</style>
