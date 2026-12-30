import { expect, test } from 'vitest'
import { createKickoffFormatter, formatMeasurement } from '../../src/utils'

test.each([
  [29.3, '°C', '29,3 °C'],
  [0, '%', '0 %'],
  [null, '%', 'Không có dữ liệu'],
])('formatMeasurement shows %s in %s as "%s"', (value, unit, expectedText) => {
  const numberFormatter = new Intl.NumberFormat('vi-VN')

  const measurementText = formatMeasurement(value, unit, numberFormatter, 'Không có dữ liệu')

  expect(measurementText).toBe(expectedText)
})

test('createKickoffFormatter shows the day and time in the local time zone', () => {
  const localKickoff = new Date(2026, 11, 26, 19, 30)

  const kickoffText = createKickoffFormatter('vi-VN').format(localKickoff)

  expect(kickoffText).toContain('19:30')
  expect(kickoffText).toContain('26/12')
})
