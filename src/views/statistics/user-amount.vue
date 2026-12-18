<template>
  <div class="user-amount-statistics">
    <div class="search-form">
      <a-form layout="inline">
        <a-form-item label="时间范围">
          <a-radio-group v-model:value="quickSelect" button-style="solid" @change="handleQuickChange">
            <a-radio-button value="yesterday">昨日</a-radio-button>
            <a-radio-button value="today">今日</a-radio-button>
            <a-radio-button value="week">本周</a-radio-button>
            <a-radio-button value="month">本月</a-radio-button>
            <a-radio-button value="custom">自定义</a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="开始日期">
          <a-date-picker
            v-model:value="customStart"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :disabled="quickSelect !== 'custom'"
            placeholder="开始日期"
            style="width: 150px"
          />
        </a-form-item>
        <a-form-item label="结束日期">
          <a-date-picker
            v-model:value="customEnd"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :disabled="quickSelect !== 'custom'"
            placeholder="结束日期"
            style="width: 150px"
          />
        </a-form-item>
        <a-form-item label="用户姓名">
          <a-input
            v-model:value="searchForm.user_name"
            placeholder="请输入用户姓名"
            allow-clear
            style="width: 150px"
            @press-enter="handleSearch"
          />
        </a-form-item>
        <a-form-item label="用户手机号">
          <a-input
            v-model:value="searchForm.user_phone"
            placeholder="请输入用户手机号"
            allow-clear
            style="width: 160px"
            @press-enter="handleSearch"
          />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="handleSearch">
            <SearchOutlined />
            搜索
          </a-button>
        </a-form-item>
      </a-form>
      <div class="range-hint" :class="{ 'range-hint-error': rangeError }">
        {{ rangeHint }}
      </div>
      <div class="stat-rules">
        <div class="stat-rules-title">统计说明</div>
        <div>设备预约：按最早的预约日期统计，整单金额只计入该日期所在区间。状态为待审核、进行中、已完成；已拒绝、已取消不计入。</div>
        <div>实验代操作：按最早的预约日期统计，整单金额只计入该日期所在区间。状态为待审核、进行中、已完成；已拒绝、已取消不计入。</div>
        <div>动物订购：按下单时间统计，下单时间落在所选区间当天 00:00:00 至 23:59:59。状态为待处理、进行中、已完成；已拒绝、已取消不计入。已定价订单含运费和包装费，未记录的运费、包装费按 0。</div>
        <div>总金额 = 设备预约 + 实验代操作 + 动物订购。未定价订单按 0 元计入。只列出所选区间内至少有一笔计入订单的用户。</div>
      </div>
    </div>

    <a-table
      :columns="columns"
      :data-source="tableData"
      :loading="loading"
      :pagination="pagination"
      row-key="user_id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="amountKeys.includes(column.key)">
          {{ formatMoney(record[column.dataIndex]) }}
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { SearchOutlined } from '@ant-design/icons-vue'
import dayjs from 'dayjs'
import { getUserAmountStatistics } from '@/api/statistics'
import { formatMoney } from '@/utils/price'

const amountKeys = ['total_amount', 'equipment_amount', 'experiment_amount', 'animal_amount']

const columns = [
  { title: '用户姓名', dataIndex: 'name', key: 'name' },
  { title: '手机号', dataIndex: 'phone', key: 'phone' },
  { title: '总金额', dataIndex: 'total_amount', key: 'total_amount' },
  { title: '设备预约', dataIndex: 'equipment_amount', key: 'equipment_amount' },
  { title: '实验代操作', dataIndex: 'experiment_amount', key: 'experiment_amount' },
  { title: '动物订购', dataIndex: 'animal_amount', key: 'animal_amount' }
]

const quickSelect = ref('today')
const customStart = ref('')
const customEnd = ref('')
const searchForm = reactive({
  user_name: '',
  user_phone: ''
})

const loading = ref(false)
const tableData = ref([])
const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showTotal: (total) => `共 ${total} 条记录`
})

/**
 * 当前快捷项对应的日期闭区间
 * @returns {{ start: string, end: string }}
 */
const dateRange = computed(() => {
  const today = dayjs()
  if (quickSelect.value === 'yesterday') {
    const date = today.subtract(1, 'day').format('YYYY-MM-DD')
    return { start: date, end: date }
  }
  if (quickSelect.value === 'today') {
    const date = today.format('YYYY-MM-DD')
    return { start: date, end: date }
  }
  if (quickSelect.value === 'week') {
    return {
      start: today.startOf('week').format('YYYY-MM-DD'),
      end: today.endOf('week').format('YYYY-MM-DD')
    }
  }
  if (quickSelect.value === 'month') {
    return {
      start: today.startOf('month').format('YYYY-MM-DD'),
      end: today.endOf('month').format('YYYY-MM-DD')
    }
  }
  return {
    start: customStart.value || '',
    end: customEnd.value || ''
  }
})

/**
 * 日期区间是否可以查询
 */
const rangeError = computed(() => {
  const { start, end } = dateRange.value
  if (!start || !end) return '请选择开始日期和结束日期'
  if (start > end) return '开始日期不能晚于结束日期'
  return ''
})

/**
 * 当前统计区间提示
 */
const rangeHint = computed(() => {
  if (rangeError.value) return rangeError.value
  const { start, end } = dateRange.value
  return `当前统计区间：${start} 00:00:00 ~ ${end} 23:59:59`
})

watch(rangeError, (error) => {
  if (!error) return
  tableData.value = []
  pagination.total = 0
})

/**
 * 拉取当前筛选条件下的用户金额
 */
const fetchTableData = async () => {
  if (rangeError.value) {
    message.warning(rangeError.value)
    return
  }
  try {
    loading.value = true
    const { start, end } = dateRange.value
    const res = await getUserAmountStatistics({
      start_date: start,
      end_date: end,
      user_name: searchForm.user_name.trim(),
      user_phone: searchForm.user_phone.trim(),
      page: pagination.current,
      pageSize: pagination.pageSize
    })
    tableData.value = res.data.list || []
    pagination.total = res.data.total || 0
  } catch (error) {
    console.error('获取用户金额统计失败：', error)
    tableData.value = []
    pagination.total = 0
  } finally {
    loading.value = false
  }
}

/**
 * 切换昨日、今日、本周、本月时立即查询
 * @param {Event} event - 单选变更事件
 */
const handleQuickChange = (event) => {
  const value = event?.target?.value
  if (value) quickSelect.value = value
  if (quickSelect.value === 'custom') return
  pagination.current = 1
  fetchTableData()
}

/**
 * 按当前区间和用户条件搜索
 */
const handleSearch = () => {
  pagination.current = 1
  fetchTableData()
}

/**
 * 翻页或修改每页条数
 * @param {{ current: number, pageSize: number }} pag
 */
const handleTableChange = (pag) => {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  fetchTableData()
}

onMounted(() => {
  fetchTableData()
})
</script>

<style lang="less" scoped>
.user-amount-statistics {
  .search-form {
    margin-bottom: 16px;
  }

  .range-hint {
    margin-top: 12px;
    color: rgba(0, 0, 0, 0.65);
  }

  .range-hint-error {
    color: #ff4d4f;
  }

  .stat-rules {
    margin-top: 12px;
    padding: 12px 16px;
    color: rgba(0, 0, 0, 0.65);
    font-size: 13px;
    line-height: 1.8;
    background: #fafafa;
    border: 1px solid #f0f0f0;
    border-radius: 6px;
  }

  .stat-rules-title {
    margin-bottom: 4px;
    color: rgba(0, 0, 0, 0.88);
    font-weight: 600;
  }
}
</style>
