import { expect, test } from 'vitest'
import { createKickoffFormatter, formatMeasurement } from '../../src/utils'

test('formatMeasurement shows a missing value as no data, not as 0', () => {
  const numberFormatter = new Intl.NumberFormat('vi-VN')
  expect(formatMeasurement(29.3, '°C', numberFormatter, 'Không có dữ liệu')).toBe('29,3 °C')
  expect(formatMeasurement(0, '%', numberFormatter, 'Không có dữ liệu')).toBe('0 %')
  expect(formatMeasurement(null, '%', numberFormatter, 'Không có dữ liệu')).toBe('Không có dữ liệu')
})

test('createKickoffFormatter shows the day and time in the local time zone', () => {
  const localKickoff = new Date(2026, 11, 26, 19, 30)
  const kickoffText = createKickoffFormatter('vi-VN').format(localKickoff)
  expect(kickoffText).toContain('19:30')
  expect(kickoffText).toContain('26/12')
})
