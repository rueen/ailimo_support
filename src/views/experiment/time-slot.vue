<template>
  <div class="experiment-time-slot-container">
    <div class="action-bar">
      <a-button
        v-if="userStore.hasPermission('experiment_time_slot:create')"
        type="primary"
        @click="handleAdd"
      >
        <PlusOutlined />
        新增时间段
      </a-button>
    </div>

    <a-table
      :columns="columns"
      :data-source="tableData"
      :loading="loading"
      :pagination="false"
      row-key="id"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'display_time'">
          {{ record.display_time || `${record.start_time}-${record.end_time}` }}
        </template>
        <template v-else-if="column.key === 'weekday'">
          {{ formatCharge(record.weekday_charge_type, record.weekday_fee, record.weekday_hourly_rate) }}
        </template>
        <template v-else-if="column.key === 'weekend'">
          {{ formatCharge(record.weekend_charge_type, record.weekend_fee, record.weekend_hourly_rate) }}
        </template>
        <template v-else-if="column.key === 'status'">
          <a-badge
            :status="record.status === 1 ? 'success' : 'default'"
            :text="record.status === 1 ? '启用' : '禁用'"
          />
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button
              v-if="userStore.hasPermission('experiment_time_slot:update')"
              type="link"
              size="small"
              @click="handleEdit(record)"
            >
              编辑
            </a-button>
            <a-popconfirm
              v-if="userStore.hasPermission('experiment_time_slot:delete')"
              title="确定删除该时间段吗？"
              @confirm="handleDelete(record)"
            >
              <a-button type="link" danger size="small">
                删除
              </a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <!-- 新增/编辑对话框 -->
    <a-modal
      v-model:open="modalVisible"
      :title="modalTitle"
      :width="600"
      @ok="handleSubmit"
      @cancel="handleCancel"
    >
      <a-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-form-item label="开始时间" name="start_time">
          <a-time-picker
            v-model:value="formData.start_time"
            format="HH:mm"
            :value-format="'HH:mm:ss'"
            placeholder="请选择开始时间"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="结束时间" name="end_time">
          <a-time-picker
            v-model:value="formData.end_time"
            format="HH:mm"
            :value-format="'HH:mm:ss'"
            placeholder="请选择结束时间"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="描述" name="description">
          <a-textarea
            v-model:value="formData.description"
            :rows="3"
            placeholder="请输入描述信息（如：上午时段、下午时段等）"
          />
        </a-form-item>
        <a-form-item label="排序" name="sort_order">
          <a-input-number
            v-model:value="formData.sort_order"
            :min="0"
            :max="1000"
            placeholder="排序值越小越靠前"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="状态" name="status">
          <a-radio-group v-model:value="formData.status">
            <a-radio :value="1">启用</a-radio>
            <a-radio :value="0">禁用</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-divider>工作日加班</a-divider>
        <a-form-item label="计费方式">
          <a-select v-model:value="formData.weekday_charge_type" :options="chargeOptions" />
        </a-form-item>
        <a-form-item v-if="needsFee(formData.weekday_charge_type)" label="每次金额">
          <a-input-number v-model:value="formData.weekday_fee" :min="0" :precision="2" style="width: 100%" />
        </a-form-item>
        <a-form-item v-if="needsRate(formData.weekday_charge_type)" label="小时单价">
          <a-input-number v-model:value="formData.weekday_hourly_rate" :min="0" :precision="2" style="width: 100%" />
        </a-form-item>
        <a-divider>周末加班</a-divider>
        <a-form-item label="计费方式">
          <a-select v-model:value="formData.weekend_charge_type" :options="chargeOptions" />
        </a-form-item>
        <a-form-item v-if="needsFee(formData.weekend_charge_type)" label="每次金额">
          <a-input-number v-model:value="formData.weekend_fee" :min="0" :precision="2" style="width: 100%" />
        </a-form-item>
        <a-form-item v-if="needsRate(formData.weekend_charge_type)" label="小时单价">
          <a-input-number v-model:value="formData.weekend_hourly_rate" :min="0" :precision="2" style="width: 100%" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined } from '@ant-design/icons-vue'
import {
  getExperimentTimeSlotList,
  createExperimentTimeSlot,
  updateExperimentTimeSlot,
  deleteExperimentTimeSlot
} from '@/api/experiment'
import { useUserStore } from '@/store'

const userStore = useUserStore()

const loading = ref(false)
const tableData = ref([])

const columns = [
  { title: '时间段', key: 'display_time', width: 150 },
  { title: '开始时间', dataIndex: 'start_time', width: 120 },
  { title: '结束时间', dataIndex: 'end_time', width: 120 },
  { title: '描述', dataIndex: 'description', ellipsis: true },
  { title: '工作日加班', key: 'weekday', width: 160 },
  { title: '周末加班', key: 'weekend', width: 180 },
  { title: '排序', dataIndex: 'sort_order', width: 80 },
  { title: '状态', key: 'status', width: 100 },
  { title: '操作', key: 'action', fixed: 'right', width: 200 }
]

const fetchTableData = async () => {
  try {
    loading.value = true
    const res = await getExperimentTimeSlotList()
    tableData.value = res.data
  } catch (error) {
    console.error('获取时间段列表失败：', error)
  } finally {
    loading.value = false
  }
}

// ========== 新增/编辑 ==========

