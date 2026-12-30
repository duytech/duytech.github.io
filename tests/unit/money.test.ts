import { describe, expect, test } from 'vitest'
import { formatMoneyInput, parseMoney } from '../../src/money'

describe('parseMoney', () => {
  test.each([
    ['', undefined],
    ['abc', undefined],
    ['30000000', 30_000_000],
    ['30.000.000', 30_000_000],
    ['30,000,000', 30_000_000],
    ['-5', 5],
    ['0', 0],
    ['12345678901234567', 1_234_567_890_123],
  ])('%j → %j', (text, value) => {
    expect(parseMoney(text)).toBe(value)
  })
})

describe('formatMoneyInput', () => {
  test.each([
    ['vi-VN', '30.000.000'],
    ['en-US', '30,000,000'],
  ])('uses the separators of %s', (locale, expectedText) => {
    expect(formatMoneyInput(30_000_000, locale)).toBe(expectedText)
  })

  test('empty for undefined', () => {
    expect(formatMoneyInput(undefined, 'vi-VN')).toBe('')
  })

  test('round-trips through parseMoney', () => {
    expect(parseMoney(formatMoneyInput(1_234_567, 'vi-VN'))).toBe(1_234_567)
  })
})
