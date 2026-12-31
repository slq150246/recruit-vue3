/**
 * 文件说明：Pinia 字典状态：岗位、行业等基础选项及加载状态。
 * 主要导出：useDictionaryStore。
 * 实现说明：本文件不直接保存页面状态；业务页面通过导入的 API、Store 或工具函数使用。
 */

import { defineStore } from 'pinia'
import * as api from '../api'

export const useDictionaryStore = defineStore('dictionary', {
  state: () => ({
    industries: [],
    jobPositions: [],
    loaded: false,
    loading: null
  }),
  getters: {
    jobPositionNames: (state) => state.jobPositions.map((item) => item.name),
    jobPositionGroups: (state) => {
      const groups = new Map()
      for (const item of state.jobPositions) {
        if (!groups.has(item.category)) groups.set(item.category, [])
        groups.get(item.category).push(item)
      }
      return Array.from(groups.entries()).map(([category, options]) => ({ category, options }))
    }
  },
  actions: {
    async load(force = false) {
      if (this.loaded && !force) return
      if (this.loading) return this.loading
      this.loading = api.getMetaOptions()
        .then((data) => {
          this.industries = data?.industries || []
          this.jobPositions = data?.jobPositions || []
          this.loaded = true
        })
        .finally(() => {
          this.loading = null
        })
      return this.loading
    }
  }
})
