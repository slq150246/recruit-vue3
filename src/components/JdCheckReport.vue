<!--
  文件说明：岗位 JD AI 审核结果展示组件。
  关键方法：isIncompleteText、sourceLabel、confidenceLabel、employmentLabel、workSiteLabel、salaryText、experienceText、strengthLabel、signalTypeLabel、levelMeta。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="jd-report">
    <el-alert v-if="!result && !errorMessage" type="info" :closable="false" show-icon
              title="AI JD 检查尚未产生结果" />
    <el-alert v-else-if="!result && errorMessage" type="error" :closable="false" show-icon
              title="AI JD 检查失败" :description="errorMessage" />

    <template v-if="result">
      <div class="summary-card">
        <div class="summary-head">
          <el-tag :type="result.autoPassed ? 'success' : 'danger'" effect="plain">
            {{ result.autoPassed ? 'AI 自动校验通过' : 'AI 未通过，需处理或人工复核' }}
          </el-tag>
          <span class="muted">来源：{{ sourceLabel(result.source) }}</span>
          <span v-if="result.confidence != null" class="muted">置信度：{{ confidenceLabel(result.confidence) }}</span>
        </div>
        <div class="summary-text">{{ result.summary || '暂无总结' }}</div>
      </div>

      <el-alert v-if="result.source === 'RULE_FALLBACK'" type="info" :closable="false" show-icon
                title="AI 暂不可用，本次结果来自平台本地规则检查" style="margin-bottom: 12px" />

      <section v-if="job" class="report-section">
        <h4>岗位发布内容</h4>
        <div class="info-grid">
          <div class="info-item"><div class="info-label">岗位名称</div><div class="info-value">{{ job.jobTitle || job.title || '—' }}</div></div>
          <div class="info-item"><div class="info-label">用工形式</div><div class="info-value">{{ employmentLabel(job.employmentType) }}</div></div>
          <div class="info-item"><div class="info-label">工作城市</div><div class="info-value">{{ job.jobCity || job.city || '—' }}</div></div>
          <div class="info-item"><div class="info-label">薪资范围</div><div class="info-value">{{ salaryText(job) }}</div></div>
          <div class="info-item"><div class="info-label">经验要求</div><div class="info-value">{{ experienceText(job) }}</div></div>
          <div class="info-item"><div class="info-label">学历要求</div><div class="info-value">{{ job.education || '不限' }}</div></div>
          <div class="info-item"><div class="info-label">签约主体</div><div class="info-value">{{ job.contractSigner || '—' }}</div></div>
          <div class="info-item"><div class="info-label">工作地点类型</div><div class="info-value">{{ workSiteLabel(job.workSiteType) }}</div></div>
          <div class="info-item span-2"><div class="info-label">客户/关联方</div><div class="info-value">{{ job.clientName || '—' }}</div></div>
        </div>
        <div class="text-field">
          <b>岗位描述</b>
          <p>{{ job.jobDescription || job.description || '暂无' }}</p>
        </div>
        <div class="text-field">
          <b>工作职责</b>
          <p>{{ job.jobResponsibilities || job.responsibilities || '暂无' }}</p>
        </div>
        <div class="text-field">
          <b>任职要求</b>
          <p>{{ job.jobRequirements || job.requirements || '暂无' }}</p>
        </div>
      </section>

      <section v-if="conflictReasons.length" class="report-section">
        <h4>用工声明冲突</h4>
        <ul class="plain-list">
          <li v-for="(reason, index) in conflictReasons" :key="index">{{ reason }}</li>
        </ul>
        <div v-if="result.suggestedEmploymentType && result.suggestedEmploymentType !== result.employmentType"
             class="muted" style="margin-top: 8px">
          建议用工形式：<el-tag type="warning" size="small">{{ employmentLabel(result.suggestedEmploymentType) }}</el-tag>
        </div>
      </section>

      <section v-if="outsourcingSignals.length" class="report-section">
        <h4>外包 / 派遣信号</h4>
        <div v-for="(signal, index) in outsourcingSignals" :key="index" class="issue-row">
          <el-tag type="warning" size="small">{{ strengthLabel(signal.strength) }}</el-tag>
          <div>
            <strong>{{ signal.text }}</strong>
            <div class="muted">信号类型：{{ signalTypeLabel(signal.type) }}</div>
          </div>
        </div>
      </section>

      <section v-if="complianceIssues.length" class="report-section">
        <h4>合规问题</h4>
        <div v-for="(issue, index) in complianceIssues" :key="index" class="issue-row">
          <el-tag :type="levelMeta(issue.level).type" size="small">{{ levelMeta(issue.level).label }}</el-tag>
          <div>
            <strong>{{ issue.text }}</strong>
            <div class="muted">{{ issue.suggestion }}</div>
          </div>
        </div>
      </section>

      <section v-if="qualityIssues.length" class="report-section">
        <h4>岗位信息建议</h4>
        <div v-for="(issue, index) in qualityIssues" :key="index" class="issue-row">
          <el-tag type="info" size="small">建议</el-tag>
          <div>
            <strong>{{ issue.field || '岗位信息' }}</strong>
            <div class="muted">{{ issue.suggestion }}</div>
          </div>
        </div>
      </section>

      <el-alert v-if="!conflictReasons.length && !outsourcingSignals.length && !complianceIssues.length && !qualityIssues.length"
                type="success" :closable="false" show-icon title="未发现明显用工声明冲突或合规问题" />
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  result: { type: Object, default: null },
  job: { type: Object, default: null },
  errorMessage: { type: String, default: '' }
})

