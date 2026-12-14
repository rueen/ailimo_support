<template>
  <div class="animal-price-container">
    <div class="search-form">
      <a-form layout="inline" :model="searchForm">
        <a-form-item label="品牌">
          <a-select
            v-model:value="searchForm.brand_id"
            placeholder="选择品牌"
            allow-clear
            style="width: 160px"
            :options="brandOptions"
            :field-names="{ label: 'name', value: 'id' }"
            @change="handleSearchBrandChange"
          />
        </a-form-item>
        <a-form-item label="品系">
          <a-select
            v-model:value="searchForm.variety_id"
            placeholder="选择品系"
            allow-clear
            show-search
            option-filter-prop="name"
            style="width: 180px"
            :options="searchVarietyOptions"
            :field-names="{ label: 'name', value: 'id' }"
            :disabled="!searchForm.brand_id"
          />
        </a-form-item>
        <a-form-item label="规格">
          <a-select
            v-model:value="searchForm.specification_id"
            placeholder="选择规格"
            allow-clear
            show-search
            option-filter-prop="name"
            style="width: 160px"
            :options="specificationOptions"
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
      <a-button
        v-if="userStore.hasPermission('animal_price:create')"
        type="primary"
        @click="handleAdd"
      >
        <PlusOutlined />
        新增价格
      </a-button>
    </div>

    <a-table
      :columns="columns"
      :data-source="tableData"
      :loading="loading"
      :pagination="pagination"
      :scroll="{ x: 1100 }"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'price'">
          {{ formatCatalogPrice(record) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button
              v-if="userStore.hasPermission('animal_price:update')"
              type="link"
              size="small"
              @click="handleEdit(record)"
            >
              编辑
            </a-button>
            <a-popconfirm
              v-if="userStore.hasPermission('animal_price:delete')"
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
      <a-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-form-item label="品牌" name="brand_id">
          <a-select
            v-model:value="formData.brand_id"
            placeholder="请选择品牌"
            :options="brandOptions"
            :field-names="{ label: 'name', value: 'id' }"
            @change="handleFormBrandChange"
          />
        </a-form-item>
        <a-form-item label="品系" name="variety_id">
          <a-select
            v-model:value="formData.variety_id"
            placeholder="请先选择品牌"
            show-search
            option-filter-prop="name"
            :options="formVarietyOptions"
            :field-names="{ label: 'name', value: 'id' }"
            :disabled="!formData.brand_id"
          />
        </a-form-item>
        <a-form-item label="规格" name="specification_id">
          <a-select
            v-model:value="formData.specification_id"
            placeholder="请选择规格"
            show-search
            option-filter-prop="name"
            :options="specificationOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="按雌雄分别定价">
          <a-switch v-model:checked="formData.split_by_gender" />
          <div class="price-hint">关闭时，雌性、雄性和不限都使用下面的单价。打开后分别填写雌雄单价。</div>
        </a-form-item>
        <a-form-item v-if="!formData.split_by_gender" label="单价" name="price">
          <a-input-number
            v-model:value="formData.price"
            :min="0"
            :max="99999999"
            :precision="2"
            addon-before="¥"
            addon-after="/只"
            placeholder="不填表示询价"
            style="width: 100%"
          />
        </a-form-item>
        <template v-else>
          <a-form-item label="雌性单价" name="female_price">
            <a-input-number
              v-model:value="formData.female_price"
              :min="0"
              :max="99999999"
              :precision="2"
              addon-before="¥"
              addon-after="/只"
              placeholder="不填表示该性别询价"
              style="width: 100%"
            />
          </a-form-item>
          <a-form-item label="雄性单价" name="male_price">
            <a-input-number
              v-model:value="formData.male_price"
              :min="0"
              :max="99999999"
              :precision="2"
              addon-before="¥"
              addon-after="/只"
              placeholder="不填表示该性别询价"
              style="width: 100%"
            />
          </a-form-item>
        </template>
        <a-form-item label="价格备注" name="price_note">
          <a-textarea
            v-model:value="formData.price_note"
            :maxlength="200"
            :rows="2"
            placeholder="如周龄加价说明，不参与自动计价"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { SearchOutlined, ReloadOutlined, PlusOutlined } from '@ant-design/icons-vue'
import {
  getAnimalPriceList,
  createAnimalPrice,
  updateAnimalPrice,
  deleteAnimalPrice,
  getAnimalBrandOptions,
  getAnimalVarietyOptions,
  getAnimalSpecificationOptions
} from '@/api/animal'
import { formatAnimalPrice } from '@/utils/price'
import { useUserStore } from '@/store'

const userStore = useUserStore()

const searchForm = reactive({
  brand_id: undefined,
  variety_id: undefined,
  specification_id: undefined
})

const brandOptions = ref([])
const specificationOptions = ref([])
const searchVarietyOptions = ref([])
const formVarietyOptions = ref([])

const loading = ref(false)
const tableData = ref([])
const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showTotal: (total) => `共 ${total} 条记录`
})

const columns = [
  {
    title: '品牌',
    width: 120,
    customRender: ({ record }) => record.variety?.brand?.name || '-'
  },
  {
    title: '品系',
    width: 160,
    customRender: ({ record }) => record.variety?.name || '-'
  },
  {
    title: '规格',
    width: 120,
    customRender: ({ record }) => record.specification?.name || '-'
  },
  { title: '单价', key: 'price', width: 220 },
  { title: '价格备注', dataIndex: 'price_note', width: 200, ellipsis: true },
  { title: '操作', key: 'action', fixed: 'right', width: 140 }
]

