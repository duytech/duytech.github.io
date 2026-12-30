import { describe, expect, test } from 'vitest'
import { calculateCagr } from '../../src/cagr/cagr'

describe('calculateCagr', () => {
  test('doubling in 5 years is ~14.87% per year', () => {
    const result = calculateCagr(100_000_000, 200_000_000, 5)

    expect(result.cagr).toBeCloseTo(0.148698, 6)
    expect(result.totalGrowth).toBeCloseTo(1, 10)
  })

  test('no change is 0%', () => {
    const result = calculateCagr(100_000_000, 100_000_000, 3)

    expect(result).toEqual({ cagr: 0, totalGrowth: 0 })
  })

  test('halving in 2 years is ~-29.29% per year', () => {
    const result = calculateCagr(100_000_000, 50_000_000, 2)

    expect(result.cagr).toBeCloseTo(-0.292893, 6)
    expect(result.totalGrowth).toBeCloseTo(-0.5, 10)
  })

  test('losing everything is -100%', () => {
    const result = calculateCagr(100_000_000, 0, 4)

    expect(result).toEqual({ cagr: -1, totalGrowth: -1 })
  })

  test.each([
    [121, 2, 0.1],
    [110, 0.5, 0.21],
  ])('100 growing to %i in %d years is %d per year', (endValue, years, expectedCagr) => {
    const result = calculateCagr(100, endValue, years)

    expect(result.cagr).toBeCloseTo(expectedCagr, 10)
  })
})
