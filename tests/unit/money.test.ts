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
  ])('%j → %j', (text, expectedValue) => {
    const value = parseMoney(text)

    expect(value).toBe(expectedValue)
  })
})

describe('formatMoneyInput', () => {
  test.each([
    ['vi-VN', '30.000.000'],
    ['en-US', '30,000,000'],
  ])('uses the separators of %s', (locale, expectedText) => {
    const text = formatMoneyInput(30_000_000, locale)

    expect(text).toBe(expectedText)
  })

  test('empty for undefined', () => {
    const text = formatMoneyInput(undefined, 'vi-VN')

    expect(text).toBe('')
  })

  test('round-trips through parseMoney', () => {
    const text = formatMoneyInput(1_234_567, 'vi-VN')
    const value = parseMoney(text)

    expect(value).toBe(1_234_567)
  })
})
