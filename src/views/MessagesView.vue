<!--
  文件说明：会话消息页：文本、在线/附件简历、索取简历、面试邀请和轮询刷新。
  依赖接口：getConversations、getConversationMessages、sendConversationMessage、downloadResumeAttachment、getResumeVersions、getFileBlob、requestResumeAttachment、createConversationInterview、sendResumeAttachment、getCandidateProfile。
  关键方法：otherName、avatarText、scrollToBottom、loadConversationsOnly、loadAll、selectConversation、loadMessages、sendMessage、parseResumeMessage、resumeMessageSummary、openResumeMessage、parseAttachmentMessage、attachmentFileName、downloadAttachment、sendResume、clearResumePreview 等。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page messages-page">
    <div class="page-head">
      <div>
        <div class="eyebrow"><el-icon><ChatDotRound /></el-icon> 站内沟通</div>
        <h2 class="page-title">消息</h2>
        <div class="muted">投递后会自动创建会话；招聘者的人工回复会计入岗位活跃度。</div>
      </div>
      <el-button round @click="loadAll">
        <el-icon style="margin-right: 4px"><Refresh /></el-icon>刷新
      </el-button>
    </div>

    <div class="messages-shell">
      <aside class="conv-panel">
        <div class="conv-panel-head">
          <span>会话</span>
          <span class="conv-count">{{ conversations.length }}</span>
        </div>
        <div v-if="conversationsLoading" class="conv-loading">
          <el-skeleton :rows="5" animated />
        </div>
        <div v-else-if="!conversations.length" class="conv-empty">
          <div class="empty-icon"><el-icon><ChatDotRound /></el-icon></div>
          <b>还没有会话</b>
          <span>{{ auth.role === 'CANDIDATE' ? '投递岗位后会自动出现在这里' : '候选人投递岗位后会自动生成会话' }}</span>
        </div>
        <div v-else class="conv-list">
          <button v-for="conv in conversations" :key="conv.conversationId" class="conv-item"
                  :class="{ active: conv.conversationId === selectedId }" @click="selectConversation(conv)">
            <div class="conv-avatar">{{ avatarText(conv) }}</div>
            <div class="conv-info">
              <div class="conv-top">
                <span class="conv-name">{{ otherName(conv) }}</span>
                <span class="conv-time">{{ timeAgo(conv.lastMessageAt) }}</span>
              </div>
              <div class="conv-job">
                {{ conv.jobTitle }}
                <span v-if="conv.jobLifecycleStatus && conv.jobLifecycleStatus !== 'PUBLISHED'" class="job-off">已关闭</span>
              </div>
              <div class="conv-last">{{ conv.lastMessage || '还没有消息，打个招呼吧' }}</div>
            </div>
            <span v-if="Number(conv.unreadCount) > 0" class="unread-dot">{{ conv.unreadCount }}</span>
          </button>
        </div>
      </aside>

      <section class="chat-panel">
        <template v-if="selected">
          <div class="chat-header">
            <div class="chat-header-left">
              <div class="conv-avatar">{{ avatarText(selected) }}</div>
              <div>
                <div class="chat-name">{{ otherName(selected) }}</div>
                <div class="chat-sub">
                  <span class="job-context-label">应聘岗位</span>
                  <b>{{ selected.jobTitle || '岗位信息加载中' }}</b>
                  <span v-if="selected.companyName"> · {{ selected.companyName }}</span>
                  <router-link v-if="selected.jobId" :to="`/jobs/${selected.jobId}`" class="job-context-link">
                    查看岗位
                  </router-link>
                </div>
              </div>
            </div>
            <div class="chat-header-actions">
              <el-button v-if="auth.role === 'RECRUITER'" type="primary" round size="small"
                         @click="openInterviewDialog">邀约面试</el-button>
              <el-tag v-if="selected.jobActivityLevel === 'ACTIVE'" type="success" effect="light">近 7 天活跃</el-tag>
              <el-tag v-else-if="selected.jobActivityLevel === 'LOW'" type="warning" effect="light">低活跃</el-tag>
            </div>
          </div>

          <div ref="messagePane" class="chat-body">
            <div v-if="messagesLoading" class="chat-loading"><el-skeleton :rows="4" animated /></div>
            <div v-else-if="!messages.length" class="chat-empty">
              <div class="empty-icon"><el-icon><ChatDotRound /></el-icon></div>
              <b>还没有消息</b>
              <span>发送第一条消息，开始沟通。</span>
            </div>
            <template v-else>
              <div v-for="msg in messages" :key="msg.id" class="msg-row" :class="{ mine: msg.mine }">
                <button v-if="msg.contentType === 'ONLINE_RESUME'" class="msg-resume-card" @click="openResumeMessage(msg)">
                  <span class="msg-resume-icon"><el-icon><Document /></el-icon></span>
                  <span class="msg-resume-text">
                    <b>在线简历</b>
                    <span>{{ resumeMessageSummary(msg) }}</span>
                  </span>
                  <span class="msg-resume-action">查看</span>
                </button>
                <button v-else-if="msg.contentType === 'RESUME_ATTACHMENT'" class="msg-resume-card attachment"
                        @click="downloadAttachment(msg)">
                  <span class="msg-resume-icon"><el-icon><Document /></el-icon></span>
                  <span class="msg-resume-text">
                    <b>简历附件</b>
                    <span>{{ attachmentFileName(msg) }}</span>
                  </span>
                  <span class="msg-resume-action">下载</span>
                </button>
                <div v-else-if="msg.contentType === 'RESUME_REQUEST'" class="msg-resume-card request">
                  <span class="msg-resume-icon"><el-icon><Document /></el-icon></span>
                  <span class="msg-resume-text">
                    <b>索取附件简历</b>
                    <span>{{ msg.content }}</span>
                  </span>
                  <el-button v-if="auth.role === 'CANDIDATE' && !msg.mine" size="small" type="primary" round
                             @click="sendResume">发送附件简历</el-button>
                  <span v-else class="msg-resume-action">{{ msg.mine ? '已发送索取' : '等待候选人发送' }}</span>
                </div>
                <div v-else class="msg-bubble">{{ msg.content }}</div>
                <div class="msg-meta">{{ msg.mine ? '我' : otherName(selected) }} · {{ formatDate(msg.createdAt) }}</div>
              </div>
            </template>
          </div>

          <div class="chat-compose">
            <div class="compose-box">
              <el-input
                v-model="draft"
                type="textarea"
                :rows="3"
                resize="none"
                maxlength="2000"
                placeholder="输入消息，Ctrl + Enter 发送"
                @keydown.ctrl.enter.prevent="sendMessage"
              />
              <div class="compose-foot">
                <span>{{ draft.length }}/2000</span>
                <div class="compose-actions">
                  <el-button v-if="auth.role === 'CANDIDATE'" plain round :loading="sendingResume"
                             :disabled="sendingResume || !selectedId" @click="sendResume">
                    发送简历
                  </el-button>
                  <el-button v-if="auth.role === 'RECRUITER'" plain round :loading="requestingResume"
                             @click="requestResume">索取附件简历</el-button>
                  <el-button type="primary" round :loading="sending" :disabled="!draft.trim()" @click="sendMessage">
                    <el-icon style="margin-right: 4px"><Promotion /></el-icon>发送
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </template>
        <div v-else class="chat-no-selection">
          <div class="empty-icon"><el-icon><ChatDotRound /></el-icon></div>
          <b>选择左侧会话开始沟通</b>
          <span>招聘者与求职者可以直接在这里收发消息。</span>
        </div>
      </section>
    </div>

    <el-dialog v-model="resumePickerVisible" title="选择要发送的附件简历"
               width="860px" @closed="clearResumePreview">
      <div class="muted" style="margin-bottom: 12px">
        这里只显示已上传附件的简历版本，不会混入在线简历内容。
      </div>
      <div class="resume-picker-layout">
        <div class="resume-picker-side">
          <el-radio-group v-model="resumePickerVersionId" class="resume-picker-list" @change="loadResumePreview">
            <el-radio v-for="version in pickerVersions" :key="version.versionId" :value="version.versionId">
              <span class="resume-picker-name">{{ version.name }}</span>
              <el-tag v-if="version.isDefault" size="small" type="success" effect="light">默认</el-tag>
              <span v-if="version.resumeFileName" class="muted">
                附件：{{ version.resumeFileName }}
              </span>
            </el-radio>
          </el-radio-group>
        </div>
        <div class="resume-picker-preview">
          <div v-if="attachmentPreviewUrl" style="width: 100%">
            <div class="attachment-preview-head">
              <b>{{ attachmentPreviewName }}</b>
              <el-button link type="primary" @click="openAttachmentPreview">新窗口打开</el-button>
            </div>
            <iframe v-if="attachmentPreviewType === 'application/pdf'" :src="attachmentPreviewUrl"
                    class="attachment-preview-frame" title="附件简历预览" />
            <img v-else-if="attachmentPreviewType.startsWith('image/')" :src="attachmentPreviewUrl"
                 class="attachment-preview-image" alt="附件简历预览" />
            <el-empty v-else description="当前格式暂不支持内嵌预览，请点击新窗口打开或下载查看" />
          </div>
          <el-skeleton v-else-if="resumePreviewLoading" :rows="5" animated />
          <el-empty v-else description="暂无可预览的附件简历" />
        </div>
      </div>
      <template #footer>
        <el-button @click="resumePickerVisible = false">取消</el-button>
        <el-button type="primary" :loading="sendingResume" :disabled="!resumePickerVersionId"
                   @click="confirmSendResume">发送</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="resumeMessageVisible" title="在线简历" width="760px">
      <ResumeDocumentCard v-if="resumeMessage" :basic="resumeMessage" :document="resumeMessage.resume"
                          :skills="resumeMessage.skills || []" />
    </el-dialog>

    <el-dialog v-model="interviewVisible" title="邀约面试" width="560px">
      <div v-if="selected" class="interview-target">
        <b>{{ otherName(selected) }}</b>
        <span class="muted">应聘岗位：{{ selected.jobTitle }}</span>
      </div>
      <el-form :model="interviewForm" label-position="top">
        <el-form-item label="面试时间" required>
          <el-date-picker v-model="interviewForm.scheduledAt" type="datetime" style="width: 100%"
                          value-format="YYYY-MM-DDTHH:mm:ss" format="YYYY-MM-DD HH:mm"
                          placeholder="选择面试时间" />
        </el-form-item>
        <div class="interview-grid">
          <el-form-item label="时长（分钟）">
            <el-input-number v-model="interviewForm.durationMin" :min="15" :max="480" :step="15"
                             controls-position="right" style="width: 100%" />
          </el-form-item>
          <el-form-item label="面试方式">
            <el-select v-model="interviewForm.locationType" style="width: 100%">
              <el-option label="线上面试" value="ONLINE" />
              <el-option label="现场面试" value="ONSITE" />
              <el-option label="电话面试" value="PHONE" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item :label="interviewForm.locationType === 'ONLINE' ? '会议链接/平台' : interviewForm.locationType === 'PHONE' ? '联系电话' : '面试地址'">
          <el-input v-model="interviewForm.location" maxlength="255"
                    :placeholder="interviewForm.locationType === 'ONLINE' ? '腾讯会议/飞书/Zoom 链接或说明' : interviewForm.locationType === 'PHONE' ? '面试官联系电话' : '详细地址'" />
        </el-form-item>
        <el-form-item label="给候选人的备注">
          <el-input v-model="interviewForm.note" type="textarea" :rows="3" maxlength="500" show-word-limit
                    placeholder="例如：请准备 5 分钟项目介绍" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="interviewVisible = false">取消</el-button>
        <el-button type="primary" :loading="interviewSubmitting" :disabled="!interviewForm.scheduledAt"
                   @click="submitInterview">发送面试邀请</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRoute } from 'vue-router'
