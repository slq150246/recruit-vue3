/**
 * 文件说明：Pinia 认证状态：token、用户、角色、登录、获取当前用户和退出。
 * 主要导出：useAuthStore。
 * 实现说明：本文件不直接保存页面状态；业务页面通过导入的 API、Store 或工具函数使用。
 */

import { defineStore } from 'pinia'
import * as api from '../api'

// 方法说明：加载/刷新：loadUser 相关页面交互。
function loadUser() {
  try {
    return JSON.parse(localStorage.getItem('recruit_user') || 'null')
  } catch (e) {
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('recruit_token') || '',
    user: loadUser()
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.token && state.user),
    role: (state) => (state.user ? state.user.role : ''),
    homePath: (state) => {
      if (!state.user) return '/jobs'
      if (state.user.role === 'ADMIN' || state.user.role === 'AUDITOR') return '/admin'
      if (state.user.role === 'RECRUITER') return '/recruiter'
      return '/jobs'
    }
  },
  actions: {
    setSession(token, user) {
      this.token = token
      this.user = user
      localStorage.setItem('recruit_token', token)
      localStorage.setItem('recruit_user', JSON.stringify(user))
    },
    async login(phone, password) {
      const data = await api.login({ phone, password })
      const { token, ...user } = data
      this.setSession(token, user)
      return data
    },
    async fetchMe() {
      if (!this.token) return null
      const data = await api.me()
      this.user = data
      localStorage.setItem('recruit_user', JSON.stringify(data))
      return data
    },
    logout() {
      this.token = ''
      this.user = null
      localStorage.removeItem('recruit_token')
      localStorage.removeItem('recruit_user')
    }
  }
})
