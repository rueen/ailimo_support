<template>
  <div class="experiment-price-container">
    <div class="search-form">
      <a-form layout="inline" :model="searchForm">
        <a-form-item label="操作内容">
          <a-select
            v-model:value="searchForm.operation_content_id"
            placeholder="选择操作内容"
            allow-clear
            show-search
            option-filter-prop="name"
            style="width: 180px"
            :options="contentOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="动物类型">
          <a-select
            v-model:value="searchForm.animal_type_id"
            placeholder="选择动物类型"
            allow-clear
            show-search
            option-filter-prop="name"
            style="width: 160px"
            :options="animalTypeOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch">
              <SearchOutlined />
              查询
            </a-button>
            <a-button @click="handleReset">
              <ReloadOutlined />
              重置
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </div>

    <div class="action-bar">
      <a-button v-if="userStore.hasPermission('experiment_price:create')" type="primary" @click="handleAdd">
        <PlusOutlined />
        新增价格
      </a-button>
    </div>

    <a-table
      :columns="columns"
      :data-source="tableData"
      :loading="loading"
      :pagination="pagination"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'price'">
          {{ record.price === null || record.price === undefined ? '询价' : `¥${Number(record.price).toFixed(2)}/${record.unit_label || '只'}` }}
        </template>
        <template v-else-if="column.key === 'min_quantity'">
          {{ record.min_quantity || '不抬底' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button
              v-if="userStore.hasPermission('experiment_price:update')"
              type="link"
              size="small"
              @click="handleEdit(record)"
            >
              编辑
            </a-button>
            <a-popconfirm
              v-if="userStore.hasPermission('experiment_price:delete')"
              title="确定删除该价格吗？已有订单不受影响"
              @confirm="handleDelete(record)"
            >
              <a-button type="link" danger size="small">删除</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="modalVisible"
      :title="modalTitle"
      :confirm-loading="submitting"
      @ok="handleSubmit"
      @cancel="handleCancel"
    >
      <a-form ref="formRef" :model="formData" :rules="formRules" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="操作内容" name="operation_content_id">
          <a-select
            v-model:value="formData.operation_content_id"
            placeholder="请选择操作内容"
            show-search
            option-filter-prop="name"
            :options="contentOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="动物类型" name="animal_type_id">
          <a-select
            v-model:value="formData.animal_type_id"
            placeholder="请选择动物类型"
            show-search
            option-filter-prop="name"
            :options="animalTypeOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="单价" name="price">
          <a-input-number v-model:value="formData.price" :min="0" :precision="2" style="width: 100%" placeholder="不填表示询价" />
        </a-form-item>
        <a-form-item label="单位" name="unit_label">
          <a-input v-model:value="formData.unit_label" placeholder="如 次/只、只、每样品" />
        </a-form-item>
        <a-form-item label="最低计费数量" name="min_quantity">
          <a-input-number v-model:value="formData.min_quantity" :min="1" :precision="0" style="width: 100%" placeholder="不填表示不抬底" />
          <div class="price-hint">例如不足 10 只按 10 只计费，这里填 10。</div>
        </a-form-item>
        <a-form-item label="备注" name="price_note">
          <a-textarea v-model:value="formData.price_note" :rows="3" placeholder="麻醉另计、自备试剂等，不计入金额" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import {
  getExperimentPriceList,
  createExperimentPrice,
  updateExperimentPrice,
  deleteExperimentPrice,
  getOperationContentOptions
} from '@/api/experiment'
import { getAnimalTypeOptions } from '@/api/config'
import { useUserStore } from '@/store'

const userStore = useUserStore()
const loading = ref(false)
const submitting = ref(false)
const tableData = ref([])
const contentOptions = ref([])
const animalTypeOptions = ref([])
const searchForm = reactive({ operation_content_id: undefined, animal_type_id: undefined })
const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showTotal: (total) => `共 ${total} 条记录`
})
const columns = [
  { title: '操作内容', dataIndex: ['operation_content', 'name'] },
  { title: '动物类型', dataIndex: ['animal_type', 'name'] },
  { title: '单价', key: 'price' },
  { title: '最低计费数量', key: 'min_quantity', width: 140 },
  { title: '备注', dataIndex: 'price_note', ellipsis: true },
  { title: '操作', key: 'action', width: 140 }
]

/**
 * 加载价格列表
 */
const fetchTableData = async () => {
  loading.value = true
  try {
    const res = await getExperimentPriceList({
      page: pagination.current,
      pageSize: pagination.pageSize,
      ...searchForm
    })
    tableData.value = res.data.list
    pagination.total = res.data.total
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.current = 1
  fetchTableData()
}

const handleReset = () => {
  searchForm.operation_content_id = undefined
  searchForm.animal_type_id = undefined
  handleSearch()
}

const handleTableChange = (pag) => {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  fetchTableData()
}

const modalVisible = ref(false)
const modalTitle = ref('新增价格')
const formRef = ref()
const formData = reactive({
  id: null,
  operation_content_id: undefined,
  animal_type_id: undefined,
  price: null,
  unit_label: '',
  min_quantity: null,
  price_note: ''
})
const formRules = {
  operation_content_id: [{ required: true, message: '请选择操作内容' }],
  animal_type_id: [{ required: true, message: '请选择动物类型' }]
}

const resetForm = () => {
  Object.assign(formData, {
    id: null,
    operation_content_id: undefined,
    animal_type_id: undefined,
    price: null,
    unit_label: '',
    min_quantity: null,
    price_note: ''
  })
}

const handleAdd = () => {
  modalTitle.value = '新增价格'
  resetForm()
  modalVisible.value = true
}

const handleEdit = (record) => {
  modalTitle.value = '编辑价格'
  Object.assign(formData, {
    id: record.id,
    operation_content_id: record.operation_content_id,
    animal_type_id: record.animal_type_id,
    price: record.price === null ? null : Number(record.price),
    unit_label: record.unit_label || '',
    min_quantity: record.min_quantity,
    price_note: record.price_note || ''
  })
  modalVisible.value = true
}

const handleSubmit = async () => {
  await formRef.value.validate()
  submitting.value = true
  try {
    const payload = {
      operation_content_id: formData.operation_content_id,
      animal_type_id: formData.animal_type_id,
      price: formData.price,
      unit_label: formData.unit_label,
      min_quantity: formData.min_quantity,
      price_note: formData.price_note
    }
    if (formData.id) {
      await updateExperimentPrice(formData.id, payload)
      message.success('更新成功')
    } else {
      await createExperimentPrice(payload)
      message.success('创建成功')
    }
    modalVisible.value = false
    fetchTableData()
  } finally {
    submitting.value = false
  }
}

const handleCancel = () => {
  formRef.value?.resetFields()
}

const handleDelete = async (record) => {
  await deleteExperimentPrice(record.id)
  message.success('删除成功')
  fetchTableData()
}

onMounted(async () => {
  const [contents, types] = await Promise.all([
    getOperationContentOptions(),
    getAnimalTypeOptions()
  ])
  contentOptions.value = contents.data || []
  animalTypeOptions.value = types.data || []
  fetchTableData()
})
</script>

<style lang="less" scoped>
.experiment-price-container {
  .search-form,
  .action-bar {
    margin-bottom: 16px;
  }

  .price-hint {
    margin-top: 4px;
    color: #999;
    font-size: 12px;
  }
}
</style>
