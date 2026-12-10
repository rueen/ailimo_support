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
              <template v-if="log.action !== 'create'">
                {{ formatMoney(log.before_amount) }} →
              </template>
              <b>{{ formatMoney(log.after_amount) }}</b>
            </span>
          </div>
          <div class="log-meta">
            {{ log.created_at }} · {{ log.operator_type_text }}：{{ log.operator_name || `#${log.operator_id || '-'}` }}
          </div>
          <div class="log-desc">{{ log.description }}</div>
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
