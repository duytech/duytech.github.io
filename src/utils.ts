// Formatters shared by the pages. Each takes the locale from useText(), e.g. 'vi-VN' or 'en-US'.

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
