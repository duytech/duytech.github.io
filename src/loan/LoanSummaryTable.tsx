import { ResultRow } from '../components/ResultRow.tsx'
import { useText } from '../i18n.ts'
import { createMoneyFormatter } from '../utils.ts'
import type { LoanResult } from './loan.ts'

interface LoanSummaryTableProps {
  result: LoanResult
}

export function LoanSummaryTable({ result }: LoanSummaryTableProps) {
  const text = useText()
  const moneyFormatter = createMoneyFormatter(text.locale)

  return (
    <section>
      <table>
        <tbody>
          <ResultRow label={text.firstPayment} value={moneyFormatter.format(result.firstPayment)} />
          <ResultRow label={text.totalInterest} value={moneyFormatter.format(result.totalInterest)} />
          <ResultRow label={text.totalPayment} value={moneyFormatter.format(result.totalPayment)} total />
        </tbody>
      </table>
    </section>
  )
}
