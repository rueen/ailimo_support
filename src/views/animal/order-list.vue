<template>
  <div class="animal-order-list-container">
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
        <a-form-item label="品牌">
          <a-select
            v-model:value="searchForm.brand_id"
            placeholder="请选择"
            allow-clear
            style="width: 150px"
            :options="brandOptions"
            :field-names="{ label: 'name', value: 'id' }"
            @change="handleBrandChange"
          />
        </a-form-item>
        <a-form-item label="品系">
          <a-select
            v-model:value="searchForm.variety_id"
            placeholder="请选择"
            allow-clear
            style="width: 150px"
            :options="varietyOptions"
            :field-names="{ label: 'name', value: 'id' }"
            :disabled="!searchForm.brand_id"
          />
        </a-form-item>
        <a-form-item label="规格">
          <a-select
            v-model:value="searchForm.specification_id"
            placeholder="请选择"
            allow-clear
            style="width: 120px"
            :options="specificationOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="性别">
          <a-select
            v-model:value="searchForm.gender"
            placeholder="请选择"
            allow-clear
            style="width: 100px"
          >
            <a-select-option :value="0">雌性</a-select-option>
            <a-select-option :value="1">雄性</a-select-option>
            <a-select-option :value="2">不限</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="导师姓名">
          <a-input
            v-model:value="searchForm.supervisor_name"
            placeholder="请输入导师姓名"
            allow-clear
            style="width: 120px"
          />
        </a-form-item>
        <a-form-item label="订购人">
          <a-input
            v-model:value="searchForm.orderer_name"
            placeholder="请输入订购人姓名"
            allow-clear
            style="width: 120px"
          />
        </a-form-item>
        <a-form-item label="联系电话">
          <a-input
            v-model:value="searchForm.contact_phone"
            placeholder="请输入联系电话"
            allow-clear
            style="width: 120px"
          />
        </a-form-item>
        <a-form-item label="环境">
          <a-select
            v-model:value="searchForm.environment_id"
            placeholder="请选择"
            allow-clear
            style="width: 120px"
            :options="environmentOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="要求">
          <a-select
            v-model:value="searchForm.requirement_id"
            placeholder="请选择"
            allow-clear
            style="width: 120px"
            :options="requirementOptions"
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
            <a-select-option :value="0">待处理</a-select-option>
            <a-select-option :value="1">进行中</a-select-option>
            <a-select-option :value="2">已拒绝</a-select-option>
            <a-select-option :value="3">已完成</a-select-option>
            <a-select-option :value="4">已取消</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="到货日期">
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
          v-if="userStore.hasPermission('animal_order:create')"
          type="primary"
          @click="handleAdd"
        >
          <PlusOutlined />
          新增订单
        </a-button>
        <template v-if="userStore.hasPermission('animal_order:audit') && selectedRowKeys.length > 0">
          <a-button type="primary" @click="handleBatchApprove">
            批量审核通过（{{ selectedRowKeys.length }}）
          </a-button>
          <a-button danger @click="handleBatchReject">
            批量审核拒绝（{{ selectedRowKeys.length }}）
          </a-button>
        </template>
        <a-button
          v-if="userStore.hasPermission('animal_order:list')"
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
      :row-selection="userStore.hasPermission('animal_order:audit') ? rowSelection : null"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'animal_info'">
          <div>品牌：{{ record.brand?.name }}</div>
          <div>品系：{{ record.variety?.name }}</div>
          <div>规格：{{ record.specification?.name }}</div>
          <div>性别：{{ record.genderText || getGenderText(record.gender) }}</div>
          <div>数量：{{ record.quantity ?? '-' }}</div>
          <div>是否打耳标：{{ record.need_ear_tag ? '是' : '否' }}</div>
        </template>
        <template v-else-if="column.key === 'amount'">
          <div class="amount-cell">{{ formatMoney(animalPayableAmount(record.amount, record.shipping_fee, record.packaging_fee), '询价') }}</div>
          <div v-if="!isBlankValue(record.shipping_fee) || !isBlankValue(record.packaging_fee)" class="amount-sub">
            运费 {{ formatMoney(record.shipping_fee) }} · 包装 {{ formatMoney(record.packaging_fee) }}
          </div>
          <div v-if="isManualPrice(record) || isFeeAdjusted(record)" class="amount-sub">
            <a-tag color="orange" style="margin-right: 4px">已调价</a-tag>
            <span v-if="isManualPrice(record)" class="line-through">{{ formatMoney(record.calculated_amount) }}</span>
          </div>
          <div v-if="!isManualPrice(record) && record.amount !== null && record.amount !== undefined && Number(record.discount_rate) < 100" class="amount-sub">
            {{ formatDiscount(record.discount_rate) }}
          </div>
        </template>
        <template v-if="column.key === 'orderer_info'">
          <div>导师姓名：{{ record.supervisor_name }}</div>
          <div>订购人：{{ record.orderer_name }}</div>
          <div>联系电话：{{ record.contact_phone }}</div>
          <div>地址：{{ record.province?.name }} {{ record.city?.name }} {{ record.district?.name }} {{ record.address }}</div>
        </template>
        <template v-if="column.key === 'requirement_info'">
          <div>环境：{{ record.environment?.name }}</div>
          <div>要求：{{ record.requirement?.name }}</div>
          <div>到货日期：{{ record.delivery_date }}</div>
        </template>
        <template v-if="column.key === 'status'">
          <a-tag :color="getStatusColor(record.status)">
            {{ getStatusText(record.status) }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button
              v-if="userStore.hasPermission('animal_order:detail')"
              type="link"
              size="small"
              @click="handleView(record)"
            >
              详情
            </a-button>
            <a-button
              v-if="userStore.hasPermission('animal_order:update')"
              type="link"
              size="small"
              @click="handleEdit(record)"
            >
              编辑
            </a-button>
            <a-button
              v-if="record.status === 0 && userStore.hasPermission('animal_order:audit')"
              type="link"
              size="small"
              @click="handleApprove(record)"
            >
              审核通过
            </a-button>
            <a-button
              v-if="record.status === 0 && userStore.hasPermission('animal_order:audit')"
              type="link"
              danger
              size="small"
              @click="handleReject(record)"
            >
              审核拒绝
            </a-button>
            <a-popconfirm
              v-if="record.status === 1 && userStore.hasPermission('animal_order:complete')"
              title="确定完成该订单吗？"
              @confirm="handleComplete(record)"
            >
              <a-button type="link" size="small">
                完成
              </a-button>
            </a-popconfirm>
            <a-popconfirm
              v-if="record.status === 1 && userStore.hasPermission('animal_order:cancel')"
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
      :width="800"
      :confirm-loading="submitting"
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
            :options="formVarietyOptions"
            :field-names="{ label: 'name', value: 'id' }"
            :disabled="!formData.brand_id"
          />
        </a-form-item>
        <a-form-item label="规格" name="specification_id">
          <a-select
            v-model:value="formData.specification_id"
            placeholder="请选择规格"
            :options="specificationOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="性别" name="gender">
          <a-select
            v-model:value="formData.gender"
            placeholder="请选择性别"
          >
            <a-select-option :value="0">雌性</a-select-option>
            <a-select-option :value="1">雄性</a-select-option>
            <a-select-option :value="2">不限</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="环境" name="environment_id">
          <a-select
            v-model:value="formData.environment_id"
            placeholder="请选择环境"
            :options="environmentOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="要求" name="requirement_id">
          <a-select
            v-model:value="formData.requirement_id"
            placeholder="请选择要求"
            :options="requirementOptions"
            :field-names="{ label: 'name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="数量" name="quantity">
          <a-input-number
            v-model:value="formData.quantity"
            :min="1"
            :max="99999"
            :precision="0"
            :step="1"
            placeholder="请输入数量"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="是否打耳标" name="need_ear_tag">
          <a-radio-group v-model:value="formData.need_ear_tag">
            <a-radio :value="true">是</a-radio>
            <a-radio :value="false">否</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="导师姓名" name="supervisor_name">
          <a-input
            v-model:value="formData.supervisor_name"
            placeholder="请输入导师姓名"
          />
        </a-form-item>
        <a-form-item label="订购人姓名" name="orderer_name">
          <a-input
            v-model:value="formData.orderer_name"
            placeholder="请输入订购人姓名"
          />
        </a-form-item>
        <a-form-item label="联系电话" name="contact_phone">
          <a-input
            v-model:value="formData.contact_phone"
            placeholder="请输入联系电话（11位）"
            :maxlength="11"
          />
        </a-form-item>
        <a-form-item label="到货日期" name="delivery_date">
          <a-date-picker
            v-model:value="formData.delivery_date"
            format="YYYY-MM-DD"
            :value-format="'YYYY-MM-DD'"
            :disabled-date="disabledDate"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="收货地址" name="region">
          <RegionCascader
            v-model:province-id="formData.province_id"
            v-model:city-id="formData.city_id"
            v-model:district-id="formData.district_id"
            select-width="162px"
            @change="handleRegionChange"
          />
        </a-form-item>
        <a-form-item label="详细地址" name="address">
          <a-textarea v-model:value="formData.address" :rows="2" placeholder="请输入详细地址" allow-clear />
        </a-form-item>
        <a-form-item label="备注" name="remark">
          <a-textarea
            v-model:value="formData.remark"
            placeholder="请输入备注"
            :rows="3"
          />
        </a-form-item>

        <a-form-item label="订单价格">
          <div class="price-box">
            <template v-if="formData.id">
              <div class="price-row">
                <span class="price-label">下单金额</span>
                <span>
                  {{ formatMoney(formData.originalPrice?.calculated_amount) }}
                  <span v-if="formData.originalPrice?.calculated_amount !== null && formData.originalPrice?.calculated_amount !== undefined" class="price-hint">
                    （{{ formatAnimalPrice(formData.originalPrice?.unit_price) }} ×
                    {{ formData.originalPrice?.quantity }}，{{ formatDiscount(formData.originalPrice?.discount_rate) }}）
                  </span>
                </span>
              </div>
              <div v-if="willRecalculate" class="price-row">
                <span class="price-label">重新计算</span>
                <span v-if="!canQuote" class="price-hint">请选择品系、规格、性别，并填写 1-99999 的整数数量</span>
                <span v-else-if="quoteFailed" class="price-hint" style="color: #cf1322">
                  报价失败
                  <a-button type="link" size="small" @click="refreshQuote">重试</a-button>
                </span>
                <span v-else-if="quote && !quote.priced" class="price-hint">
                  {{ quote.hint || '未设置单价（询价）' }}
                </span>
                <span v-else-if="quote">
                  {{ formatMoney(quote.calculated_amount) }}
                  <span class="price-hint">
                    （{{ formatAnimalPrice(quote.unit_price) }} × {{ quote.quantity }} 只
                    = {{ formatMoney(quote.original_amount) }}，{{ formatDiscount(quote.discount_rate) }}）
                  </span>
                </span>
                <span v-else class="price-hint">计算中...</span>
              </div>
              <div v-if="willRecalculate" class="price-hint">
                已修改品系、规格、性别、数量或用户，保存后订单金额按当前单价和折扣重新计算。
              </div>
            </template>
            <a-spin v-else :spinning="quoteLoading" size="small">
              <div class="price-row">
                <span class="price-label">下单金额</span>
                <span v-if="!canQuote" class="price-hint">请选择品系、规格、性别，并填写 1-99999 的整数数量</span>
                <span v-else-if="quoteFailed" class="price-hint" style="color: #cf1322">
                  报价失败
                  <a-button type="link" size="small" @click="refreshQuote">重试</a-button>
                </span>
                <span v-else-if="quote && !quote.priced" class="price-hint">
                  {{ quote.hint || '未设置单价（询价），可在下方填写调整金额' }}
                </span>
                <span v-else-if="quote">
                  {{ formatMoney(quote.calculated_amount) }}
                  <span class="price-hint">
                    （{{ formatAnimalPrice(quote.unit_price) }} × {{ quote.quantity }} 只
                    = {{ formatMoney(quote.original_amount) }}，{{ formData.user_id ? formatDiscount(quote.discount_rate) : '未选择用户，暂按无折扣计算' }}）
                  </span>
                </span>
              </div>
            </a-spin>
            <div v-if="quote?.price_note && (!formData.id || willRecalculate)" class="price-hint">价格备注：{{ quote.price_note }}（不自动计入金额）</div>
          </div>
        </a-form-item>
        <a-form-item label="调整金额" name="manual_amount">
          <a-input-number
            v-model:value="formData.manual_amount"
            :min="0"
            :max="99999999"
            :precision="2"
            addon-before="¥"
            :placeholder="willRecalculate ? '不填则使用重新计算的金额' : '不填则使用下单金额'"
            style="width: 100%"
          />
          <div class="price-hint">要改成其他金额，请填写调整金额和调价说明。修改品系、规格、性别、数量或用户后，调整金额和调价说明会清空。</div>
        </a-form-item>
        <a-form-item v-if="needsPriceRemark" label="调价说明" name="price_remark">
          <a-input
            v-model:value="formData.price_remark"
            :maxlength="200"
            placeholder="请填写调价原因（必填，仅管理端可见）"
            allow-clear
          />
        </a-form-item>
        <a-form-item label="保存后订购金额">
          <span v-if="savedAmountPending" class="price-hint">计算中...</span>
          <template v-else>
            <b class="amount-strong">{{ formatMoney(savedFinalAmount) }}</b>
            <span class="price-hint" style="margin-left: 8px">{{ savedAmountSource }}</span>
          </template>
        </a-form-item>
        <a-form-item label="运费" name="shipping_fee">
          <a-input-number
            v-model:value="formData.shipping_fee"
            :min="0"
            :max="99999999"
            :precision="2"
            addon-before="¥"
            addon-after="/单"
            :placeholder="feeInputPlaceholder('shipping_fee', '运费')"
            style="width: 100%"
            @change="onFeeChange('shipping_fee')"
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
            :placeholder="feeInputPlaceholder('packaging_fee', '包装费')"
            style="width: 100%"
            @change="onFeeChange('packaging_fee')"
          />
          <div v-if="shippingOpenedBlank && packagingOpenedBlank" class="price-hint">
            该订单尚未记录运费和包装费。留空则继续不计入，填写后保存才会计入。
          </div>
          <div v-else-if="shippingOpenedBlank" class="price-hint">
            运费尚未记录。留空则不计入，填写后保存才会计入。
          </div>
          <div v-else-if="packagingOpenedBlank" class="price-hint">
            包装费尚未记录。留空则不计入，填写后保存才会计入。
          </div>
          <div v-else-if="formData.id" class="price-hint">
            更换品系或规格时，未改过的费用会改成新组合的默认值。已改过的数字会保留。留空保存则这项费用不再计入。单独修改运费或包装费时需要填写调价说明。
          </div>
          <div v-else class="price-hint">
            未填写时按品系和规格的默认费用保存，免收请填 0。更换品系或规格时，未改过的费用会改成新组合的默认值。改成其他金额时需要填写调价说明。
          </div>
        </a-form-item>
        <a-form-item label="保存后应付合计">
          <span v-if="savedAmountPending" class="price-hint">计算中...</span>
          <template v-else>
            <b class="amount-strong">{{ formatMoney(savedPayableAmount, '询价') }}</b>
            <span class="price-hint" style="margin-left: 8px">{{ payableCaption }}</span>
          </template>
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

    <!-- 订单详情对话框 -->
    <a-modal
      v-model:open="detailModalVisible"
      title="订单详情"
      :width="800"
      :footer="null"
    >
      <a-descriptions :column="2" bordered>
        <a-descriptions-item label="订单号">{{ detailData.order_sn }}</a-descriptions-item>
        <a-descriptions-item label="订单状态">
          <a-tag :color="getStatusColor(detailData.status)">
            {{ getStatusText(detailData.status) }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="品牌">{{ detailData.brand?.name || '-' }}</a-descriptions-item>
        <a-descriptions-item label="品系">{{ detailData.variety?.name || '-' }}</a-descriptions-item>
        <a-descriptions-item label="规格">{{ detailData.specification?.name || '-' }}</a-descriptions-item>
        <a-descriptions-item label="性别">
          {{ detailData.genderText || getGenderText(detailData.gender) }}
        </a-descriptions-item>
        <a-descriptions-item label="环境">{{ detailData.environment?.name || '-' }}</a-descriptions-item>
        <a-descriptions-item label="要求">{{ detailData.requirement?.name || '-' }}</a-descriptions-item>
        <a-descriptions-item label="数量">{{ detailData.quantity ?? '-' }}</a-descriptions-item>
        <a-descriptions-item label="单价">
          {{ isBlankValue(detailData.unit_price) ? '询价' : formatAnimalPrice(detailData.unit_price) }}
        </a-descriptions-item>
        <a-descriptions-item label="原价">{{ formatMoney(detailData.original_amount) }}</a-descriptions-item>
        <a-descriptions-item label="用户折扣">{{ formatDiscount(detailData.discount_rate) }}</a-descriptions-item>
        <a-descriptions-item label="计算金额">{{ formatMoney(detailData.calculated_amount) }}</a-descriptions-item>
        <a-descriptions-item label="调整金额">{{ formatMoney(detailData.manual_amount) }}</a-descriptions-item>
        <a-descriptions-item label="订购金额">
          <b class="amount-strong">{{ formatMoney(detailData.amount, '询价') }}</b>
        </a-descriptions-item>
        <a-descriptions-item label="运费">{{ formatMoney(detailData.shipping_fee) }}</a-descriptions-item>
        <a-descriptions-item label="包装费">{{ formatMoney(detailData.packaging_fee) }}</a-descriptions-item>
        <a-descriptions-item label="应付合计">
          <b class="amount-strong">{{ formatMoney(animalPayableAmount(detailData.amount, detailData.shipping_fee, detailData.packaging_fee), '询价') }}</b>
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.price_remark" label="调价说明" :span="2">
          {{ detailData.price_remark }}
        </a-descriptions-item>
        <a-descriptions-item label="是否打耳标">
          {{ detailData.need_ear_tag ? '是' : '否' }}
        </a-descriptions-item>
        <a-descriptions-item label="备注" :span="2">{{ detailData.remark || '-' }}</a-descriptions-item>
        <a-descriptions-item label="到货日期">{{ detailData.delivery_date || '-' }}</a-descriptions-item>
        <a-descriptions-item label="导师姓名">{{ detailData.supervisor_name || '-' }}</a-descriptions-item>
        <a-descriptions-item label="订购人" :span="2">
          <div>{{ detailData.orderer_name || '-' }}</div>
          <div>{{ detailData.contact_phone || '-' }}</div>
          <div>{{ detailData.province?.name }} {{ detailData.city?.name }} {{ detailData.district?.name }} {{ detailData.address || '-' }}</div>
        </a-descriptions-item>
        <a-descriptions-item label="下单用户" :span="2">
          <div>{{ detailData.user?.name || '-' }}</div>
          <div>{{ detailData.user?.phone || '-' }}</div>
        </a-descriptions-item>
        <a-descriptions-item label="负责人">{{ detailData.handler?.name || '-' }}</a-descriptions-item>
        <a-descriptions-item v-if="detailData.reject_reason" label="拒绝原因" :span="2">{{ detailData.reject_reason || '-' }}</a-descriptions-item>
        
        <a-descriptions-item v-if="detailData.audit_by" label="审核人">
          {{ detailData.audit_by?.username || '-' }}
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.audit_time" label="审核时间">{{ detailData.audit_time || '-' }}</a-descriptions-item>
        <a-descriptions-item v-if="detailData.completed_time" label="完成时间">{{ detailData.completed_time || '-' }}</a-descriptions-item>
        <a-descriptions-item v-if="detailData.cancel_time" label="取消时间">
          {{ detailData.cancel_time || '-' }}
        </a-descriptions-item>
        <a-descriptions-item v-if="detailData.created_at" label="创建时间">{{ detailData.created_at || '-' }}</a-descriptions-item>
        <a-descriptions-item v-if="detailData.updated_at" label="更新时间">{{ detailData.updated_at || '-' }}</a-descriptions-item>
      </a-descriptions>
      <a-divider orientation="left" plain>价格变更记录</a-divider>
      <PriceLogTimeline :logs="priceLogs" :loading="priceLogsLoading" />
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { message } from 'ant-design-vue'
import dayjs from 'dayjs'
import {
  SearchOutlined,
  ReloadOutlined,
  PlusOutlined,
  DownloadOutlined
} from '@ant-design/icons-vue'
import {
  getAnimalOrderList,
  getAnimalOrderDetail,
  createAnimalOrder,
  updateAnimalOrder,
  auditAnimalOrder,
  batchAuditAnimalOrder,
  completeAnimalOrder,
  cancelAnimalOrder,
  getAnimalBrandOptions,
  getAnimalVarietyOptions,
  getAnimalSpecificationOptions,
  getAnimalRequirementOptions,
  exportAnimalOrders,
  quoteAnimalOrder,
  getAnimalOrderPriceLogs
} from '@/api/animal'
import { formatMoney, formatDiscount, formatAnimalPrice, isBlankValue, animalPayableAmount } from '@/utils/price'
import PriceLogTimeline from '@/components/PriceLogTimeline.vue'
import { exportToExcel, ORDER_STATUS_MAP, GENDER_MAP } from '@/utils/export'
import { getEnvironmentTypeOptions, getHandlerOptions } from '@/api/config'
import { getUserList } from '@/api/user'
import { useUserStore } from '@/store'
import RegionCascader from '@/components/RegionCascader.vue'

const userStore = useUserStore()
const route = useRoute()

// ========== 搜索表单 ==========

const searchForm = reactive({
  order_sn: '',
  brand_id: undefined,
  variety_id: undefined,
  specification_id: undefined,
  gender: undefined,
  supervisor_name: '',
  orderer_name: '',
  contact_phone: '',
  environment_id: undefined,
  requirement_id: undefined,
  status: undefined
})

const dateRange = ref([])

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
    order_sn: '',
    brand_id: undefined,
    variety_id: undefined,
    specification_id: undefined,
    gender: undefined,
    supervisor_name: '',
    orderer_name: '',
    contact_phone: '',
    environment_id: undefined,
    requirement_id: undefined,
    status: undefined
  })
  dateRange.value = []
  handleSearch()
}

