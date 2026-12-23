import { useText } from '../i18n.ts'
import { calculateLoan, type LoanMethod } from './loan.ts'
import { LoanSummaryTable } from './LoanSummaryTable.tsx'
import { ScheduleTable } from './ScheduleTable.tsx'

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
  const isInterestRateValid = interestRateText !== '' && interestRatePercent >= 0
  const isTermValid = Number.isInteger(term) && term >= 1
  const isInputValid = loanAmount && isInterestRateValid && isTermValid
  if (!isInputValid) {
    return <p className="hint">{text.enterLoan}</p>
  }

  const annualRate = interestRatePercent / 100
  const result = calculateLoan({ loanAmount, annualRate, months: term, method })

  return (
    <div className="salary-results" aria-live="polite">
      <LoanSummaryTable result={result} />
      <ScheduleTable rows={result.rows} />
      <p className="hint">{text.loanDisclaimer}</p>
    </div>
  )
}
