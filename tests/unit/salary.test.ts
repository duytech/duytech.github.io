import { describe, expect, test } from 'vitest'
import { calculateNetSalary, calculatePersonalIncomeTax, calculateTaxBrackets } from '../../src/salary/salary'

// Expected values are worked out by hand from the rules in salary.ts (effective 01/07/2026).

describe('calculatePersonalIncomeTax', () => {
  test.each([
    [0, 0],
    [-1, 0],
    [10_000_000, 500_000],
    [11_350_000, 635_000],
    [30_000_000, 2_500_000],
    [100_000_000, 20_500_000],
    [101_000_000, 20_850_000],
  ])('taxable %i → %i', (taxable, expectedTax) => {
    const tax = calculatePersonalIncomeTax(taxable)

    expect(tax).toBe(expectedTax)
  })
})

describe('calculateTaxBrackets', () => {
  test('no taxable income: no brackets', () => {
    const rows = calculateTaxBrackets(0)

    expect(rows).toEqual([])
  })

  test('11.35M reaches 2 brackets', () => {
    const rows = calculateTaxBrackets(11_350_000)

    expect(rows).toEqual([
      { level: 1, lower: 0, upper: 10_000_000, rate: 0.05, taxedAmount: 10_000_000, tax: 500_000 },
      { level: 2, lower: 10_000_000, upper: 30_000_000, rate: 0.1, taxedAmount: 1_350_000, tax: 135_000 },
    ])
  })

  test('101M reaches the top bracket', () => {
    const rows = calculateTaxBrackets(101_000_000)

    expect(rows).toHaveLength(5)
    expect(rows[4]).toMatchObject({ lower: 100_000_000, upper: Infinity, taxedAmount: 1_000_000, tax: 350_000 })
  })

  test.each([10_000_000, 11_350_000, 98_631_000, 101_000_000])('rows add up to the total tax for %i', (taxable) => {
    const expectedTax = calculatePersonalIncomeTax(taxable)

    const rows = calculateTaxBrackets(taxable)
    const totalTax = rows.reduce((sum, row) => sum + row.tax, 0)

    expect(totalTax).toBe(expectedTax)
  })
})

describe('calculateNetSalary', () => {
  test('15M, no dependents: below deduction, no tax', () => {
    const result = calculateNetSalary({ gross: 15_000_000, region: 1, dependents: 0 })

    expect(result.employee.total).toBe(1_575_000)
    expect(result.taxableIncome).toBe(0)
    expect(result.tax).toBe(0)
    expect(result.net).toBe(13_425_000)
  })

  test('30M, no dependents', () => {
    const result = calculateNetSalary({ gross: 30_000_000, region: 1, dependents: 0 })

    expect(result.employee).toEqual({ bhxh: 2_400_000, bhyt: 450_000, bhtn: 300_000, total: 3_150_000 })
    expect(result.deduction).toBe(15_500_000)
    expect(result.taxableIncome).toBe(11_350_000)
    expect(result.tax).toBe(635_000)
    expect(result.net).toBe(26_215_000)
  })

  test('30M, 1 dependent', () => {
    const result = calculateNetSalary({ gross: 30_000_000, region: 1, dependents: 1 })

    expect(result.deduction).toBe(21_700_000)
    expect(result.tax).toBe(257_500)
    expect(result.net).toBe(26_592_500)
  })

  test('120M: insurance capped', () => {
    const result = calculateNetSalary({ gross: 120_000_000, region: 1, dependents: 0 })

    // BHXH + BHYT on 50.6M cap, BHTN on 20 × 5.31M = 106.2M cap
    expect(result.employee).toEqual({ bhxh: 4_048_000, bhyt: 759_000, bhtn: 1_062_000, total: 5_869_000 })
    expect(result.taxableIncome).toBe(98_631_000)
    expect(result.tax).toBe(20_089_300)
    expect(result.net).toBe(94_041_700)
  })

  test('30M: employer contributions 21.5%', () => {
    const result = calculateNetSalary({ gross: 30_000_000, region: 1, dependents: 0 })

    expect(result.employer).toEqual({ bhxh: 5_250_000, bhyt: 900_000, bhtn: 300_000, total: 6_450_000 })
    expect(result.employerCost).toBe(36_450_000)
  })

  test('120M: employer contributions capped', () => {
    const result = calculateNetSalary({ gross: 120_000_000, region: 1, dependents: 0 })

    expect(result.employer.total).toBe(11_435_000)
    expect(result.employerCost).toBe(131_435_000)
  })

  test('separate insurance base lower than gross', () => {
    const result = calculateNetSalary({ gross: 30_000_000, insuranceBase: 10_000_000, region: 1, dependents: 0 })

    expect(result.employee.total).toBe(1_050_000)
    expect(result.taxableIncome).toBe(13_450_000)
    expect(result.tax).toBe(845_000)
    expect(result.net).toBe(28_105_000)
    expect(result.employer.total).toBe(2_150_000)
  })

  test.each([
    [1, 1_062_000],
    [2, 946_000],
    [3, 828_000],
    [4, 740_000],
  ] as const)('unemployment insurance cap in region %i is %i', (region, expectedInsurance) => {
    const result = calculateNetSalary({ gross: 120_000_000, region, dependents: 0 })

    expect(result.employee.bhtn).toBe(expectedInsurance)
  })

  test('30M all-inclusive: employer insurance paid from salary, untaxed', () => {
    const result = calculateNetSalary({ gross: 30_000_000, region: 1, dependents: 0, allInclusive: true })

    expect(result.employer.total).toBe(6_450_000)
    expect(result.employee.total).toBe(3_150_000)
    expect(result.taxableIncome).toBe(4_900_000)
    expect(result.tax).toBe(245_000)
    expect(result.net).toBe(20_155_000)
    expect(result.employerCost).toBe(30_000_000)
  })

  test('120M all-inclusive: insurance capped', () => {
    const result = calculateNetSalary({ gross: 120_000_000, region: 1, dependents: 0, allInclusive: true })

    expect(result.taxableIncome).toBe(87_196_000)
    expect(result.tax).toBe(16_658_800)
    expect(result.net).toBe(86_037_200)
    expect(result.employerCost).toBe(120_000_000)
  })

  test('gross 0', () => {
    const result = calculateNetSalary({ gross: 0, region: 1, dependents: 0 })

    expect(result.employee.total).toBe(0)
    expect(result.tax).toBe(0)
    expect(result.net).toBe(0)
    expect(result.employerCost).toBe(0)
  })

  test('negative inputs treated as 0', () => {
    const result = calculateNetSalary({ gross: -5, insuranceBase: -1, region: 1, dependents: -2 })

    expect(result.net).toBe(0)
    expect(result.deduction).toBe(15_500_000)
  })

  test('amounts are whole dong', () => {
    const result = calculateNetSalary({ gross: 12_345_678, region: 2, dependents: 0 })
    const { employee, tax, net, employerCost } = result

    for (const amount of [employee.bhxh, employee.bhyt, employee.bhtn, tax, net, employerCost]) {
      expect(Number.isInteger(amount)).toBe(true)
    }
  })
})