/**
 * 品牌变化
 */
const handleBrandChange = () => {
  searchForm.variety_id = undefined
  if (searchForm.brand_id) {
    loadVarietyOptions(searchForm.brand_id)
  } else {
    varietyOptions.value = []
  }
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

/**
 * 表格列配置
 */
const columns = [
  { title: '订单号', dataIndex: 'order_sn', width: 150 },
  { title: '动物信息', key: 'animal_info', width: 100 },
  { title: '订购人信息', key: 'orderer_info', width: 100 },
  { title: '要求信息', key: 'requirement_info', width: 100 },
  { title: '应付合计', key: 'amount', width: 180 },
  { title: '状态', key: 'status', width: 100 },
  { title: '操作', key: 'action', fixed: 'right', width: 200 }
]

/**
 * 获取表格数据
 */
const fetchTableData = async () => {
  try {
    loading.value = true
    const params = {
      page: pagination.current,
      pageSize: pagination.pageSize,
      ...searchForm
    }
    
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    
    const res = await getAnimalOrderList(params)
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (error) {
    console.error('获取订单列表失败：', error)
  } finally {
    loading.value = false
  }
}

/**
 * 表格变化
 */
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
    0: '待处理',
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
 * 获取性别文本
 */
const getGenderText = (gender) => {
  const genderMap = {
    0: '雌性',
    1: '雄性',
    2: '不限'
  }
  return genderMap[gender] || '-'
}

// ========== 新增/编辑订单 ==========

const modalVisible = ref(false)
const modalTitle = ref('新增订单')
const formRef = ref()
const formData = reactive({
  id: null,
  user_id: undefined,
  brand_id: undefined,
  variety_id: undefined,
  specification_id: undefined,
  gender: undefined,
  need_ear_tag: false,
  quantity: 1,
  supervisor_name: '',
  orderer_name: '',
  contact_phone: '',
  delivery_date: null,
  // 省市区ID（用于RegionCascader组件绑定和提交到后端）
  province_id: undefined,
  city_id: undefined,
  district_id: undefined,
  address: '',
  environment_id: undefined,
  requirement_id: undefined,
  remark: '',
  manual_amount: null,
  price_remark: '',
  shipping_fee: null,
  packaging_fee: null,
  originalPrice: null
})

const formRules = {
  user_id: [{ required: true, message: '请选择用户', trigger: 'change' }],
  brand_id: [{ required: true, message: '请选择品牌', trigger: 'change' }],
  variety_id: [{ required: true, message: '请选择品系', trigger: 'change' }],
  specification_id: [{ required: true, message: '请选择规格', trigger: 'change' }],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }],
  quantity: [
    { required: true, message: '请输入数量', trigger: 'blur' },
    {
      validator: (rule, value) => {
        if (!Number.isInteger(value) || value < 1 || value > 99999) {
          return Promise.reject('数量必须是 1-99999 的整数')
        }
        return Promise.resolve()
      },
      trigger: 'blur'
    }
  ],
  supervisor_name: [{ required: true, message: '请输入导师姓名', trigger: 'blur' }],
  orderer_name: [{ required: true, message: '请输入订购人姓名', trigger: 'blur' }],
  contact_phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
  ],
  delivery_date: [{ required: true, message: '请选择到货日期', trigger: 'change' }],
  region: [
    {
      required: true,
      validator: () => {
        if (!formData.province_id || !formData.city_id || !formData.district_id) {
          return Promise.reject('请选择完整的省市区')
        }
        return Promise.resolve()
      },
      trigger: 'change'
    }
  ],
  address: [{ required: true, message: '请输入详细地址', trigger: 'blur' }],
  environment_id: [{ required: true, message: '请选择环境', trigger: 'change' }],
  requirement_id: [{ required: true, message: '请选择要求', trigger: 'change' }],
  price_remark: [
    {
      validator: (rule, value) => {
        if (needsPriceRemark.value && !String(value || '').trim()) {
          return Promise.reject('调整订购金额、运费或包装费时必须填写调价说明')
        }
        return Promise.resolve()
      },
      trigger: 'blur'
    }
  ]
}

