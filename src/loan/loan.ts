// Bank loan repayment schedule. Monthly rate = annual rate / 12, interest on the remaining balance.

/** reducing: fixed loan repaid each month, declining interest. annuity: equal total payment every month. */
export type LoanMethod = 'reducing' | 'annuity'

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
  balance: number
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

  // Annuity: the equal monthly payment that pays off the loan in `months` months.
  let annuityPayment = fixedLoanRepaid
  if (monthlyRate !== 0) {
    const discountOverTerm = (1 + monthlyRate) ** -months
    const annuityDivisor = 1 - discountOverTerm
    const firstMonthInterest = loanAmount * monthlyRate
    annuityPayment = Math.round(firstMonthInterest / annuityDivisor)
  }

  const rows: LoanRow[] = []
  let balance = loanAmount
  for (let month = 1; month <= months; month++) {
    const interest = Math.round(balance * monthlyRate)

    let plannedLoanRepaid = fixedLoanRepaid
    if (method === 'annuity') {
      plannedLoanRepaid = annuityPayment - interest
    }
    let loanRepaid = Math.min(balance, plannedLoanRepaid)
    // Last month clears whatever rounding left over, so the balance ends at exactly 0.
    if (month === months) {
      loanRepaid = balance
    }

    balance -= loanRepaid
    const payment = loanRepaid + interest
    rows.push({ month, interest, loanRepaid, payment, balance })
  }

  const totalInterest = rows.reduce((sum, row) => sum + row.interest, 0)
  const firstPayment = rows[0].payment
  const totalPayment = loanAmount + totalInterest
  return { rows, firstPayment, totalInterest, totalPayment }
}