import { ChatDotRound, Document, Promotion, Refresh } from '@element-plus/icons-vue'
import * as api from '../api'
import { useAuthStore } from '../stores/auth'
import { formatDate, timeAgo } from '../utils/labels'
import ResumeDocumentCard from '../components/ResumeDocumentCard.vue'

const auth = useAuthStore()
const route = useRoute()
const conversations = ref([])
const selectedId = ref(null)
const messages = ref([])
const draft = ref('')
const conversationsLoading = ref(false)
const messagesLoading = ref(false)
const sending = ref(false)
const sendingResume = ref(false)
const resumeMessageVisible = ref(false)
const resumeMessage = ref(null)
const candidateProfile = ref(null)
const resumeVersions = ref([])
const resumePickerVisible = ref(false)
const resumePickerVersionId = ref(null)
const resumePreviewLoading = ref(false)
const attachmentPreviewUrl = ref('')
const attachmentPreviewType = ref('')
const attachmentPreviewName = ref('')
const requestingResume = ref(false)
const interviewVisible = ref(false)
const interviewSubmitting = ref(false)
const interviewForm = reactive({
  scheduledAt: '',
  durationMin: 60,
  locationType: 'ONLINE',
  location: '',
  note: ''
})
const messagePane = ref(null)
let pollTimer = null
let polling = false