// 选项数据
const brandOptions = ref([])
const varietyOptions = ref([])
const specificationOptions = ref([])
const requirementOptions = ref([])
const environmentOptions = ref([])
const userOptions = ref([])

/**
 * 表单中的品系选项（根据选择的品牌动态加载）
 */
const formVarietyOptions = computed(() => {
  return varietyOptions.value
})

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
    brand_id: undefined,
    variety_id: undefined,
    specification_id: undefined,
    gender: undefined,
    need_ear_tag: false,
    quantity: 1,
    supervisor_name: '',
    orderer_name: '',
    contact_phone: '',
    delivery_date: null,
    province_id: undefined,
    city_id: undefined,
    district_id: undefined,
    address: '',
    environment_id: undefined,
    requirement_id: undefined,
    remark: '',
    manual_amount: null,
    price_remark: '',
    shipping_fee: null,
    packaging_fee: null,
    originalPrice: null
  })
  shippingOpenedBlank.value = false
  packagingOpenedBlank.value = false
  resetFeeTracking()
  varietyOptions.value = []
  quote.value = null
}

/**
 * 编辑
 */
const handleEdit = (record) => {
  modalTitle.value = '编辑订单'
  modalVisible.value = true
  Object.assign(formData, {
    id: record.id,
    user_id: record.user?.id,
    brand_id: record.brand?.id,
    variety_id: record.variety?.id,
    specification_id: record.specification?.id,
    gender: record.gender,
    need_ear_tag: !!record.need_ear_tag,
    quantity: record.quantity ?? 1,
    supervisor_name: record.supervisor_name,
    orderer_name: record.orderer_name,
    contact_phone: record.contact_phone,
    delivery_date: record.delivery_date,
    // 从响应数据中获取省市区ID
    province_id: record.province_id,
    city_id: record.city_id,
    district_id: record.district_id,
    address: record.address,
    environment_id: record.environment?.id,
    requirement_id: record.requirement?.id,
    remark: record.remark,
    manual_amount: record.manual_amount ?? null,
    price_remark: record.price_remark || '',
    shipping_fee: isBlankValue(record.shipping_fee) ? null : Number(record.shipping_fee),
    packaging_fee: isBlankValue(record.packaging_fee) ? null : Number(record.packaging_fee),
    originalPrice: {
      variety_id: record.variety?.id,
      specification_id: record.specification?.id,
      gender: record.gender,
      quantity: record.quantity ?? 1,
      user_id: record.user?.id,
      unit_price: record.unit_price,
      calculated_amount: record.calculated_amount,
      discount_rate: record.discount_rate,
      manual_amount: record.manual_amount ?? null,
      price_remark: record.price_remark || ''
    }
  })
  // 设置用户选项
  if (record.user) {
    userOptions.value = [record.user]
  }
  // 如果选择了品牌，加载对应的品系
  shippingOpenedBlank.value = isBlankValue(record.shipping_fee)
  packagingOpenedBlank.value = isBlankValue(record.packaging_fee)
  resetFeeTracking()
  captureOpenedFees(record)
  if (record.brand?.id) {
    loadVarietyOptions(record.brand.id)
  }
}

