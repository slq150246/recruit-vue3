/**
 * 文件说明：业务 API 封装：按认证、岗位、候选人、招聘者、后台等分组导出接口调用。
 * 主要导出：login、register、me、sendSmsCode、resetPassword、sendAccountSmsCode、changePassword、deleteAccount、exportAccount、getMetaOptions、searchJobs、getJob、getPreferences、updatePreferences、applyJob、feedbackJob、favoriteJob、unfavoriteJob、getFavoriteJobs、getFavoriteIds、getCandidateApplications、withdrawApplication、getCandidateReadiness、getCandidateProfile、updateCandidateProfile、getResumeDocument、saveResumeDocument、getResumeVersions、createResumeVersion、renameResumeVersion 等。
 * 实现说明：本文件不直接保存页面状态；业务页面通过导入的 API、Store 或工具函数使用。
 */

import http from './http'

// 方法说明：接口封装：POST /auth/login（login）。
export const login = (payload) => http.post('/auth/login', payload)
// 方法说明：接口封装：POST /auth/register（register）。
export const register = (payload) => http.post('/auth/register', payload)
// 方法说明：接口封装：GET /auth/me（me）。
export const me = () => http.get('/auth/me')
// 方法说明：接口封装：POST /auth/sms-code（sendSmsCode）。
export const sendSmsCode = (phone, purpose) => http.post('/auth/sms-code', { phone, purpose })
// 方法说明：接口封装：POST /auth/password/reset（resetPassword）。
export const resetPassword = (payload) => http.post('/auth/password/reset', payload)
// 方法说明：接口封装：POST /account/sms-code（sendAccountSmsCode）。
export const sendAccountSmsCode = (purpose) => http.post('/account/sms-code', { purpose })
// 方法说明：接口封装：PUT /account/password（changePassword）。
export const changePassword = (payload) => http.put('/account/password', payload)
// 方法说明：接口封装：POST /account/delete（deleteAccount）。
export const deleteAccount = (payload) => http.post('/account/delete', payload)
// 方法说明：接口封装：GET /account/export（exportAccount）。
export const exportAccount = () => http.get('/account/export')

// 方法说明：接口封装：GET /meta/options（getMetaOptions）。
export const getMetaOptions = () => http.get('/meta/options')
// 方法说明：接口封装：GET /jobs（searchJobs）。
export const searchJobs = (params) => http.get('/jobs', { params })
// 方法说明：接口封装：GET /jobs/${id}（getJob）。
export const getJob = (id) => http.get(`/jobs/${id}`)

// 方法说明：接口封装：GET /candidate/preferences（getPreferences）。
export const getPreferences = () => http.get('/candidate/preferences')
// 方法说明：接口封装：PUT /candidate/preferences（updatePreferences）。
export const updatePreferences = (payload) => http.put('/candidate/preferences', payload)
// 方法说明：接口封装：POST /candidate/jobs/${jobId}/apply（applyJob）。
export const applyJob = (jobId, versionId) => http.post(`/candidate/jobs/${jobId}/apply`,
  versionId ? { versionId } : {})