const selected = computed(() => conversations.value.find((c) => c.conversationId === selectedId.value) || null)
const hasResumeAttachment = computed(() => Boolean(candidateProfile.value?.resumeFileId)
  || resumeVersions.value.some((version) => version.resumeFileId))
const pickerVersions = computed(() => resumeVersions.value.filter((version) => version.resumeFileId))

// 方法说明：处理：otherName 相关页面交互。
function otherName(conv) {
  if (!conv) return ''
  return conv.otherName || conv.otherNickname || (auth.role === 'CANDIDATE' ? conv.companyName : '候选人')
}

// 方法说明：处理：avatarText 相关页面交互。
function avatarText(conv) {
  const text = otherName(conv) || '聊'
  return String(text).trim().slice(0, 1).toUpperCase()
}

// 方法说明：处理：scrollToBottom 相关页面交互。
async function scrollToBottom() {
  await nextTick()
  await new Promise((resolve) => requestAnimationFrame(resolve))
  if (messagePane.value) {
    messagePane.value.scrollTop = messagePane.value.scrollHeight
  }
}

// 方法说明：只刷新左侧会话列表，不打断当前消息阅读。
async function loadConversationsOnly() {
  const data = await api.getConversations()
  conversations.value = data || []
}

// 方法说明：加载/刷新：loadAll 相关页面交互。
async function loadAll() {
  conversationsLoading.value = true
  try {
    await loadConversationsOnly()
    if (selectedId.value && !conversations.value.find((c) => c.conversationId === selectedId.value)) {
      selectedId.value = null
      messages.value = []
    }
    if (!selectedId.value && conversations.value.length) {
      await selectConversation(conversations.value[0])
    } else if (selectedId.value) {
      await loadMessages(selectedId.value, true)
    }
  } catch (e) {
    ElMessage.error(e.message || '加载会话失败')
  } finally {
    conversationsLoading.value = false
  }
}

