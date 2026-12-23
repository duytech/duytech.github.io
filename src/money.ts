import { createNumberFormatter } from './utils.ts'

// Max 13 digits keeps values far below Number.MAX_SAFE_INTEGER.
const MAX_DIGITS = 13

/** Reads a money amount typed by the user, ignoring separators and other characters. Empty → undefined. */
export function parseMoney(text: string): number | undefined {
  const allDigits = text.replace(/\D/g, '')
  const digits = allDigits.slice(0, MAX_DIGITS)

  return digits ? Number(digits) : undefined
}

/** Formats an amount with the locale's thousands separator, for input fields. */
export function formatMoneyInput(value: number | undefined, locale: string): string {
  if (value === undefined) {
    return ''
  }
  const numberFormatter = createNumberFormatter(locale)

  return numberFormatter.format(value)
}
