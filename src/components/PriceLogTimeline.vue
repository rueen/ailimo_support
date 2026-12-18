<template>
  <div class="price-log-timeline">
    <a-spin :spinning="loading">
      <a-empty v-if="!loading && (!logs || logs.length === 0)" description="暂无价格变更记录" />
      <a-timeline v-else>
        <a-timeline-item
          v-for="log in logs"
          :key="log.id"
          :color="ACTION_COLOR[log.action] || 'gray'"
        >
          <div class="log-header">
            <a-tag :color="ACTION_COLOR[log.action] || 'default'">{{ log.action_text }}</a-tag>
            <span class="log-amount">
              <span v-if="logHeadline(log).animal" class="log-amount-label">应付合计</span>
              <template v-if="log.action !== 'create'">
                {{ formatMoney(logHeadline(log).before) }} →
              </template>
              <b>{{ formatMoney(logHeadline(log).after) }}</b>
            </span>
          </div>
          <div class="log-meta">
            {{ log.created_at }} · {{ log.operator_type_text }}：{{ log.operator_name || `#${log.operator_id || '-'}` }}
          </div>
          <div class="log-desc">{{ log.description }}</div>
          <div
            v-if="showPayableLine(log)"
            class="log-desc"
          >
            应付合计 {{ formatMoney(logHeadline(log).before) }} → {{ formatMoney(logHeadline(log).after) }}
          </div>
          <div v-if="log.reason" class="log-reason">调价说明：{{ log.reason }}</div>
        </a-timeline-item>
      </a-timeline>
    </a-spin>
  </div>
</template>

<script setup>
/**
 * 订单价格变更记录（调价审计）
 * 设备预约 / 实验代操作 / 动物订购共用
 */
import { formatMoney } from '@/utils/price'

defineProps({
  /** 日志列表（后端按时间倒序返回） */
  logs: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const ACTION_COLOR = {
  create: 'blue',
  adjust: 'orange',
  clear_adjust: 'green',
  recalculate: 'purple',
  update_reason: 'cyan'
}

/**
 * 快照金额是否为空
 * @param {*} value
 * @returns {boolean}
 */
const isBlankAmount = (value) => value === null || value === undefined || value === ''

/**
 * 动物订单快照的应付合计。没有运费字段时返回 null，设备预约和实验代操作继续用订单金额。
 * @param {Object|null|undefined} snapshot
 * @param {number|string|null} fallbackAmount
 * @returns {number|null}
 */
const snapshotPayable = (snapshot, fallbackAmount) => {
  if (!snapshot || !Object.prototype.hasOwnProperty.call(snapshot, 'shipping_fee')) return null
  const goods = isBlankAmount(snapshot.amount) ? fallbackAmount : snapshot.amount
  if (isBlankAmount(goods)) return null
  const shipping = isBlankAmount(snapshot.shipping_fee) ? 0 : Number(snapshot.shipping_fee)
  const packaging = isBlankAmount(snapshot.packaging_fee) ? 0 : Number(snapshot.packaging_fee)
  return Math.round((Number(goods) + shipping + packaging) * 100) / 100
}

/**
 * 时间线右侧金额。动物订单显示应付合计，其他订单显示订单金额。
 * @param {Object} log
 * @returns {{animal: boolean, before: number|string|null, after: number|string|null}}
 */
const logHeadline = (log) => {
  const before = snapshotPayable(log.before_snapshot, log.before_amount)
  const after = snapshotPayable(log.after_snapshot, log.after_amount)
  if (before === null && after === null) {
    return { animal: false, before: log.before_amount, after: log.after_amount }
  }
  return {
    animal: true,
    before: before === null ? log.before_amount : before,
    after: after === null ? log.after_amount : after
  }
}

/**
 * 旧日志正文里没有应付合计时，补一行，避免订购金额没变时看起来像没调价。
 * @param {Object} log
 * @returns {boolean}
 */
const showPayableLine = (log) => (
  logHeadline(log).animal
  && log.action !== 'create'
  && !String(log.description || '').includes('应付合计')
)
</script>

<style lang="less" scoped>
.price-log-timeline {
  padding-top: 8px;

  .log-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .log-amount {
    color: #cf1322;
  }

  .log-amount-label {
    margin-right: 6px;
    font-size: 12px;
  }

  .log-meta {
    margin-top: 4px;
    font-size: 12px;
    color: #999;
  }

  .log-desc {
    margin-top: 4px;
    color: #555;
    word-break: break-all;
  }

  .log-reason {
    margin-top: 2px;
    color: #d46b08;
  }

  :deep(.ant-timeline-item:last-child) {
    padding-bottom: 0;
  }
}
</style>