// 方法说明：接口封装：POST /candidate/jobs/${jobId}/feedback（feedbackJob）。
export const feedbackJob = (jobId, payload) => http.post(`/candidate/jobs/${jobId}/feedback`, payload)
// 方法说明：接口封装：POST /candidate/jobs/${jobId}/favorite（favoriteJob）。
export const favoriteJob = (jobId) => http.post(`/candidate/jobs/${jobId}/favorite`, {})
// 方法说明：接口封装：DELETE /candidate/jobs/${jobId}/favorite（unfavoriteJob）。
export const unfavoriteJob = (jobId) => http.delete(`/candidate/jobs/${jobId}/favorite`)
// 方法说明：接口封装：GET /candidate/favorites（getFavoriteJobs）。
export const getFavoriteJobs = () => http.get('/candidate/favorites')
// 方法说明：接口封装：GET /candidate/favorites/ids（getFavoriteIds）。
export const getFavoriteIds = () => http.get('/candidate/favorites/ids')
// 方法说明：接口封装：GET /candidate/applications（getCandidateApplications）。
export const getCandidateApplications = () => http.get('/candidate/applications')
// 方法说明：接口封装：POST /candidate/applications/${id}/withdraw（withdrawApplication）。
export const withdrawApplication = (id) => http.post(`/candidate/applications/${id}/withdraw`)
// 方法说明：接口封装：GET /candidate/readiness（getCandidateReadiness）。
export const getCandidateReadiness = () => http.get('/candidate/readiness')
// 方法说明：接口封装：GET /candidate/profile（getCandidateProfile）。
export const getCandidateProfile = () => http.get('/candidate/profile')
// 方法说明：接口封装：PUT /candidate/profile（updateCandidateProfile）。
export const updateCandidateProfile = (payload) => http.put('/candidate/profile', payload)
// 方法说明：接口封装：GET /candidate/resume（getResumeDocument）。
export const getResumeDocument = () => http.get('/candidate/resume')
// 方法说明：接口封装：PUT /candidate/resume（saveResumeDocument）。
export const saveResumeDocument = (payload) => http.put('/candidate/resume', payload)
// 方法说明：接口封装：GET /candidate/resumes（getResumeVersions）。
export const getResumeVersions = () => http.get('/candidate/resumes')
// 方法说明：接口封装：POST /candidate/resumes（createResumeVersion）。
export const createResumeVersion = (payload) => http.post('/candidate/resumes', payload)
// 方法说明：接口封装：PUT /candidate/resumes/${id}（renameResumeVersion）。
export const renameResumeVersion = (id, name) => http.put(`/candidate/resumes/${id}`, { name })
// 方法说明：接口封装：PUT /candidate/resumes/${id}/attachment（updateResumeVersionAttachment）。
export const updateResumeVersionAttachment = (id, fileId) => http.put(`/candidate/resumes/${id}/attachment`, { fileId })
// 方法说明：接口封装：POST /candidate/resumes/${id}/default（setDefaultResumeVersion）。
export const setDefaultResumeVersion = (id) => http.post(`/candidate/resumes/${id}/default`)
// 方法说明：接口封装：DELETE /candidate/resumes/${id}（deleteResumeVersion）。
export const deleteResumeVersion = (id) => http.delete(`/candidate/resumes/${id}`)
// 方法说明：接口封装：GET /candidate/resumes/${id}/document（getResumeVersionDocument）。
export const getResumeVersionDocument = (id) => http.get(`/candidate/resumes/${id}/document`)
// 方法说明：接口封装：PUT /candidate/resumes/${id}/document（saveResumeVersionDocument）。
export const saveResumeVersionDocument = (id, payload) => http.put(`/candidate/resumes/${id}/document`, payload)
// 方法说明：接口封装：POST /candidate/resume/parse（parseResume）。
export const parseResume = (payload) => http.post('/candidate/resume/parse',
  typeof payload === 'string' ? { resumeText: payload } : payload)
// 方法说明：接口封装：POST /candidate/resume/parse（parseResumeAttachment）。
export const parseResumeAttachment = (resumeFileId) =>
  http.post('/candidate/resume/parse', { resumeFileId, useAttachment: true })

// 方法说明：接口封装：uploadFile，通过统一的 http 实例发出请求。
export const uploadFile = (file, purpose) => {
  const form = new FormData()
  form.append('file', file)
  form.append('purpose', purpose)
  return http.post('/files', form)
}
// 方法说明：接口封装：GET /files/${fileId}/content（getFileBlob）。
export const getFileBlob = (fileId) => http.get(`/files/${fileId}/content`, { responseType: 'blob' })

// 方法说明：接口封装：POST /reports（createReport）。
export const createReport = (payload) => http.post('/reports', payload)
// 方法说明：接口封装：GET /reports/mine（getMyReports）。
export const getMyReports = () => http.get('/reports/mine')

// 方法说明：接口封装：GET /conversations（getConversations）。
export const getConversations = () => http.get('/conversations')
// 方法说明：接口封装：GET /conversations/${id}/messages（getConversationMessages）。
export const getConversationMessages = (id) => http.get(`/conversations/${id}/messages`)
// 方法说明：接口封装：POST /conversations/${id}/messages（sendConversationMessage）。
export const sendConversationMessage = (id, content) => http.post(`/conversations/${id}/messages`, { content })
// 方法说明：接口封装：POST /conversations/${id}/resume-request（requestResumeAttachment）。
export const requestResumeAttachment = (id, content = '') => http.post(`/conversations/${id}/resume-request`, { content })
// 方法说明：接口封装：POST /conversations/${id}/resume（sendOnlineResume）。
export const sendOnlineResume = (id, versionId) => http.post(`/conversations/${id}/resume`,
  versionId ? { versionId } : {})
// 方法说明：接口封装：POST /conversations/${id}/resume-attachment（sendResumeAttachment）。
export const sendResumeAttachment = (id, versionId) => http.post(`/conversations/${id}/resume-attachment`,
  versionId ? { versionId } : {})
