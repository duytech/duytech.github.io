import { ResultRow } from '../components/ResultRow.tsx'
import { useText } from '../i18n.ts'
import { EMPLOYEE_RATES, EMPLOYER_RATES, type SalaryResult } from './salary.ts'

interface EmployeeTableProps {
  result: SalaryResult
  allInclusive?: boolean
  moneyFormatter: Intl.NumberFormat
  percentFormatter: Intl.NumberFormat
}

export function EmployeeTable({ result, allInclusive, moneyFormatter, percentFormatter }: EmployeeTableProps) {
  const text = useText()
  const employerTotalRate = EMPLOYER_RATES.bhxh + EMPLOYER_RATES.bhyt + EMPLOYER_RATES.bhtn

  /** e.g. "BHXH (8%)". */
  function labelWithRate(label: string, rate: number) {
    const rateText = percentFormatter.format(rate)

    return `${label} (${rateText})`
  }

  /** e.g. "−1.000.000 ₫". */
  function deductedAmount(amount: number) {
    const amountText = moneyFormatter.format(amount)

    return `−${amountText}`
  }

  return (
    <section>
      <h2>{text.employeeHeading}</h2>
      <table>
        <tbody>
          <ResultRow label={text.gross} value={moneyFormatter.format(result.gross)} />
          <ResultRow label={labelWithRate(text.bhxh, EMPLOYEE_RATES.bhxh)} value={deductedAmount(result.employee.bhxh)} />
          <ResultRow label={labelWithRate(text.bhyt, EMPLOYEE_RATES.bhyt)} value={deductedAmount(result.employee.bhyt)} />
          <ResultRow label={labelWithRate(text.bhtn, EMPLOYEE_RATES.bhtn)} value={deductedAmount(result.employee.bhtn)} />
          {allInclusive && (
            <ResultRow
              label={labelWithRate(text.employerInsurance, employerTotalRate)}
              value={deductedAmount(result.employer.total)}
            />
          )}
          <ResultRow label={text.deduction} value={moneyFormatter.format(result.deduction)} muted />
          <ResultRow label={text.taxableIncome} value={moneyFormatter.format(result.taxableIncome)} muted />
          <ResultRow label={text.tax} value={deductedAmount(result.tax)} />
          <ResultRow label={text.net} value={moneyFormatter.format(result.net)} total />
        </tbody>
      </table>
    </section>
  )
}
