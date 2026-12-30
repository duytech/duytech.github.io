import { describe, expect, onTestFinished, test, vi } from 'vitest'
import { countDays, nextHolidayDate, todayIsoDate } from '../../src/dayCounter/dayCounter'

describe('countDays', () => {
  test.each([
    ['same day', '2026-05-10', '2026-05-10', false, 0],
    ['same day, end day included', '2026-05-10', '2026-05-10', true, 1],
    ['whole year', '2026-01-01', '2026-12-31', false, 364],
    ['whole year, end day included', '2026-01-01', '2026-12-31', true, 365],
    ['across a leap day', '2028-02-28', '2028-03-01', false, 2],
    ['across the start of daylight saving', '2026-03-08', '2026-03-09', false, 1],
    ['across the end of daylight saving', '2026-10-25', '2026-10-26', false, 1],
    ['end before start', '2026-12-31', '2026-01-01', false, -364],
    ['end before start, end day included', '2026-12-31', '2026-01-01', true, -365],
  ])('%s: %s to %s (%s) is %i', (_caseName, startDate, endDate, includeEndDay, expectedDays) => {
    const days = countDays(startDate, endDate, includeEndDay)

    expect(days).toBe(expectedDays)
  })
})

test('todayIsoDate is the local date as YYYY-MM-DD', () => {
  onTestFinished(() => {
    vi.useRealTimers()
  })
  // Half past midnight: east of UTC, such as in Vietnam, the UTC date is still the day before.
  const localNow = new Date(2026, 0, 5, 0, 30)
  vi.setSystemTime(localNow)

  const today = todayIsoDate()

  expect(today).toBe('2026-01-05')
})

describe('nextHolidayDate', () => {
  test.each([
    ['nationalDay', '2026-03-01', '2026-09-02'],
    ['reunificationDay', '2026-12-12', '2027-04-30'],
    ['newYear', '2026-12-12', '2027-01-01'],
  ] as const)('fixed holiday %s after %s is %s', (holiday, fromDate, expectedDate) => {
    const holidayDate = nextHolidayDate(holiday, fromDate)

    expect(holidayDate).toBe(expectedDate)
  })

  test('on the holiday itself it is today', () => {
    const holidayDate = nextHolidayDate('christmas', '2026-12-25')

    expect(holidayDate).toBe('2026-12-25')
  })

  test.each([
    ['2026-12-12', '2027-02-06'],
    ['2027-02-07', '2028-01-26'],
    ['2035-02-09', undefined],
    // Vietnam (UTC+7) celebrates a day before China in 2030.
    ['2030-01-01', '2030-02-02'],
  ])('lunar new year from the list after %s is %s', (fromDate, expectedDate) => {
    const holidayDate = nextHolidayDate('lunarNewYear', fromDate)

    expect(holidayDate).toBe(expectedDate)
  })

  test.each([
    ['2026-12-12', '2027-04-16'],
    ['2026-04-26', '2026-04-26'],
  ])('Hung Kings Day from the list, from %s, is %s', (fromDate, expectedDate) => {
    const holidayDate = nextHolidayDate('hungKingsDay', fromDate)

    expect(holidayDate).toBe(expectedDate)
  })
})