// 方法说明：接口封装：GET /conversations/${conversationId}/resumes/${messageId}/content（downloadResumeAttachment）。
export const downloadResumeAttachment = (conversationId, messageId) =>
  http.get(`/conversations/${conversationId}/resumes/${messageId}/content`, { responseType: 'blob' })

// 方法说明：接口封装：GET /interviews（getInterviews）。
export const getInterviews = () => http.get('/interviews')
// 方法说明：接口封装：POST /recruiter/applications/${applicationId}/interviews（createInterview）。
export const createInterview = (applicationId, payload) =>
  http.post(`/recruiter/applications/${applicationId}/interviews`, payload)
// 方法说明：接口封装：POST /recruiter/conversations/${conversationId}/interviews（createConversationInterview）。
export const createConversationInterview = (conversationId, payload) =>
  http.post(`/recruiter/conversations/${conversationId}/interviews`, payload)
// 方法说明：接口封装：PATCH /recruiter/interviews/${id}（updateInterview）。
export const updateInterview = (id, payload) => http.patch(`/recruiter/interviews/${id}`, payload)
// 方法说明：接口封装：POST /candidate/interviews/${id}/respond（respondInterview）。
export const respondInterview = (id, decision) =>
  http.post(`/candidate/interviews/${id}/respond`, { decision })
// 方法说明：接口封装：POST /candidate/interviews/${id}/reschedule（requestInterviewReschedule）。
export const requestInterviewReschedule = (id, payload) =>
  http.post(`/candidate/interviews/${id}/reschedule`, payload)
// 方法说明：接口封装：POST /recruiter/interview-reschedules/${id}/resolve（resolveInterviewReschedule）。
export const resolveInterviewReschedule = (id, decision) =>
  http.post(`/recruiter/interview-reschedules/${id}/resolve`, { decision })

// 方法说明：接口封装：GET /recruiter/dashboard（getRecruiterDashboard）。
export const getRecruiterDashboard = (params) => http.get('/recruiter/dashboard', { params })
// 方法说明：接口封装：GET /recruiter/company（getRecruiterCompany）。
export const getRecruiterCompany = () => http.get('/recruiter/company')
// 方法说明：接口封装：PUT /recruiter/company（updateRecruiterCompany）。
export const updateRecruiterCompany = (payload) => http.put('/recruiter/company', payload)
// 方法说明：接口封装：POST /recruiter/company/verification/authorization（supplementCompanyAuthorization）。
export const supplementCompanyAuthorization = (payload) =>
  http.post('/recruiter/company/verification/authorization', payload)
// 方法说明：接口封装：GET /recruiter/company/team（getCompanyTeam）。
export const getCompanyTeam = () => http.get('/recruiter/company/team')
// 方法说明：接口封装：POST /recruiter/company/invites（createCompanyInvite）。
export const createCompanyInvite = () => http.post('/recruiter/company/invites')
// 方法说明：接口封装：DELETE /recruiter/company/team/${userId}（removeCompanyMember）。
export const removeCompanyMember = (userId, handoverUserId) =>
  http.delete(`/recruiter/company/team/${userId}`, { data: { handoverUserId } })
// 方法说明：接口封装：POST /recruiter/company/team/${userId}/admin（setCompanyMemberAdmin）。
export const setCompanyMemberAdmin = (userId, admin) =>
  http.post(`/recruiter/company/team/${userId}/admin`, { admin })
// 方法说明：接口封装：POST /recruiter/company/team/${userId}/activate（activateCompanyMember）。
export const activateCompanyMember = (userId) =>
  http.post(`/recruiter/company/team/${userId}/activate`)
// 方法说明：接口封装：POST /recruiter/company/join（joinCompany）。
export const joinCompany = (inviteCode) =>
  http.post('/recruiter/company/join', { inviteCode })
// 方法说明：接口封装：POST /recruiter/company/verification（submitCompanyVerification）。
export const submitCompanyVerification = (payload) => http.post('/recruiter/company/verification', payload)
// 方法说明：接口封装：POST /recruiter/company/license/ocr（ocrBusinessLicense）。
export const ocrBusinessLicense = (fileId) => http.post('/recruiter/company/license/ocr', { fileId })
// 方法说明：接口封装：GET /recruiter/jobs（getRecruiterJobs）。
export const getRecruiterJobs = (params) => http.get('/recruiter/jobs', { params })
// 方法说明：接口封装：POST /recruiter/jobs（createJob）。
export const createJob = (payload) => http.post('/recruiter/jobs', payload)
// 方法说明：接口封装：PUT /recruiter/jobs/${id}（updateJob）。
export const updateJob = (id, payload) => http.put(`/recruiter/jobs/${id}`, payload)
// 方法说明：接口封装：POST /recruiter/jobs/${id}/publish（publishJob）。
export const publishJob = (id) => http.post(`/recruiter/jobs/${id}/publish`)
// 方法说明：接口封装：DELETE /recruiter/jobs/${id}（deleteJob）。
export const deleteJob = (id) => http.delete(`/recruiter/jobs/${id}`)
// 方法说明：接口封装：GET /recruiter/jobs/${id}/ai/jd-check/latest（getLatestJobJdCheck）。
export const getLatestJobJdCheck = (id) => http.get(`/recruiter/jobs/${id}/ai/jd-check/latest`)
// 方法说明：接口封装：POST /recruiter/jobs/${id}/ai/jd-check/manual-review（requestManualReview）。
export const requestManualReview = (id, note = '') =>
  http.post(`/recruiter/jobs/${id}/ai/jd-check/manual-review`, { note })
