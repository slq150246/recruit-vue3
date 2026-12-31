<!--
  文件说明：举报 AI 分析结果展示组件。
  关键方法：parseResult、isIncompleteText、humanizeText、verdictMeta、actionLabel、violationTypeLabel、confidenceLabel。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="report-ai">
    <el-alert v-if="!info" type="info" :closable="false" show-icon title="暂无 AI 分析结果" />
    <el-alert v-else-if="info.errorMessage" type="error" :closable="false" show-icon
              title="AI 分析未成功完成" :description="info.errorMessage" />
    <template v-else>
      <div class="summary-card">
        <div class="summary-head">
          <el-tag :type="verdictMeta(info.verdict).type" effect="plain">
            {{ verdictMeta(info.verdict).label }}
          </el-tag>
          <el-tag type="info" effect="plain">{{ actionLabel(info.recommendedAction) }}</el-tag>
          <span v-if="info.confidence != null" class="muted">置信度：{{ confidenceLabel(info.confidence) }}</span>
        </div>
        <div class="summary-text">
          {{ info.reason || 'AI 未给出详细判断理由，请结合证据文件人工复核。' }}
        </div>
      </div>

      <section class="report-section">
        <h4>AI 判断摘要</h4>
        <div class="info-grid">
          <div class="info-item"><div class="info-label">举报核查结论</div><div class="info-value">{{ verdictMeta(info.verdict).label }}</div></div>
          <div class="info-item"><div class="info-label">建议处理方式</div><div class="info-value">{{ actionLabel(info.recommendedAction) }}</div></div>
          <div class="info-item"><div class="info-label">违规类型</div><div class="info-value">{{ violationTypeLabel(info.violationType) }}</div></div>
          <div class="info-item"><div class="info-label">AI 置信度</div><div class="info-value">{{ info.confidence != null ? confidenceLabel(info.confidence) : '—' }}</div></div>
        </div>
      </section>

      <section v-if="info.strongSignals.length" class="report-section">
        <h4>关键判断依据</h4>
        <ul class="plain-list">
          <li v-for="(signal, index) in info.strongSignals" :key="index">{{ signal }}</li>
        </ul>
      </section>

      <section v-if="info.rawText" class="report-section">
        <h4>AI 原始输出</h4>
        <el-alert type="warning" :closable="false" show-icon
                  title="AI 输出不是结构化结果，以下保留原始文字供人工核对" style="margin-bottom: 10px" />
        <pre class="raw-output">{{ info.rawText }}</pre>
      </section>

      <el-alert v-if="!info.strongSignals.length && !info.reason && !info.rawText"
                type="info" :closable="false" show-icon title="AI 未提供更多判断依据" />
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  result: { type: [Object, String], default: null }
})

// 方法说明：处理：parseResult 相关页面交互。
function parseResult(value) {
  if (!value) return null
  if (typeof value === 'string') {
    try {
      return JSON.parse(value)
    } catch (e) {
      return { raw: value }
    }
  }
  return value
}

const info = computed(() => {
  const data = parseResult(props.result)
  if (!data) return null
  if (data.error) {
    return { errorMessage: String(data.error) }
  }
  const rawText = data.raw && typeof data.raw === 'string' ? data.raw : ''
  const rawSignals = Array.isArray(data.strongSignals)
    ? data.strongSignals
    : (Array.isArray(data['strong Signals']) ? data['strong Signals'] : [])
  const signals = rawSignals
    .map((item) => {
      if (item == null) return ''
      if (typeof item === 'string') return humanizeText(item)
      if (typeof item === 'object') return humanizeText(item.text || item.signal || JSON.stringify(item))
      return String(item)
    })
    .filter((item) => Boolean(item) && !isIncompleteText(item))
  const known = data.verdict || data.recommendedAction || data.reason || data.violationType || signals.length
  if (!known && !rawText && typeof data === 'object') {
    return { rawText: JSON.stringify(data, null, 2) }
  }
  return {
    verdict: data.verdict,
    confidence: data.confidence,
    violationType: data.violationType,
    recommendedAction: data.recommendedAction,
    strongSignals: signals,
    reason: isIncompleteText(humanizeText(data.reason || ''))
      ? 'AI 未能完整给出判断理由，请结合岗位信息和举报证据人工复核。'
      : humanizeText(data.reason || ''),
    rawText
  }
})

