/**
 * 节假日接口
 */
import request from '@/utils/request'

/**
 * 获取某个月的节假日例外
 * @param {number} year
 * @param {number} month
 */
export function getHolidays(year, month) {
  return request({
    url: '/support/holidays',
    method: 'GET',
    params: { year, month }
  })
}

/**
 * 调整某一天。day_type 为空时恢复默认。
 * @param {Object} data - { date, day_type, remark }
 */
export function saveHoliday(data) {
  return request({
    url: '/support/holidays',
    method: 'PUT',
    data
  })
}
