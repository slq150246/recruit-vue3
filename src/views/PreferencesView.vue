<!--
  文件说明：求职偏好：期望岗位、城市、行业、薪资、工作方式和用工接受度。
  依赖接口：getPreferences、updatePreferences。
  关键方法：load、save。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="page" style="max-width: 860px">
    <div class="page-head">
      <div>
        <h2 class="page-title">求职偏好</h2>
        <div class="muted">偏好会直接影响推荐结果，保存后刷新岗位列表即可生效。</div>
      </div>
      <el-button @click="$router.push('/jobs')">去看岗位</el-button>
    </div>

    <el-card shadow="never">
      <el-alert type="warning" :closable="false" show-icon style="margin-bottom: 14px"
                title="以下带 * 的偏好为必填项"
                description="期望标准岗位（最多 3 个）、期望行业、期望城市全部填写后，系统才允许投递并开启匹配推荐。" />
      <el-form :model="form" label-width="150px">
        <el-form-item label="期望标准岗位" required>
          <el-select v-model="form.expectedTitles" multiple filterable collapse-tags :multiple-limit="3"
                     placeholder="选择期望标准岗位（最多 3 个）" style="width: 100%">
            <el-option v-for="position in dictionary.jobPositionNames" :key="position"
                       :label="position" :value="position" />
          </el-select>
        </el-form-item>
        <el-form-item label="期望行业" required>
          <el-select v-model="form.expectedIndustries" multiple filterable collapse-tags
                     placeholder="选择期望行业（可多选）" style="width: 100%">
            <el-option v-for="industry in dictionary.industries" :key="industry"
                       :label="industry" :value="industry" />
          </el-select>
        </el-form-item>
        <el-form-item label="期望城市" required>
          <CitySelect v-model="form.cities" multiple placeholder="可多选期望城市" style="width: 100%" />
        </el-form-item>
        <el-form-item label="期望月薪">
          <el-input-number v-model="form.salaryMin" :min="0" :step="1000" :controls="false" placeholder="最低" style="width: 150px" />
          <span style="margin: 0 8px">-</span>
          <el-input-number v-model="form.salaryMax" :min="0" :step="1000" :controls="false" placeholder="最高" style="width: 150px" />
          <span class="muted" style="margin-left: 8px">元/月</span>
        </el-form-item>
        <el-form-item label="工作方式">
          <el-checkbox-group v-model="form.workModes">
            <el-checkbox value="ONSITE">现场办公</el-checkbox>
            <el-checkbox value="HYBRID">混合办公</el-checkbox>
            <el-checkbox value="REMOTE">远程办公</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="用工形式接受度">
          <div style="display: flex; flex-direction: column; gap: 6px">
            <el-switch v-model="form.acceptOutsourcing" active-text="接受外包/驻场" />
            <el-switch v-model="form.acceptDispatch" active-text="接受劳务派遣" />
            <el-switch v-model="form.acceptHeadhunter" active-text="接受猎头/代招" />
            <span class="muted">三个都关闭时，等同于只看直招。平台会直接过滤，而非仅降权。</span>
          </div>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" @click="save">保存偏好</el-button>
          <el-button @click="load">恢复</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import * as api from '../api'
import CitySelect from '../components/CitySelect.vue'
import { useDictionaryStore } from '../stores/dictionary'

const dictionary = useDictionaryStore()
const saving = ref(false)
const excludeCompanyIds = ref([])
const form = reactive({
  expectedTitles: [],
  expectedIndustries: [],
  cities: [],
  salaryMin: null,
  salaryMax: null,
  workModes: [],
  acceptOutsourcing: true,
  acceptDispatch: true,
  acceptHeadhunter: true
})

// 方法说明：加载当前页数据；支持重置或分页追加，并处理加载状态。
async function load() {
  try {
    const data = await api.getPreferences()
    form.expectedTitles = Array.isArray(data.expectedTitles) ? data.expectedTitles : []
    form.expectedIndustries = Array.isArray(data.expectedIndustries) ? data.expectedIndustries : []
    form.cities = Array.isArray(data.cities) ? data.cities : []
    form.salaryMin = data.salaryMin
    form.salaryMax = data.salaryMax
    form.workModes = Array.isArray(data.workModes) ? data.workModes : []
    form.acceptOutsourcing = data.acceptOutsourcing !== false
    form.acceptDispatch = data.acceptDispatch !== false
    form.acceptHeadhunter = data.acceptHeadhunter !== false
    excludeCompanyIds.value = Array.isArray(data.excludeCompanyIds) ? data.excludeCompanyIds : []
  } catch (e) {
    ElMessage.error(e.message || '加载偏好失败')
  }
}

// 方法说明：保存/处理：save 相关页面交互。
async function save() {
  const missing = []
  if (!form.expectedTitles.length) missing.push('期望标准岗位')
  if (form.expectedTitles.length > 3) {
    ElMessage.warning('期望标准岗位最多选择 3 个')
    return
  }
  if (!form.expectedIndustries.length) missing.push('期望行业')
  if (!form.cities.length) missing.push('期望城市')
  if (missing.length) {
    ElMessage.warning(`请完善必填项：${missing.join('、')}`)
    return
  }
  if (form.salaryMin != null && form.salaryMax != null && form.salaryMin > form.salaryMax) {
    ElMessage.warning('期望薪资下限不能大于上限')
    return
  }
  saving.value = true
  try {
    await api.updatePreferences({
      expectedTitles: form.expectedTitles,
      expectedIndustries: form.expectedIndustries,
      cities: form.cities,
      salaryMin: form.salaryMin,
      salaryMax: form.salaryMax,
      workModes: form.workModes,
      acceptOutsourcing: form.acceptOutsourcing,
      acceptDispatch: form.acceptDispatch,
      acceptHeadhunter: form.acceptHeadhunter,
      excludeCompanyIds: excludeCompanyIds.value
    })
    ElMessage.success('偏好已保存')
  } catch (e) {
    ElMessage.error(e.message || '保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await dictionary.load()
  load()
})
</script>