const modalVisible = ref(false)
const modalTitle = ref('新增时间段')
const formRef = ref()
const chargeOptions = [
  { label: '不计', value: 0 },
  { label: '按次', value: 1 },
  { label: '按小时', value: 2 },
  { label: '按次加小时', value: 3 }
]

/**
 * 该计费方式是否需要每次金额
 * @param {number} type
 * @returns {boolean}
 */
const needsFee = (type) => type === 1 || type === 3

/**
 * 该计费方式是否需要小时单价
 * @param {number} type
 * @returns {boolean}
 */
const needsRate = (type) => type === 2 || type === 3

/**
 * 列表中的加班标准文案
 * @param {number} type
 * @param {number|null} fee
 * @param {number|null} rate
 * @returns {string}
 */
const formatCharge = (type, fee, rate) => {
  const money = (value) => (value === null || value === undefined || value === '' ? '-' : `¥${Number(value).toFixed(2)}`)
  if (Number(type) === 1) return `按次 ${money(fee)}`
  if (Number(type) === 2) return `按小时 ${money(rate)}`
  if (Number(type) === 3) return `按次加小时 ${money(fee)} + ${money(rate)}/小时`
  return '不计'
}

const emptyCharge = () => ({
  weekday_charge_type: 0,
  weekday_fee: null,
  weekday_hourly_rate: null,
  weekend_charge_type: 0,
  weekend_fee: null,
  weekend_hourly_rate: null
})

const formData = reactive({
  id: null,
  start_time: null,
  end_time: null,
  description: '',
  sort_order: 0,
  status: 1,
  ...emptyCharge()
})

const formRules = {
  start_time: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  end_time: [{ required: true, message: '请选择结束时间', trigger: 'change' }]
}

const handleAdd = () => {
  modalTitle.value = '新增时间段'
  modalVisible.value = true
  formRef.value?.resetFields()
  Object.assign(formData, {
    id: null,
    start_time: null,
    end_time: null,
    description: '',
    sort_order: 0,
    status: 1,
    ...emptyCharge()
  })
}

const handleEdit = (record) => {
  modalTitle.value = '编辑时间段'
  modalVisible.value = true
  Object.assign(formData, {
    id: record.id,
    start_time: record.start_time,
    end_time: record.end_time,
    description: record.description,
    sort_order: record.sort_order,
    status: record.status,
    weekday_charge_type: Number(record.weekday_charge_type) || 0,
    weekday_fee: record.weekday_fee === null ? null : Number(record.weekday_fee),
    weekday_hourly_rate: record.weekday_hourly_rate === null ? null : Number(record.weekday_hourly_rate),
    weekend_charge_type: Number(record.weekend_charge_type) || 0,
    weekend_fee: record.weekend_fee === null ? null : Number(record.weekend_fee),
    weekend_hourly_rate: record.weekend_hourly_rate === null ? null : Number(record.weekend_hourly_rate)
  })
}

/**
 * 按次、按小时需要对应金额，0 有效，留空无效
 * @param {number} type
 * @param {number|null} fee
 * @param {number|null} rate
 * @param {string} label
 * @returns {string|null}
 */
const chargeError = (type, fee, rate, label) => {
  if (needsFee(type) && (fee === null || fee === undefined || fee === '')) return `请填写${label}每次金额`
  if (needsRate(type) && (rate === null || rate === undefined || rate === '')) return `请填写${label}小时单价`
  return null
}

const handleSubmit = async () => {
  try {
    await formRef.value.validate()
    if (formData.start_time && formData.end_time && formData.start_time >= formData.end_time) {
      message.error('结束时间必须大于开始时间')
      return
    }
    const error = chargeError(formData.weekday_charge_type, formData.weekday_fee, formData.weekday_hourly_rate, '工作日')
      || chargeError(formData.weekend_charge_type, formData.weekend_fee, formData.weekend_hourly_rate, '周末')
    if (error) {
      message.warning(error)
      return
    }
    const data = {
      start_time: formData.start_time,
      end_time: formData.end_time,
      description: formData.description,
      sort_order: formData.sort_order,
      status: formData.status,
      weekday_charge_type: formData.weekday_charge_type,
      weekday_fee: formData.weekday_fee,
      weekday_hourly_rate: formData.weekday_hourly_rate,
      weekend_charge_type: formData.weekend_charge_type,
      weekend_fee: formData.weekend_fee,
      weekend_hourly_rate: formData.weekend_hourly_rate
    }
    
    if (formData.id) {
      await updateExperimentTimeSlot(formData.id, data)
      message.success('更新成功')
    } else {
      await createExperimentTimeSlot(data)
      message.success('创建成功')
    }
    
    modalVisible.value = false
    fetchTableData()
  } catch (error) {
    console.error('提交失败：', error)
  }
}

const handleCancel = () => {
  formRef.value?.resetFields()
}

const handleDelete = async (record) => {
  try {
    await deleteExperimentTimeSlot(record.id)
    message.success('删除成功')
    fetchTableData()
  } catch (error) {
    console.error('删除失败：', error)
  }
}

// ========== 初始化 ==========

onMounted(() => {
  fetchTableData()
})
</script>

<style lang="less" scoped>
.experiment-time-slot-container {
  .action-bar {
    margin-bottom: 16px;
  }
}
</style>