// 方法说明：接口封装：POST /recruiter/jobs/${id}/copy（copyJob）。
export const copyJob = (id) => http.post(`/recruiter/jobs/${id}/copy`)
// 方法说明：接口封装：GET /recruiter/jobs/${id}/members（getJobMembers）。
export const getJobMembers = (id) => http.get(`/recruiter/jobs/${id}/members`)
// 方法说明：接口封装：PUT /recruiter/jobs/${id}/members（updateJobMembers）。
export const updateJobMembers = (id, payload) => http.put(`/recruiter/jobs/${id}/members`, payload)
// 方法说明：接口封装：POST /recruiter/jobs/${id}/renew（renewJob）。
export const renewJob = (id) => http.post(`/recruiter/jobs/${id}/renew`)
// 方法说明：接口封装：POST /recruiter/jobs/${id}/close（closeJob）。
export const closeJob = (id, reason) => http.post(`/recruiter/jobs/${id}/close`, { reason })
// 方法说明：接口封装：GET /recruiter/jobs/${id}/health（getJobHealth）。
export const getJobHealth = (id) => http.get(`/recruiter/jobs/${id}/health`)
// 方法说明：接口封装：GET /recruiter/applications（getRecruiterApplications）。
export const getRecruiterApplications = (jobId) => http.get('/recruiter/applications', { params: jobId ? { jobId } : {} })
// 方法说明：接口封装：GET /recruiter/applications/${id}（getRecruiterApplicationDetail）。
export const getRecruiterApplicationDetail = (id) => http.get(`/recruiter/applications/${id}`)
// 方法说明：接口封装：GET /recruiter/candidates（searchCandidates）。
export const searchCandidates = (params) => http.get('/recruiter/candidates', { params })
// 方法说明：接口封装：GET /recruiter/candidates/${id}（getCandidateForRecruiter）。
export const getCandidateForRecruiter = (id, jobId) =>
  http.get(`/recruiter/candidates/${id}`, { params: jobId ? { jobId } : {} })
// 方法说明：接口封装：POST /recruiter/candidates/${id}/favorite（favoriteCandidate）。
export const favoriteCandidate = (id) => http.post(`/recruiter/candidates/${id}/favorite`)
// 方法说明：接口封装：DELETE /recruiter/candidates/${id}/favorite（unfavoriteCandidate）。
export const unfavoriteCandidate = (id) => http.delete(`/recruiter/candidates/${id}/favorite`)
// 方法说明：接口封装：PUT /recruiter/candidates/${id}/mark（saveCandidateMark）。
export const saveCandidateMark = (id, payload) => http.put(`/recruiter/candidates/${id}/mark`, payload)
// 方法说明：接口封装：POST /recruiter/candidates/${id}/invite（inviteCandidate）。
export const inviteCandidate = (id, payload) => http.post(`/recruiter/candidates/${id}/invite`, payload)
// 方法说明：接口封装：POST /recruiter/candidates/invite-batch（inviteCandidatesBatch）。
export const inviteCandidatesBatch = (payload) => http.post('/recruiter/candidates/invite-batch', payload)
// 方法说明：接口封装：POST /recruiter/applications/${id}/transition（transitionApplication）。
export const transitionApplication = (id, status, note) =>
  http.post(`/recruiter/applications/${id}/transition`, { status, note: note || '' })
// 方法说明：接口封装：GET /recruiter/penalties（getRecruiterPenalties）。
export const getRecruiterPenalties = () => http.get('/recruiter/penalties')
// 方法说明：接口封装：POST /recruiter/appeals（createAppeal）。
export const createAppeal = (payload) => http.post('/recruiter/appeals', payload)
// 方法说明：接口封装：GET /recruiter/appeals（getRecruiterAppeals）。
export const getRecruiterAppeals = () => http.get('/recruiter/appeals')

