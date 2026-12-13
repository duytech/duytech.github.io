import { ResultRow } from '../components/ResultRow.tsx'
import { useText } from '../i18n.ts'
import { EMPLOYEE_RATES, EMPLOYER_RATES, type SalaryResult } from './salary.ts'

interface EmployeeTableProps {
  result: SalaryResult
  allInclusive?: boolean
  money: Intl.NumberFormat
  percent: Intl.NumberFormat
}

export function EmployeeTable({ result, allInclusive, money, percent }: EmployeeTableProps) {
  const text = useText()

  return (
    <section>
      <h2>{text.employeeHeading}</h2>
      <table>
        <tbody>
          <ResultRow label={text.gross} value={money.format(result.gross)} />
          <ResultRow label={`${text.bhxh} (${percent.format(EMPLOYEE_RATES.bhxh)})`} value={`−${money.format(result.employee.bhxh)}`} />
          <ResultRow label={`${text.bhyt} (${percent.format(EMPLOYEE_RATES.bhyt)})`} value={`−${money.format(result.employee.bhyt)}`} />
          <ResultRow label={`${text.bhtn} (${percent.format(EMPLOYEE_RATES.bhtn)})`} value={`−${money.format(result.employee.bhtn)}`} />
          {allInclusive && (
            <ResultRow
              label={`${text.employerInsurance} (${percent.format(EMPLOYER_RATES.bhxh + EMPLOYER_RATES.bhyt + EMPLOYER_RATES.bhtn)})`}
              value={`−${money.format(result.employer.total)}`}
            />
          )}
          <ResultRow label={text.deduction} value={money.format(result.deduction)} muted />
          <ResultRow label={text.taxableIncome} value={money.format(result.taxableIncome)} muted />
          <ResultRow label={text.tax} value={`−${money.format(result.tax)}`} />
          <ResultRow label={text.net} value={money.format(result.net)} total />
        </tbody>
      </table>
    </section>
  )
}
