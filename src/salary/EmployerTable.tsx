import { ResultRow } from '../components/ResultRow.tsx'
import { useText } from '../i18n.ts'
import { EMPLOYER_RATES, type SalaryResult } from './salary.ts'

interface EmployerTableProps {
  result: SalaryResult
  allInclusive?: boolean
  moneyFormatter: Intl.NumberFormat
  percentFormatter: Intl.NumberFormat
}

export function EmployerTable({ result, allInclusive, moneyFormatter, percentFormatter }: EmployerTableProps) {
  const text = useText()
  // All-inclusive: employer insurance is already inside gross, so it is not added on top.
  let addedSign = '+'
  if (allInclusive) {
    addedSign = ''
  }

  /** e.g. "BHXH (17,5%)". */
  function labelWithRate(label: string, rate: number) {
    const rateText = percentFormatter.format(rate)

    return `${label} (${rateText})`
  }

  /** e.g. "+1.000.000 ₫". */
  function addedAmount(amount: number) {
    const amountText = moneyFormatter.format(amount)

    return `${addedSign}${amountText}`
  }

  return (
    <section>
      <h2>{text.employerHeading}</h2>
      <table>
        <tbody>
          <ResultRow label={text.gross} value={moneyFormatter.format(result.gross)} />
          <ResultRow label={labelWithRate(text.bhxh, EMPLOYER_RATES.bhxh)} value={addedAmount(result.employer.bhxh)} />
          <ResultRow label={labelWithRate(text.bhyt, EMPLOYER_RATES.bhyt)} value={addedAmount(result.employer.bhyt)} />
          <ResultRow label={labelWithRate(text.bhtn, EMPLOYER_RATES.bhtn)} value={addedAmount(result.employer.bhtn)} />
          <ResultRow label={text.employerCost} value={moneyFormatter.format(result.employerCost)} total />
        </tbody>
      </table>
    </section>
  )
}