// 方法说明：切换当前会话，加载消息并清除该会话相关未读。
async function selectConversation(conv) {
  selectedId.value = conv.conversationId
  draft.value = ''
  await loadMessages(conv.conversationId)
  try {
    await loadConversationsOnly()
  } catch (e) {
    // unread refresh failure should not break the current conversation
  }
}

// 方法说明：加载当前会话消息；轮询时静默刷新并尽量保持滚动位置。
async function loadMessages(conversationId, silent = false) {
  if (!silent) messagesLoading.value = true
  let shouldScroll = false
  try {
    const data = await api.getConversationMessages(conversationId)
    if (selectedId.value === conversationId) {
      const pane = messagePane.value
      const nearBottom = !pane || pane.scrollHeight - pane.scrollTop - pane.clientHeight < 100
      messages.value = data || []
      shouldScroll = !silent || nearBottom
    }
  } catch (e) {
    if (!silent) ElMessage.error(e.message || '加载消息失败')
  } finally {
    if (!silent) messagesLoading.value = false
  }
  if (shouldScroll && selectedId.value === conversationId) {
    await scrollToBottom()
  }
}

// 方法说明：发送文本消息并刷新当前会话和会话列表。
async function sendMessage() {
  const text = draft.value.trim()
  if (!text || !selectedId.value || sending.value) return
  sending.value = true
  try {
    const message = await api.sendConversationMessage(selectedId.value, text)
    messages.value.push({ ...message, mine: true })
    draft.value = ''
    scrollToBottom()
    await loadConversationsOnly()
  } catch (e) {
    ElMessage.error(e.message || '发送失败')
  } finally {
    sending.value = false
  }
}

