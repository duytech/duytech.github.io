// Bank loan repayment schedule. Monthly rate = annual rate / 12, interest on the remaining loan.

/** equalLoanRepaid: same part of the loan paid back each month, interest goes down. equalPayment: same total payment every month. */
export type LoanMethod = 'equalLoanRepaid' | 'equalPayment'

export interface LoanInput {
  /** Total amount borrowed. */
  loanAmount: number
  /** Annual rate as a fraction, e.g. 0.12 for 12%. */
  annualRate: number
  months: number
  method: LoanMethod
}

export interface LoanRow {
  month: number
  interest: number
  /** Part of the loan paid back this month (excludes interest). */
  loanRepaid: number
  payment: number
  /** Loan still owed after this month's payment. */
  remainingLoan: number
}

export interface LoanResult {
  rows: LoanRow[]
  firstPayment: number
  totalInterest: number
  totalPayment: number
}

export function calculateLoan({ loanAmount, annualRate, months, method }: LoanInput): LoanResult {
  const monthlyRate = annualRate / 12
  const fixedLoanRepaid = Math.round(loanAmount / months)

  // The same monthly payment that pays off the loan in `months` months.
  let equalPayment = fixedLoanRepaid
  if (monthlyRate !== 0) {
    // How many times the loan would grow over the whole term if nothing were paid.
    const growthOverTerm = (1 + monthlyRate) ** months
    const inverseGrowth = 1 / growthOverTerm
    const equalPaymentDivisor = 1 - inverseGrowth
    const firstMonthInterest = loanAmount * monthlyRate
    equalPayment = Math.round(firstMonthInterest / equalPaymentDivisor)
  }

  const rows: LoanRow[] = []
  let remainingLoan = loanAmount
  for (let month = 1; month <= months; month++) {
    const interest = Math.round(remainingLoan * monthlyRate)

    let plannedLoanRepaid = fixedLoanRepaid
    if (method === 'equalPayment') {
      plannedLoanRepaid = equalPayment - interest
    }
    let loanRepaid = Math.min(remainingLoan, plannedLoanRepaid)
    // Last month clears whatever rounding left over, so the remaining loan ends at exactly 0.
    if (month === months) {
      loanRepaid = remainingLoan
    }

    remainingLoan -= loanRepaid
    const payment = loanRepaid + interest
    rows.push({ month, interest, loanRepaid, payment, remainingLoan })
  }

  const totalInterest = rows.reduce((sum, row) => sum + row.interest, 0)
  const firstPayment = rows[0].payment
  const totalPayment = loanAmount + totalInterest

  return { rows, firstPayment, totalInterest, totalPayment }
}
