/**
 * 价格显示工具
 */

/**
 * 是否为空值
 * @param {*} value
 * @returns {boolean}
 */
export const isBlankValue = (value) => value === null || value === undefined || value === ''

/**
 * 格式化金额：¥1,234.50；空值返回占位符
 * @param {number|string|null} amount - 金额（元）
 * @param {string} placeholder - 空值占位符
 * @returns {string}
 */
export function formatMoney(amount, placeholder = '-') {
  if (isBlankValue(amount)) return placeholder
  return `¥${Number(amount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/**
 * 格式化折扣：100 -> 无折扣；85 -> 8.5折；90 -> 9折
 * @param {number|string|null} rate - 折扣百分比
 * @returns {string}
 */
export function formatDiscount(rate) {
  if (isBlankValue(rate) || Number(rate) >= 100) return '无折扣'
  return `${Number((Number(rate) / 10).toFixed(2))}折`
}

/**
 * 格式化设备单价：¥150.00/时间段；未定价返回“询价”
 * @param {number|string|null} price
 * @returns {string}
 */
export function formatEquipmentPrice(price) {
  if (isBlankValue(price)) return '询价'
  return `${formatMoney(price)}/时间段`
}

/**
 * 格式化动物单价：¥55.00/只；未定价返回“询价”
 * @param {number|string|null} price
 * @returns {string}
 */
export function formatAnimalPrice(price) {
  if (isBlankValue(price)) return '询价'
  return `${formatMoney(price)}/只`
}

/**
 * 动物订购应付合计。订购金额未定价时返回 null。未记录的运费、包装费按 0。
 * @param {number|string|null} amount - 订购金额
 * @param {number|string|null} shippingFee - 运费
 * @param {number|string|null} packagingFee - 包装费
 * @returns {number|null}
 */
export function animalPayableAmount(amount, shippingFee, packagingFee) {
  if (isBlankValue(amount)) return null
  const cents = [amount, shippingFee, packagingFee].reduce((sum, value) => {
    if (isBlankValue(value)) return sum
    return sum + Math.round(Number(value) * 100)
  }, 0)
  return cents / 100
}

/**
 * 格式化实验代操作单价
 * @param {number|string|null} price
 * @param {string} [unit]
 * @returns {string}
 */
export function formatExperimentPrice(price, unit = '只') {
  if (isBlankValue(price)) return '询价'
  return `${formatMoney(price)}/${unit || '只'}`
}
