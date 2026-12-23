// Dates are YYYY-MM-DD strings as given by <input type="date">.

const MILLISECONDS_PER_DAY = 86_400_000

// UTC midnight, so daylight saving and the local time zone never shift the count.
function toUtcTime(isoDate: string): number {
  const dateParts = isoDate.split('-')
  const [year, month, day] = dateParts.map(Number)

  return Date.UTC(year, month - 1, day)
}

/** Signed: negative when endDate is before startDate. includeEndDay counts one more day, away from zero. */
export function countDays(startDate: string, endDate: string, includeEndDay: boolean): number {
  const startTime = toUtcTime(startDate)
  const endTime = toUtcTime(endDate)
  const milliseconds = endTime - startTime
  const days = Math.round(milliseconds / MILLISECONDS_PER_DAY)
  if (!includeEndDay) {
    return days
  }

  return days < 0 ? days - 1 : days + 1
}

/** Today in the local time zone, as YYYY-MM-DD. */
export function todayIsoDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  // getMonth() counts from 0 (January = 0).
  const monthNumber = now.getMonth() + 1
  const month = String(monthNumber).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// shortcut: lunar holiday dates are listed by hand up to 2035 (from the Vietnamese lunar calendar, UTC+7), extend before then.
const LUNAR_HOLIDAYS = {
  // Tết Nguyên đán, 1st day of the 1st lunar month.
  lunarNewYear: [
    '2026-02-17',
    '2027-02-06',
    '2028-01-26',
    '2029-02-13',
    '2030-02-02',
    '2031-01-23',
    '2032-02-11',
    '2033-01-31',
    '2034-02-19',
    '2035-02-08',
  ],
  // Giỗ Tổ Hùng Vương, 10th day of the 3rd lunar month.
  hungKingsDay: [
    '2026-04-26',
    '2027-04-16',
    '2028-04-04',
    '2029-04-23',
    '2030-04-12',
    '2031-04-01',
    '2032-04-19',
    '2033-04-09',
    '2034-04-28',
    '2035-04-17',
  ],
}

const FIXED_HOLIDAYS = {
  newYear: '01-01',
  reunificationDay: '04-30',
  nationalDay: '09-02',
  christmas: '12-25',
}

export type Holiday = keyof typeof LUNAR_HOLIDAYS | keyof typeof FIXED_HOLIDAYS

/** The next date of the holiday on or after today (YYYY-MM-DD strings compare in date order). Undefined past the lunar list. */
export function nextHolidayDate(holiday: Holiday, today: string): string | undefined {
  if (holiday in LUNAR_HOLIDAYS) {
    const lunarHolidayDates = LUNAR_HOLIDAYS[holiday as keyof typeof LUNAR_HOLIDAYS]

    return lunarHolidayDates.find((holidayDate) => holidayDate >= today)
  }
  const monthAndDay = FIXED_HOLIDAYS[holiday as keyof typeof FIXED_HOLIDAYS]
  const thisYear = Number(today.slice(0, 4))
  const thisYearDate = `${thisYear}-${monthAndDay}`
  if (thisYearDate >= today) {
    return thisYearDate
  }
  const nextYear = thisYear + 1

  return `${nextYear}-${monthAndDay}`
}
