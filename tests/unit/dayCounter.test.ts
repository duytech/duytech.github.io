import { describe, expect, test } from 'vitest'
import { countDays, nextHolidayDate, todayIsoDate } from '../../src/dayCounter/dayCounter'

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

describe('nextHolidayDate', () => {
  test('fixed holiday later this year, or next year once it has passed', () => {
    expect(nextHolidayDate('nationalDay', '2026-03-01')).toBe('2026-09-02')
    expect(nextHolidayDate('reunificationDay', '2026-12-12')).toBe('2027-04-30')
    expect(nextHolidayDate('newYear', '2026-12-12')).toBe('2027-01-01')
  })

  test('on the holiday itself it is today', () => {
    expect(nextHolidayDate('christmas', '2026-12-25')).toBe('2026-12-25')
  })

  test('lunar new year from the list', () => {
    expect(nextHolidayDate('lunarNewYear', '2026-12-12')).toBe('2027-02-06')
    expect(nextHolidayDate('lunarNewYear', '2027-02-07')).toBe('2028-01-26')
    expect(nextHolidayDate('lunarNewYear', '2035-02-09')).toBeUndefined()
    // Vietnam (UTC+7) celebrates a day before China in 2030.
    expect(nextHolidayDate('lunarNewYear', '2030-01-01')).toBe('2030-02-02')
  })

  test('Hung Kings Day from the list', () => {
    expect(nextHolidayDate('hungKingsDay', '2026-12-12')).toBe('2027-04-16')
    expect(nextHolidayDate('hungKingsDay', '2026-04-26')).toBe('2026-04-26')
  })
})
