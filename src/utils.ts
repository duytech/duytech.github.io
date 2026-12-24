// Formatters shared by the pages. The create functions take the locale from useText(), e.g. 'vi-VN' or 'en-US'.

/** Vietnamese đồng, e.g. "1.000.000 ₫". */
export function createMoneyFormatter(locale: string): Intl.NumberFormat {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'VND' })
}

/** A fraction as a percent, e.g. 0.175 → "17,5%". */
export function createPercentFormatter(locale: string, maximumFractionDigits: number): Intl.NumberFormat {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits })
}

/** A plain number with the locale's thousands separator, e.g. "1.000". */
export function createNumberFormatter(locale: string): Intl.NumberFormat {
  return new Intl.NumberFormat(locale)
}

/** A date written out, e.g. "1 tháng 7, 2026" or "July 1, 2026". */
export function createLongDateFormatter(locale: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
}

/** A day without the year, e.g. "Thứ 4, 23/12" or "Wed, 12/23". For dates given as YYYY-MM-DD, which JavaScript reads as UTC. */
export function createShortDateFormatter(locale: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' })
}

/** A day and time in the visitor's own time zone, e.g. "19:30 Thứ 7, 26/12" or "Sat, 12/26, 7:30 PM". */
export function createKickoffFormatter(locale: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** A number with its unit, e.g. "29,3 °C", or noDataText when there is no value. */
export function formatMeasurement(
  value: number | null | undefined,
  unit: string,
  numberFormatter: Intl.NumberFormat,
  noDataText: string,
): string {
  if (value === null || value === undefined) {
    return noDataText
  }
  const valueText = numberFormatter.format(value)

  return `${valueText} ${unit}`
}