// 方法说明：处理：parseResumeMessage 相关页面交互。
function parseResumeMessage(msg) {
  try {
    return JSON.parse(msg.content)
  } catch {
    return null
  }
}

// 方法说明：处理：resumeMessageSummary 相关页面交互。
function resumeMessageSummary(msg) {
  const parsed = parseResumeMessage(msg)
  if (!parsed) return '点击查看在线简历'
  const doc = parsed.resume || {}
  const parts = []
  if ((doc.education || []).length) parts.push(`${doc.education.length} 段教育`)
  if ((doc.experience || []).length) parts.push(`${doc.experience.length} 段工作`)
  if ((doc.projects || []).length) parts.push(`${doc.projects.length} 个项目`)
  return parts.join(' · ') || doc.title || '点击查看在线简历'
}

// 方法说明：打开/切换：openResumeMessage 相关页面交互。
function openResumeMessage(msg) {
  const parsed = parseResumeMessage(msg)
  if (!parsed) {
    ElMessage.warning('在线简历消息解析失败')
    return
  }
  resumeMessage.value = parsed
  resumeMessageVisible.value = true
}

// 方法说明：处理：parseAttachmentMessage 相关页面交互。
function parseAttachmentMessage(msg) {
  try {
    return JSON.parse(msg.content)
  } catch {
    return null
  }
}

// 方法说明：处理：attachmentFileName 相关页面交互。
function attachmentFileName(msg) {
  return parseAttachmentMessage(msg)?.fileName || '简历附件'
}

