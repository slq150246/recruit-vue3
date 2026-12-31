<!--
  文件说明：结构化简历展示卡片：基本信息、教育、工作、项目和技能。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="resume-document">
    <div v-if="showHeader" class="resume-head">
      <div>
        <div class="resume-name">
          {{ basic?.realName || basic?.candidateName || '候选人' }}
          <el-tag v-if="anonymous" size="small" type="info" effect="light">匿名</el-tag>
        </div>
        <div class="resume-title">{{ document?.title || '在线简历' }}</div>
      </div>
    </div>
    <div v-else-if="document?.title" class="resume-title resume-title-inline">{{ document.title }}</div>

    <div class="meta-grid">
      <div v-if="basic?.currentCity" class="meta-item">
        <span>所在城市</span>
        <b>{{ basic.currentCity }}</b>
      </div>
      <div v-if="basic?.workYears != null" class="meta-item">
        <span>工作年限</span>
        <b>{{ Number(basic.workYears).toFixed(1) }} 年</b>
      </div>
      <div v-if="basic?.education" class="meta-item">
        <span>学历 / 专业</span>
        <b>{{ basic.education }}<template v-if="basic.major"> / {{ basic.major }}</template></b>
      </div>
      <div v-if="basic?.currentCompany" class="meta-item">
        <span>当前公司</span>
        <b>{{ basic.currentCompany }}</b>
      </div>
      <div v-if="basic?.jobIntent" class="meta-item">
        <span>求职意向</span>
        <b>{{ basic.jobIntent }}</b>
      </div>
      <div v-if="basic?.lastActiveAt" class="meta-item">
        <span>最近活跃</span>
        <b>{{ formatDate(basic.lastActiveAt) }}</b>
      </div>
    </div>

    <section v-if="document?.selfEvaluation" class="resume-section">
      <h4>自我评价</h4>
      <p class="section-text">{{ document.selfEvaluation }}</p>
    </section>

    <section v-if="(document?.education || []).length" class="resume-section">
      <h4>教育经历</h4>
      <div v-for="(item, index) in document.education" :key="`edu-${index}`" class="entry-card">
        <div class="entry-top">
          <div>
            <b>{{ item.school || '学校未填' }}</b>
            <span class="entry-sub">{{ item.degree }}<template v-if="item.major"> · {{ item.major }}</template></span>
          </div>
          <span class="date-pill">{{ item.startDate || '?' }} - {{ item.endDate || '至今' }}</span>
        </div>
        <div v-if="item.fullTime" class="entry-tag">全日制</div>
        <p v-if="item.description">{{ item.description }}</p>
      </div>
    </section>

    <section v-if="(document?.experience || []).length" class="resume-section">
      <h4>工作经历</h4>
      <div v-for="(item, index) in document.experience" :key="`exp-${index}`" class="entry-card">
        <div class="entry-top">
          <div>
            <b>{{ item.company || '公司未填' }}</b>
            <span class="entry-sub">{{ item.title || '职位未填' }}<template v-if="item.industry"> · {{ item.industry }}</template></span>
          </div>
          <span class="date-pill">{{ item.startDate || '?' }} - {{ item.current ? '至今' : (item.endDate || '?') }}</span>
        </div>
        <p v-if="item.description">{{ item.description }}</p>
        <p v-if="item.achievements" class="achievement"><b>业绩成果：</b>{{ item.achievements }}</p>
      </div>
    </section>

    <section v-if="(document?.projects || []).length" class="resume-section">
      <h4>项目经历</h4>
      <div v-for="(item, index) in document.projects" :key="`project-${index}`" class="entry-card">
        <div class="entry-top">
          <div>
            <b>{{ item.name || '项目名称未填' }}</b>
            <span class="entry-sub">{{ item.role }}</span>
          </div>
          <span class="date-pill">{{ item.startDate || '?' }} - {{ item.endDate || '?' }}</span>
        </div>
        <div v-if="item.techStack" class="tech-line">技术栈：{{ item.techStack }}</div>
        <p v-if="item.description">{{ item.description }}</p>
      </div>
    </section>

    <section v-if="(document?.certificates || []).length" class="resume-section">
      <h4>证书</h4>
      <div v-for="(item, index) in document.certificates" :key="`cert-${index}`" class="entry-card">
        <div class="entry-top">
          <div>
            <b>{{ item.name || '证书名称未填' }}</b>
            <span class="entry-sub">{{ item.issuer }}</span>
          </div>
          <span class="date-pill">{{ item.date }}</span>
        </div>
        <div v-if="item.credential" class="tech-line">证书编号：{{ item.credential }}</div>
      </div>
    </section>

    <section v-if="(skills || []).length" class="resume-section">
      <h4>技能标签</h4>
      <div class="skill-tags">
        <el-tag v-for="skill in skills" :key="skill" effect="plain">{{ skill }}</el-tag>
      </div>
    </section>

    <div v-if="!hasContent" class="empty-resume">暂未维护在线简历内容</div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatDate } from '../utils/labels'

