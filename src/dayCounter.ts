// Dates are YYYY-MM-DD strings as given by <input type="date">.

const MILLISECONDS_PER_DAY = 86_400_000

// UTC midnight, so daylight saving and the local time zone never shift the count.
function toUtcTime(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

/** Signed: negative when endDate is before startDate. includeEndDay counts one more day, away from zero. */
export function countDays(startDate: string, endDate: string, includeEndDay: boolean): number {
  const days = Math.round((toUtcTime(endDate) - toUtcTime(startDate)) / MILLISECONDS_PER_DAY)
  if (!includeEndDay) return days
  return days < 0 ? days - 1 : days + 1
}

/** Today in the local time zone, as YYYY-MM-DD. */
export function todayIsoDate(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
