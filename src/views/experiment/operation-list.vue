<template>
  <div class="experiment-operation-list-container">
    <!-- 搜索表单 -->
    <div class="search-form">
      <a-form layout="inline" :model="searchForm">
        <a-form-item label="订单号">
          <a-input
            v-model:value="searchForm.order_sn"
            placeholder="输入订单号"
            allow-clear
            style="width: 150px"
          />
        </a-form-item>
        <a-form-item label="用户姓名">
          <a-input
            v-model:value="searchForm.user_name"
            placeholder="请输入用户姓名"
            allow-clear
            style="width: 150px"
          />
        </a-form-item>
        <a-form-item label="用户手机号">
          <a-input
            v-model:value="searchForm.user_phone"
            placeholder="请输入手机号"
            allow-clear
            style="width: 150px"
          />
        </a-form-item>
        <a-form-item label="操作内容">
          <a-select
            v-model:value="searchForm.operation_content_id"
            placeholder="请选择"
            allow-clear
            style="width: 150px"
            :options="operationContentOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="动物类型">
          <a-select
            v-model:value="searchForm.animal_type_id"
            placeholder="请选择"
            allow-clear
            style="width: 120px"
            :options="animalTypeOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="订单状态">
          <a-select
            v-model:value="searchForm.status"
            placeholder="请选择"
            allow-clear
            style="width: 120px"
          >
            <a-select-option :value="0">待审核</a-select-option>
            <a-select-option :value="1">进行中</a-select-option>
            <a-select-option :value="2">已拒绝</a-select-option>
            <a-select-option :value="3">已完成</a-select-option>
            <a-select-option :value="4">已取消</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="预约日期">
          <a-range-picker
            v-model:value="dateRange"
            format="YYYY-MM-DD"
            :value-format="'YYYY-MM-DD'"
            allow-clear
            style="width: 240px"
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

    <!-- 操作栏 -->
    <div class="action-bar">
      <a-space>
        <a-button
          v-if="userStore.hasPermission('experiment_operation:create')"
          type="primary"
          @click="handleAdd"
        >
          <PlusOutlined />
          新增订单
        </a-button>
        <a-button
          v-if="userStore.hasPermission('experiment_operation:statistics')"
          @click="handleGoToStatistics"
        >
          <BarChartOutlined />
          代操作统计
        </a-button>
        <template v-if="userStore.hasPermission('experiment_operation:audit') && selectedRowKeys.length > 0">
          <a-button type="primary" @click="handleBatchApprove">
            批量审核通过（{{ selectedRowKeys.length }}）
          </a-button>
          <a-button danger @click="handleBatchReject">
            批量审核拒绝（{{ selectedRowKeys.length }}）
          </a-button>
        </template>
        <a-button
          v-if="userStore.hasPermission('experiment_operation:list')"
          :loading="exportLoading"
          @click="handleExport"
        >
          <DownloadOutlined />
          导出
        </a-button>
      </a-space>
    </div>

    <!-- 数据表格 -->
    <a-table
      :columns="columns"
      :data-source="tableData"
      :loading="loading"
      :pagination="pagination"
      :scroll="{ x: 1500 }"
      :row-selection="userStore.hasPermission('experiment_operation:audit') ? rowSelection : null"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'user_info'">
          <div>{{ record.user?.name }}</div>
          <div>{{ record.user?.phone }}</div>
        </template>
        <template v-if="column.key === 'animal_info'">
          <div>动物类型：{{ record.animal_type?.name }}</div>
          <div>动物数量：{{ record.quantity }}</div>
          <div>操作内容：{{ record.operation_content?.name }}</div>
        </template>
        <template v-if="column.key === 'time_slots'">
          <div v-for="(slots, date) in groupTimeSlotsByDate(record.time_slots)" :key="date">
            <div style="font-weight: 500; margin-bottom: 4px">{{ date }}</div>
            <a-tag
              v-for="(slot, index) in slots"
              :key="index"
              color="blue"
              style="margin-right: 4px; margin-bottom: 4px"
            >
              {{ slot }}
            </a-tag>
          </div>
          <span v-if="!record.time_slots || record.time_slots.length === 0">-</span>
        </template>
        <template v-if="column.key === 'amount'">
          <div class="amount-cell">{{ formatMoney(record.amount, '询价') }}</div>
          <div v-if="isExperimentAdjusted(record)" class="amount-sub">
            <a-tag color="orange" style="margin-right: 4px">已调价</a-tag>
            <span class="line-through">{{ formatMoney(experimentBeforeAdjust(record), '询价') }}</span>
          </div>
          <div v-else-if="!isBlankValue(record.amount) && Number(record.discount_rate) < 100" class="amount-sub">
            {{ formatDiscount(record.discount_rate) }}
          </div>
        </template>
        <template v-if="column.key === 'status'">
          <a-tag :color="getStatusColor(record.status)">
            {{ getStatusText(record.status) }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button
              v-if="userStore.hasPermission('experiment_operation:detail')"
              type="link"
              size="small"
              @click="handleView(record)"
            >
              详情
            </a-button>
            <a-button
              v-if="userStore.hasPermission('experiment_operation:update')"
              type="link"
              size="small"
              @click="handleEdit(record)"
            >
              编辑
            </a-button>
            <a-button
              v-if="record.status === 0 && userStore.hasPermission('experiment_operation:audit')"
              type="link"
              size="small"
              @click="handleApprove(record)"
            >
              审核通过
            </a-button>
            <a-button
              v-if="record.status === 0 && userStore.hasPermission('experiment_operation:audit')"
              type="link"
              danger
              size="small"
              @click="handleReject(record)"
            >
              审核拒绝
            </a-button>
            <a-popconfirm
              v-if="record.status === 1 && userStore.hasPermission('experiment_operation:complete')"
              title="确定完成该订单吗？"
              @confirm="handleComplete(record)"
            >
              <a-button type="link" size="small">
                完成
              </a-button>
            </a-popconfirm>
            <a-popconfirm
              v-if="record.status === 1 && userStore.hasPermission('experiment_operation:cancel')"
              title="确定取消该订单吗？"
              @confirm="handleCancel(record)"
            >
              <a-button type="link" danger size="small">
                取消
              </a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <!-- 新增/编辑订单对话框 -->
    <a-modal
      v-model:open="modalVisible"
      :title="modalTitle"
      :width="900"
      @ok="handleSubmit"
      @cancel="handleModalCancel"
    >
      <a-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-form-item label="用户" name="user_id">
          <a-select
            v-model:value="formData.user_id"
            placeholder="请输入用户姓名/手机号搜索"
            show-search
            :filter-option="false"
            :not-found-content="null"
            @search="handleUserSearch"
          >
            <a-select-option
              v-for="user in userOptions"
              :key="user.id"
              :value="user.id"
            >
              {{ user.name }} - {{ user.phone }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="操作内容" name="operation_content_id">
          <a-select
            v-model:value="formData.operation_content_id"
            placeholder="请选择操作内容（输入关键字搜索）"
            show-search
            :options="operationContentOptions"
            :field-names="{ label: 'name', value: 'id' }"
            :filter-option="filterOperationContentOption"
          />
        </a-form-item>
        <a-form-item label="动物类型" name="animal_type_id">
          <a-select
            v-model:value="formData.animal_type_id"
            placeholder="请选择动物类型"
            :options="animalTypeOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="动物数量" name="quantity">
          <a-input-number
            v-model:value="formData.quantity"
            :min="1"
            :max="10000"
            placeholder="请输入动物数量"
            style="width: 100%"
          />
        </a-form-item>
        
        <!-- 多日期预约表单 -->
        <a-form-item label="预约时段" name="selectedDates" required>
          <div class="date-slots-container">
            <div
              v-for="(dateItem, index) in formData.selectedDates"
              :key="index"
              class="date-slot-item"
            >
              <a-card size="small" :title="`日期 ${index + 1}`" class="date-card">
                <template #extra>
                  <a-button
                    type="link"
                    danger
                    size="small"
                    @click="handleRemoveDate(index)"
                  >
                    删除
                  </a-button>
                </template>
                
                <a-form-item label="日期" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
                  <a-date-picker
                    v-model:value="dateItem.date"
                    :disabled-date="disabledDate"
                    format="YYYY-MM-DD"
                    value-format="YYYY-MM-DD"
                    placeholder="请选择日期"
                    style="width: 100%"
                    @change="() => handleDateChange(index)"
                  />
                </a-form-item>
                
                <a-form-item label="时间段" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
                  <a-select
                    v-model:value="dateItem.slots"
                    mode="multiple"
                    placeholder="请选择时间段"
                    :options="dateItem.availableSlots"
                  >
                    <template #notFoundContent>
                      <a-empty description="暂无可用时段" />
                    </template>
                  </a-select>
                </a-form-item>
              </a-card>
            </div>
            
            <a-button
              type="dashed"
              block
              @click="handleAddDate"
              style="margin-top: 8px"
            >
              <PlusOutlined />
              添加日期
            </a-button>
          </div>
        </a-form-item>
        
        <a-form-item label="备注" name="remark">
          <a-textarea
            v-model:value="formData.remark"
            :rows="3"
            placeholder="请输入备注信息"
          />
        </a-form-item>

        <a-form-item label="操作费">
          <a-spin :spinning="quoteLoading" size="small">
            <span v-if="!canQuote" class="price-hint">请选择操作内容、动物类型，并填写数量</span>
            <span v-else-if="quoteFailed" class="price-hint price-error">报价失败，请稍后重试</span>
            <span v-else-if="quote && !quote.priced" class="price-hint">{{ quote.hint || '未设置单价（询价）' }}</span>
            <span v-else-if="quote">
              {{ formatMoney(quote.calculated_amount) }}
              <span class="price-hint">
                （{{ formatQuotedUnitPrice(quote) }} × {{ quote.billable_quantity }}
                <template v-if="Number(quote.billable_quantity) !== Number(quote.quantity)">
                  ，动物 {{ quote.quantity }} 只，不足按 {{ quote.billable_quantity }} 只
                </template>
                = {{ formatMoney(quote.original_amount) }}，{{ formatDiscount(quote.discount_rate) }}）
              </span>
            </span>
            <span v-else class="price-hint">计算中...</span>
          </a-spin>
          <div v-if="quote?.price_note" class="price-hint">价格备注：{{ quote.price_note }}（不计入金额）</div>
          <div v-if="formData.id && !factorsChanged" class="price-hint">未修改操作内容、动物类型、数量或用户，沿用下单时的操作费。</div>
        </a-form-item>
        <a-form-item label="操作费调整" name="manual_amount">
          <a-input-number
            v-model:value="formData.manual_amount"
            :min="0"
            :precision="2"
            style="width: 100%"
            placeholder="不填则使用计算金额，填 0 表示操作费改为 0"
          />
        </a-form-item>
        <a-form-item v-if="!isBlankValue(formData.manual_amount)" label="操作费说明" name="price_remark">
          <a-textarea v-model:value="formData.price_remark" :rows="2" placeholder="填写调整金额时必填" />
        </a-form-item>

        <a-form-item label="加班费">
          <div v-if="!(quote?.overtime_detail || []).length" class="price-hint">
            <template v-if="!quote">选择时段后计算</template>
            <template v-else-if="missingOvertimeSnapshot">这笔订单没有加班费快照</template>
            <template v-else>未选时段，加班费 0 元</template>
          </div>
          <div v-for="line in quote?.overtime_detail || []" :key="line.slot" class="overtime-line">
            <div>
              {{ line.date }} {{ line.start }}-{{ line.end }}
              {{ line.day_type_text }}
              {{ line.formula || line.hint || '不计' }}
              <template v-if="!line.unpriced"> {{ formatMoney(line.amount) }}</template>
            </div>
            <div v-if="canEditHours(line)" class="hour-edit">
              <span>实际小时</span>
              <a-input-number
                :value="hourDrafts[hourKey(line)]"
                :min="0"
                :max="9999.9"
                :precision="1"
                style="width: 140px"
                @update:value="(value) => updateHour(line, value)"
              />
              <span class="price-hint">时段 {{ line.slot_hours }} 小时。填 0 只去掉小时费，按次费用仍保留。可以超过时段时长。</span>
            </div>
          </div>
          <div v-if="quote" class="price-hint">
            加班费合计：{{ formatMoney(quote.overtime_calculated, quote.overtime_hint || '询价') }}
          </div>
          <div v-if="formData.id && slotsChanged" class="price-hint">修改时段后按当前标准重算。实际小时需保存后再调整。</div>
        </a-form-item>
        <a-form-item label="加班费调整" name="overtime_manual_amount">
          <a-input-number
            v-model:value="formData.overtime_manual_amount"
            :min="0"
            :precision="2"
            style="width: 100%"
            placeholder="不填则使用各段合计。填 0 表示整单加班费改为 0，按次费用也去掉"
          />
        </a-form-item>
        <a-form-item v-if="!isBlankValue(formData.overtime_manual_amount)" label="加班费说明" name="overtime_remark">
          <a-textarea v-model:value="formData.overtime_remark" :rows="2" placeholder="填写调整金额时必填" />
        </a-form-item>
        <a-form-item label="订单金额">
          <b class="amount-strong">{{ formatMoney(previewAmount, '询价') }}</b>
          <span class="price-hint">操作费和加班费都有金额时才合计。折扣只作用于操作费。</span>
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 审核通过对话框 -->
    <a-modal
      v-model:open="approveModalVisible"
      title="审核通过"
      @ok="handleApproveSubmit"
    >
      <a-form-item label="负责人" name="handler_id">
        <a-select
          v-model:value="handler_id"
          placeholder="请选择负责人"
          :options="handlerOptions"
          :field-names="{ label: 'name', value: 'id' }"
        />
      </a-form-item>
    </a-modal>

    <!-- 审核拒绝对话框 -->
    <a-modal
      v-model:open="rejectModalVisible"
      title="审核拒绝"
      @ok="handleRejectSubmit"
    >
      <a-form-item label="拒绝原因">
        <a-textarea
          v-model:value="reject_reason"
          :rows="4"
          placeholder="请输入拒绝原因"
        />
      </a-form-item>
    </a-modal>

    <!-- 详情对话框 -->
    <a-modal
      v-model:open="detailModalVisible"
      title="订单详情"
      :width="800"
      :footer="null"
    >
      <a-descriptions bordered :column="2">
        <a-descriptions-item label="订单号">
          {{ detailData.order_sn }}
        </a-descriptions-item>
        <a-descriptions-item label="订单状态">
          <a-tag :color="getStatusColor(detailData.status)">
            {{ getStatusText(detailData.status) }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="动物类型">
          {{ detailData.animal_type?.name || '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="动物数量">
          {{ detailData.quantity }}
        </a-descriptions-item>
        <a-descriptions-item label="操作内容" :span="2">
          {{ detailData.operation_content?.name || '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="预约时段" :span="2">
          <div v-if="detailData.time_slots && detailData.time_slots.length > 0">
            <div
              v-for="(slots, date) in groupTimeSlotsByDate(detailData.time_slots)"
              :key="date"
              style="margin-bottom: 8px"
            >
              <div style="font-weight: 500; margin-bottom: 4px">{{ date }}:</div>
              <a-tag
                v-for="(slot, index) in slots"
                :key="index"
                color="blue"
                style="margin-right: 4px; margin-bottom: 4px"
              >
                {{ slot }}
              </a-tag>
            </div>
          </div>
          <span v-else>-</span>
        </a-descriptions-item>
        <a-descriptions-item label="备注" :span="2">
          {{ detailData.remark || '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="操作单价">
          {{ isBlankValue(detailData.unit_price) ? '询价' : formatMoney(detailData.unit_price) }}
        </a-descriptions-item>
        <a-descriptions-item label="计费数量">
          {{ detailData.billable_quantity ?? '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="操作原价">{{ formatMoney(detailData.original_amount) }}</a-descriptions-item>
        <a-descriptions-item label="用户折扣">{{ formatDiscount(detailData.discount_rate) }}</a-descriptions-item>
        <a-descriptions-item label="操作费">{{ formatMoney(detailData.calculated_amount, '询价') }}</a-descriptions-item>
        <a-descriptions-item label="操作费调整">{{ formatMoney(detailData.manual_amount) }}</a-descriptions-item>
        <a-descriptions-item v-if="detailData.price_remark" label="操作费说明" :span="2">
          {{ detailData.price_remark }}
        </a-descriptions-item>
        <a-descriptions-item label="加班明细" :span="2">
          <div v-if="!(detailData.overtime_detail || []).length">-</div>
          <div v-for="line in detailData.overtime_detail || []" :key="line.slot">
            {{ line.date }} {{ line.start }}-{{ line.end }} {{ line.day_type_text }}
            {{ line.formula || line.hint || '不计' }}
            {{ line.unpriced ? '' : formatMoney(line.amount) }}
          </div>
        </a-descriptions-item>
        <a-descriptions-item label="加班费">{{ formatMoney(detailData.overtime_calculated, '询价') }}</a-descriptions-item>
        <a-descriptions-item label="加班费调整">{{ formatMoney(detailData.overtime_manual_amount) }}</a-descriptions-item>
        <a-descriptions-item v-if="detailData.overtime_remark" label="加班费说明" :span="2">
          {{ detailData.overtime_remark }}
        </a-descriptions-item>
        <a-descriptions-item label="订单金额">
          <b class="amount-strong">{{ formatMoney(detailData.amount, '询价') }}</b>
        </a-descriptions-item>
        <a-descriptions-item label="下单用户" :span="2">
          <div>{{ detailData.user?.name || '-' }}</div>
          <div>{{ detailData.user?.phone || '-' }}</div>
        </a-descriptions-item>
        <a-descriptions-item label="负责人">
          {{ detailData.handler?.name || '-' }}
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.reject_reason" label="拒绝原因" :span="2">
          {{ detailData.reject_reason }}
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.audit_by" label="审核人">
          {{ detailData.audit_by?.username || '-' }}
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.audit_time" label="审核时间">
          {{ detailData.audit_time || '-' }}
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.completed_time" label="完成时间">
          {{ detailData.completed_time || '-' }}
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.cancel_time" label="取消时间">
          {{ detailData.cancel_time || '-' }}
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.created_at" label="创建时间">
          {{ detailData.created_at }}
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.updated_at" label="更新时间">
          {{ detailData.updated_at }}
        </a-descriptions-item>
      </a-descriptions>
      <PriceLogTimeline :logs="priceLogs" :loading="priceLogsLoading" />
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import dayjs from 'dayjs'
import {
  SearchOutlined,
  ReloadOutlined,
  PlusOutlined,
  BarChartOutlined,
  DownloadOutlined
} from '@ant-design/icons-vue'
import {
  getExperimentOperationList,
  getExperimentOperationDetail,
  createExperimentOperation,
  updateExperimentOperation,
  auditExperimentOperation,
  batchAuditExperimentOperation,
  completeExperimentOperation,
  cancelExperimentOperation,
  getOperationContentOptions,
  getExperimentTimeSlotOptions,
  exportExperimentOperations,
  quoteExperimentOperation,
  getExperimentPriceLogs
} from '@/api/experiment'
import PriceLogTimeline from '@/components/PriceLogTimeline.vue'
import { formatMoney, formatDiscount, formatExperimentPrice, isBlankValue } from '@/utils/price'
import { exportToExcel, ORDER_STATUS_MAP } from '@/utils/export'
import { getAnimalTypeOptions, getHandlerOptions } from '@/api/config'
import { getUserList } from '@/api/user'
import { getAdvanceDays } from '@/api/content'
import { useUserStore } from '@/store'
import {
  groupTimeSlotsByDate,
  flattenTimeSlots,
  extractDatesFromSlots
} from '@/utils/timeSlot'

const userStore = useUserStore()
const route = useRoute()
const router = useRouter()

// ========== 跳转到统计页面 ==========

/**
 * 跳转到统计页面
 */
const handleGoToStatistics = () => {
  router.push({ name: 'ExperimentOperationStatistics' })
}

// ========== 搜索表单 ==========

const searchForm = reactive({
  order_sn: '',
  user_name: '',
  user_phone: '',
  operation_content_id: undefined,
  animal_type_id: undefined,
  status: undefined
})

const dateRange = ref([])
const advanceDays = ref({
  experiment_advance_days: 7  // 实验操作默认提前7天
})

const handleSearch = () => {
  pagination.current = 1
  fetchTableData()
}

const handleReset = () => {
  Object.assign(searchForm, {
    order_sn: '',
    userName: '',
    user_phone: '',
    operation_content_id: undefined,
    animal_type_id: undefined,
    status: undefined
  })
  dateRange.value = []
  handleSearch()
}

// ========== 数据表格 ==========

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
  { title: '订单号', dataIndex: 'order_sn', width: 150 },
  {
    title: '用户信息',
    key: 'user_info',
    width: 120,
  },
  {
    title: '动物信息',
    key: 'animal_info',
    width: 120,
  },
  { title: '预约时间', key: 'time_slots', width: 100 },
  { title: '金额', key: 'amount', width: 150 },
  { title: '状态', key: 'status', width: 100 },
  { title: '操作', key: 'action', fixed: 'right', width: 200 }
]

const fetchTableData = async () => {
  try {
    loading.value = true
    const params = {
      page: pagination.current,
      pageSize: pagination.pageSize,
      ...searchForm
    }
    
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    
    const res = await getExperimentOperationList(params)
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (error) {
    console.error('获取订单列表失败：', error)
  } finally {
    loading.value = false
  }
}

const handleTableChange = (pag) => {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  fetchTableData()
}

/**
 * 获取状态文本
 */
const getStatusText = (status) => {
  const statusMap = {
    0: '待审核',
    1: '进行中',
    2: '已拒绝',
    3: '已完成',
    4: '已取消'
  }
  return statusMap[status] || '未知'
}

/**
 * 获取状态颜色
 */
const getStatusColor = (status) => {
  const colorMap = {
    0: 'orange',
    1: 'blue',
    2: 'red',
    3: 'green',
    4: 'default'
  }
  return colorMap[status] || 'default'
}

/**
 * 操作费或加班费被手工改过
 * @param {Object} record
 * @returns {boolean}
 */
const isExperimentAdjusted = (record) => (
  !isBlankValue(record?.manual_amount) || !isBlankValue(record?.overtime_manual_amount)
)

/**
 * 调价前的订单金额：操作费计算值加加班费计算值
 * @param {Object} record
 * @returns {number|null}
 */
const experimentBeforeAdjust = (record) => {
  if (isBlankValue(record?.calculated_amount) || isBlankValue(record?.overtime_calculated)) return null
  return Math.round((Number(record.calculated_amount) + Number(record.overtime_calculated)) * 100) / 100
}

// ========== 新增/编辑订单 ==========

const modalVisible = ref(false)
const modalTitle = ref('新增订单')
const formRef = ref()
const formData = reactive({
  id: null,
  user_id: undefined,
  operation_content_id: undefined,
  animal_type_id: undefined,
  quantity: 1,
  selectedDates: [
    {
      date: null,
      slots: [],
      availableSlots: []
    }
  ],
  remark: '',
  originalTimeSlots: null,
  originalFactors: null,
  manual_amount: null,
  price_remark: '',
  overtime_manual_amount: null,
  overtime_remark: ''
})

const formRules = {
  user_id: [{ required: true, message: '请选择用户', trigger: 'change' }],
  operation_content_id: [{ required: true, message: '请选择操作内容', trigger: 'change' }],
  animal_type_id: [{ required: true, message: '请选择动物类型', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入动物数量', trigger: 'blur' }],
  selectedDates: [
    {
      required: true,
      validator: (rule, value) => {
        if (!value || value.length === 0) {
          return Promise.reject('请至少添加一个预约日期')
        }
        
        for (let i = 0; i < value.length; i++) {
          const item = value[i]
          if (!item.date) {
            return Promise.reject(`请选择日期 ${i + 1}`)
          }
          if (!item.slots || item.slots.length === 0) {
            return Promise.reject(`请选择日期 ${i + 1} 的时间段`)
          }
        }
        
        return Promise.resolve()
      },
      trigger: 'change'
    }
  ],
  price_remark: [{
    validator: () => {
      if (!isBlankValue(formData.manual_amount) && !String(formData.price_remark || '').trim()) {
        return Promise.reject('请填写操作费调价说明')
      }
      return Promise.resolve()
    },
    trigger: 'blur'
  }],
  overtime_remark: [{
    validator: () => {
      if (!isBlankValue(formData.overtime_manual_amount) && !String(formData.overtime_remark || '').trim()) {
        return Promise.reject('请填写加班费调整说明')
      }
      return Promise.resolve()
    },
    trigger: 'blur'
  }]
}

// 选项数据
const emptyPriceFields = () => ({
  manual_amount: null,
  price_remark: '',
  overtime_manual_amount: null,
  overtime_remark: ''
})

const quote = ref(null)
const quoteLoading = ref(false)
const quoteFailed = ref(false)
const hourDrafts = ref({})
let quoteTimer = null
let quoteSeq = 0

/**
 * 把表单里的日期和时段拼成订单使用的字符串
 * @returns {string[]}
 */
const buildTimeSlots = () => {
  const timeSlots = []
  formData.selectedDates.forEach((dateItem) => {
    if (dateItem.date && dateItem.slots && dateItem.slots.length > 0) {
      dateItem.slots.forEach((slot) => {
        timeSlots.push(`${dateItem.date} ${slot}`)
      })
    }
  })
  return timeSlots
}

/**
 * 加班明细行的匹配键
 * @param {{ date: string, start: string, end: string }} line
 * @returns {string}
 */
const hourKey = (line) => `${line.date}|${line.start}|${line.end}`

const canQuote = computed(() => {
  const quantity = Number(formData.quantity)
  return !!formData.operation_content_id
    && !!formData.animal_type_id
    && Number.isInteger(quantity)
    && quantity >= 1
    && quantity <= 99999
})

const factorsChanged = computed(() => {
  if (!formData.id || !formData.originalFactors) return true
  const original = formData.originalFactors
  return Number(formData.operation_content_id) !== Number(original.operation_content_id)
    || Number(formData.animal_type_id) !== Number(original.animal_type_id)
    || Number(formData.quantity) !== Number(original.quantity)
    || Number(formData.user_id) !== Number(original.user_id)
})

const slotsChanged = computed(() => {
  if (!formData.id) return true
  const current = buildTimeSlots().slice().sort().join('|')
  const original = (formData.originalTimeSlots || []).slice().sort().join('|')
  return current !== original
})

/**
 * 旧订单没有加班快照，且这次没有改时段
 * @returns {boolean}
 */
const missingOvertimeSnapshot = computed(() => (
  !!formData.id
  && !slotsChanged.value
  && !!quote.value
  && (quote.value.overtime_detail === null || quote.value.overtime_detail === undefined)
))

/**
 * 报价里的单价。目录没有单位时只显示金额
 * @param {Object} quoted
 * @returns {string}
 */
const formatQuotedUnitPrice = (quoted) => {
  if (isBlankValue(quoted?.unit_price)) return '询价'
  if (isBlankValue(quoted?.unit_label)) return formatMoney(quoted.unit_price)
  return formatExperimentPrice(quoted.unit_price, quoted.unit_label)
}

/**
 * 导出用的最终费用。空值写成询价
 * @param {number|string|null} amount
 * @returns {number|string}
 */
const formatExportFee = (amount) => (isBlankValue(amount) ? '询价' : amount)

/**
 * 按次加小时、按小时的行可以改实际小时。改了时段后先按新标准重算。
 * @param {Object} line
 * @returns {boolean}
 */
const canEditHours = (line) => {
  if (!formData.id || slotsChanged.value) return false
  const type = Number(line.charge_type)
  return type === 2 || type === 3
}

/**
 * 操作费、加班费各自取调整金额，两边都有数才得出订单金额
 * @returns {number|null}
 */
const previewAmount = computed(() => {
  if (!quote.value) return null
  const operationAmount = isBlankValue(formData.manual_amount)
    ? quote.value.calculated_amount
    : Number(formData.manual_amount)
  const overtimeAmount = isBlankValue(formData.overtime_manual_amount)
    ? quote.value.overtime_calculated
    : Number(formData.overtime_manual_amount)
  if (isBlankValue(operationAmount) || isBlankValue(overtimeAmount)) return null
  return Math.round((Number(operationAmount) + Number(overtimeAmount)) * 100) / 100
})

/**
 * 记录实际小时。留空表示仍用该段原来的小时。
 * @param {Object} line
 * @param {number|null} value
 */
const updateHour = (line, value) => {
  hourDrafts.value = { ...hourDrafts.value, [hourKey(line)]: value }
}

/**
 * 提交给报价接口的实际小时
 * @returns {Array|undefined}
 */
const buildOvertimeHours = () => {
  if (!formData.id || slotsChanged.value) return undefined
  return Object.entries(hourDrafts.value).map(([key, actualHours]) => {
    const [date, start, end] = key.split('|')
    return { date, start, end, actual_hours: actualHours }
  })
}

/**
 * 向服务端询价。编辑未改动的部分沿用订单快照。
 */
const refreshQuote = () => {
  clearTimeout(quoteTimer)
  const seq = ++quoteSeq
  if (!modalVisible.value || !canQuote.value) {
    quote.value = null
    quoteFailed.value = false
    quoteLoading.value = false
    return
  }
  quoteLoading.value = true
  quoteFailed.value = false
  quoteTimer = setTimeout(async () => {
    try {
      const res = await quoteExperimentOperation({
        order_id: formData.id || undefined,
        user_id: formData.user_id,
        operation_content_id: formData.operation_content_id,
        animal_type_id: formData.animal_type_id,
        quantity: formData.quantity,
        time_slots: buildTimeSlots(),
        overtime_hours: buildOvertimeHours()
      })
      if (seq !== quoteSeq) return
      quote.value = res.data
    } catch (error) {
      if (seq !== quoteSeq) return
      quote.value = null
      quoteFailed.value = true
      console.error('获取报价失败：', error)
    } finally {
      if (seq === quoteSeq) quoteLoading.value = false
    }
  }, 300)
}

watch(
  () => [
    modalVisible.value,
    formData.user_id,
    formData.operation_content_id,
    formData.animal_type_id,
    formData.quantity,
    formData.selectedDates.map((item) => `${item.date || ''}:${(item.slots || []).join(',')}`).join(';'),
    JSON.stringify(hourDrafts.value)
  ],
  refreshQuote
)

/**
 * 计价因素或时段改动后清掉对应的调整金额，改回原值时恢复。
 * @param {boolean} changed
 * @param {boolean|undefined} wasChanged
 * @param {'operation'|'overtime'} side
 */
const syncAdjustment = (changed, wasChanged, side) => {
  if (!formData.id || wasChanged === undefined) return
  const original = formData.originalFactors || {}
  if (side === 'operation') {
    if (changed && !wasChanged) {
      formData.manual_amount = null
      formData.price_remark = ''
    } else if (!changed && wasChanged && isBlankValue(formData.manual_amount) && !String(formData.price_remark || '').trim()) {
      formData.manual_amount = original.manual_amount ?? null
      formData.price_remark = original.price_remark || ''
    }
    return
  }
  if (changed && !wasChanged) {
    formData.overtime_manual_amount = null
    formData.overtime_remark = ''
  } else if (!changed && wasChanged && isBlankValue(formData.overtime_manual_amount) && !String(formData.overtime_remark || '').trim()) {
    formData.overtime_manual_amount = original.overtime_manual_amount ?? null
    formData.overtime_remark = original.overtime_remark || ''
  }
}

watch(factorsChanged, (changed, wasChanged) => syncAdjustment(changed, wasChanged, 'operation'))
watch(slotsChanged, (changed, wasChanged) => syncAdjustment(changed, wasChanged, 'overtime'))

/**
 * 从已保存的加班明细取出可编辑的实际小时
 * @param {Array|null} detail
 * @returns {Object}
 */
const draftsFromDetail = (detail) => {
  const drafts = {}
  ;(detail || []).forEach((line) => {
    const type = Number(line.charge_type)
    if ((type === 2 || type === 3) && line.date) {
      drafts[hourKey(line)] = line.actual_hours === null || line.actual_hours === undefined
        ? null
        : Number(line.actual_hours)
    }
  })
  return drafts
}

const animalTypeOptions = ref([])
const operationContentOptions = ref([])
const timeSlotOptions = ref([])
const userOptions = ref([])

/**
 * 操作内容筛选（按名称模糊匹配）
 */
const filterOperationContentOption = (input, option) => {
  return (option.name || '').toLowerCase().includes(input.toLowerCase())
}

/**
 * 添加日期
 */
const handleAddDate = () => {
  formData.selectedDates.push({
    date: null,
    slots: [],
    availableSlots: []
  })
}

/**
 * 删除日期
 */
const handleRemoveDate = (index) => {
  if (formData.selectedDates.length === 1) {
    message.warning('至少保留一个日期')
    return
  }
  formData.selectedDates.splice(index, 1)
}

/**
 * 日期变化 - 重新加载时间段选项
 */
const handleDateChange = (index) => {
  const dateItem = formData.selectedDates[index]
  dateItem.slots = []
  loadTimeSlotOptionsForDate(index)
}

/**
 * 加载时间段选项
 */
const loadTimeSlotOptionsForDate = async (index) => {
  const dateItem = formData.selectedDates[index]
  
  if (!dateItem.date) {
    dateItem.availableSlots = []
    return
  }
  
  try {
    // 加载所有时间段选项
    const res = await getExperimentTimeSlotOptions()
    const allSlots = res.data || []
    
    // 编辑时，当前订单在该日期下已选择的时段不应被标记为已预订
    let currentDateSlots = []
    if (formData.id && formData.originalTimeSlots) {
      currentDateSlots = formData.originalTimeSlots
        .filter(slot => slot.startsWith(dateItem.date))
        .map(slot => slot.split(' ')[1])
    }
    
    dateItem.availableSlots = allSlots.map(slot => {
      // 获取时间段值
      const timeValue = slot.display_time || slot.name || slot.value || slot
      
      // 判断是否为当前订单已选择的时段
      const isCurrentSelected = currentDateSlots.includes(timeValue)
      
      // 判断是否已被预订
      // 1. 通过 available 字段判断
      // 2. 通过 booked 字段判断
      const isBooked = !isCurrentSelected && (
        slot.available === false || 
        slot.booked === true
      )
      
      return {
        label: isBooked ? `${timeValue}  ${slot.description || ''} (已预约)` : `${timeValue} ${slot.description || ''}`,
        value: timeValue,
        disabled: isBooked
      }
    })
  } catch (error) {
    console.error('获取时间段选项失败：', error)
    dateItem.availableSlots = []
  }
}

/**
 * 新增
 */
const handleAdd = () => {
  modalTitle.value = '新增订单'
  modalVisible.value = true
  formRef.value?.resetFields()
  Object.assign(formData, {
    id: null,
    user_id: undefined,
    operation_content_id: undefined,
    animal_type_id: undefined,
    quantity: 1,
    selectedDates: [
      {
        date: null,
        slots: [],
        availableSlots: []
      }
    ],
    remark: '',
    originalTimeSlots: null,
    originalFactors: null,
    ...emptyPriceFields()
  })
  hourDrafts.value = {}
  quote.value = null
  userOptions.value = []
  
  // 加载第一个日期的时间段选项
  loadTimeSlotOptionsForDate(0)
}

/**
 * 编辑
 */
const handleEdit = async (record) => {
  modalTitle.value = '编辑订单'
  modalVisible.value = true
  formRef.value?.resetFields()
  
  // 保存原始时间段数据
  const originalTimeSlots = record.time_slots || []
  
  // 将 time_slots 解析成 selectedDates 格式
  const grouped = groupTimeSlotsByDate(originalTimeSlots)
  const selectedDates = []
  
  for (const date of Object.keys(grouped).sort()) {
    selectedDates.push({
      date: date,
      slots: grouped[date],
      availableSlots: []
    })
  }
  
  // 如果没有时间段，初始化一个空的日期项
  if (selectedDates.length === 0) {
    selectedDates.push({
      date: null,
      slots: [],
      availableSlots: []
    })
  }
  
  // 填充表单数据
  Object.assign(formData, {
    id: record.id,
    user_id: record.user?.id,
    operation_content_id: record.operation_content?.id,
    animal_type_id: record.animal_type?.id,
    quantity: record.quantity,
    selectedDates: selectedDates,
    remark: record.remark || '',
    originalTimeSlots: originalTimeSlots,
    originalFactors: {
      operation_content_id: record.operation_content?.id,
      animal_type_id: record.animal_type?.id,
      quantity: record.quantity,
      user_id: record.user?.id,
      manual_amount: record.manual_amount ?? null,
      price_remark: record.price_remark || '',
      overtime_manual_amount: record.overtime_manual_amount ?? null,
      overtime_remark: record.overtime_remark || ''
    },
    manual_amount: record.manual_amount === null || record.manual_amount === undefined ? null : Number(record.manual_amount),
    price_remark: record.price_remark || '',
    overtime_manual_amount: record.overtime_manual_amount === null || record.overtime_manual_amount === undefined
      ? null
      : Number(record.overtime_manual_amount),
    overtime_remark: record.overtime_remark || ''
  })
  hourDrafts.value = draftsFromDetail(record.overtime_detail)
  
  // 设置用户选项
  if (record.user) {
    userOptions.value = [record.user]
  }
  
  // 加载每个日期的时间段选项
  for (let i = 0; i < formData.selectedDates.length; i++) {
    await loadTimeSlotOptionsForDate(i)
  }
}

/**
 * 提交
 */
const handleSubmit = async () => {
  try {
    await formRef.value.validate()
    
    const timeSlots = buildTimeSlots()
    
    const data = {
      user_id: formData.user_id,
      operation_content_id: formData.operation_content_id,
      animal_type_id: formData.animal_type_id,
      quantity: formData.quantity,
      time_slots: timeSlots,
      remark: formData.remark,
      manual_amount: formData.manual_amount,
      price_remark: formData.price_remark,
      overtime_manual_amount: formData.overtime_manual_amount,
      overtime_remark: formData.overtime_remark
    }
    const overtimeHours = buildOvertimeHours()
    if (overtimeHours) data.overtime_hours = overtimeHours
    
    if (formData.id) {
      await updateExperimentOperation(formData.id, data)
      message.success('更新成功')
    } else {
      await createExperimentOperation(data)
      message.success('创建成功')
    }
    
    modalVisible.value = false
    fetchTableData()
  } catch (error) {
    console.error('提交失败：', error)
  }
}

const handleModalCancel = () => {
  formRef.value?.resetFields()
}

/**
 * 用户搜索
 */
 const handleUserSearch = async (value) => {
  if (!value) {
    userOptions.value = []
    return
  }
  try {
    const res = await getUserList({ keyword: value, pageSize: 20 })
    userOptions.value = res.data.list
  } catch (error) {
    console.error('搜索用户失败：', error)
  }
}

/**
 * 禁用日期（根据系统配置的提前预约天数）
 */
const disabledDate = (current) => {
  if (!current) return false
  
  const today = dayjs().startOf('day')
  const maxDate = today.add(advanceDays.value.experiment_advance_days, 'day')
  
  // 不能选择今天之前的日期，也不能选择超过最大提前预约天数的日期
  // return current < today || current > maxDate
  return false; // 不限制
}

/**
 * 加载负责人选项
 */
 const loadHandlerOptions = async () => {
  try {
    const res = await getHandlerOptions()
    handlerOptions.value = res.data
  } catch (error) {
    console.error('获取负责人选项失败：', error)
  }
}

/**
 * 加载提前预约天数配置
 */
const loadAdvanceDays = async () => {
  try {
    const res = await getAdvanceDays()
    if (res.data) {
      advanceDays.value = res.data
    }
  } catch (error) {
    console.error('获取提前预约天数配置失败：', error)
  }
}

// ========== 多选 ==========

const selectedRowKeys = ref([])

/**
 * 表格行选择配置，仅允许选择待审核（status=0）的行
 */
const rowSelection = {
  selectedRowKeys,
  onChange: (keys) => { selectedRowKeys.value = keys },
  getCheckboxProps: (record) => ({ disabled: record.status !== 0 })
}

// ========== 审核 ==========

const approveModalVisible = ref(false)
const handler_id = ref(undefined)
const handlerOptions = ref([])
const currentRecord = ref(null)
const isBatchAudit = ref(false)

/**
 * 单条审核通过
 */
const handleApprove = (record) => {
  isBatchAudit.value = false
  currentRecord.value = record
  handler_id.value = undefined
  approveModalVisible.value = true
  loadHandlerOptions()
}

/**
 * 批量审核通过
 */
const handleBatchApprove = () => {
  isBatchAudit.value = true
  handler_id.value = undefined
  approveModalVisible.value = true
  loadHandlerOptions()
}

/**
 * 提交审核通过（单条或批量）
 */
const handleApproveSubmit = async () => {
  if (!handler_id.value) {
    message.warning('请选择负责人')
    return
  }
  try {
    if (isBatchAudit.value) {
      const res = await batchAuditExperimentOperation({
        ids: selectedRowKeys.value,
        status: 1,
        handler_id: handler_id.value
      })
      message.success(`批量审核通过，成功 ${res.data?.success_count ?? selectedRowKeys.value.length} 条`)
      selectedRowKeys.value = []
    } else {
      await auditExperimentOperation(currentRecord.value.id, {
        status: 1,
        handler_id: handler_id.value
      })
      message.success('审核通过')
    }
    approveModalVisible.value = false
    fetchTableData()
  } catch (error) {
    console.error('审核失败：', error)
  }
}

const rejectModalVisible = ref(false)
const reject_reason = ref('')

/**
 * 单条审核拒绝
 */
const handleReject = (record) => {
  isBatchAudit.value = false
  currentRecord.value = record
  reject_reason.value = ''
  rejectModalVisible.value = true
}

/**
 * 批量审核拒绝
 */
const handleBatchReject = () => {
  isBatchAudit.value = true
  reject_reason.value = ''
  rejectModalVisible.value = true
}

/**
 * 提交审核拒绝（单条或批量）
 */
const handleRejectSubmit = async () => {
  if (!reject_reason.value) {
    message.warning('请输入拒绝原因')
    return
  }
  try {
    if (isBatchAudit.value) {
      const res = await batchAuditExperimentOperation({
        ids: selectedRowKeys.value,
        status: 2,
        reject_reason: reject_reason.value
      })
      message.success(`批量审核拒绝，成功 ${res.data?.success_count ?? selectedRowKeys.value.length} 条`)
      selectedRowKeys.value = []
    } else {
      await auditExperimentOperation(currentRecord.value.id, {
        status: 2,
        reject_reason: reject_reason.value
      })
      message.success('已拒绝')
    }
    rejectModalVisible.value = false
    fetchTableData()
  } catch (error) {
    console.error('拒绝失败：', error)
  }
}

// ========== 完成/取消订单 ==========

const handleComplete = async (record) => {
  try {
    await completeExperimentOperation(record.id)
    message.success('订单已完成')
    fetchTableData()
  } catch (error) {
    console.error('完成订单失败：', error)
  }
}

const handleCancel = async (record) => {
  try {
    await cancelExperimentOperation(record.id)
    message.success('订单已取消')
    fetchTableData()
  } catch (error) {
    console.error('取消订单失败：', error)
  }
}

// ========== 查看详情 ==========

const detailModalVisible = ref(false)
const detailData = ref({})
const priceLogs = ref([])
const priceLogsLoading = ref(false)

const handleView = async (record) => {
  try {
    priceLogs.value = []
    const res = await getExperimentOperationDetail(record.id)
    detailData.value = res.data
    detailModalVisible.value = true
    priceLogsLoading.value = true
    const logs = await getExperimentPriceLogs(record.id)
    priceLogs.value = logs.data || []
  } catch (error) {
    console.error('获取详情失败：', error)
  } finally {
    priceLogsLoading.value = false
  }
}

// ========== 加载选项数据 ==========

const loadOptions = async () => {
  try {
    const [animalTypes, operationContents, timeSlots, handlers] = await Promise.all([
      getAnimalTypeOptions(),
      getOperationContentOptions(),
      getExperimentTimeSlotOptions(),
      getHandlerOptions()
    ])
    
    animalTypeOptions.value = animalTypes.data
    operationContentOptions.value = operationContents.data
    timeSlotOptions.value = timeSlots.data
    handlerOptions.value = handlers.data
  } catch (error) {
    console.error('加载选项数据失败：', error)
  }
}

// ========== 导出 ==========

const exportLoading = ref(false)

/**
 * 导出实验代操作订单为 Excel
 */
const handleExport = async () => {
  try {
    exportLoading.value = true
    const params = { ...searchForm }
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    const res = await exportExperimentOperations(params)
    const columns = [
      { header: '订单号', key: 'order_sn', width: 20 },
      { header: '用户姓名', render: (r) => r.user?.name || '', width: 15 },
      { header: '用户手机号', render: (r) => r.user?.phone || '', width: 15 },
      { header: '动物类型', render: (r) => r.animal_type?.name || '', width: 12 },
      { header: '操作内容', render: (r) => r.operation_content?.name || '', width: 12 },
      { header: '动物数量', key: 'quantity', width: 10 },
      { header: '计费数量', key: 'billable_quantity', width: 10 },
      { header: '操作单价', render: (r) => (isBlankValue(r.unit_price) ? '询价' : r.unit_price), width: 12 },
      { header: '操作费', render: (r) => formatExportFee(isBlankValue(r.manual_amount) ? r.calculated_amount : r.manual_amount), width: 12 },
      { header: '加班费', render: (r) => formatExportFee(isBlankValue(r.overtime_manual_amount) ? r.overtime_calculated : r.overtime_manual_amount), width: 12 },
      { header: '订单金额', render: (r) => (isBlankValue(r.amount) ? '询价' : r.amount), width: 12 },
      { header: '预约时段', render: (r) => (r.time_slots || []).join('，'), width: 40 },
      { header: '备注', key: 'remark', width: 20 },
      { header: '订单状态', render: (r) => ORDER_STATUS_MAP[r.status] || '', width: 12 },
      { header: '负责人', render: (r) => r.handler?.name || '', width: 12 },
      { header: '创建时间', key: 'created_at', width: 20 }
    ]
    const ok = await exportToExcel(res.data, columns, `实验代操作订单_${dayjs().format('YYYY-MM-DD')}`)
    if (!ok) {
      message.warning('暂无可导出的数据')
    }
  } catch (error) {
    console.error('导出失败：', error)
    message.error('导出失败')
  } finally {
    exportLoading.value = false
  }
}

// ========== 初始化 ==========

onMounted(() => {
  // 检查路由参数，如果有 status 参数则自动筛选
  if (route.query.status !== undefined) {
    searchForm.status = Number(route.query.status)
  }
  
  fetchTableData()
  loadOptions()
  loadAdvanceDays()
})
</script>

<style lang="less" scoped>
.experiment-operation-list-container {
  .search-form {
    margin-bottom: 16px;
  }

  .action-bar {
    margin-bottom: 16px;
  }

  .price-hint {
    color: #999;
    font-size: 12px;
  }

  .price-error {
    color: #cf1322;
  }

  .amount-strong {
    color: #cf1322;
  }

  .amount-cell {
    font-weight: 500;
  }

  .amount-sub {
    color: #999;
    font-size: 12px;
  }

  .line-through {
    text-decoration: line-through;
  }

  .overtime-line {
    margin-bottom: 8px;
  }

  .hour-edit {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
  }
}

.date-slots-container {
  .date-slot-item {
    margin-bottom: 16px;
    
    .date-card {
      :deep(.ant-card-head) {
        min-height: 40px;
        padding: 0 12px;
        
        .ant-card-head-title {
          padding: 8px 0;
          font-size: 14px;
        }
      }
      
      :deep(.ant-card-body) {
        padding: 12px;
      }
      
      :deep(.ant-form-item) {
        margin-bottom: 12px;
        
        &:last-child {
          margin-bottom: 0;
        }
      }
    }
  }
}
</style>
