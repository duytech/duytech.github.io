import { expect, test } from 'vitest'
import { formatMeasurement } from '../../src/utils'

test('formatMeasurement shows a missing value as no data, not as 0', () => {
  const numberFormatter = new Intl.NumberFormat('vi-VN')
  expect(formatMeasurement(29.3, '°C', numberFormatter, 'Không có dữ liệu')).toBe('29,3 °C')
  expect(formatMeasurement(0, '%', numberFormatter, 'Không có dữ liệu')).toBe('0 %')
  expect(formatMeasurement(null, '%', numberFormatter, 'Không có dữ liệu')).toBe('Không có dữ liệu')
})
