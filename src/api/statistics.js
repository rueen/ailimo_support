/**
 * 数据统计接口
 */
import request from '@/utils/request'

/**
 * 按用户汇总设备预约、实验代操作、动物订购金额
 * @param {Object} params - 查询参数
 * @param {string} params.start_date - 开始日期 YYYY-MM-DD
 * @param {string} params.end_date - 结束日期 YYYY-MM-DD
 * @param {string} [params.user_name] - 用户姓名
 * @param {string} [params.user_phone] - 用户手机号
 * @param {number} [params.page] - 页码
 * @param {number} [params.pageSize] - 每页条数
 */
export function getUserAmountStatistics(params) {
  return request({
    url: '/support/statistics/user-amounts',
    method: 'GET',
    params
  })
}