const props = defineProps({
  basic: { type: Object, default: () => ({}) },
  document: { type: Object, default: null },
  skills: { type: Array, default: () => [] },
  showHeader: { type: Boolean, default: true },
  anonymous: { type: Boolean, default: false }
})

const hasContent = computed(() => Boolean(
  props.document && (
    props.document.title || props.document.selfEvaluation ||
    (props.document.education || []).length || (props.document.experience || []).length ||
    (props.document.projects || []).length || (props.document.certificates || []).length
  )
))
</script>

<style scoped>
.resume-document { color: #2d3140; }
.resume-head { display: flex; justify-content: space-between; gap: 14px; align-items: flex-start; margin-bottom: 16px; }
.resume-name { display: flex; align-items: center; gap: 8px; font-size: 20px; font-weight: 700; color: #1f2937; }
.resume-title { margin-top: 6px; font-size: 14px; color: #64748b; }
.resume-title-inline { margin: 0 0 14px; font-size: 15px; font-weight: 600; color: #334155; }
.meta-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 20px; }
.meta-item { padding: 11px 12px; border-radius: 12px; background: #f7f9fd; border: 1px solid #edf1f8; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.meta-item span { font-size: 11px; color: #94a3b8; }
.meta-item b { font-size: 13px; font-weight: 600; color: #334155; white-space: normal; overflow-wrap: anywhere; word-break: break-word; line-height: 1.45; }
.resume-section { margin-top: 20px; }
.resume-section h4 { margin: 0 0 10px; font-size: 14px; color: #334155; padding-left: 9px; border-left: 3px solid #6366f1; }
.section-text { margin: 0; line-height: 1.75; white-space: pre-wrap; color: #4b5162; font-size: 13px; }
.entry-card { padding: 12px 14px; margin-bottom: 10px; border-radius: 14px; background: #fff; border: 1px solid #e9edf5; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.03); }
.entry-card:last-child { margin-bottom: 0; }
.entry-top { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
.entry-top b { font-size: 13px; color: #1f2937; }
.entry-sub { margin-left: 8px; font-size: 12px; color: #64748b; }
.date-pill { flex-shrink: 0; padding: 3px 8px; border-radius: 999px; background: #eef2ff; color: #4f46e5; font-size: 11px; white-space: nowrap; }
.entry-tag { display: inline-block; margin-top: 6px; padding: 2px 7px; border-radius: 6px; background: #ecfdf5; color: #047857; font-size: 11px; }
.entry-card p { margin: 8px 0 0; white-space: pre-wrap; line-height: 1.7; color: #4b5162; font-size: 12px; }
.achievement { color: #0f766e; }
.tech-line { margin-top: 8px; padding: 6px 8px; border-radius: 8px; background: #f8fafc; color: #64748b; font-size: 12px; }
.skill-tags { display: flex; flex-wrap: wrap; gap: 8px; }
.empty-resume { padding: 20px; text-align: center; color: #94a3b8; font-size: 13px; border: 1px dashed #dfe5ee; border-radius: 12px; }
@media (max-width: 700px) {
  .meta-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .entry-top { flex-direction: column; }
}
</style>