/**
 * 提交
 */
const submitting = ref(false)

const handleSubmit = async () => {
  if (submitting.value) return
  submitting.value = true
  try {
    await waitForQuote()
    const original = formData.originalPrice || {}
    const specChanged = !!formData.id && (
      String(formData.variety_id ?? '') !== String(original.variety_id ?? '')
      || String(formData.specification_id ?? '') !== String(original.specification_id ?? '')
    )
    const quoteReady = !!quote.value && !quoteFailed.value
    if ((!formData.id || specChanged) && !quoteReady) {
      message.error('报价未完成，请稍后再保存')
      return
    }
    refreshFeeDirty()
    await formRef.value.validate()
    const data = {
      user_id: formData.user_id,
      brand_id: formData.brand_id,
      variety_id: formData.variety_id,
      specification_id: formData.specification_id,
      gender: formData.gender,
      need_ear_tag: formData.need_ear_tag,
      quantity: formData.quantity,
      supervisor_name: formData.supervisor_name,
      orderer_name: formData.orderer_name,
      contact_phone: formData.contact_phone,
      delivery_date: formData.delivery_date,
      address: formData.address,
      environment_id: formData.environment_id,
      requirement_id: formData.requirement_id,
      remark: formData.remark,
      manual_amount: formData.manual_amount,
      price_remark: formData.price_remark,
      shipping_fee: formData.shipping_fee,
      packaging_fee: formData.packaging_fee,
      province_id: formData.province_id,
      city_id: formData.city_id,
      district_id: formData.district_id
    }
    
    if (formData.id) {
      await updateAnimalOrder(formData.id, data)
      message.success('更新成功')
    } else {
      await createAnimalOrder(data)
      message.success('创建成功')
    }
    
    modalVisible.value = false
    fetchTableData()
  } catch (error) {
    if (error.errorFields) {
      return
    }
    console.error('提交失败：', error)
    message.error(error.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

/**
 * 取消
 */
const handleModalCancel = () => {
  formRef.value?.resetFields()
}

/**
 * 收货地址变化
 */
const handleRegionChange = () => {
  // 手动触发表单验证
  formRef.value?.validateFields(['region']).catch(() => {})
}

/**
 * 表单中品牌变化
 */
const handleFormBrandChange = () => {
  formData.variety_id = undefined
  if (formData.brand_id) {
    loadVarietyOptions(formData.brand_id)
  } else {
    varietyOptions.value = []
  }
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
 * 禁用日期（不能选择过去的日期）
 */
const disabledDate = (current) => {
  // return current && current < dayjs().startOf('day')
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
      const res = await batchAuditAnimalOrder({
        ids: selectedRowKeys.value,
        status: 1,
        handler_id: handler_id.value
      })
      message.success(`批量审核通过，成功 ${res.data?.success_count ?? selectedRowKeys.value.length} 条`)
      selectedRowKeys.value = []
    } else {
      await auditAnimalOrder(currentRecord.value.id, {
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
      const res = await batchAuditAnimalOrder({
        ids: selectedRowKeys.value,
        status: 2,
        reject_reason: reject_reason.value
      })
      message.success(`批量审核拒绝，成功 ${res.data?.success_count ?? selectedRowKeys.value.length} 条`)
      selectedRowKeys.value = []
    } else {
      await auditAnimalOrder(currentRecord.value.id, {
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

/**
 * 完成订单
 */
const handleComplete = async (record) => {
  try {
    await completeAnimalOrder(record.id)
    message.success('订单已完成')
    fetchTableData()
  } catch (error) {
    console.error('完成订单失败：', error)
    message.error(error.message || '完成订单失败')
  }
}

/**
 * 取消订单
 */
const handleCancel = async (record) => {
  try {
    await cancelAnimalOrder(record.id)
    message.success('订单已取消')
    fetchTableData()
  } catch (error) {
    console.error('取消订单失败：', error)
    message.error(error.message || '取消订单失败')
  }
}

// ========== 查看详情 ==========

const detailModalVisible = ref(false)
const detailData = ref({})
const priceLogs = ref([])
const priceLogsLoading = ref(false)

/**
 * 数量是否为 1-99999 的整数
 * @param {*} value
 * @returns {boolean}
 */
const isValidQuantity = (value) => {
  const n = Number(value)
  return Number.isInteger(n) && n >= 1 && n <= 99999
}

const canQuote = computed(() => (
  !!formData.variety_id
  && !!formData.specification_id
  && formData.gender !== undefined
  && formData.gender !== null
  && isValidQuantity(formData.quantity)
))

/**
 * 订购金额是否被管理员改过
 * @param {Object} record
 * @returns {boolean}
 */
const isManualPrice = (record) => !isBlankValue(record.manual_amount)

/**
 * 运费或包装费是否被管理员改过
 * @param {Object} record
 * @returns {boolean}
 */
const isFeeAdjusted = (record) => Number(record.fee_adjusted) === 1

const quote = ref(null)
const quoteLoading = ref(false)
const quoteFailed = ref(false)
let quoteTimer = null
let quoteSeq = 0
let quoteWaiters = []

/**
 * 结束正在等待报价的保存操作
 */
const settleQuoteWaiters = () => {
  const waiters = quoteWaiters
  quoteWaiters = []
  waiters.forEach((resolve) => resolve())
}

/**
 * 请求报价（防抖，并丢弃过期响应）
 * @param {boolean} [immediate] - 为 true 时立刻请求，用于保存前对齐当前品系和规格
 */
const refreshQuote = (immediate = false) => {
  clearTimeout(quoteTimer)
  const seq = ++quoteSeq
  quote.value = null
  quoteFailed.value = false
  // 切回原规格时先恢复历史费用，报价失败也不会留下另一规格的金额
  if (isOpenedOrderSpec()) restoreOpenedFees()
  if (!modalVisible.value || !canQuote.value) {
    quote.value = null
    quoteLoading.value = false
    settleQuoteWaiters()
    return
  }
  quoteLoading.value = true
  const run = async () => {
    try {
      const res = await quoteAnimalOrder({
        variety_id: formData.variety_id,
        specification_id: formData.specification_id,
        gender: formData.gender,
        quantity: formData.quantity,
        user_id: formData.user_id
      })
      if (seq === quoteSeq) {
        quote.value = res.data
        applyQuotedFees(res.data)
      }
    } catch (error) {
      if (seq === quoteSeq) {
        quote.value = null
        quoteFailed.value = true
      }
      console.error('获取报价失败：', error)
    } finally {
      if (seq === quoteSeq) {
        quoteLoading.value = false
        settleQuoteWaiters()
      }
    }
  }
  if (immediate) {
    run()
    return
  }
  quoteTimer = setTimeout(run, 300)
}

/**
 * 保存前等到当前品系、规格的报价返回，避免把上一个规格的费用存进去。
 * @returns {Promise<void>}
 */
const waitForQuote = () => new Promise((resolve) => {
  if (!modalVisible.value || !canQuote.value || (quote.value && !quoteLoading.value && !quoteFailed.value)) {
    resolve()
    return
  }
  quoteWaiters.push(resolve)
  refreshQuote(true)
})

watch(
  () => [
    modalVisible.value,
    formData.variety_id,
    formData.specification_id,
    formData.gender,
    formData.quantity,
    formData.user_id
  ],
  () => refreshQuote()
)

/**
 * 新增订单始终计算。编辑时品系、规格、性别、数量或用户变化才重新计算。
 */
const willRecalculate = computed(() => {
  if (!formData.id) return true
  const original = formData.originalPrice || {}
  return String(formData.variety_id ?? '') !== String(original.variety_id ?? '')
    || String(formData.specification_id ?? '') !== String(original.specification_id ?? '')
    || String(formData.gender ?? '') !== String(original.gender ?? '')
    || Number(formData.quantity) !== Number(original.quantity)
    || String(formData.user_id ?? '') !== String(original.user_id ?? '')
})

/**
 * 影响价格的字段变化后，清空原来的调整金额和调价说明，避免仍显示已失效的调整。
 * 改回原字段且没有另填调整金额时，恢复原来的订购金额。
 * 运费、包装费是否还在调整，不挡住这笔金额。
 * 费用调整还在、并且已经写了新说明时，保留新说明，不用原来的说明覆盖。
 * @param {boolean} recalculate
 * @param {boolean} [wasRecalculating]
 */
const syncAdjustmentFields = (recalculate, wasRecalculating) => {
  if (!formData.id || wasRecalculating === undefined) return
  const original = formData.originalPrice || {}
  if (recalculate && !wasRecalculating) {
    formData.manual_amount = null
    formData.price_remark = ''
  } else if (!recalculate && wasRecalculating && isBlankValue(formData.manual_amount)) {
    formData.manual_amount = original.manual_amount ?? null
    const feeRemarkPending = feeNeedsRemark('shipping_fee') || feeNeedsRemark('packaging_fee')
    const wroteRemark = !!String(formData.price_remark || '').trim()
    if (!(feeRemarkPending && wroteRemark)) {
      formData.price_remark = original.price_remark || ''
    }
  }
}

watch(willRecalculate, syncAdjustmentFields)

/** 保存后的计算金额 */
const savedCalculatedAmount = computed(() => (
  willRecalculate.value
    ? (quote.value?.calculated_amount ?? null)
    : (formData.originalPrice?.calculated_amount ?? null)
))

/**
 * 保存后的订单金额。填写了调整金额时使用调整金额，否则使用计算金额。
 */
const savedFinalAmount = computed(() => {
  if (!isBlankValue(formData.manual_amount)) return Number(formData.manual_amount)
  return savedCalculatedAmount.value
})

/** 订购金额还在算，或新建订单的默认运费还没取到 */
const savedAmountPending = computed(() => {
  const quotePending = canQuote.value && !quoteFailed.value && (quoteLoading.value || !quote.value)
  const goodsPending = willRecalculate.value && isBlankValue(formData.manual_amount) && quotePending
  const defaultFeePending = !formData.id && quotePending
    && (isBlankValue(formData.shipping_fee) || isBlankValue(formData.packaging_fee))
  return goodsPending || defaultFeePending
})

/**
 * 运费、包装费输入框的占位说明，和这条订单的保存规则一致。
 * 新建留空会按默认费用保存；编辑留空则不再计入。只按这一项自己有没有记录过来提示。
 * @param {'shipping_fee'|'packaging_fee'} field
 * @param {string} label - 运费或包装费
 * @returns {string}
 */
const feeInputPlaceholder = (field, label) => {
  if (field === 'shipping_fee' && shippingOpenedBlank.value) return '未记录，留空则不计入'
  if (field === 'packaging_fee' && packagingOpenedBlank.value) return '未记录，留空则不计入'
  if (formData.id) return '留空则不计入'
  return `按品系和规格的默认${label}`
}

/**
 * 预览里使用的运费或包装费。
 * 新建订单留空时用当前报价的默认费用，和保存结果一致。编辑订单留空则不计入。
 * @param {'shipping_fee'|'packaging_fee'} field
 * @returns {number|null}
 */
const previewFee = (field) => {
  if (!isBlankValue(formData[field])) return formData[field]
  if (formData.id) return null
  const quoted = quote.value?.[field]
  return isBlankValue(quoted) ? null : Number(quoted)
}

const shippingOpenedBlank = ref(false)
const packagingOpenedBlank = ref(false)

/**
 * 本次打开弹窗后，管理员是否手改过这项费用。程序带入默认值不算。
 */
const feeDirty = reactive({
  shipping_fee: false,
  packaging_fee: false
})

/** 大于 0 时忽略输入框的变更事件 */
let suppressFeeChange = 0

/**
 * 打开编辑弹窗时的费用快照。换规格后再切回来时，用它恢复没手改过的费用。
 */
const emptyFeeSnapshot = () => ({
  ready: false,
  varietyId: null,
  specificationId: null,
  shippingFee: null,
  packagingFee: null,
  shippingAdjusted: false,
  packagingAdjusted: false
})

let openedFeeSnapshot = emptyFeeSnapshot()

/**
 * 本次报价对应的品系和规格，以及这次目录报价。
 * 费用仍等于这里的金额时，说明输入框还在跟着目录，而不是管理员的人工金额。
 */
let feeBaseline = emptyFeeSnapshot()

/**
 * 清空本次编辑的费用跟踪
 */
const resetFeeTracking = () => {
  feeDirty.shipping_fee = false
  feeDirty.packaging_fee = false
  openedFeeSnapshot = emptyFeeSnapshot()
  feeBaseline = emptyFeeSnapshot()
}

/**
 * 编辑订单时，用订单自己的费用做基线，不等第一次报价。
 * @param {Object} record
 */
const captureOpenedFees = (record) => {
  const shipping = isBlankValue(record.shipping_fee) ? null : Number(record.shipping_fee)
  const packaging = isBlankValue(record.packaging_fee) ? null : Number(record.packaging_fee)
  openedFeeSnapshot = {
    ready: true,
    varietyId: record.variety?.id,
    specificationId: record.specification?.id,
    shippingFee: shipping,
    packagingFee: packaging,
    shippingAdjusted: Number(record.shipping_adjusted) === 1,
    packagingAdjusted: Number(record.packaging_adjusted) === 1
  }
  feeBaseline = { ...openedFeeSnapshot }
}

/**
 * 品系和规格是否是同一组合
 * @param {*} leftVariety
 * @param {*} leftSpec
 * @param {*} rightVariety
 * @param {*} rightSpec
 * @returns {boolean}
 */
const isSameSpec = (leftVariety, leftSpec, rightVariety, rightSpec) => (
  String(leftVariety ?? '') === String(rightVariety ?? '')
  && String(leftSpec ?? '') === String(rightSpec ?? '')
)

/**
 * 当前选择是否回到了打开订单时的品系和规格
 * @returns {boolean}
 */
const isOpenedOrderSpec = () => (
  !!formData.id && isSameSpec(
    formData.variety_id,
    formData.specification_id,
    openedFeeSnapshot.varietyId,
    openedFeeSnapshot.specificationId
  )
)

/**
 * 打开订单时这项费用的金额
 * @param {'shipping_fee'|'packaging_fee'} field
 * @returns {number|null}
 */
const openedFeeAmount = (field) => (
  field === 'shipping_fee' ? openedFeeSnapshot.shippingFee : openedFeeSnapshot.packagingFee
)

/**
 * 两个费用是否相同，空和空相同
 * @param {*} left
 * @param {*} right
 * @returns {boolean}
 */
const sameFeeValue = (left, right) => {
  if (isBlankValue(left) && isBlankValue(right)) return true
  return sameMoney(left, right)
}

/**
 * 当前品系和规格下，这项费用如果没被手改，应该显示的金额。
 * 已调过或从未记录的费用保持打开订单时的值；其余费用在原规格上用快照，换规格后用新默认。
 * @param {'shipping_fee'|'packaging_fee'} field
 * @returns {number|null}
 */
const systemFee = (field) => {
  if (!formData.id) return quotedDefault(field)
  const adjustedKey = field === 'shipping_fee' ? 'shippingAdjusted' : 'packagingAdjusted'
  const snapshotFee = openedFeeAmount(field)
  if (openedFeeSnapshot[adjustedKey] || isBlankValue(snapshotFee)) return snapshotFee
  if (isOpenedOrderSpec()) return snapshotFee
  const fallback = quotedDefault(field)
  return fallback === null ? snapshotFee : fallback
}

/**
 * 这项费用是否还是系统会自动带入的金额。
 * 新建订单把预填清空，保存时仍按默认费用，也不算手改。
 * @param {'shipping_fee'|'packaging_fee'} field
 * @returns {boolean}
 */
const feeTracksCatalog = (field) => {
  const current = formData[field]
  if (!formData.id && isBlankValue(current)) return true
  return sameFeeValue(current, systemFee(field))
}

/**
 * 按当前金额重新判断运费、包装费有没有被手改
 */
const refreshFeeDirty = () => {
  feeDirty.shipping_fee = !feeTracksCatalog('shipping_fee')
  feeDirty.packaging_fee = !feeTracksCatalog('packaging_fee')
}

/**
 * 记录管理员手改了运费或包装费。
 * 报价还没回来时只标记正在改的这一项，避免另一项被误判成手改。
 * @param {'shipping_fee'|'packaging_fee'} field
 */
const onFeeChange = (field) => {
  if (suppressFeeChange > 0) return
  if (!quote.value) {
    feeDirty[field] = true
    return
  }
  feeDirty[field] = !feeTracksCatalog(field)
}

/**
 * 两个金额是否相等。有一项为空则不相等。
 * @param {*} left
 * @param {*} right
 * @returns {boolean}
 */
const sameMoney = (left, right) => !isBlankValue(left) && !isBlankValue(right) && Number(left) === Number(right)

/**
 * 当前报价给出的这项默认费用
 * @param {'shipping_fee'|'packaging_fee'} field
 * @returns {number|null}
 */
const quotedDefault = (field) => {
  const quoted = quote.value?.[field]
  return isBlankValue(quoted) ? null : Number(quoted)
}

/**
 * 这次手改是否需要调价说明。
 * 金额等于当前规格的默认费用，或仍停在打开订单时的快照上，都不需要。
 * @param {'shipping_fee'|'packaging_fee'} field
 * @returns {boolean}
 */
const feeNeedsRemark = (field) => {
  if (!feeDirty[field]) return false
  const current = formData[field]
  const fallback = quotedDefault(field)
  if (fallback !== null && sameMoney(current, fallback)) return false
  if (!formData.id && isBlankValue(current)) return false
  if (isOpenedOrderSpec() && sameFeeValue(current, openedFeeAmount(field))) return false
  return true
}

/** 调整订购金额，或手改运费、包装费时，必须填写调价说明 */
const needsPriceRemark = computed(() => (
  !isBlankValue(formData.manual_amount) || feeNeedsRemark('shipping_fee') || feeNeedsRemark('packaging_fee')
))

/**
 * 切回打开订单时的品系和规格，立刻恢复没手改、也没调过价的费用。
 * 不依赖这次报价是否成功。
 */
const restoreOpenedFees = () => {
  if (!openedFeeSnapshot.ready || !isOpenedOrderSpec()) return
  suppressFeeChange += 1
  try {
    const restoreFee = (field, adjustedKey) => {
      if (feeDirty[field] || openedFeeSnapshot[adjustedKey]) return
      const snapshotFee = openedFeeAmount(field)
      formData[field] = isBlankValue(snapshotFee) ? null : Number(snapshotFee)
    }
    restoreFee('shipping_fee', 'shippingAdjusted')
    restoreFee('packaging_fee', 'packagingAdjusted')
    feeBaseline = { ...openedFeeSnapshot, ready: true }
  } finally {
    nextTick(() => {
      suppressFeeChange = Math.max(0, suppressFeeChange - 1)
      if (suppressFeeChange === 0) refreshFeeDirty()
    })
  }
}

/**
 * 已经换到其他品系或规格后，同一规格再次报价时同步仍跟着目录的费用。
 * 手改过、原本调过价，或订单上从未记录的空白费用保持不动。
 * @param {Object} next
 */
const syncRetainedSpecFees = (next) => {
  const followFee = (field, adjustedKey, baselineFee) => {
    if (openedFeeSnapshot[adjustedKey] || feeDirty[field]) return
    const snapshotFee = openedFeeAmount(field)
    if (isBlankValue(formData[field]) && isBlankValue(snapshotFee)) return
    if (isBlankValue(formData[field]) || sameMoney(formData[field], baselineFee)) {
      formData[field] = Number(next[field])
    }
  }
  followFee('shipping_fee', 'shippingAdjusted', feeBaseline.shippingFee)
  followFee('packaging_fee', 'packagingAdjusted', feeBaseline.packagingFee)
  feeBaseline = {
    ...feeBaseline,
    varietyId: formData.variety_id,
    specificationId: formData.specification_id,
    shippingFee: Number(next.shipping_fee),
    packagingFee: Number(next.packaging_fee)
  }
}

/**
 * 报价返回后带入运费和包装费。
 * 新建订单的空值用默认费用填上。已有订单没记录过费用时保持空白。
 * 换到别的品系或规格时，没调过、这次也没手改的费用改成新默认值。
 * 换过去之后同一规格再次报价，这些费用继续跟着新的默认值。
 * 再切回打开订单时的品系和规格，这些费用恢复成当时的快照。
 * @param {Object|null} next
 */
const applyQuotedFees = (next) => {
  if (!next || isBlankValue(next.shipping_fee) || isBlankValue(next.packaging_fee)) return
  suppressFeeChange += 1
  try {
    if (!formData.id) {
      const fillFee = (field, baselineFee) => {
        if (feeDirty[field]) return
        if (isBlankValue(formData[field]) || sameMoney(formData[field], baselineFee)) {
          formData[field] = Number(next[field])
        }
      }
      fillFee('shipping_fee', feeBaseline.shippingFee)
      fillFee('packaging_fee', feeBaseline.packagingFee)
      feeBaseline = {
        ready: true,
        varietyId: formData.variety_id,
        specificationId: formData.specification_id,
        shippingFee: Number(next.shipping_fee),
        packagingFee: Number(next.packaging_fee),
        shippingAdjusted: false,
        packagingAdjusted: false
      }
      return
    }
    const specChanged = feeBaseline.ready && !isSameSpec(
      formData.variety_id,
      formData.specification_id,
      feeBaseline.varietyId,
      feeBaseline.specificationId
    )
    if (!specChanged) {
      if (!isOpenedOrderSpec()) syncRetainedSpecFees(next)
      return
    }
    if (isOpenedOrderSpec()) {
      restoreOpenedFees()
      return
    }
    const replaceFee = (field, adjustedKey) => {
      if (openedFeeSnapshot[adjustedKey] || feeDirty[field]) return
      const snapshotFee = openedFeeAmount(field)
      if (isBlankValue(formData[field]) && isBlankValue(snapshotFee)) return
      formData[field] = Number(next[field])
    }
    replaceFee('shipping_fee', 'shippingAdjusted')
    replaceFee('packaging_fee', 'packagingAdjusted')
    feeBaseline = {
      ...feeBaseline,
      varietyId: formData.variety_id,
      specificationId: formData.specification_id,
      shippingFee: Number(next.shipping_fee),
      packagingFee: Number(next.packaging_fee)
    }
  } finally {
    nextTick(() => {
      suppressFeeChange = Math.max(0, suppressFeeChange - 1)
      if (suppressFeeChange === 0) refreshFeeDirty()
    })
  }
}

/**
 * 保存后的应付合计。订购金额未定价时为 null。
 */
const savedPayableAmount = computed(() => animalPayableAmount(
  savedFinalAmount.value,
  previewFee('shipping_fee'),
  previewFee('packaging_fee')
))

/** 应付合计旁边的说明 */
const payableCaption = computed(() => {
  const shippingBlank = isBlankValue(formData.shipping_fee)
  const packagingBlank = isBlankValue(formData.packaging_fee)
  if (!shippingBlank && !packagingBlank) return '订购金额 + 运费 + 包装费'
  if (formData.id) {
    return shippingBlank && packagingBlank ? '未计入运费和包装费' : '未填写的费用不计入'
  }
  if (!quote.value || isBlankValue(quote.value.shipping_fee) || isBlankValue(quote.value.packaging_fee)) {
    return '未填写的费用保存时按默认计入'
  }
  return '未填写的费用按品系和规格的默认值计入'
})

/** 保存后订单金额的来源说明 */
const savedAmountSource = computed(() => {
  if (!isBlankValue(formData.manual_amount)) return '（使用调整金额）'
  if (willRecalculate.value) {
    if (quoteFailed.value) return '（报价失败，保存时以服务端计算为准）'
    if (quote.value && !quote.value.priced) return '（未定价，无金额）'
    return formData.id ? '（按当前单价和折扣重新计算）' : '（按下单时的单价和折扣计算）'
  }
  return '（下单金额）'
})

/**
 * 查看详情
 */
const handleView = async (record) => {
  try {
    const res = await getAnimalOrderDetail(record.id)
    detailData.value = res.data
    detailModalVisible.value = true
    priceLogs.value = []
    priceLogsLoading.value = true
    const logRes = await getAnimalOrderPriceLogs(record.id)
    priceLogs.value = logRes.data || []
  } catch (error) {
    console.error('获取详情失败：', error)
    message.error('获取详情失败')
  } finally {
    priceLogsLoading.value = false
  }
}

// ========== 加载选项数据 ==========

/**
 * 加载品系选项（根据品牌）
 */
const loadVarietyOptions = async (brand_id) => {
  if (!brand_id) {
    varietyOptions.value = []
    return
  }
  try {
    const res = await getAnimalVarietyOptions({ brand_id })
    varietyOptions.value = res.data
  } catch (error) {
    console.error('获取品系选项失败：', error)
    varietyOptions.value = []
  }
}

/**
 * 加载所有选项数据
 */
const loadOptions = async () => {
  try {
    const [brands, specifications, requirements, environments, handlers] = await Promise.all([
      getAnimalBrandOptions(),
      getAnimalSpecificationOptions(),
      getAnimalRequirementOptions(),
      getEnvironmentTypeOptions(),
      getHandlerOptions()
    ])
    
    brandOptions.value = brands.data
    specificationOptions.value = specifications.data
    requirementOptions.value = requirements.data
    environmentOptions.value = environments.data
    handlerOptions.value = handlers.data
  } catch (error) {
    console.error('加载选项数据失败：', error)
  }
}

// ========== 导出 ==========

const exportLoading = ref(false)

/**
 * 导出动物订购订单为 Excel
 */
const handleExport = async () => {
  try {
    exportLoading.value = true
    const params = { ...searchForm }
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    const res = await exportAnimalOrders(params)
    const columns = [
      { header: '订单号', key: 'order_sn', width: 20 },
      { header: '下单用户', render: (r) => r.user?.name || '', width: 12 },
      { header: '用户手机号', render: (r) => r.user?.phone || '', width: 15 },
      { header: '品牌', render: (r) => r.brand?.name || '', width: 12 },
      { header: '品系', render: (r) => r.variety?.name || '', width: 12 },
      { header: '规格', render: (r) => r.specification?.name || '', width: 12 },
      { header: '性别', render: (r) => GENDER_MAP[r.gender] ?? '', width: 8 },
      { header: '数量', key: 'quantity', width: 8 },
      { header: '单价', render: (r) => (isBlankValue(r.unit_price) ? '询价' : r.unit_price), width: 12 },
      { header: '原价', key: 'original_amount', width: 12 },
      { header: '折扣(%)', key: 'discount_rate', width: 10 },
      { header: '计算金额', key: 'calculated_amount', width: 12 },
      { header: '调整金额', key: 'manual_amount', width: 12 },
      { header: '订购金额', render: (r) => (isBlankValue(r.amount) ? '询价' : r.amount), width: 12 },
      { header: '运费', key: 'shipping_fee', width: 12 },
      { header: '包装费', key: 'packaging_fee', width: 12 },
      {
        header: '应付合计',
        render: (r) => {
          const payable = animalPayableAmount(r.amount, r.shipping_fee, r.packaging_fee)
          return isBlankValue(payable) ? '询价' : payable
        },
        width: 12
      },
      { header: '调价说明', key: 'price_remark', width: 20 },
      { header: '是否打耳标', render: (r) => (r.need_ear_tag ? '是' : '否'), width: 12 },
      { header: '导师姓名', key: 'supervisor_name', width: 12 },
      { header: '订购人', key: 'orderer_name', width: 12 },
      { header: '联系电话', key: 'contact_phone', width: 15 },
      {
        header: '收货地址',
        render: (r) =>
          [r.province?.name, r.city?.name, r.district?.name, r.address].filter(Boolean).join(' '),
        width: 30
      },
      { header: '环境', render: (r) => r.environment?.name || '', width: 12 },
      { header: '要求', render: (r) => r.requirement?.name || '', width: 12 },
      { header: '到货日期', key: 'delivery_date', width: 15 },
      { header: '备注', key: 'remark', width: 20 },
      { header: '订单状态', render: (r) => ORDER_STATUS_MAP[r.status] || '', width: 12 },
      { header: '负责人', render: (r) => r.handler?.name || '', width: 12 },
      { header: '创建时间', key: 'created_at', width: 20 }
    ]
    const ok = await exportToExcel(res.data, columns, `动物订购订单_${dayjs().format('YYYY-MM-DD')}`)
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
})
</script>

<style lang="less" scoped>
.animal-order-list-container {
  .search-form {
    margin-bottom: 16px;
  }

  .action-bar {
    margin-bottom: 16px;
  }
}

.amount-strong {
  color: #cf1322;
  font-size: 16px;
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

.price-box {
  .price-row {
    margin-bottom: 6px;
    line-height: 32px;
  }

  .price-label {
    display: inline-block;
    min-width: 88px;
    color: #666;
  }
}

.price-hint {
  color: #999;
  font-size: 12px;
}
</style>