// 方法说明：处理：downloadAttachment 相关页面交互。
async function downloadAttachment(msg) {
  const meta = parseAttachmentMessage(msg)
  if (!selectedId.value || !meta?.fileId) {
    ElMessage.warning('简历附件信息不完整')
    return
  }
  try {
    const blob = await api.downloadResumeAttachment(selectedId.value, msg.id)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = meta.fileName || '简历附件'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (e) {
    ElMessage.error(e.message || '下载简历附件失败')
  }
}

// 方法说明：打开附件简历选择器；消息页发送简历只发附件。
async function sendResume() {
  if (!selectedId.value || sendingResume.value) return
  if (!hasResumeAttachment.value) {
    ElMessage.warning('请先在“在线简历”中为某个版本上传简历附件')
    return
  }
  try {
    const versions = await api.getResumeVersions()
    resumeVersions.value = versions || []
    const candidates = pickerVersions.value
    if (!candidates.length) {
      ElMessage.warning('还没有带附件的简历版本')
      return
    }
    const target = candidates.find((item) => item.isDefault) || candidates[0]
    resumePickerVersionId.value = target.versionId
    resumePickerVisible.value = true
    await loadResumePreview(target.versionId)
  } catch (e) {
    ElMessage.error(e.message || '加载简历版本失败')
  }
}

// 方法说明：保存/处理：clearResumePreview 相关页面交互。
function clearResumePreview() {
  if (attachmentPreviewUrl.value) {
    URL.revokeObjectURL(attachmentPreviewUrl.value)
  }
  attachmentPreviewUrl.value = ''
  attachmentPreviewType.value = ''
  attachmentPreviewName.value = ''
}

// 方法说明：加载/刷新：loadResumePreview 相关页面交互。
async function loadResumePreview(versionId) {
  clearResumePreview()
  if (!versionId) return
  const version = resumeVersions.value.find((item) => item.versionId === versionId)
  if (!version) return
  resumePreviewLoading.value = true
  try {
    if (version.resumeFileId) {
      const blob = await api.getFileBlob(version.resumeFileId)
      attachmentPreviewUrl.value = URL.createObjectURL(blob)
      attachmentPreviewType.value = blob.type || ''
      attachmentPreviewName.value = version.resumeFileName || '附件简历'
    }
  } catch (e) {
    ElMessage.error(e.message || '加载简历预览失败')
  } finally {
    resumePreviewLoading.value = false
  }
}

// 方法说明：打开/切换：openAttachmentPreview 相关页面交互。
function openAttachmentPreview() {
  if (attachmentPreviewUrl.value) {
    window.open(attachmentPreviewUrl.value, '_blank')
  }
}

// 方法说明：招聘者向候选人索取附件简历。
async function requestResume() {
  if (!selectedId.value || requestingResume.value) return
  let note = ''
  try {
    const result = await ElMessageBox.prompt('可填写说明，候选人会在会话中看到；留空则发送默认说明。', '索取附件简历', {
      inputPlaceholder: '例如：请提供一份带项目经历的附件简历',
      inputType: 'textarea',
      confirmButtonText: '发送索取',
      cancelButtonText: '取消'
    })
    note = result.value || ''
  } catch (e) {
    return
  }
  requestingResume.value = true
  try {
    const message = await api.requestResumeAttachment(selectedId.value, note)
    messages.value.push({ ...message, mine: true })
    await loadConversationsOnly()
    scrollToBottom()
    ElMessage.success('已向候选人索取附件简历')
  } catch (e) {
    ElMessage.error(e.message || '索取附件简历失败')
  } finally {
    requestingResume.value = false
  }
}

// 方法说明：打开/切换：openInterviewDialog 相关页面交互。
function openInterviewDialog() {
  interviewForm.scheduledAt = ''
  interviewForm.durationMin = 60
  interviewForm.locationType = 'ONLINE'
  interviewForm.location = ''
  interviewForm.note = ''
  interviewVisible.value = true
}

// 方法说明：发送/提交：submitInterview 相关页面交互。
async function submitInterview() {
  if (!selectedId.value || !interviewForm.scheduledAt) {
    return ElMessage.warning('请选择面试时间')
  }
  if (interviewForm.locationType !== 'ONLINE' && !interviewForm.location.trim()) {
    return ElMessage.warning('请填写面试地点或联系电话')
  }
  interviewSubmitting.value = true
  try {
    await api.createConversationInterview(selectedId.value, {
      scheduledAt: interviewForm.scheduledAt,
      durationMin: interviewForm.durationMin,
      locationType: interviewForm.locationType,
      location: interviewForm.location,
      note: interviewForm.note
    })
    interviewVisible.value = false
    ElMessage.success('面试邀请已发送，候选人可在面试中查看并确认')
    await loadConversationsOnly()
  } catch (e) {
    ElMessage.error(e.message || '发送面试邀请失败')
  } finally {
    interviewSubmitting.value = false
  }
}

// 方法说明：确认发送选中的附件简历。
async function confirmSendResume() {
  if (!selectedId.value || !resumePickerVersionId.value || sendingResume.value) return
  sendingResume.value = true
  try {
    await api.sendResumeAttachment(selectedId.value, resumePickerVersionId.value)
    ElMessage.success('简历附件已发送')
    resumePickerVisible.value = false
    await loadMessages(selectedId.value, true)
    await loadConversationsOnly()
    scrollToBottom()
  } catch (e) {
    ElMessage.error(e.message || '发送简历失败')
  } finally {
    sendingResume.value = false
  }
}

// 方法说明：定时轮询当前会话消息和会话列表。
async function poll() {
  if (polling || sending.value || !selectedId.value) return
  polling = true
  try {
    await loadMessages(selectedId.value, true)
    await loadConversationsOnly()
  } catch (e) {
    // polling should stay quiet
  } finally {
    polling = false
  }
}

onMounted(async () => {
  await loadAll()
  const queryConversationId = Number(route.query.conversationId || 0)
  if (queryConversationId) {
    const target = conversations.value.find((item) => Number(item.conversationId) === queryConversationId)
    if (target) await selectConversation(target)
  }
  if (auth.role === 'CANDIDATE') {
    try {
      const [profileData, versions] = await Promise.all([
        api.getCandidateProfile(),
        api.getResumeVersions()
      ])
      candidateProfile.value = profileData
      resumeVersions.value = versions || []
    } catch {
      candidateProfile.value = null
    }
  }
  pollTimer = setInterval(poll, 6000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
  clearResumePreview()
})
</script>

<style scoped>
.messages-page {
  padding-bottom: 30px;
}
.chat-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.job-context-label {
  display: inline-block;
  margin-right: 5px;
  padding: 1px 7px;
  border-radius: 999px;
  background: #eef2ff;
  color: #4f46e5;
  font-size: 11px;
  font-weight: 700;
}
.job-context-link {
  margin-left: 8px;
  color: #4f46e5;
  text-decoration: none;
  font-size: 12px;
}
.msg-resume-card.request {
  cursor: default;
}
.resume-picker-layout {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  gap: 16px;
  min-height: 340px;
}
.resume-picker-side {
  border-right: 1px solid #eef0f5;
  padding-right: 14px;
  overflow-y: auto;
  max-height: 480px;
}
.resume-picker-preview {
  min-width: 0;
  max-height: 480px;
  overflow-y: auto;
}
.attachment-preview-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.attachment-preview-frame {
  width: 100%;
  height: 400px;
  border: 1px solid #e5eaf3;
  border-radius: 10px;
  background: #f8fafc;
}
.attachment-preview-image {
  display: block;
  max-width: 100%;
  max-height: 400px;
  margin: 0 auto;
  border: 1px solid #e5eaf3;
  border-radius: 10px;
}
.interview-target {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  margin-bottom: 14px;
  border: 1px solid #eef2f8;
  border-radius: 12px;
  background: #f8fafc;
}
.interview-grid {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 14px;
}
.messages-shell {
  height: calc(100vh - 220px);
  min-height: 560px;
  max-height: 840px;
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 24px;
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}
.conv-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--line-soft);
  background: #fbfcff;
}
.conv-panel-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 18px 20px;
  font-size: 14px;
  font-weight: 700;
  color: #334155;
  border-bottom: 1px solid var(--line-soft);
}
.conv-count {
  display: inline-flex;
  min-width: 22px;
  height: 22px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: #eef2ff;
  color: var(--brand);
  font-size: 11px;
  font-weight: 700;
  padding: 0 7px;
}
.conv-loading {
  padding: 16px;
}
.conv-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px 10px 14px;
}
.conv-empty,
.chat-no-selection,
.chat-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--muted);
  text-align: center;
  padding: 40px 24px;
}
.conv-empty {
  flex: 1;
}
.conv-empty b,
.chat-empty b,
.chat-no-selection b {
  color: #475569;
  font-size: 14px;
}
.conv-empty span,
.chat-empty span,
.chat-no-selection span {
  font-size: 12px;
  line-height: 1.7;
  max-width: 230px;
}
.empty-icon {
  width: 48px;
  height: 48px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 23px;
  color: var(--brand);
  background: #eef2ff;
  margin-bottom: 4px;
}
.conv-item {
  position: relative;
  width: 100%;
  display: flex;
  gap: 11px;
  padding: 12px 11px;
  margin-bottom: 4px;
  border: none;
  border-radius: 16px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease, box-shadow 0.15s ease;
}
.conv-item:hover {
  background: #f5f6ff;
}
.conv-item.active {
  background: linear-gradient(135deg, #eef2ff, #f7f5ff);
  box-shadow: inset 0 0 0 1px #e0e7ff;
}
.conv-avatar {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 15px;
  font-weight: 800;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  box-shadow: 0 6px 14px rgba(99, 102, 241, 0.2);
}
.conv-info {
  min-width: 0;
  flex: 1;
}
.conv-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.conv-name {
  font-size: 13px;
  font-weight: 700;
  color: #1f2937;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.conv-time {
  font-size: 10px;
  color: #94a3b8;
  white-space: nowrap;
}
.conv-job {
  font-size: 11px;
  color: #6b7280;
  margin-top: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.job-off {
  margin-left: 4px;
  color: #b45309;
}
.conv-last {
  font-size: 11px;
  color: #94a3b8;
  margin-top: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.unread-dot {
  position: absolute;
  right: 10px;
  bottom: 12px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #ef4444;
  color: #fff;
  font-size: 10px;
  line-height: 18px;
  text-align: center;
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(239, 68, 68, 0.3);
}
.chat-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background:
    radial-gradient(circle at 90% 10%, rgba(124, 58, 237, 0.05), transparent 30%),
    #f8f9ff;
}
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 22px;
  background: rgba(255, 255, 255, 0.82);
  border-bottom: 1px solid var(--line-soft);
}
.chat-header-left {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}
.chat-name {
  font-size: 14px;
  font-weight: 700;
  color: #1f2937;
}
.chat-sub {
  font-size: 11px;
  color: #94a3b8;
  margin-top: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.chat-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.chat-loading {
  width: 100%;
}
.chat-empty {
  flex: 1;
}
.msg-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 76%;
  align-self: flex-start;
}
.msg-row.mine {
  align-self: flex-end;
  align-items: flex-end;
}
.msg-bubble {
  padding: 11px 15px;
  border-radius: 18px 18px 18px 6px;
  background: #fff;
  border: 1px solid #e7ecf4;
  color: #1f2937;
  line-height: 1.7;
  font-size: 13px;
  white-space: pre-wrap;
  word-break: break-word;
  box-shadow: 0 5px 16px rgba(15, 23, 42, 0.04);
}
.msg-row.mine .msg-bubble {
  background: linear-gradient(135deg, #4f46e5, #6d5ef5);
  color: #fff;
  border: none;
  border-radius: 18px 18px 6px 18px;
  box-shadow: 0 10px 24px rgba(79, 70, 229, 0.22);
}
.msg-meta {
  font-size: 10px;
  color: #94a3b8;
  margin-top: 5px;
}
.chat-compose {
  padding: 14px 20px 16px;
  background: #fff;
  border-top: 1px solid var(--line-soft);
}
.compose-box {
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 11px 12px 9px;
  background: #fff;
  transition: box-shadow 0.15s ease;
}
.compose-box:focus-within {
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.08);
  border-color: #c7d2fe;
}
.compose-box :deep(.el-textarea__inner) {
  box-shadow: none;
  padding: 0;
  background: transparent;
  font-size: 13px;
}
.compose-box :deep(.el-textarea__inner:focus) {
  box-shadow: none;
}
.compose-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 7px;
  color: #94a3b8;
  font-size: 11px;
}
.compose-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.msg-resume-card {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 250px;
  max-width: 100%;
  padding: 12px 14px;
  border: 1px solid #dfe5ff;
  border-radius: 16px;
  background: #fff;
  cursor: pointer;
  text-align: left;
  box-shadow: 0 5px 16px rgba(15, 23, 42, 0.04);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.msg-resume-card:hover {
  border-color: #a5b4fc;
  box-shadow: 0 8px 22px rgba(79, 70, 229, 0.12);
}
.msg-resume-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #eef2ff;
  color: #4f46e5;
  flex-shrink: 0;
}
.msg-resume-text {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.msg-resume-text b {
  font-size: 13px;
  color: #1f2937;
}
.msg-resume-text span {
  font-size: 11px;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.msg-resume-action {
  margin-left: auto;
  padding-left: 10px;
  font-size: 12px;
  color: #4f46e5;
  flex-shrink: 0;
}
.resume-picker-list {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
  width: 100%;
}
.resume-picker-list :deep(.el-radio) {
  height: auto;
  padding: 10px 12px;
  border: 1px solid #e7ecf4;
  border-radius: 10px;
  margin-right: 0;
}
.resume-picker-name {
  font-weight: 600;
  margin-right: 8px;
}
.message-resume-head h3 {
  margin: 0 0 4px;
}
.message-resume-section {
  margin-top: 14px;
}
.message-resume-section p {
  margin: 6px 0 0;
  white-space: pre-wrap;
  line-height: 1.7;
  color: #4b5162;
  font-size: 13px;
}
.message-resume-item {
  padding: 8px 10px;
  margin-top: 8px;
  border-radius: 10px;
  background: #f8fafc;
}
.message-resume-item-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
}
.chat-no-selection {
  flex: 1;
}
@media (max-width: 1000px) {
  .messages-shell {
    grid-template-columns: 1fr;
    height: auto;
  }
  .conv-panel {
    border-right: none;
    border-bottom: 1px solid var(--line-soft);
    max-height: 300px;
  }
  .chat-panel {
    min-height: 520px;
  }
}
</style>
