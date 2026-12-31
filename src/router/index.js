/**
 * 文件说明：前端路由表：公共页、候选人页、招聘者页、后台页和角色守卫。
 * 实现说明：本文件不直接保存页面状态；业务页面通过导入的 API、Store 或工具函数使用。
 */

import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { roleHome } from '../utils/labels'
import AppLayout from '../components/AppLayout.vue'

const routes = [
  { path: '/login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
  { path: '/register', component: () => import('../views/RegisterView.vue'), meta: { public: true } },
  { path: '/forgot-password', component: () => import('../views/ForgotPasswordView.vue'), meta: { public: true } },
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: '', redirect: '/jobs' },
      { path: 'jobs', component: () => import('../views/JobsView.vue'), meta: { public: true } },
      { path: 'terms', component: () => import('../views/LegalView.vue'), meta: { public: true, legalType: 'terms' } },
      { path: 'privacy', component: () => import('../views/LegalView.vue'), meta: { public: true, legalType: 'privacy' } },
      { path: 'jobs/:id', component: () => import('../views/JobDetailView.vue'), meta: { public: true } },
      { path: 'preferences', component: () => import('../views/PreferencesView.vue'), meta: { roles: ['CANDIDATE'] } },
      { path: 'resume', component: () => import('../views/ResumeView.vue'), meta: { roles: ['CANDIDATE'] } },
      { path: 'profile', component: () => import('../views/ProfileView.vue'), meta: { roles: ['CANDIDATE'] } },
      { path: 'applications', component: () => import('../views/ApplicationsView.vue'), meta: { roles: ['CANDIDATE'] } },
      { path: 'favorites', component: () => import('../views/FavoritesView.vue'), meta: { roles: ['CANDIDATE'] } },
      { path: 'reports', component: () => import('../views/ReportsView.vue'), meta: { roles: ['CANDIDATE'] } },
      { path: 'messages', component: () => import('../views/MessagesView.vue'), meta: { roles: ['CANDIDATE', 'RECRUITER'] } },
      { path: 'interviews', component: () => import('../views/InterviewsView.vue'), meta: { roles: ['CANDIDATE', 'RECRUITER'] } },
      { path: 'recruiter', component: () => import('../views/RecruiterView.vue'), meta: { roles: ['RECRUITER'] } },
      { path: 'recruiter/company', component: () => import('../views/CompanyView.vue'), meta: { roles: ['RECRUITER'] } },
      { path: 'recruiter/candidates', component: () => import('../views/RecruiterCandidatesView.vue'), meta: { roles: ['RECRUITER'] } },
      { path: 'recruiter/jobs/new', component: () => import('../views/RecruiterJobNewView.vue'), meta: { roles: ['RECRUITER'] } },
      { path: 'recruiter/jobs/:id/view', component: () => import('../views/JobDetailView.vue'), meta: { roles: ['RECRUITER'] } },
      { path: 'recruiter/jobs/:id/edit', component: () => import('../views/RecruiterJobNewView.vue'), meta: { roles: ['RECRUITER'] } },
      { path: 'notifications', component: () => import('../views/NotificationsView.vue'), meta: { roles: ['CANDIDATE', 'RECRUITER', 'ADMIN', 'AUDITOR'] } },
      { path: 'account', component: () => import('../views/AccountView.vue'), meta: { roles: ['CANDIDATE', 'RECRUITER', 'ADMIN', 'AUDITOR'] } },
      { path: 'admin', component: () => import('../views/AdminView.vue'), meta: { roles: ['ADMIN', 'AUDITOR'] } }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/jobs' }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.public) {
    if (auth.token && (to.path === '/login' || to.path === '/register')) {
      return roleHome(auth.user && auth.user.role)
    }
    return true
  }
  if (!auth.token || !auth.user) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.meta.roles && !to.meta.roles.includes(auth.user.role)) {
    return roleHome(auth.user.role)
  }
  return true
})

export default router