/**
 * 列表中的单价。按雌雄分开时并列展示两侧价格。
 * @param {Object} record
 * @returns {string}
 */
const formatCatalogPrice = (record) => {
  if (Number(record.split_by_gender) === 1) {
    return `雌 ${formatAnimalPrice(record.female_price)} / 雄 ${formatAnimalPrice(record.male_price)}`
  }
  return formatAnimalPrice(record.price)
}

/**
 * 查询
 */
const handleSearch = () => {
  pagination.current = 1
  fetchTableData()
}

/**
 * 重置
 */
const handleReset = () => {
  Object.assign(searchForm, {
    brand_id: undefined,
    variety_id: undefined,
    specification_id: undefined
  })
  searchVarietyOptions.value = []
  handleSearch()
}

/**
 * 搜索区品牌变化时重新加载品系
 */
const handleSearchBrandChange = async () => {
  searchForm.variety_id = undefined
  searchVarietyOptions.value = []
  if (!searchForm.brand_id) return
  const res = await getAnimalVarietyOptions({ brand_id: searchForm.brand_id })
  searchVarietyOptions.value = res.data || []
}

/**
 * 获取表格数据
 */
const fetchTableData = async () => {
  try {
    loading.value = true
    const res = await getAnimalPriceList({
      page: pagination.current,
      pageSize: pagination.pageSize,
      ...searchForm
    })
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (error) {
    console.error('获取价格列表失败：', error)
  } finally {
    loading.value = false
  }
}

/**
 * 表格分页变化
 * @param {Object} pag
 */
const handleTableChange = (pag) => {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  fetchTableData()
}

const modalVisible = ref(false)
const modalTitle = ref('新增价格')
const submitting = ref(false)
const formRef = ref()
const formData = reactive({
  id: null,
  brand_id: undefined,
  variety_id: undefined,
  specification_id: undefined,
  split_by_gender: false,
  price: null,
  female_price: null,
  male_price: null,
  price_note: ''
})

const formRules = {
  brand_id: [{ required: true, message: '请选择品牌', trigger: 'change' }],
  variety_id: [{ required: true, message: '请选择品系', trigger: 'change' }],
  specification_id: [{ required: true, message: '请选择规格', trigger: 'change' }]
}

/**
 * 表单品牌变化时重新加载品系
 */
const handleFormBrandChange = async () => {
  formData.variety_id = undefined
  formVarietyOptions.value = []
  if (!formData.brand_id) return
  const res = await getAnimalVarietyOptions({ brand_id: formData.brand_id })
  formVarietyOptions.value = res.data || []
}

/**
 * 新增
 */
const handleAdd = () => {
  modalTitle.value = '新增价格'
  modalVisible.value = true
  Object.assign(formData, {
    id: null,
    brand_id: undefined,
    variety_id: undefined,
    specification_id: undefined,
    split_by_gender: false,
    price: null,
    female_price: null,
    male_price: null,
    price_note: ''
  })
  formVarietyOptions.value = []
}

/**
 * 编辑
 * @param {Object} record
 */
const handleEdit = async (record) => {
  modalTitle.value = '编辑价格'
  modalVisible.value = true
  Object.assign(formData, {
    id: record.id,
    brand_id: record.variety?.brand_id || record.variety?.brand?.id,
    variety_id: record.variety_id,
    specification_id: record.specification_id,
    split_by_gender: Number(record.split_by_gender) === 1,
    price: record.price,
    female_price: record.female_price,
    male_price: record.male_price,
    price_note: record.price_note || ''
  })
  if (formData.brand_id) {
    const res = await getAnimalVarietyOptions({ brand_id: formData.brand_id })
    formVarietyOptions.value = res.data || []
  }
}

/**
 * 提交
 */
const handleSubmit = async () => {
  try {
    await formRef.value.validate()
    submitting.value = true
    const payload = {
      variety_id: formData.variety_id,
      specification_id: formData.specification_id,
      split_by_gender: formData.split_by_gender ? 1 : 0,
      price: formData.split_by_gender ? null : formData.price,
      female_price: formData.split_by_gender ? formData.female_price : null,
      male_price: formData.split_by_gender ? formData.male_price : null,
      price_note: formData.price_note
    }
    if (formData.id) {
      await updateAnimalPrice(formData.id, payload)
      message.success('更新成功')
    } else {
      await createAnimalPrice(payload)
      message.success('创建成功')
    }
    modalVisible.value = false
    fetchTableData()
  } catch (error) {
    if (error?.errorFields) return
    console.error('保存价格失败：', error)
  } finally {
    submitting.value = false
  }
}

/**
 * 关闭弹窗
 */
const handleCancel = () => {
  formRef.value?.resetFields()
}

/**
 * 删除
 * @param {Object} record
 */
const handleDelete = async (record) => {
  try {
    await deleteAnimalPrice(record.id)
    message.success('删除成功')
    fetchTableData()
  } catch (error) {
    console.error('删除价格失败：', error)
  }
}

/**
 * 加载品牌和规格选项
 */
const loadOptions = async () => {
  const [brands, specs] = await Promise.all([
    getAnimalBrandOptions(),
    getAnimalSpecificationOptions()
  ])
  brandOptions.value = brands.data || []
  specificationOptions.value = specs.data || []
}

onMounted(() => {
  loadOptions()
  fetchTableData()
})
</script>

<style lang="less" scoped>
.animal-price-container {
  .search-form {
    margin-bottom: 16px;
  }

  .action-bar {
    margin-bottom: 16px;
  }

  .price-hint {
    margin-top: 6px;
    color: rgba(0, 0, 0, 0.45);
    font-size: 12px;
    line-height: 1.5;
  }
}
</style>
