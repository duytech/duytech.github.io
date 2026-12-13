import { ResultRow } from '../components/ResultRow.tsx'
import { useText } from '../i18n.ts'
import { EMPLOYER_RATES, type SalaryResult } from './salary.ts'

interface EmployerTableProps {
  result: SalaryResult
  allInclusive?: boolean
  money: Intl.NumberFormat
  percent: Intl.NumberFormat
}

export function EmployerTable({ result, allInclusive, money, percent }: EmployerTableProps) {
  const text = useText()
  // All-inclusive: employer insurance is already inside gross, so it is not added on top.
  const plus = allInclusive ? '' : '+'

  return (
    <section>
      <h2>{text.employerHeading}</h2>
      <table>
        <tbody>
          <ResultRow label={text.gross} value={money.format(result.gross)} />
          <ResultRow label={`${text.bhxh} (${percent.format(EMPLOYER_RATES.bhxh)})`} value={`${plus}${money.format(result.employer.bhxh)}`} />
          <ResultRow label={`${text.bhyt} (${percent.format(EMPLOYER_RATES.bhyt)})`} value={`${plus}${money.format(result.employer.bhyt)}`} />
          <ResultRow label={`${text.bhtn} (${percent.format(EMPLOYER_RATES.bhtn)})`} value={`${plus}${money.format(result.employer.bhtn)}`} />
          <ResultRow label={text.employerCost} value={money.format(result.employerCost)} total />
        </tbody>
      </table>
    </section>
  )
}
