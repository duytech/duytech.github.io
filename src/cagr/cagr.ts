// Compound growth rate per period (year, month, week, ...). Caller validates: startValue > 0, endValue >= 0, periods > 0.

export interface CagrResult {
  /** Fraction, e.g. 0.1487 for 14.87% per period. */
  cagr: number
  /** Fraction, growth over all periods. */
  totalGrowth: number
}

export function calculateCagr(startValue: number, endValue: number, periods: number): CagrResult {
  const growthRatio = endValue / startValue
  const cagr = growthRatio ** (1 / periods) - 1
  const totalGrowth = growthRatio - 1

  return { cagr, totalGrowth }
}
