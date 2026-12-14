import { useText } from '../i18n.ts'
import { calculateLoan, type LoanMethod } from './loan.ts'
import { LoanSummaryTable } from './LoanSummaryTable.tsx'
import { ScheduleTable } from './ScheduleTable.tsx'
import { createMoneyFormatter } from '../utils.ts'

interface LoanBreakdownProps {
  /** Undefined while the amount field is empty. */
  loanAmount: number | undefined
  /** Annual rate in percent, as typed. */
  rate: string
  /** Term in whole months, as typed. */
  months: string
  method: LoanMethod
}

export function LoanBreakdown({ loanAmount, rate, months, method }: LoanBreakdownProps) {
  const text = useText()
  const ratePercent = Number(rate)
  const term = Number(months)
  const valid = loanAmount && rate !== '' && ratePercent >= 0 && Number.isInteger(term) && term >= 1
  if (!valid) {
    return <p className="hint">{text.enterLoan}</p>
  }

  const annualRate = ratePercent / 100
  const result = calculateLoan({ loanAmount, annualRate, months: term, method })
  const moneyFormatter = createMoneyFormatter(text.locale)

  return (
    <div className="salary-results" aria-live="polite">
      <LoanSummaryTable result={result} moneyFormatter={moneyFormatter} />
      <ScheduleTable rows={result.rows} moneyFormatter={moneyFormatter} />
      <p className="hint">{text.loanDisclaimer}</p>
    </div>
  )
}