// 方法说明：处理：isIncompleteText 相关页面交互。
function isIncompleteText(value) {
  const text = String(value || '').trim()
  if (text.length < 4) return false
  if (/[。！？.!?；;]$/.test(text)) return false
  return ['含', '写明', '说明', '均为', '为', '是', '称', '显示', '表明', '包括', '存在', '出现',
    '自标', '标注', '写', '有', '涉及', '属于', '所述', '表示', '注明', '载明', '提到', '提及', '写有', '明确',
    '：', ':', '（', '(', '、', '，', ',', '…']
    .some((end) => text.endsWith(end))
}

// 方法说明：处理：humanizeText 相关页面交互。
function humanizeText(value) {
  if (!value) return ''
  let text = String(value)
  const labels = {
    OUTSOURCING_MISLABEL: '外包/派遣岗位未如实标注',
    DORMANT_JOB: '长期不活跃或已招满未下架',
    FAKE_SALARY: '虚假薪资',
    FAKE_JOB: '虚假岗位',
    HARASSMENT: '骚扰/诈骗',
    COMPANY_OFFICE: '公司办公地点',
    CLIENT_SITE: '客户现场',
    NONE_DETECTED: '未发现明确违规',
    OUTSOURCING: '外包/驻场',
    HEADHUNTER: '猎头代招',
    DISPATCH: '劳务派遣',
    INSUFFICIENT: '证据不足',
    DIRECT: '直招',
    VIOLATION: '违规',
    SUSPECT: '疑似违规',
    AUTO_HIDE: '自动下架',
    HUMAN_REVIEW: '转人工审核',
    REJECT: '驳回举报'
  }
  Object.entries(labels).forEach(([key, label]) => {
    text = text.replaceAll(key, label)
  })
  return text
}

// 方法说明：处理：verdictMeta 相关页面交互。
function verdictMeta(value) {
  const key = String(value || '').toUpperCase()
  const map = {
    VIOLATION: { label: '存在违规', type: 'danger' },
    SUSPECT: { label: '疑似违规', type: 'warning' },
    INSUFFICIENT: { label: '证据不足', type: 'info' }
  }
  return map[key] || { label: value || '未给出结论', type: 'info' }
}

// 方法说明：处理：actionLabel 相关页面交互。
function actionLabel(value) {
  const key = String(value || '').toUpperCase()
  return {
    AUTO_HIDE: '自动下架',
    HUMAN_REVIEW: '转人工审核',
    REJECT: '驳回举报'
  }[key] || (value ? value : '待人工确认')
}

// 方法说明：处理：violationTypeLabel 相关页面交互。
function violationTypeLabel(value) {
  const key = String(value || '').toUpperCase()
  return {
    OUTSOURCING_MISLABEL: '外包/派遣岗位未如实标注',
    DORMANT_JOB: '长期不活跃/已招满未下架',
    FAKE_SALARY: '虚假薪资',
    FAKE_JOB: '虚假岗位',
    DUPLICATE: '重复岗位',
    HARASSMENT: '骚扰/诈骗',
    OTHER: '其他违规',
    NONE_DETECTED: '未发现明确违规'
  }[key] || value || '—'
}

// 方法说明：处理：confidenceLabel 相关页面交互。
function confidenceLabel(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  const percent = n > 1 ? n : n * 100
  return `${Math.round(percent)}%`
}
</script>

<style scoped>
.report-ai { display: grid; gap: 14px; }
.summary-card { border: 1px solid #e5eaf3; background: #f8fafc; border-radius: 12px; padding: 14px 16px; }
.summary-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.summary-text { color: #1f2937; line-height: 1.8; font-weight: 600; white-space: pre-wrap; }
.report-section { border: 1px solid #e8edf5; border-radius: 12px; padding: 14px 16px; background: #fff; }
.report-section h4 { margin: 0 0 12px; font-size: 15px; color: #111827; }
.plain-list { margin: 0; padding-left: 20px; line-height: 1.9; color: #374151; }
.raw-output {
  margin: 0;
  padding: 12px;
  border-radius: 8px;
  background: #0f172a;
  color: #e2e8f0;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 300px;
  overflow: auto;
}
</style>
