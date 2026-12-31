/**
 * 文件说明：Axios 实例：注入 JWT、统一响应解包、401 处理和超时配置。
 * 实现说明：本文件不直接保存页面状态；业务页面通过导入的 API、Store 或工具函数使用。
 */

import axios from 'axios'

const http = axios.create({
  baseURL: '/api',
  timeout: 60000
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('recruit_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => {
    if (response.config.responseType === 'blob') {
      return response.data
    }
    const body = response.data
    if (body && body.code === 0) {
      return body.data
    }
    const message = body && body.message ? body.message : '请求失败'
    return Promise.reject(new Error(message))
  },
  (error) => {
    const status = error.response && error.response.status
    const body = error.response && error.response.data
    const message = body && body.message ? body.message : (error.message || '网络异常')
    if (status === 401) {
      localStorage.removeItem('recruit_token')
      localStorage.removeItem('recruit_user')
      const authPage = window.location.pathname === '/login' || window.location.pathname === '/register'
      if (!authPage) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(new Error(message))
  }
)

export default http