// 方法说明：接口封装：GET /admin/dashboard（getAdminDashboard）。
export const getAdminDashboard = () => http.get('/admin/dashboard')
// 方法说明：接口封装：GET /admin/reports（getAdminReports）。
export const getAdminReports = (params) => http.get('/admin/reports', { params })
// 方法说明：接口封装：GET /admin/reports/${id}（getAdminReportDetail）。
export const getAdminReportDetail = (id) => http.get(`/admin/reports/${id}`)
// 方法说明：接口封装：POST /admin/reports/${id}/resolve（resolveReport）。
export const resolveReport = (id, payload) => http.post(`/admin/reports/${id}/resolve`, payload)
// 方法说明：接口封装：POST /admin/reports/${id}/second-review（secondReviewReport）。
export const secondReviewReport = (id, payload) => http.post(`/admin/reports/${id}/second-review`, payload)
// 方法说明：接口封装：GET /admin/users（getPlatformAccounts）。
export const getPlatformAccounts = (params = {}) => http.get('/admin/users', { params })
// 方法说明：接口封装：POST /admin/users（createPlatformAccount）。
export const createPlatformAccount = (payload) => http.post('/admin/users', payload)
// 方法说明：接口封装：POST /admin/users/${id}/status（setPlatformAccountStatus）。
export const setPlatformAccountStatus = (id, active) => http.post(`/admin/users/${id}/status`, { active })
// 方法说明：接口封装：POST /admin/users/${id}/password（resetPlatformPassword）。
export const resetPlatformPassword = (id, password) => http.post(`/admin/users/${id}/password`, { password })
// 方法说明：接口封装：POST /admin/users/${id}/permissions（updatePlatformPermissions）。
export const updatePlatformPermissions = (id, permissions) => http.post(`/admin/users/${id}/permissions`, { permissions })
// 方法说明：接口封装：GET /admin/dictionaries（getAdminDictionaries）。
export const getAdminDictionaries = () => http.get('/admin/dictionaries')
// 方法说明：接口封装：POST /admin/dictionaries（createDictionaryOption）。
export const createDictionaryOption = (payload) => http.post('/admin/dictionaries', payload)
// 方法说明：接口封装：PUT /admin/dictionaries/${id}（updateDictionaryOption）。
export const updateDictionaryOption = (id, payload) => http.put(`/admin/dictionaries/${id}`, payload)
// 方法说明：接口封装：GET /admin/appeals（getAdminAppeals）。
export const getAdminAppeals = (params = {}) => http.get('/admin/appeals', { params })
// 方法说明：接口封装：POST /admin/appeals/${id}/resolve（resolveAppeal）。
export const resolveAppeal = (id, payload) => http.post(`/admin/appeals/${id}/resolve`, payload)
// 方法说明：接口封装：GET /admin/companies（getAdminCompanies）。
export const getAdminCompanies = (params = {}) => http.get('/admin/companies', { params })
// 方法说明：接口封装：GET /admin/penalties（getAdminPenalties）。
export const getAdminPenalties = (params = {}) => http.get('/admin/penalties', { params })
// 方法说明：接口封装：GET /admin/jd-checks（getAdminJdChecks）。
export const getAdminJdChecks = (params = {}) => http.get('/admin/jd-checks', { params })
// 方法说明：接口封装：POST /admin/jd-checks/review-batch（reviewJdChecks）。
export const reviewJdChecks = (payload) => http.post('/admin/jd-checks/review-batch', payload)
// 方法说明：接口封装：GET /admin/audit-logs（getAdminAuditLogs）。
export const getAdminAuditLogs = (params) => http.get('/admin/audit-logs', { params })
// 方法说明：接口封装：POST /admin/jd-checks/${id}/review（reviewJdCheck）。
export const reviewJdCheck = (id, payload) => http.post(`/admin/jd-checks/${id}/review`, payload)
// 方法说明：接口封装：POST /admin/companies/${id}/verify（verifyCompany）。
export const verifyCompany = (id, verified, note) => http.post(`/admin/companies/${id}/verify`, { verified, note: note || '' })

// 方法说明：接口封装：GET /notifications（getNotifications）。
export const getNotifications = () => http.get('/notifications')
// 方法说明：接口封装：POST /notifications/${id}/read（markNotificationRead）。
export const markNotificationRead = (id) => http.post(`/notifications/${id}/read`)
// 方法说明：接口封装：POST /notifications/read-all（markAllNotificationsRead）。
export const markAllNotificationsRead = () => http.post('/notifications/read-all')
