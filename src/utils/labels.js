/**
 * 文件说明：标签工具：角色、状态、薪资、时间、用工形式和活跃度的中文展示。
 * 主要导出：EMPLOYMENT_LABELS、ACTIVITY_LABELS、WORK_SITE_LABELS、WORK_MODE_LABELS、COMPANY_TYPE_LABELS、DECLARATION_LABELS、MODERATION_LABELS、APPLICATION_STATUS_LABELS、REPORT_STATUS_LABELS、REPORT_REASON_LABELS、PENALTY_TYPE_LABELS、INTERVIEW_STATUS_LABELS、INTERVIEW_LOCATION_LABELS、employmentTagType、activityTagType、salaryText、formatDate、shortDate、timeAgo、parseList、roleHome。
 * 实现说明：本文件不直接保存页面状态；业务页面通过导入的 API、Store 或工具函数使用。
 */

export const EMPLOYMENT_LABELS = {
  DIRECT: '直招',
  OUTSOURCING: '外包/驻场',
  DISPATCH: '劳务派遣',
  HEADHUNTER: '猎头/代招'
}

export const ACTIVITY_LABELS = {
  ACTIVE: '近 7 天活跃',
  LOW: '低活跃',
  DORMANT: '30 天未活跃'
}

export const WORK_SITE_LABELS = {
  COMPANY_OFFICE: '企业办公地',
  CLIENT_SITE: '客户现场',
  REMOTE: '远程',
  OTHER: '其他'
}

export const WORK_MODE_LABELS = {
  ONSITE: '现场办公',
  HYBRID: '混合办公',
  REMOTE: '远程办公'
}

export const COMPANY_TYPE_LABELS = {
  GENERAL: '自营企业',
  HR_SERVICE: '人力资源服务公司'
}

export const DECLARATION_LABELS = {
  SELF_DECLARED: '企业已声明',
  REVIEWED: '平台已核验',
  DISPUTED: '有争议',
  CONFIRMED_MISLABELED: '确认不实'
}

export const MODERATION_LABELS = {
  NORMAL: '正常',
  PENDING_REVIEW: '待审核',
  SUSPENDED: '已暂停展示',
  REMOVED: '已下架'
}

export const APPLICATION_STATUS_LABELS = {
  SUBMITTED: '已投递',
  VIEWED: '已查看',
  SCREENING: '筛选中',
  INTERVIEW: '面试中',
  OFFER: '已发 Offer',
  HIRED: '已录用',
  REJECTED: '不合适',
  DECLINED: '已拒绝',
  WITHDRAWN: '已撤回'
}

export const REPORT_STATUS_LABELS = {
  SUBMITTED: '待 AI 初审',
  AI_REVIEWING: 'AI 审核中',
  AI_TRIAGED: 'AI 已初审',
  HUMAN_REVIEW: '待人工审核',
  NEED_MORE_INFO: '待补充材料',
  AWAITING_SECOND_REVIEW: '待第二人复核',
  CONFIRMED: '已确认违规',
  REJECTED: '已驳回',
  MERGED: '已合并',
  AUTO_ACTIONED: 'AI 已自动处置（待抽检）'
}

export const REPORT_REASON_LABELS = {
  OUTSOURCING_MISLABEL: '外包/派遣未如实标注',
  DORMANT_JOB: '长期不活跃/已招满未下架',
  FAKE_SALARY: '虚假薪资',
  FAKE_JOB: '虚假岗位',
  DUPLICATE: '重复岗位',
  HARASSMENT: '骚扰/诈骗',
  OTHER: '其他'
}

export const PENALTY_TYPE_LABELS = {
  WARNING: '警告',
  RESTRICT_RECRUITING: '限制招聘功能',
  PERMANENT_RESTRICT: '永久限制招聘'
}

export const INTERVIEW_STATUS_LABELS = {
  PROPOSED: '待确认',
  CONFIRMED: '已确认',
  DECLINED: '已拒绝',
  CANCELED: '已取消',
  COMPLETED: '已完成',
  NO_SHOW: '未到场'
}

export const INTERVIEW_LOCATION_LABELS = {
  ONLINE: '线上面试',
  ONSITE: '现场面试',
  PHONE: '电话面试'
}

// 方法说明：处理：employmentTagType 相关页面交互。
export function employmentTagType(type) {
  if (type === 'DIRECT') return 'success'
  if (type === 'OUTSOURCING' || type === 'DISPATCH') return 'warning'
  return 'info'
}

// 方法说明：处理：activityTagType 相关页面交互。
export function activityTagType(level) {
  if (level === 'ACTIVE') return 'success'
  if (level === 'LOW') return 'warning'
  return 'danger'
}

// 方法说明：处理：salaryText 相关页面交互。
export function salaryText(job) {
  if (!job) return ''
  const min = job.salaryMin
  const max = job.salaryMax
  if (min == null || max == null) return '薪资面议'
  const months = job.salaryMonths && job.salaryMonths !== 12 ? `·${job.salaryMonths}薪` : ''
  return `${Math.round(min / 1000)}-${Math.round(max / 1000)}K${months}`
}

// 方法说明：处理：formatDate 相关页面交互。
export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-CN', { hour12: false })
}

// 方法说明：处理：shortDate 相关页面交互。
export function shortDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('zh-CN')
}

// 方法说明：处理：timeAgo 相关页面交互。
export function timeAgo(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const diff = Date.now() - date.getTime()
  if (diff < 0) return '刚刚'
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return '刚刚'
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 30 * day) return `${Math.floor(diff / day)} 天前`
  return date.toLocaleDateString('zh-CN')
}

// 方法说明：处理：parseList 相关页面交互。
export function parseList(value) {
  if (Array.isArray(value)) return value
  if (!value) return []
  if (typeof value !== 'string') return [String(value)]
  const text = value.trim()
  if (text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text)
      return Array.isArray(parsed) ? parsed : []
    } catch (e) {
      return []
    }
  }
  return text.split(/[,，]/).map((x) => x.trim()).filter(Boolean)
}

// 方法说明：处理：roleHome 相关页面交互。
export function roleHome(role) {
  if (role === 'ADMIN' || role === 'AUDITOR') return '/admin'
  if (role === 'RECRUITER') return '/recruiter'
  return '/jobs'
}
