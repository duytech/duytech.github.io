import { describe, expect, test } from 'vitest'
import { countDays, todayIsoDate } from '../../src/dayCounter'

describe('countDays', () => {
  test('same day is 0, or 1 when the end day counts', () => {
    expect(countDays('2026-05-10', '2026-05-10', false)).toBe(0)
    expect(countDays('2026-05-10', '2026-05-10', true)).toBe(1)
  })

  test('whole year', () => {
    expect(countDays('2026-01-01', '2026-12-31', false)).toBe(364)
    expect(countDays('2026-01-01', '2026-12-31', true)).toBe(365)
  })

  test('across a leap day', () => {
    expect(countDays('2028-02-28', '2028-03-01', false)).toBe(2)
  })

  test('across a daylight saving change', () => {
    expect(countDays('2026-03-08', '2026-03-09', false)).toBe(1)
    expect(countDays('2026-10-25', '2026-10-26', false)).toBe(1)
  })

  test('end before start is negative', () => {
    expect(countDays('2026-12-31', '2026-01-01', false)).toBe(-364)
    expect(countDays('2026-12-31', '2026-01-01', true)).toBe(-365)
  })
})

test('todayIsoDate is YYYY-MM-DD', () => {
  expect(todayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
})
