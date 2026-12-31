/**
 * 文件说明：Vite 开发服务器配置：端口、/api 代理和监听忽略规则。
 * 实现说明：本文件不直接保存页面状态；业务页面通过导入的 API、Store 或工具函数使用。
 */

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    },
    watch: {
      ignored: [
        '**/node_modules/**',
        '**/dist/**',
        '**/screenshots/**',
        '**/.*.tmpdir/**',
        '**/.*.tmp'
      ]
    }
  }
})
