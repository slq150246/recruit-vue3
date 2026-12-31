<!--
  文件说明：平台管理后台：仪表盘、企业认证、AI JD 复核、举报/申诉/处罚、字典、审计和平台账号。
  依赖接口：getAdminDashboard、getAdminReports、getAdminAppeals、getAdminPenalties、getAdminCompanies、getAdminJdChecks、reviewJdChecks、reviewJdCheck、getAdminAuditLogs、getPlatformAccounts、createPlatformAccount、updatePlatformPermissions、setPlatformAccountStatus、resetPlatformPassword、secondReviewReport、getAdminDictionaries、updateDictionaryOption、createDictionaryOption、getAdminReportDetail、resolveReport 等。
  关键方法：can、permissionLabel、digitsOnly、reasonLabel、reportStatusLabel、reportStatusTag、penaltyTypeLabel、companyTypeLabel、verifiedLabel、jdStatusLabel、jdStatusTag、jdSourceLabel、loadDashboard、searchReports、searchAppeals、searchCompanies 等。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">{{ auth.role === 'AUDITOR' ? '审核工作台' : '管理后台' }}</h2>
        <div class="muted">企业认证、举报审核、AI 检查、审计日志、处罚与申诉。</div>
      </div>
      <el-button @click="loadAll">刷新</el-button>
    </div>

    <div class="stat-grid">
      <div class="stat-card"><div class="stat-label">待处理举报</div><div class="stat-value">{{ dashboard.pendingReports ?? 0 }}</div></div>
      <div class="stat-card"><div class="stat-label">待认证企业</div><div class="stat-value">{{ dashboard.pendingCompanies ?? 0 }}</div></div>
      <div class="stat-card"><div class="stat-label">生效中的处罚</div><div class="stat-value">{{ dashboard.activePenalties ?? 0 }}</div></div>
      <div class="stat-card"><div class="stat-label">待处理申诉</div><div class="stat-value">{{ dashboard.pendingAppeals ?? 0 }}</div></div>
    </div>

    <el-card shadow="never">
      <el-tabs v-model="tab" @tab-change="onTabChange">
        <el-tab-pane v-if="can('REPORTS')" label="举报审核" name="reports">
          <div class="filter-bar">
            <label class="filter-field wide">
              <span>公司名称</span>
              <el-input v-model="reportCompanyName" placeholder="输入公司名称" clearable @keyup.enter="searchReports" />
            </label>
            <label class="filter-field wide">
              <span>岗位名称</span>
              <el-input v-model="reportJobName" placeholder="岗位名称 / 标准岗位" clearable @keyup.enter="searchReports" />
            </label>
            <label class="filter-field id-field">
              <span>岗位编号</span>
              <el-input v-model="reportJobId" placeholder="精确编号" clearable maxlength="18"
                        @input="(value) => reportJobId = digitsOnly(value)" @keyup.enter="searchReports" />
            </label>
            <label class="filter-field" style="width: 170px">
              <span>处理状态</span>
              <el-select v-model="reportStatus" placeholder="全部状态" clearable @change="searchReports">
                <el-option v-for="(label, value) in REPORT_STATUS_LABELS" :key="value" :label="label" :value="value" />
              </el-select>
            </label>
            <div class="filter-actions">
              <el-button type="primary" @click="searchReports">查询</el-button>
            </div>
          </div>
          <el-table :data="reports" v-loading="loading" empty-text="暂无举报">
            <el-table-column prop="reportId" label="编号" width="80" />
            <el-table-column label="岗位 / 企业" min-width="220">
              <template #default="{ row }">
                <div>{{ row.jobTitle || '—' }}</div>
                <div class="muted">{{ row.companyName || '—' }}</div>
              </template>
            </el-table-column>
            <el-table-column label="原因" width="180">
              <template #default="{ row }">{{ reasonLabel(row.reasonType) }}</template>
            </el-table-column>
            <el-table-column label="AI 置信度" width="110">
              <template #default="{ row }">{{ row.aiConfidence != null ? `${Number(row.aiConfidence).toFixed(0)}%` : '—' }}</template>
            </el-table-column>
            <el-table-column label="状态" width="190">
              <template #default="{ row }">
                <el-tag :type="reportStatusTag(row.status)" effect="plain">{{ reportStatusLabel(row.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="提交时间" width="170">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button size="small" type="primary" link @click="openDetail(row.reportId)">处理</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div style="display: flex; justify-content: flex-end; margin-top: 14px">
            <el-pagination
              v-model:current-page="reportPage"
              :page-size="reportSize"
              :total="reportTotal"
              layout="total, prev, pager, next, jumper"
              @current-change="loadReports"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane v-if="can('APPEALS')" label="申诉" name="appeals">
          <div class="filter-bar">
            <label class="filter-field wide">
              <span>公司名称</span>
              <el-input v-model="appealCompanyName" placeholder="输入公司名称" clearable @keyup.enter="searchAppeals" />
            </label>
            <div class="filter-actions">
              <el-button type="primary" @click="searchAppeals">查询</el-button>
            </div>
          </div>
          <el-table :data="appeals" empty-text="暂无申诉">
            <el-table-column prop="appealId" label="编号" width="80" />
            <el-table-column label="企业" min-width="160">
              <template #default="{ row }">{{ row.companyName || '—' }}</template>
            </el-table-column>
            <el-table-column label="处罚" width="180">
              <template #default="{ row }">
                {{ penaltyTypeLabel(row.penaltyType) }}
                <span v-if="row.durationDays">（{{ row.durationDays }} 天）</span>
              </template>
            </el-table-column>
            <el-table-column prop="reason" label="申诉理由" min-width="240" />
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'APPROVED' ? 'success' : row.status === 'REJECTED' ? 'danger' : 'warning'" effect="plain">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="提交时间" width="170">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="170">
              <template #default="{ row }">
                <template v-if="row.status === 'PENDING'">
                  <el-button size="small" type="success" link @click="handleAppeal(row, 'APPROVE')">通过</el-button>
                  <el-button size="small" type="danger" link @click="handleAppeal(row, 'REJECT')">驳回</el-button>
                </template>
              </template>
            </el-table-column>
          </el-table>
          <div style="display: flex; justify-content: flex-end; margin-top: 14px">
            <el-pagination
              v-model:current-page="appealPage"
              :page-size="appealSize"
              :total="appealTotal"
              layout="total, prev, pager, next, jumper"
              @current-change="loadAppeals"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane v-if="can('REPORTS')" label="处罚记录" name="penalties">
          <div class="filter-bar">
            <label class="filter-field wide">
              <span>公司名称</span>
              <el-input v-model="penaltyCompanyName" placeholder="输入公司名称" clearable @keyup.enter="searchPenalties" />
            </label>
            <div class="filter-actions">
              <el-button type="primary" @click="searchPenalties">查询</el-button>
            </div>
          </div>
          <el-table :data="penalties" empty-text="暂无处罚记录">
            <el-table-column prop="penaltyId" label="编号" width="80" />
            <el-table-column label="企业" min-width="200">
              <template #default="{ row }">{{ row.companyName || '—' }}<span class="muted"> #{{ row.companyId }}</span></template>
            </el-table-column>
            <el-table-column label="处罚" width="180">
              <template #default="{ row }">
                {{ penaltyTypeLabel(row.penaltyType) }}
                <span v-if="row.durationDays">（{{ row.durationDays }} 天）</span>
              </template>
            </el-table-column>
            <el-table-column prop="reason" label="原因" min-width="220" />
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <el-tag :type="row.status === 'ACTIVE' ? 'danger' : row.status === 'EXPIRED' ? 'info' : 'success'" effect="plain">
                  {{ row.status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="开始时间" width="170">
              <template #default="{ row }">{{ formatDate(row.startAt) }}</template>
            </el-table-column>
            <el-table-column label="结束时间" width="170">
              <template #default="{ row }">{{ row.endAt ? formatDate(row.endAt) : '—' }}</template>
            </el-table-column>
          </el-table>
          <div style="display: flex; justify-content: flex-end; margin-top: 14px">
            <el-pagination
              v-model:current-page="penaltyPage"
              :page-size="penaltySize"
              :total="penaltyTotal"
              layout="total, prev, pager, next, jumper"
              @current-change="loadPenalties"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane v-if="can('JD_CHECKS')" label="AI 检查" name="jdChecks">
          <div class="filter-bar">
            <label class="filter-field wide">
              <span>公司名称</span>
              <el-input v-model="jdCompanyName" placeholder="输入公司名称" clearable @keyup.enter="searchJdChecks" />
            </label>
            <label class="filter-field wide">
              <span>岗位名称</span>
              <el-input v-model="jdJobName" placeholder="岗位名称 / 标准岗位" clearable @keyup.enter="searchJdChecks" />
            </label>
            <label class="filter-field id-field">
              <span>岗位编号</span>
              <el-input v-model="jdJobId" placeholder="精确编号" clearable maxlength="18"
                        @input="(value) => jdJobId = digitsOnly(value)" @keyup.enter="searchJdChecks" />
            </label>
            <label class="filter-field" style="width: 145px">
              <span>检查状态</span>
              <el-select v-model="jdStatusFilter" placeholder="全部" clearable>
                <el-option label="等待中" value="PENDING" />
                <el-option label="检查中" value="RUNNING" />
                <el-option label="已完成" value="COMPLETED" />
                <el-option label="失败" value="FAILED" />
              </el-select>
            </label>
            <label class="filter-field" style="width: 145px">
              <span>复核状态</span>
              <el-select v-model="jdReviewFilter" placeholder="全部" clearable>
                <el-option label="未复核" value="UNREVIEWED" />
                <el-option label="复核通过" value="APPROVED" />
                <el-option label="复核驳回" value="REJECTED" />
              </el-select>
            </label>
            <div class="filter-actions">
              <el-button type="primary" @click="searchJdChecks">查询</el-button>
              <el-button type="success" :disabled="!selectedJdChecks.length" @click="batchJdReview('APPROVED')">
                批量通过（{{ selectedJdChecks.length }}）
              </el-button>
              <el-button type="danger" plain :disabled="!selectedJdChecks.length" @click="batchJdReview('REJECTED')">
                批量驳回
              </el-button>
            </div>
          </div>
          <el-table :data="jdChecks" v-loading="jdLoading" empty-text="暂无 AI 检查记录" @selection-change="onJdSelectionChange">
            <el-table-column type="selection" width="48" />
            <el-table-column type="expand">
              <template #default="{ row }">
                <JdCheckReport :result="row.result" :error-message="row.errorMessage || ''" :job="row" />
              </template>
            </el-table-column>
            <el-table-column prop="checkId" label="编号" width="80" />
            <el-table-column label="岗位 / 企业" min-width="230">
              <template #default="{ row }">
                <div>{{ row.jobTitle || '—' }}</div>
                <div class="muted">{{ row.companyName || '—' }}</div>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="jdStatusTag(row.status)" effect="plain">{{ jdStatusLabel(row.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="来源" width="120">
              <template #default="{ row }">{{ jdSourceLabel(row.source) }}</template>
            </el-table-column>
            <el-table-column label="冲突" width="80">
              <template #default="{ row }">
                <el-tag v-if="row.declaredConflict" type="danger" size="small">是</el-tag>
                <span v-else class="muted">否</span>
              </template>
            </el-table-column>
            <el-table-column label="阻断 / 确认" width="130">
              <template #default="{ row }">
                阻断 {{ row.blockingCount ?? 0 }} / 确认 {{ row.confirmCount ?? 0 }}
                <el-tag v-if="row.confirmCount && row.confirmed" type="success" size="small">已确认</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="提交时间" width="170">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="完成时间" width="170">
              <template #default="{ row }">{{ row.finishedAt ? formatDate(row.finishedAt) : '—' }}</template>
            </el-table-column>
            <el-table-column label="人工复核" width="150">
              <template #default="{ row }">
                <template v-if="row.adminReview">
                  <el-tag :type="row.adminReview.decision === 'APPROVED' ? 'success' : 'danger'" size="small">
                    {{ row.adminReview.decision === 'APPROVED' ? '复核通过' : '复核驳回' }}
                  </el-tag>
                  <div v-if="row.adminReview.note" class="muted">{{ row.adminReview.note }}</div>
                </template>
                <span v-else class="muted">未复核</span>
                <div v-if="row.manualReviewRequest" class="muted">招聘者已申请人工复核</div>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button v-if="row.status === 'COMPLETED'" size="small" type="primary" link @click="openJdReview(row)">
                  {{ row.adminReview ? '重新复核' : '人工复核' }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <div style="display: flex; justify-content: flex-end; margin-top: 14px">
            <el-pagination
              v-model:current-page="jdPage"
              :page-size="jdSize"
              :total="jdTotal"
              layout="total, prev, pager, next, jumper"
              @current-change="loadJdChecks"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane v-if="can('AUDIT_LOGS')" label="审计日志" name="audit">
          <div class="filter-bar">
            <label class="filter-field wide">
              <span>动作</span>
              <el-input v-model="auditAction" placeholder="如 JOB_PUBLISH" clearable @keyup.enter="searchAuditLogs" />
            </label>
            <label class="filter-field" style="width: 150px">
              <span>对象类型</span>
              <el-select v-model="auditTargetType" placeholder="全部类型" clearable>
                <el-option v-for="item in ['JOB', 'COMPANY', 'CANDIDATE', 'REPORT', 'USER']" :key="item" :label="item" :value="item" />
              </el-select>
            </label>
            <label class="filter-field id-field">
              <span>对象编号</span>
              <el-input v-model="auditTargetId" placeholder="精确编号" clearable maxlength="18"
                        @input="(value) => auditTargetId = digitsOnly(value)" @keyup.enter="searchAuditLogs" />
            </label>
            <label class="filter-field">
              <span>操作人</span>
              <el-input v-model="auditActorKeyword" placeholder="昵称或手机号" clearable @keyup.enter="searchAuditLogs" />
            </label>
            <label class="filter-field wide">
              <span>详情关键词</span>
              <el-input v-model="auditDetailKeyword" placeholder="详情内容" clearable @keyup.enter="searchAuditLogs" />
            </label>
            <div class="filter-actions">
              <el-button type="primary" @click="searchAuditLogs">查询</el-button>
            </div>
          </div>
          <el-table :data="auditLogs" v-loading="auditLoading" empty-text="暂无审计日志">
            <el-table-column type="expand">
              <template #default="{ row }">
                <pre class="ai-pre">{{ prettyDetail(row.detail) }}</pre>
              </template>
            </el-table-column>
            <el-table-column prop="logId" label="编号" width="80" />
            <el-table-column label="时间" width="180">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作人" width="170">
              <template #default="{ row }">
                <div>{{ row.actorNickname || row.actorPhone || '系统' }}</div>
                <div class="muted">{{ row.actorType }}</div>
              </template>
            </el-table-column>
            <el-table-column prop="action" label="动作" width="220" />
            <el-table-column label="对象" width="160">
              <template #default="{ row }">{{ row.targetType || '—' }} #{{ row.targetId ?? '—' }}</template>
            </el-table-column>
            <el-table-column label="详情" min-width="260">
              <template #default="{ row }">
                <span class="muted">{{ compactDetail(row.detail) }}</span>
              </template>
            </el-table-column>
          </el-table>
          <div style="display: flex; justify-content: flex-end; margin-top: 14px">
            <el-pagination
              v-model:current-page="auditPage"
              :page-size="auditSize"
              :total="auditTotal"
              layout="total, prev, pager, next, jumper"
              @current-change="loadAuditLogs"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane v-if="can('COMPANIES')" label="企业认证" name="companies">
          <div class="filter-bar">
            <label class="filter-field wide">
              <span>公司名称</span>
              <el-input v-model="companyName" placeholder="输入公司名称" clearable @keyup.enter="searchCompanies" />
            </label>
            <div class="filter-actions">
              <el-button type="primary" @click="searchCompanies">查询</el-button>
            </div>
          </div>
          <el-table :data="companies" empty-text="暂无企业">
            <el-table-column prop="companyId" label="编号" width="80" />
            <el-table-column label="企业名称" min-width="200">
              <template #default="{ row }">
                <span>{{ row.name || '—' }}</span>
                <el-tag v-if="row.archivedAt" size="small" type="info" style="margin-left: 6px">已归档</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="类型" width="160">
              <template #default="{ row }">{{ companyTypeLabel(row.companyType) }}</template>
            </el-table-column>
            <el-table-column label="行业" width="160">
              <template #default="{ row }">{{ (row.industries || row.industry || '').split(',').filter(Boolean).join(' / ') || '—' }}</template>
            </el-table-column>
            <el-table-column prop="city" label="城市" width="100" />
            <el-table-column label="岗位数" width="80">
              <template #default="{ row }">{{ row.jobCount ?? 0 }}</template>
            </el-table-column>
            <el-table-column label="认证状态" width="130">
              <template #default="{ row }">
                <el-tag :type="row.verifiedStatus === 'VERIFIED' ? 'success' : row.verifiedStatus === 'REJECTED' ? 'danger' : 'warning'" effect="plain">{{ verifiedLabel(row.verifiedStatus) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="认证材料" width="220">
              <template #default="{ row }">
                <template v-if="row.verification">
                  <div>
                    <el-button link type="primary" @click="previewEvidence({ fileId: row.verification.businessLicenseFileId })">
                      {{ row.verification.businessLicenseName || '营业执照' }}
                    </el-button>
                    <el-button v-if="row.verification.authorizationFileId" link type="primary"
                               @click="previewEvidence({ fileId: row.verification.authorizationFileId })">
                      {{ row.verification.authorizationName || '授权材料' }}
                    </el-button>
                  </div>
                  <div v-if="row.assessment" class="muted">
                    风险分 {{ row.assessment.riskScore }} · {{ row.assessment.decision === 'AUTO_APPROVED' ? '基础自动核验' : '人工审核' }}
                  </div>
                  <div v-if="row.verification.note" class="muted">说明：{{ row.verification.note }}</div>
                  <div v-if="row.verification.reviewNote" class="muted">审核：{{ row.verification.reviewNote }}</div>
                </template>
                <span v-else class="muted">未提交</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="170">
              <template #default="{ row }">
                <template v-if="row.verifiedStatus !== 'VERIFIED' && !row.archivedAt">
                  <el-button size="small" type="success" link @click="verify(row, true)">通过</el-button>
                  <el-button size="small" type="danger" link @click="verify(row, false)">驳回</el-button>
                </template>
              </template>
            </el-table-column>
          </el-table>
          <div style="display: flex; justify-content: flex-end; margin-top: 14px">
            <el-pagination
              v-model:current-page="companyPage"
              :page-size="companySize"
              :total="companyTotal"
              layout="total, prev, pager, next, jumper"
              @current-change="loadCompanies"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane v-if="auth.role === 'ADMIN'" label="平台账号" name="accounts">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 10px; flex-wrap: wrap">
            <div class="muted">管理员可管理全部功能；审核员只能处理举报、申诉、企业认证、AI 检查和查看审计日志。</div>
            <div class="filter-bar" style="margin-bottom: 0">
              <label class="filter-field id-field">
                <span>账号编号</span>
                <el-input v-model="accountUserId" placeholder="精确编号" clearable maxlength="18"
                          @input="(value) => accountUserId = digitsOnly(value)" @keyup.enter="searchPlatformAccounts" />
              </label>
              <label class="filter-field">
                <span>手机号</span>
                <el-input v-model="accountPhone" placeholder="手机号" clearable @keyup.enter="searchPlatformAccounts" />
              </label>
              <label class="filter-field">
                <span>昵称</span>
                <el-input v-model="accountNickname" placeholder="昵称" clearable @keyup.enter="searchPlatformAccounts" />
              </label>
              <div class="filter-actions">
                <el-button @click="searchPlatformAccounts">查询</el-button>
                <el-button type="primary" @click="openAccountDialog">新建平台账号</el-button>
              </div>
            </div>
          </div>
          <el-table :data="platformAccounts" empty-text="暂无平台账号">
            <el-table-column prop="userId" label="编号" width="80" />
            <el-table-column prop="phone" label="手机号" width="150" />
            <el-table-column prop="nickname" label="昵称" min-width="150" />
            <el-table-column label="角色" width="120">
              <template #default="{ row }">
                <el-tag :type="row.userType === 'ADMIN' ? 'danger' : 'warning'" effect="plain">
                  {{ row.userType === 'ADMIN' ? '平台管理员' : '平台审核员' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="审核权限" min-width="260">
              <template #default="{ row }">
                <template v-if="row.userType === 'ADMIN'">
                  <span class="muted">全部权限</span>
                </template>
                <template v-else>
                  <el-tag v-for="module in row.permissions || []" :key="module" size="small"
                          effect="plain" style="margin: 2px 4px 2px 0">
                    {{ permissionLabel(module) }}
                  </el-tag>
                  <el-button size="small" link type="primary" @click="openPermissionDialog(row)">配置</el-button>
                </template>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" effect="plain">
                  {{ row.status === 'ACTIVE' ? '启用' : '已停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="最近登录" width="170">
              <template #default="{ row }">{{ row.lastLoginAt ? formatDate(row.lastLoginAt) : '—' }}</template>
            </el-table-column>
            <el-table-column label="创建时间" width="170">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="190">
              <template #default="{ row }">
                <el-button size="small" link type="primary"
                           :disabled="row.userId === auth.user?.id"
                           @click="resetAccountPassword(row)">重置密码</el-button>
                <el-button size="small" link :type="row.status === 'ACTIVE' ? 'danger' : 'success'"
                           :disabled="row.userId === auth.user?.id"
                           @click="toggleAccountStatus(row)">
                  {{ row.status === 'ACTIVE' ? '停用' : '启用' }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <div style="display: flex; justify-content: flex-end; margin-top: 14px">
            <el-pagination
              v-model:current-page="accountPage"
              :page-size="accountSize"
              :total="accountTotal"
              layout="total, prev, pager, next, jumper"
              @current-change="loadPlatformAccounts"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane v-if="auth.role === 'ADMIN'" label="岗位行业字典" name="dictionaries">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px">
            <div class="muted">字典项供招聘者、求职者和搜索使用；已停用的选项不会展示给用户。</div>
            <el-button type="primary" @click="openDictionaryDialog()">新增字典项</el-button>
          </div>
          <el-table :data="dictionaryOptions" empty-text="暂无字典项">
            <el-table-column label="类型" width="110">
              <template #default="{ row }">
                <el-tag :type="row.optionType === 'INDUSTRY' ? 'info' : 'success'" effect="plain">
                  {{ row.optionType === 'INDUSTRY' ? '行业' : '岗位' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="分类" width="140">
              <template #default="{ row }">{{ row.category || '—' }}</template>
            </el-table-column>
            <el-table-column prop="name" label="名称" min-width="220" />
            <el-table-column prop="sort" label="排序" width="80" />
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.active ? 'success' : 'info'" effect="plain">
                  {{ row.active ? '启用' : '已停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button size="small" link type="primary" @click="openDictionaryDialog(row)">编辑</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-drawer v-model="detailVisible" title="举报详情" size="86%">
      <div v-if="detail" v-loading="detailLoading">
        <div class="info-grid">
          <div class="info-item"><div class="info-label">举报编号</div><div class="info-value">#{{ detail.report.id }}</div></div>
          <div class="info-item"><div class="info-label">状态</div><div class="info-value"><el-tag :type="reportStatusTag(detail.report.status)" effect="plain">{{ reportStatusLabel(detail.report.status) }}</el-tag></div></div>
          <div class="info-item"><div class="info-label">举报原因</div><div class="info-value">{{ reasonLabel(detail.report.reasonType) }}</div></div>
          <div class="info-item"><div class="info-label">AI 置信度</div><div class="info-value">{{ detail.report.aiConfidence != null ? `${Number(detail.report.aiConfidence).toFixed(0)}%` : '—' }}</div></div>
          <div class="info-item span-2"><div class="info-label">举报说明</div><div class="info-value">{{ detail.report.description || '—' }}</div></div>
          <div class="info-item"><div class="info-label">岗位</div><div class="info-value">{{ detail.job ? detail.job.title : '—' }}</div></div>
          <div class="info-item"><div class="info-label">企业</div><div class="info-value">{{ detail.company ? detail.company.name : '—' }}</div></div>
          <div class="info-item"><div class="info-label">用工形式</div><div class="info-value">{{ detail.job ? (EMPLOYMENT_LABELS[detail.job.employmentType] || detail.job.employmentType) : '—' }}</div></div>
          <div class="info-item"><div class="info-label">签约主体</div><div class="info-value">{{ detail.job ? detail.job.contractSigner : '—' }}</div></div>
          <div class="info-item"><div class="info-label">岗位审核状态</div><div class="info-value">{{ detail.job ? (MODERATION_LABELS[detail.job.moderationStatus] || detail.job.moderationStatus) : '—' }}</div></div>
          <div class="info-item"><div class="info-label">企业当前生效处罚</div><div class="info-value">{{ detail.activePenalties ?? 0 }}</div></div>
        </div>

        <el-alert v-if="detail.report.status === 'AUTO_ACTIONED'" type="warning" :closable="false" show-icon
                  title="AI 已自动下架该岗位，待人工抽检" style="margin-top: 16px" />

        <h4 style="margin-top: 20px">AI 分析结果</h4>
        <ReportAiReport :result="detail.aiResult" />

        <h4>证据文件</h4>
        <div v-if="detail.evidence && detail.evidence.length" class="evidence-list">
          <div v-for="file in detail.evidence" :key="file.fileId">
            <el-button link type="primary" @click="previewEvidence(file)">{{ file.originalName || `文件 ${file.fileId}` }}</el-button>
            <span class="muted">（{{ file.mimeType || 'unknown' }}）</span>
            <div v-if="file.ocrText" class="evidence-ocr">
              <b>AI 识别文字：</b>{{ file.ocrText }}
            </div>
          </div>
        </div>
        <div v-else class="muted">举报人未上传证据文件。</div>

        <el-divider />

        <template v-if="detail.report.status === 'AWAITING_SECOND_REVIEW'">
          <el-alert type="warning" :closable="false" show-icon
                    title="该举报将触发永久限制，需另一名管理员复核后才能生效"
                    style="margin-bottom: 14px" />
          <div v-if="detail.report.resolvedBy === auth.user?.id" class="muted">
            你已提交本次永久处罚，不能自己复核；请由另一名管理员处理。
          </div>
          <template v-else>
            <el-form label-position="top">
              <el-form-item label="复核决定">
                <el-radio-group v-model="secondReviewForm.decision">
                  <el-radio value="APPROVE">批准永久限制</el-radio>
                  <el-radio value="REJECT">驳回本次处罚</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="复核备注">
                <el-input v-model="secondReviewForm.note" type="textarea" :rows="3"
                          placeholder="记录复核依据" />
              </el-form-item>
            </el-form>
            <el-button type="primary" :loading="secondReviewing" @click="submitSecondReview">
              提交复核
            </el-button>
          </template>
        </template>
        <template v-else-if="!['CONFIRMED', 'REJECTED'].includes(detail.report.status)">
          <el-form label-position="top">
            <el-form-item label="处理决定">
              <el-radio-group v-model="resolveForm.decision">
                <el-radio value="CONFIRM">确认违规并处罚</el-radio>
                <el-radio value="REJECT">驳回举报</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item v-if="resolveForm.decision === 'CONFIRM'" label="违规类型">
              <el-select v-model="resolveForm.violationType" style="width: 260px">
                <el-option v-for="(label, value) in REPORT_REASON_LABELS" :key="value" :label="label" :value="value" />
              </el-select>
            </el-form-item>
            <el-form-item label="审核备注">
              <el-input v-model="resolveForm.note" type="textarea" :rows="3" placeholder="记录判断依据；确认后会按 90 天滚动违规次数自动计算处罚" />
            </el-form-item>
          </el-form>
          <el-button type="primary" :loading="resolving" @click="submitResolve">
            {{ resolveForm.decision === 'CONFIRM' ? '确认违规并处罚' : '驳回举报' }}
          </el-button>
        </template>
        <el-result v-else icon="info" title="该举报已处理" :sub-title="`状态：${reportStatusLabel(detail.report.status)}`" />
      </div>
    </el-drawer>

    <el-dialog v-model="jdReviewVisible" title="AI JD 检查人工复核" width="720px">
      <template v-if="jdReviewTarget">
        <JdCheckReport :result="jdReviewTarget.result" :error-message="jdReviewTarget.errorMessage || ''"
                       :job="jdReviewTarget" />
        <el-form label-position="top" style="margin-top: 14px">
          <el-form-item label="复核结论" required>
            <el-radio-group v-model="jdReviewForm.decision">
              <el-radio value="APPROVED">通过，允许招聘者重新发布</el-radio>
              <el-radio value="REJECTED">驳回，维持阻断</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="复核说明">
            <el-input v-model="jdReviewForm.note" type="textarea" :rows="3" maxlength="500" show-word-limit
                      placeholder="填写人工复核依据，例如：已核实签约主体为关联公司" />
          </el-form-item>
        </el-form>
      </template>
      <template #footer>
        <el-button @click="jdReviewVisible = false">取消</el-button>
        <el-button type="primary" :loading="jdReviewSubmitting" @click="submitJdReview">提交复核</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="accountDialogVisible" title="新建平台账号" width="460px">
      <el-form :model="accountForm" label-width="90px">
        <el-form-item label="角色" required>
          <el-radio-group v-model="accountForm.userType">
            <el-radio value="ADMIN">平台管理员</el-radio>
            <el-radio value="AUDITOR">平台审核员</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="手机号" required>
          <el-input v-model="accountForm.phone" maxlength="11" placeholder="用于登录的手机号" />
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="accountForm.nickname" maxlength="32" placeholder="可选" />
        </el-form-item>
        <el-form-item label="初始密码" required>
          <el-input v-model="accountForm.password" type="password" show-password
                    placeholder="至少 8 位，包含字母和数字" />
        </el-form-item>
        <el-form-item v-if="accountForm.userType === 'AUDITOR'" label="审核权限">
          <el-checkbox-group v-model="accountForm.permissions">
            <el-checkbox v-for="item in permissionOptions" :key="item.value" :value="item.value">
              {{ item.label }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="accountDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="accountSaving" @click="submitAccount">创建账号</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="permissionDialogVisible" title="配置审核员模块权限" width="460px">
      <div class="muted" style="margin-bottom: 12px">
        审核员只会看到并访问被勾选的审核模块，平台账号和字典管理始终仅管理员可见。
      </div>
      <el-checkbox-group v-model="permissionForm.permissions">
        <el-checkbox v-for="item in permissionOptions" :key="item.value" :value="item.value">
          {{ item.label }}
        </el-checkbox>
      </el-checkbox-group>
      <template #footer>
        <el-button @click="permissionDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="permissionSaving" @click="submitPermissions">保存权限</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="dictionaryDialogVisible" :title="dictionaryForm.id ? '编辑字典项' : '新增字典项'" width="500px">
      <el-form :model="dictionaryForm" label-width="90px">
        <el-form-item label="类型" required>
          <el-radio-group v-model="dictionaryForm.optionType" :disabled="Boolean(dictionaryForm.id)">
            <el-radio value="INDUSTRY">行业</el-radio>
            <el-radio value="JOB_POSITION">岗位</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="dictionaryForm.name" maxlength="100" :disabled="Boolean(dictionaryForm.id)"
                    :placeholder="dictionaryForm.optionType === 'INDUSTRY' ? '如 互联网' : '如 Java 后端工程师'" />
        </el-form-item>
        <el-form-item v-if="dictionaryForm.optionType === 'JOB_POSITION'" label="岗位分类">
          <el-input v-model="dictionaryForm.category" maxlength="32" placeholder="如 技术研发" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="dictionaryForm.sort" :min="0" :max="9999" :controls="false" style="width: 120px" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="dictionaryForm.active" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dictionaryDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="dictionarySaving" @click="submitDictionaryOption">
          {{ dictionaryForm.id ? '保存' : '新增' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as api from '../api'
import JdCheckReport from '../components/JdCheckReport.vue'
import ReportAiReport from '../components/ReportAiReport.vue'
import { useAuthStore } from '../stores/auth'
import { useDictionaryStore } from '../stores/dictionary'
import {
  PENALTY_TYPE_LABELS,
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  COMPANY_TYPE_LABELS,
  EMPLOYMENT_LABELS,
  MODERATION_LABELS,
  formatDate
} from '../utils/labels'

const auth = useAuthStore()
const dictionary = useDictionaryStore()
const permissionOptions = [
  { value: 'REPORTS', label: '举报审核' },
  { value: 'APPEALS', label: '申诉处理' },
  { value: 'COMPANIES', label: '企业认证' },
  { value: 'JD_CHECKS', label: 'AI 检查' },
  { value: 'AUDIT_LOGS', label: '审计日志' }
]
// 方法说明：处理：can 相关页面交互。
function can(module) {
  if (auth.role === 'ADMIN') return true
  return (auth.user?.permissions || []).includes(module)
}
// 方法说明：处理：permissionLabel 相关页面交互。
function permissionLabel(value) {
  return permissionOptions.find((item) => item.value === value)?.label || value
}
// 方法说明：处理：firstAllowedTab 相关页面交互。
const firstAllowedTab = () => {
  if (can('REPORTS')) return 'reports'
  if (can('APPEALS')) return 'appeals'
  if (can('JD_CHECKS')) return 'jdChecks'
  if (can('AUDIT_LOGS')) return 'audit'
  if (can('COMPANIES')) return 'companies'
  return 'reports'
}
const tab = ref(firstAllowedTab())
const dashboard = ref({})
const reports = ref([])
const reportTotal = ref(0)
const reportPage = ref(1)
const reportSize = 20
const reportStatus = ref('')
const reportCompanyName = ref('')
const reportJobName = ref('')
const reportJobId = ref('')
const appeals = ref([])
const appealPage = ref(1)
const appealSize = 20
const appealTotal = ref(0)
const appealCompanyName = ref('')
const companies = ref([])
const companyPage = ref(1)
const companySize = 20
const companyTotal = ref(0)
const companyName = ref('')
const penalties = ref([])
const penaltyPage = ref(1)
const penaltySize = 20
const penaltyTotal = ref(0)
const penaltyCompanyName = ref('')
const jdChecks = ref([])
const jdLoading = ref(false)
const jdStatusFilter = ref('')
const jdReviewFilter = ref('')
const jdCompanyName = ref('')
const jdJobName = ref('')
const jdJobId = ref('')
const jdPage = ref(1)
const jdSize = 20
const jdTotal = ref(0)
const selectedJdChecks = ref([])
const auditLogs = ref([])
const auditAction = ref('')
const auditTargetType = ref('')
const auditTargetId = ref('')
const auditActorKeyword = ref('')
const auditDetailKeyword = ref('')
const auditPage = ref(1)
const auditSize = 20
const auditTotal = ref(0)
const auditLoading = ref(false)
const loading = ref(false)

const jdReviewVisible = ref(false)
const jdReviewSubmitting = ref(false)
const jdReviewTarget = ref(null)
const jdReviewForm = reactive({ decision: '', note: '' })

const detailVisible = ref(false)
const detailLoading = ref(false)
const detail = ref(null)
const resolving = ref(false)
const resolveForm = reactive({ decision: 'CONFIRM', violationType: 'OUTSOURCING_MISLABEL', note: '' })
const secondReviewing = ref(false)
const secondReviewForm = reactive({ decision: 'APPROVE', note: '' })
const platformAccounts = ref([])
const accountPage = ref(1)
const accountSize = 20
const accountTotal = ref(0)
const accountUserId = ref('')
const accountPhone = ref('')
const accountNickname = ref('')
const accountDialogVisible = ref(false)
const accountSaving = ref(false)
const accountForm = reactive({ userType: 'AUDITOR', phone: '', nickname: '', password: '',
  permissions: ['REPORTS', 'APPEALS', 'COMPANIES', 'JD_CHECKS', 'AUDIT_LOGS'] })
const permissionDialogVisible = ref(false)
const permissionSaving = ref(false)
const permissionForm = reactive({ userId: null, permissions: [] })
const dictionaryOptions = ref([])
const dictionaryDialogVisible = ref(false)
const dictionarySaving = ref(false)
const dictionaryForm = reactive({ id: null, optionType: 'JOB_POSITION', category: '', name: '', sort: 0, active: true })

// 方法说明：处理：digitsOnly 相关页面交互。
function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '')
}
// 方法说明：处理：reasonLabel 相关页面交互。
function reasonLabel(value) {
  return REPORT_REASON_LABELS[value] || value || '—'
}
// 方法说明：处理：reportStatusLabel 相关页面交互。
function reportStatusLabel(value) {
  return REPORT_STATUS_LABELS[value] || value || '—'
}
// 方法说明：处理：reportStatusTag 相关页面交互。
function reportStatusTag(value) {
  if (value === 'CONFIRMED' || value === 'AUTO_ACTIONED') return 'success'
  if (value === 'REJECTED') return 'danger'
  if (value === 'HUMAN_REVIEW' || value === 'NEED_MORE_INFO' || value === 'AWAITING_SECOND_REVIEW') return 'warning'
  return 'info'
}
// 方法说明：处理：penaltyTypeLabel 相关页面交互。
function penaltyTypeLabel(value) {
  return PENALTY_TYPE_LABELS[value] || value || '—'
}
// 方法说明：处理：companyTypeLabel 相关页面交互。
function companyTypeLabel(value) {
  return COMPANY_TYPE_LABELS[value] || value || '—'
}
// 方法说明：处理：verifiedLabel 相关页面交互。
function verifiedLabel(value) {
  const map = { VERIFIED: '已认证', REJECTED: '已驳回', UNVERIFIED: '未认证', PENDING: '待审核' }
  return map[value] || value
}
// 方法说明：处理：jdStatusLabel 相关页面交互。
function jdStatusLabel(value) {
  return { PENDING: '等待中', RUNNING: '检查中', COMPLETED: '已完成', FAILED: '失败' }[value] || value || '—'
}
// 方法说明：处理：jdStatusTag 相关页面交互。
function jdStatusTag(value) {
  if (value === 'COMPLETED') return 'success'
  if (value === 'FAILED') return 'danger'
  if (value === 'RUNNING') return 'warning'
  return 'info'
}
// 方法说明：处理：jdSourceLabel 相关页面交互。
function jdSourceLabel(value) {
  return { AI: 'AI 检查', 'AI+RULE': 'AI + 本地规则', RULE_FALLBACK: '本地规则' }[value] || value || '—'
}

// 方法说明：加载/刷新：loadDashboard 相关页面交互。
async function loadDashboard() {
  dashboard.value = await api.getAdminDashboard()
}
// 方法说明：加载/刷新：searchReports 相关页面交互。
function searchReports() {
  reportPage.value = 1
  loadReports()
}
// 方法说明：加载/刷新：searchAppeals 相关页面交互。
function searchAppeals() {
  appealPage.value = 1
  loadAppeals()
}
// 方法说明：加载/刷新：searchCompanies 相关页面交互。
function searchCompanies() {
  companyPage.value = 1
  loadCompanies()
}
// 方法说明：加载/刷新：searchJdChecks 相关页面交互。
function searchJdChecks() {
  jdPage.value = 1
  loadJdChecks()
}
// 方法说明：加载/刷新：searchPenalties 相关页面交互。
function searchPenalties() {
  penaltyPage.value = 1
  loadPenalties()
}
// 方法说明：加载/刷新：searchAuditLogs 相关页面交互。
function searchAuditLogs() {
  auditPage.value = 1
  loadAuditLogs()
}
// 方法说明：加载/刷新：searchPlatformAccounts 相关页面交互。
function searchPlatformAccounts() {
  accountPage.value = 1
  loadPlatformAccounts()
}

// 方法说明：加载/刷新：loadReports 相关页面交互。
async function loadReports() {
  loading.value = true
  try {
    const data = await api.getAdminReports({
      status: reportStatus.value || undefined,
      companyName: reportCompanyName.value.trim() || undefined,
      jobName: reportJobName.value.trim() || undefined,
      jobId: reportJobId.value.trim() || undefined,
      page: reportPage.value,
      size: reportSize
    })
    reports.value = data.items || []
    reportTotal.value = data.total || 0
  } catch (e) {
    ElMessage.error(e.message || '加载举报失败')
  } finally {
    loading.value = false
  }
}
// 方法说明：加载/刷新：loadAppeals 相关页面交互。
async function loadAppeals() {
  try {
    const data = await api.getAdminAppeals({
      companyName: appealCompanyName.value.trim() || undefined,
      page: appealPage.value,
      size: appealSize
    })
    appeals.value = data.items || []
    appealTotal.value = data.total || 0
  } catch (e) {
    ElMessage.error(e.message || '加载申诉失败')
  }
}
// 方法说明：加载/刷新：loadPenalties 相关页面交互。
async function loadPenalties() {
  try {
    const data = await api.getAdminPenalties({
      companyName: penaltyCompanyName.value.trim() || undefined,
      page: penaltyPage.value,
      size: penaltySize
    })
    penalties.value = data.items || []
    penaltyTotal.value = data.total || 0
  } catch (e) {
    ElMessage.error(e.message || '加载处罚记录失败')
  }
}
// 方法说明：加载/刷新：loadCompanies 相关页面交互。
async function loadCompanies() {
  try {
    const data = await api.getAdminCompanies({
      companyName: companyName.value.trim() || undefined,
      page: companyPage.value,
      size: companySize
    })
    companies.value = data.items || []
    companyTotal.value = data.total || 0
  } catch (e) {
    ElMessage.error(e.message || '加载企业失败')
  }
}
// 方法说明：加载/刷新：loadJdChecks 相关页面交互。
async function loadJdChecks() {
  selectedJdChecks.value = []
  jdLoading.value = true
  try {
    const data = await api.getAdminJdChecks({
      status: jdStatusFilter.value || undefined,
      reviewState: jdReviewFilter.value || undefined,
      companyName: jdCompanyName.value.trim() || undefined,
      jobName: jdJobName.value.trim() || undefined,
      jobId: jdJobId.value.trim() || undefined,
      page: jdPage.value,
      size: jdSize
    })
    jdChecks.value = data.items || []
    jdTotal.value = data.total || 0
  } catch (e) {
    ElMessage.error(e.message || '加载 AI 检查记录失败')
  } finally {
    jdLoading.value = false
  }
}

// 方法说明：处理：onJdSelectionChange 相关页面交互。
function onJdSelectionChange(rows) {
  selectedJdChecks.value = rows || []
}

// 方法说明：处理：batchJdReview 相关页面交互。
async function batchJdReview(decision) {
  const rows = selectedJdChecks.value || []
  if (!rows.length) return ElMessage.warning('请先选择要复核的记录')
  try {
    const { value } = await ElMessageBox.prompt(
      `确认对 ${rows.length} 条检查记录执行「${decision === 'APPROVED' ? '通过' : '驳回'}」吗？可以填写复核说明。`,
      '批量人工复核',
      {
        confirmButtonText: '提交复核',
        cancelButtonText: '取消',
        inputType: 'textarea',
        inputPlaceholder: '复核说明（可留空）',
        inputValue: ''
      }
    )
    const result = await api.reviewJdChecks({
      checkIds: rows.map((row) => row.checkId),
      decision,
      note: value || ''
    })
    ElMessage.success(`已处理 ${result.successCount} 条，失败 ${result.failedCount} 条`)
    selectedJdChecks.value = []
    await Promise.all([loadJdChecks(), loadAuditLogs()])
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '批量复核失败')
    }
  }
}
// 方法说明：打开/切换：openJdReview 相关页面交互。
function openJdReview(row) {
  jdReviewTarget.value = row
  jdReviewForm.decision = row.adminReview?.decision || ''
  jdReviewForm.note = row.adminReview?.note || ''
  jdReviewVisible.value = true
}

// 方法说明：发送/提交：submitJdReview 相关页面交互。
async function submitJdReview() {
  if (!jdReviewForm.decision) return ElMessage.warning('请选择复核结论')
  jdReviewSubmitting.value = true
  try {
    await api.reviewJdCheck(jdReviewTarget.value.checkId, {
      decision: jdReviewForm.decision,
      note: jdReviewForm.note
    })
    ElMessage.success(jdReviewForm.decision === 'APPROVED' ? '已复核通过' : '已复核驳回')
    jdReviewVisible.value = false
    await Promise.all([loadJdChecks(), loadAuditLogs()])
  } catch (e) {
    ElMessage.error(e.message || '提交复核失败')
  } finally {
    jdReviewSubmitting.value = false
  }
}

// 方法说明：加载/刷新：loadAuditLogs 相关页面交互。
async function loadAuditLogs() {
  auditLoading.value = true
  try {
    const data = await api.getAdminAuditLogs({
      action: auditAction.value || undefined,
      targetType: auditTargetType.value || undefined,
      targetId: auditTargetId.value.trim() || undefined,
      actorKeyword: auditActorKeyword.value.trim() || undefined,
      detailKeyword: auditDetailKeyword.value.trim() || undefined,
      page: auditPage.value,
      size: auditSize
    })
    auditLogs.value = data.items || []
    auditTotal.value = data.total || 0
  } catch (e) {
    ElMessage.error(e.message || '加载审计日志失败')
  } finally {
    auditLoading.value = false
  }
}
// 方法说明：处理：prettyDetail 相关页面交互。
function prettyDetail(value) {
  if (!value) return '—'
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value), null, 2)
    } catch (e) {
      return value
    }
  }
  return JSON.stringify(value, null, 2)
}
// 方法说明：处理：compactDetail 相关页面交互。
function compactDetail(value) {
  const text = !value ? '—' : (typeof value === 'string' ? value : JSON.stringify(value))
  return text.length > 160 ? `${text.slice(0, 160)}…` : text
}
// 方法说明：加载/刷新：loadAll 相关页面交互。
async function loadAll() {
  try {
    const tasks = [loadDashboard()]
    if (can('REPORTS')) tasks.push(loadReports())
    if (can('APPEALS')) tasks.push(loadAppeals())
    if (can('REPORTS')) tasks.push(loadPenalties())
    if (can('COMPANIES')) tasks.push(loadCompanies())
    if (can('JD_CHECKS')) tasks.push(loadJdChecks())
    if (can('AUDIT_LOGS')) tasks.push(loadAuditLogs())
    if (auth.role === 'ADMIN') {
      tasks.push(loadPlatformAccounts())
      tasks.push(loadDictionaries())
    }
    await Promise.all(tasks)
  } catch (e) {
    ElMessage.error(e.message || '加载失败')
  }
}
// 方法说明：处理：onTabChange 相关页面交互。
function onTabChange() {
  if (tab.value === 'reports' && can('REPORTS')) loadReports()
  if (tab.value === 'appeals' && can('APPEALS')) loadAppeals()
  if (tab.value === 'penalties' && can('REPORTS')) loadPenalties()
  if (tab.value === 'companies' && can('COMPANIES')) loadCompanies()
  if (tab.value === 'jdChecks' && can('JD_CHECKS')) loadJdChecks()
  if (tab.value === 'audit' && can('AUDIT_LOGS')) loadAuditLogs()
  if (tab.value === 'accounts' && auth.role === 'ADMIN') loadPlatformAccounts()
  if (tab.value === 'dictionaries' && auth.role === 'ADMIN') loadDictionaries()
}

// 方法说明：加载/刷新：loadPlatformAccounts 相关页面交互。
async function loadPlatformAccounts() {
  try {
    const data = await api.getPlatformAccounts({
      userId: accountUserId.value.trim() || undefined,
      phone: accountPhone.value.trim() || undefined,
      nickname: accountNickname.value.trim() || undefined,
      page: accountPage.value,
      size: accountSize
    })
    platformAccounts.value = data.items || []
    accountTotal.value = data.total || 0
  } catch (e) {
    ElMessage.error(e.message || '加载平台账号失败')
  }
}

// 方法说明：打开/切换：openAccountDialog 相关页面交互。
function openAccountDialog() {
  accountForm.userType = 'AUDITOR'
  accountForm.phone = ''
  accountForm.nickname = ''
  accountForm.password = ''
  accountForm.permissions = permissionOptions.map((item) => item.value)
  accountDialogVisible.value = true
}

// 方法说明：发送/提交：submitAccount 相关页面交互。
async function submitAccount() {
  if (!/^1[3-9]\d{9}$/.test(accountForm.phone.trim())) return ElMessage.warning('请输入正确的手机号')
  if (!accountForm.password || accountForm.password.length < 8) return ElMessage.warning('初始密码至少 8 位')
  accountSaving.value = true
  try {
    await api.createPlatformAccount({
      phone: accountForm.phone.trim(),
      password: accountForm.password,
      nickname: accountForm.nickname,
      userType: accountForm.userType,
      permissions: accountForm.permissions
    })
    ElMessage.success('平台账号已创建')
    accountDialogVisible.value = false
    await Promise.all([loadPlatformAccounts(), loadAuditLogs()])
  } catch (e) {
    ElMessage.error(e.message || '创建账号失败')
  } finally {
    accountSaving.value = false
  }
}

// 方法说明：打开/切换：openPermissionDialog 相关页面交互。
function openPermissionDialog(row) {
  permissionForm.userId = row.userId
  permissionForm.permissions = [...(row.permissions || [])]
  permissionDialogVisible.value = true
}

// 方法说明：发送/提交：submitPermissions 相关页面交互。
async function submitPermissions() {
  if (!permissionForm.permissions.length) return ElMessage.warning('请至少选择一个审核模块')
  permissionSaving.value = true
  try {
    await api.updatePlatformPermissions(permissionForm.userId, permissionForm.permissions)
    ElMessage.success('审核权限已更新')
    permissionDialogVisible.value = false
    await loadPlatformAccounts()
  } catch (e) {
    ElMessage.error(e.message || '更新权限失败')
  } finally {
    permissionSaving.value = false
  }
}

// 方法说明：打开/切换：toggleAccountStatus 相关页面交互。
async function toggleAccountStatus(row) {
  if (row.userId === auth.user?.id) return ElMessage.warning('不能停用自己的账号')
  const active = row.status !== 'ACTIVE'
  try {
    await ElMessageBox.confirm(
      `确认${active ? '启用' : '停用'}「${row.nickname || row.phone}」的平台账号吗？${active ? '' : '停用后该账号会立即退出登录。'}`,
      '平台账号状态',
      { type: 'warning' }
    )
    await api.setPlatformAccountStatus(row.userId, active)
    ElMessage.success(active ? '平台账号已启用' : '平台账号已停用')
    await Promise.all([loadPlatformAccounts(), loadAuditLogs()])
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '操作失败')
  }
}

// 方法说明：保存/处理：resetAccountPassword 相关页面交互。
async function resetAccountPassword(row) {
  try {
    const { value } = await ElMessageBox.prompt(
      `为「${row.nickname || row.phone}」设置新的登录密码，重置后该账号原有登录会话会失效。`,
      '重置平台账号密码',
      {
        inputType: 'password',
        inputPlaceholder: '至少 8 位，包含字母和数字',
        inputPattern: /^(?=.*[A-Za-z])(?=.*\d).{8,}$/,
        inputErrorMessage: '密码至少 8 位，且必须同时包含字母和数字',
        confirmButtonText: '重置密码',
        cancelButtonText: '取消'
      }
    )
    await api.resetPlatformPassword(row.userId, value)
    ElMessage.success('平台账号密码已重置')
    await loadAuditLogs()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '重置密码失败')
  }
}

// 方法说明：发送/提交：submitSecondReview 相关页面交互。
async function submitSecondReview() {
  secondReviewing.value = true
  try {
    const result = await api.secondReviewReport(detail.value.report.id, {
      decision: secondReviewForm.decision,
      note: secondReviewForm.note
    })
    ElMessage.success(result.status === 'CONFIRMED' ? '已批准并生效永久限制' : '已驳回本次处罚')
    await Promise.all([openDetail(detail.value.report.id), loadAll()])
  } catch (e) {
    ElMessage.error(e.message || '提交复核失败')
  } finally {
    secondReviewing.value = false
  }
}

// 方法说明：加载/刷新：loadDictionaries 相关页面交互。
async function loadDictionaries() {
  try {
    dictionaryOptions.value = await api.getAdminDictionaries()
  } catch (e) {
    ElMessage.error(e.message || '加载字典失败')
  }
}

// 方法说明：打开/切换：openDictionaryDialog 相关页面交互。
function openDictionaryDialog(row) {
  if (row) {
    dictionaryForm.id = row.id
    dictionaryForm.optionType = row.optionType
    dictionaryForm.category = row.category || ''
    dictionaryForm.name = row.name
    dictionaryForm.sort = row.sort ?? 0
    dictionaryForm.active = Boolean(row.active)
  } else {
    dictionaryForm.id = null
    dictionaryForm.optionType = 'JOB_POSITION'
    dictionaryForm.category = ''
    dictionaryForm.name = ''
    dictionaryForm.sort = 0
    dictionaryForm.active = true
  }
  dictionaryDialogVisible.value = true
}

// 方法说明：发送/提交：submitDictionaryOption 相关页面交互。
async function submitDictionaryOption() {
  if (!dictionaryForm.name || !dictionaryForm.name.trim()) return ElMessage.warning('请填写字典名称')
  if (dictionaryForm.optionType === 'JOB_POSITION' && !dictionaryForm.category.trim()) {
    return ElMessage.warning('请填写岗位分类')
  }
  dictionarySaving.value = true
  try {
    if (dictionaryForm.id) {
      await api.updateDictionaryOption(dictionaryForm.id, {
        category: dictionaryForm.category,
        sort: dictionaryForm.sort,
        active: dictionaryForm.active
      })
      ElMessage.success('字典项已更新')
    } else {
      await api.createDictionaryOption({
        optionType: dictionaryForm.optionType,
        category: dictionaryForm.category,
        name: dictionaryForm.name,
        sort: dictionaryForm.sort,
        active: dictionaryForm.active
      })
      ElMessage.success('字典项已新增')
    }
    dictionaryDialogVisible.value = false
    await Promise.all([loadDictionaries(), loadAuditLogs(), dictionary.load(true)])
  } catch (e) {
    ElMessage.error(e.message || '保存字典失败')
  } finally {
    dictionarySaving.value = false
  }
}

// 方法说明：打开/切换：openDetail 相关页面交互。
async function openDetail(id) {
  detailVisible.value = true
  detailLoading.value = true
  try {
    detail.value = await api.getAdminReportDetail(id)
    resolveForm.decision = 'CONFIRM'
    resolveForm.violationType = detail.value.report.reasonType || 'OUTSOURCING_MISLABEL'
    resolveForm.note = ''
    secondReviewForm.decision = 'APPROVE'
    secondReviewForm.note = ''
  } catch (e) {
    ElMessage.error(e.message || '加载详情失败')
  } finally {
    detailLoading.value = false
  }
}

// 方法说明：发送/提交：submitResolve 相关页面交互。
async function submitResolve() {
  resolving.value = true
  try {
    const result = await api.resolveReport(detail.value.report.id, {
      decision: resolveForm.decision,
      violationType: resolveForm.violationType,
      note: resolveForm.note
    })
    ElMessage.success(result.status === 'AWAITING_SECOND_REVIEW'
      ? '永久限制属于高风险处罚，已提交另一名管理员复核'
      : (resolveForm.decision === 'CONFIRM' ? '已确认违规并生成处罚' : '已驳回举报'))
    await openDetail(detail.value.report.id)
    await loadAll()
  } catch (e) {
    ElMessage.error(e.message || '处理失败')
  } finally {
    resolving.value = false
  }
}

// 方法说明：保存/处理：handleAppeal 相关页面交互。
async function handleAppeal(row, decision) {
  try {
    const label = decision === 'APPROVE' ? '通过' : '驳回'
    await ElMessageBox.confirm(`确认${label}「${row.companyName}」的申诉吗？`, '处理申诉', { type: 'warning' })
    await api.resolveAppeal(row.appealId, { decision, note: '' })
    ElMessage.success(`申诉已${label}`)
    await Promise.all([loadAppeals(), loadDashboard()])
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '处理失败')
    }
  }
}

// 方法说明：处理：verify 相关页面交互。
async function verify(row, verified) {
  try {
    await ElMessageBox.confirm(`确认${verified ? '通过' : '驳回'}「${row.name}」的企业认证吗？`, '企业认证', { type: 'warning' })
    await api.verifyCompany(row.companyId, verified, '')
    ElMessage.success('已更新企业认证状态')
    await Promise.all([loadCompanies(), loadDashboard()])
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') {
      ElMessage.error(e.message || '操作失败')
    }
  }
}

// 方法说明：处理：previewEvidence 相关页面交互。
async function previewEvidence(file) {
  try {
    const blob = await api.getFileBlob(file.fileId)
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch (e) {
    ElMessage.error(e.message || '无法预览证据')
  }
}

onMounted(loadAll)
</script>

<style scoped>
.evidence-ocr {
  margin: 4px 0 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #f8fafc;
  color: #475569;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
.ai-pre {
  background: #0f172a;
  color: #e2e8f0;
  padding: 14px;
  border-radius: 8px;
  max-height: 360px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 12px;
  line-height: 1.6;
}
</style>