const conflictReasons = computed(() => (props.result?.conflictReasons || []).filter((item) => !isIncompleteText(item)))
const outsourcingSignals = computed(() => (props.result?.outsourcingSignals || [])
  .filter((item) => !isIncompleteText(item?.text) && !isIncompleteText(item?.suggestion)))
const complianceIssues = computed(() => (props.result?.complianceIssues || [])
  .filter((item) => !isIncompleteText(item?.text) && !isIncompleteText(item?.suggestion)))
const qualityIssues = computed(() => (props.result?.qualityIssues || [])
  .filter((item) => !isIncompleteText(item?.suggestion) && (item?.suggestion || item?.text)))

// 方法说明：处理：isIncompleteText 相关页面交互。
function isIncompleteText(value) {
  const text = String(value || '').trim()
  if (text.length < 4) return false
  if (/[。！？.!?；;]$/.test(text)) return false
  return ['含', '写明', '说明', '均为', '为', '是', '称', '显示', '表明', '包括', '存在', '出现',
    '自标', '标注', '写', '有', '涉及', '属于', '所述', '表示', '注明', '载明', '提到', '提及', '写有', '明确',
    '：', ':', '（', '(', '、', '，', ',', '…'].some((end) => text.endsWith(end))
}

// 方法说明：处理：sourceLabel 相关页面交互。
function sourceLabel(source) {
  return { AI: 'AI 检查', 'AI+RULE': 'AI + 平台规则', RULE_FALLBACK: '平台规则兜底' }[source] || '平台检查'
}
// 方法说明：处理：confidenceLabel 相关页面交互。
function confidenceLabel(value) {
  const n = Number(value)
  return Number.isFinite(n) ? `${Math.round(n * 100)}%` : '—'
}
// 方法说明：处理：employmentLabel 相关页面交互。
function employmentLabel(value) {
  return { DIRECT: '企业直招', OUTSOURCING: '外包', DISPATCH: '派遣', HEADHUNTER: '猎头代招' }[value] || value || '—'
}
// 方法说明：处理：workSiteLabel 相关页面交互。
function workSiteLabel(value) {
  return {
    COMPANY_OFFICE: '企业办公地点',
    CLIENT_SITE: '客户现场',
    REMOTE: '远程',
    OTHER: '其他'
  }[value] || value || '—'
}
// 方法说明：处理：salaryText 相关页面交互。
function salaryText(job) {
  if (job.salaryMin == null && job.salaryMax == null) return '—'
  const months = job.salaryMonths || 12
  return `${job.salaryMin ?? '?'}-${job.salaryMax ?? '?'} 元/月 · ${months} 薪`
}
// 方法说明：处理：experienceText 相关页面交互。
function experienceText(job) {
  if (job.experienceMin == null && job.experienceMax == null) return '不限'
  if (job.experienceMax == null) return `${job.experienceMin} 年以上`
  return `${job.experienceMin ?? 0}-${job.experienceMax} 年`
}
// 方法说明：处理：strengthLabel 相关页面交互。
function strengthLabel(value) {
  return { STRONG: '强信号', MEDIUM: '中信号', WEAK: '弱信号' }[value] || '提示'
}
// 方法说明：处理：signalTypeLabel 相关页面交互。
function signalTypeLabel(value) {
  return {
    KEYWORD: '文本关键词',
    SELF_DECLARATION: '用工声明',
    WORK_SITE: '工作地点',
    CONTRACT: '签约主体'
  }[value] || '其他信号'
}
// 方法说明：处理：levelMeta 相关页面交互。
function levelMeta(level) {
  const map = {
    BLOCK: { label: '阻断', type: 'danger' },
    CONFIRM: { label: '需确认', type: 'warning' },
    SUGGEST: { label: '建议', type: 'info' }
  }
  return map[level] || { label: '提示', type: 'info' }
}
</script>

<style scoped>
.jd-report { display: grid; gap: 14px; }
.summary-card { border: 1px solid #e5eaf3; background: #f8fafc; border-radius: 12px; padding: 14px 16px; }
.summary-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.summary-text { color: #1f2937; line-height: 1.8; font-weight: 600; }
.report-section { border: 1px solid #e8edf5; border-radius: 12px; padding: 14px 16px; background: #fff; }
.report-section h4 { margin: 0 0 12px; font-size: 15px; color: #111827; }
.issue-row { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 10px; padding: 9px 0; border-top: 1px dashed #e5eaf3; }
.issue-row:first-of-type { border-top: 0; padding-top: 0; }
.issue-row strong { display: block; line-height: 1.7; color: #1f2937; }
.plain-list { margin: 0; padding-left: 20px; line-height: 1.9; color: #374151; }
.text-field { margin-top: 14px; }
.text-field b { display: block; margin-bottom: 6px; color: #374151; }
.text-field p { margin: 0; white-space: pre-wrap; line-height: 1.8; color: #4b5563; font-size: 13px; }
</style>
