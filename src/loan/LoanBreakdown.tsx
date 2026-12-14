import { useText } from '../i18n.ts'
import { calculateLoan, type LoanMethod } from './loan.ts'
import { LoanSummaryTable } from './LoanSummaryTable.tsx'
import { ScheduleTable } from './ScheduleTable.tsx'
import { createMoneyFormatter } from '../utils.ts'

interface LoanBreakdownProps {
  /** Undefined while the amount field is empty. */
  loanAmount: number | undefined
  /** Annual interest rate in percent, as typed. */
  interestRateText: string
  /** Term in whole months, as typed. */
  months: string
  method: LoanMethod
}

export function LoanBreakdown({ loanAmount, interestRateText, months, method }: LoanBreakdownProps) {
  const text = useText()
  const interestRatePercent = Number(interestRateText)
  const term = Number(months)
  const isInputValid = loanAmount && interestRateText !== '' && interestRatePercent >= 0 && Number.isInteger(term) && term >= 1
  if (!isInputValid) {
    return <p className="hint">{text.enterLoan}</p>
  }

  const annualRate = interestRatePercent / 100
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
