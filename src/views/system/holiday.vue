<template>
  <div class="holiday-page">
    <div class="toolbar">
      <a-space>
        <a-button @click="changeMonth(-1)">上个月</a-button>
        <span class="month-label">{{ year }} 年 {{ month }} 月</span>
        <a-button @click="changeMonth(1)">下个月</a-button>
      </a-space>
      <div class="legend">
        <span><i class="dot today" />今天</span>
        <span><i class="dot work" />工作日</span>
        <span><i class="dot rest" />休息</span>
        <span><i class="dot adjusted" />已调整</span>
      </div>
    </div>

    <div class="calendar">
      <div v-for="label in weekLabels" :key="label" class="weekday">{{ label }}</div>
      <div
        v-for="cell in cells"
        :key="cell.key"
        class="day"
        :class="{
          muted: !cell.inMonth,
          rest: cell.inMonth && cell.isRest,
          adjusted: cell.inMonth && cell.override,
          today: cell.isToday
        }"
        @click="cell.inMonth && handleClick(cell)"
      >
        <div class="day-number">
          <span class="day-num">{{ cell.day }}</span>
          <span v-if="cell.isToday" class="today-label">今天</span>
        </div>
        <div v-if="cell.inMonth" class="day-text">{{ cell.text }}</div>
        <div v-if="cell.remark" class="day-remark">{{ cell.remark }}</div>
      </div>
    </div>

    <a-modal v-model:open="remarkVisible" :title="remarkTitle" @ok="confirmMark">
      <a-form layout="vertical">
        <a-form-item label="备注">
          <a-input v-model:value="remark" placeholder="如春节、国庆调休，可以不填" :maxlength="100" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { getHolidays, saveHoliday } from '@/api/holiday'

const weekLabels = ['日', '一', '二', '三', '四', '五', '六']
const now = new Date()
const year = ref(now.getFullYear())
const month = ref(now.getMonth() + 1)
const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
const overrides = ref([])
const remarkVisible = ref(false)
const remark = ref('')
const pendingDate = ref('')
const remarkTitle = ref('')

/**
 * 把接口日期规范成 YYYY-MM-DD
 * @param {string} value
 * @returns {string}
 */
const dateKey = (value) => String(value || '').slice(0, 10)

/**
 * 加载当月例外
 */
const loadMonth = async () => {
  const res = await getHolidays(year.value, month.value)
  overrides.value = res.data || []
}

const changeMonth = (step) => {
  const date = new Date(year.value, month.value - 1 + step, 1)
  year.value = date.getFullYear()
  month.value = date.getMonth() + 1
  loadMonth()
}

const cells = computed(() => {
  const first = new Date(year.value, month.value - 1, 1)
  const start = new Date(first)
  start.setDate(1 - first.getDay())
  const map = new Map(overrides.value.map((item) => [dateKey(item.date), item]))
  const result = []
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(start)
    date.setDate(start.getDate() + i)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    const weekend = date.getDay() === 0 || date.getDay() === 6
    const override = map.get(key)
    const isRest = override ? Number(override.day_type) === 0 : weekend
    let text = isRest ? '休息' : '上班'
    if (override) text = Number(override.day_type) === 0 ? '节假日休息' : '调休上班'
    result.push({
      key,
      day: date.getDate(),
      inMonth: date.getMonth() === month.value - 1,
      isToday: key === todayKey,
      weekend,
      override,
      isRest,
      text,
      remark: override?.remark || ''
    })
  }
  return result
})

/**
 * 点击日期：未调整的先填写备注再标记，已调整的恢复默认
 * @param {Object} cell
 */
const handleClick = async (cell) => {
  if (cell.override) {
    await saveHoliday({ date: cell.key, day_type: null })
    message.success('已恢复默认')
    loadMonth()
    return
  }
  pendingDate.value = cell.key
  remark.value = ''
  remarkTitle.value = cell.weekend ? `${cell.key} 标为上班` : `${cell.key} 标为休息`
  remarkVisible.value = true
}

const confirmMark = async () => {
  const date = new Date(`${pendingDate.value}T00:00:00`)
  const weekend = date.getDay() === 0 || date.getDay() === 6
  await saveHoliday({
    date: pendingDate.value,
    day_type: weekend ? 1 : 0,
    remark: remark.value
  })
  remarkVisible.value = false
  message.success('已保存')
  loadMonth()
}

onMounted(loadMonth)
</script>

<style lang="less" scoped>
.holiday-page {
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .month-label {
    font-size: 16px;
    font-weight: 500;
  }

  .legend {
    display: flex;
    gap: 16px;
    color: #666;

    .dot {
      display: inline-block;
      width: 10px;
      height: 10px;
      margin-right: 6px;
      border-radius: 50%;
      background: #d9d9d9;
    }

    .work {
      background: #d9d9d9;
    }

    .today {
      background: #1677ff;
    }

    .rest {
      background: #fa8c16;
    }

    .adjusted {
      background: #1677ff;
    }
  }

  .calendar {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 8px;
  }

  .weekday {
    text-align: center;
    color: #999;
  }

  .day {
    min-height: 84px;
    padding: 8px;
    border: 1px solid #f0f0f0;
    border-radius: 6px;
    cursor: pointer;
    background: #fff;
  }

  .day.muted {
    color: #ccc;
    cursor: default;
    background: #fafafa;
  }

  .day.rest {
    background: #fff7e6;
  }

  .day.adjusted {
    border-color: #1677ff;
  }

  .day.today .day-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #1677ff;
    color: #fff;
  }

  .day-number {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
  }

  .today-label {
    font-size: 12px;
    font-weight: 500;
    color: #1677ff;
  }

  .day-text,
  .day-remark {
    margin-top: 4px;
    font-size: 12px;
    color: #666;
  }
}
</style>
