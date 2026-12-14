import { ResultRow } from '../components/ResultRow.tsx'
import { useText } from '../i18n.ts'
import type { LoanResult } from './loan.ts'

interface LoanSummaryTableProps {
  result: LoanResult
  moneyFormatter: Intl.NumberFormat
}

export function LoanSummaryTable({ result, moneyFormatter }: LoanSummaryTableProps) {
  const text = useText()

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
