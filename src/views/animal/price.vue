<template>
  <div class="animal-price-container">
    <div class="fee-config">
      <a-form layout="inline">
        <a-form-item label="默认运费">
          <a-input-number
            v-model:value="feeDefaults.shipping_fee"
            :min="0"
            :max="99999999"
            :precision="2"
            :disabled="!canUpdateFee || !feeLoaded || feeSaving"
            addon-before="¥"
            addon-after="/单"
            style="width: 180px"
          />
        </a-form-item>
        <a-form-item label="默认包装费">
          <a-input-number
            v-model:value="feeDefaults.packaging_fee"
            :min="0"
            :max="99999999"
            :precision="2"
            :disabled="!canUpdateFee || !feeLoaded || feeSaving"
            addon-before="¥"
            addon-after="/单"
            style="width: 180px"
          />
        </a-form-item>
        <a-form-item v-if="canUpdateFee">
          <a-button type="primary" :loading="feeSaving" :disabled="!feeLoaded" @click="saveFeeDefaults">
            保存默认费用
          </a-button>
        </a-form-item>
      </a-form>
      <div v-if="feeLoadFailed" class="price-hint">默认费用加载失败，请刷新页面后再保存。</div>
      <div class="price-hint">按单收取，不乘数量、不参与折扣。品系和规格留空时使用这里的金额。修改默认值不影响已有订单。</div>
    </div>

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
      :scroll="{ x: 1400 }"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'price'">
          {{ formatCatalogPrice(record) }}
        </template>
        <template v-else-if="column.key === 'shipping_fee'">
          {{ formatFeeColumn(record.shipping_fee, savedFeeDefaults.shipping_fee) }}
        </template>
        <template v-else-if="column.key === 'packaging_fee'">
          {{ formatFeeColumn(record.packaging_fee, savedFeeDefaults.packaging_fee) }}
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
        <a-form-item label="运费" name="shipping_fee">
          <a-input-number
            v-model:value="formData.shipping_fee"
            :min="0"
            :max="99999999"
            :precision="2"
            addon-before="¥"
            addon-after="/单"
            :placeholder="feePlaceholder(savedFeeDefaults.shipping_fee)"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="包装费" name="packaging_fee">
          <a-input-number
            v-model:value="formData.packaging_fee"
            :min="0"
            :max="99999999"
            :precision="2"
            addon-before="¥"
            addon-after="/单"
            :placeholder="feePlaceholder(savedFeeDefaults.packaging_fee)"
            style="width: 100%"
          />
          <div class="price-hint">留空跟随上方的全局默认。填 0 表示这项免费。不按性别、数量区分。</div>
        </a-form-item>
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
import { ref, reactive, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { SearchOutlined, ReloadOutlined, PlusOutlined } from '@ant-design/icons-vue'
import {
  getAnimalPriceList,
  createAnimalPrice,
  updateAnimalPrice,
  deleteAnimalPrice,
  getAnimalFeeConfig,
  updateAnimalFeeConfig,
  getAnimalBrandOptions,
  getAnimalVarietyOptions,
  getAnimalSpecificationOptions
} from '@/api/animal'
import { formatAnimalPrice, formatMoney, isBlankValue } from '@/utils/price'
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
  { title: '运费', key: 'shipping_fee', width: 140 },
  { title: '包装费', key: 'packaging_fee', width: 140 },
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

const canUpdateFee = computed(() => userStore.hasPermission('animal_price:update'))

const feeDefaults = reactive({
  shipping_fee: null,
  packaging_fee: null
})
const savedFeeDefaults = reactive({
  shipping_fee: null,
  packaging_fee: null
})
const feeLoaded = ref(false)
const feeLoadFailed = ref(false)
const feeSaving = ref(false)

/**
 * 金额输入占位，提示留空时使用的全局默认
 * @param {number|null} amount
 * @returns {string}
 */
const feePlaceholder = (amount) => (
  isBlankValue(amount) ? '留空则使用全局默认' : `留空则 ${Number(amount)} 元`
)

/**
 * 列表中的运费或包装费。空值显示已保存的全局默认，不跟随未保存的输入。
 * @param {number|string|null} value
 * @param {number|null} fallback
 * @returns {string}
 */
const formatFeeColumn = (value, fallback) => {
  if (isBlankValue(value)) {
    if (isBlankValue(fallback)) return '默认 —'
    return `默认 ${formatMoney(fallback)}`
  }
  return formatMoney(value)
}

/**
 * 把接口金额转成数字。空值保持 null。
 * @param {*} value
 * @returns {number|null}
 */
const toFeeInput = (value) => (isBlankValue(value) ? null : Number(value))

/**
 * 读取全局默认运费和包装费
 */
const loadFeeDefaults = async () => {
  feeLoaded.value = false
  feeLoadFailed.value = false
  try {
    const res = await getAnimalFeeConfig()
    const shipping = Number(res.data?.shipping_fee)
    const packaging = Number(res.data?.packaging_fee)
    if (!Number.isFinite(shipping) || !Number.isFinite(packaging)) {
      throw new Error('默认费用无效')
    }
    feeDefaults.shipping_fee = shipping
    feeDefaults.packaging_fee = packaging
    savedFeeDefaults.shipping_fee = shipping
    savedFeeDefaults.packaging_fee = packaging
    feeLoaded.value = true
  } catch (error) {
    feeLoadFailed.value = true
    console.error('获取默认运费包装费失败：', error)
  }
}

/**
 * 保存全局默认运费和包装费
 */
const saveFeeDefaults = async () => {
  if (!feeLoaded.value) return
  if (isBlankValue(feeDefaults.shipping_fee) || isBlankValue(feeDefaults.packaging_fee)) {
    message.warning('请填写默认运费和默认包装费')
    return
  }
  try {
    feeSaving.value = true
    const shippingFee = Number(feeDefaults.shipping_fee)
    const packagingFee = Number(feeDefaults.packaging_fee)
    await updateAnimalFeeConfig({
      shipping_fee: shippingFee,
      packaging_fee: packagingFee
    })
    savedFeeDefaults.shipping_fee = shippingFee
    savedFeeDefaults.packaging_fee = packagingFee
    message.success('默认费用已保存')
  } catch (error) {
    console.error('保存默认运费包装费失败：', error)
  } finally {
    feeSaving.value = false
  }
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
  shipping_fee: null,
  packaging_fee: null,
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
    shipping_fee: null,
    packaging_fee: null,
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
    shipping_fee: toFeeInput(record.shipping_fee),
    packaging_fee: toFeeInput(record.packaging_fee),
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
      shipping_fee: formData.shipping_fee,
      packaging_fee: formData.packaging_fee,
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
  loadFeeDefaults()
  fetchTableData()
})
</script>

<style lang="less" scoped>
.animal-price-container {
  .fee-config {
    margin-bottom: 16px;
    padding: 12px 16px;
    background: #fafafa;
    border: 1px solid #f0f0f0;
    border-radius: 6px;
  }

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
